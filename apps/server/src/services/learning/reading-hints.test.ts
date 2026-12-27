import { beforeAll, expect, it } from 'vitest';
import { FRAMEWORK_CHAINS, type FrameworkChoice } from '@career-atlas/shared';
import { rawDb } from '../../db/index.js';
import { executeImport } from '../import.service.js';
import { updateMaterialReadingProgress as save } from '../knowledge-material-progress.service.js';
import { getLearningRoute } from './routes.js';

const callbacks = 'javascript-scheduled-callbacks.md';
const promises = 'javascript-promises-and-cancellation.md';
beforeAll(async () => { await executeImport(); });

it.each(['NONE', 'FOCUS', 'REACT', 'VUE'] as const)('%s 使用同一份已保存的短文状态，不写回学习记录', scenario => {
  const choice: FrameworkChoice = scenario === 'FOCUS' ? 'UNDECIDED' : scenario;
  rawDb.exec('SAVEPOINT reading_hints');
  try {
    rawDb.exec(`
      DELETE FROM material_reading_progress;
      UPDATE knowledge_points SET current_focus=0, learning_state='NOT_STARTED';
      UPDATE knowledge_points SET learning_state='LEARNED' WHERE code IN ('JS-01','JS-03','JS-02','WEB-01');
    `);
    rawDb.prepare('UPDATE learning_preferences SET framework_choice=?, revision=7').run(choice);
    if (scenario === 'FOCUS') rawDb.exec("UPDATE knowledge_points SET current_focus=1, learning_state='LEARNING' WHERE code='JS-04'");
    if (choice === 'REACT' || choice === 'VUE') {
      for (const code of FRAMEWORK_CHAINS[choice].slice(0, -1)) {
        rawDb.prepare("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code=?").run(code);
      }
    }
    const initial = getLearningRoute();
    expect(initial.next).toEqual({ code: 'JS-04', kind: scenario === 'FOCUS' ? 'CONTINUE' : choice === 'NONE' ? 'START' : 'PREREQUISITE' });
    expect(initial.blockers.map(item => item.href)).toEqual([
      '/knowledge/materials/javascript-scheduled-callbacks.md/prejs-04',
      '/knowledge/materials/javascript-promises-and-cancellation.md/prejs-07',
    ]);
    function check(...codes: string[]) {
      const blockers = initial.blockers.filter(item => codes.includes(item.code));
      const before = rawDb.prepare('SELECT total_changes()').get();
      expect(getLearningRoute()).toEqual({ ...initial, blockers, current: initial.current && { ...initial.current, blockers } });
      expect(rawDb.prepare('SELECT total_changes()').get()).toEqual(before);
    }
    save(promises, 'prejs-04', 100);
    save(callbacks, 'other', 100);
    save(callbacks, 'prejs-04', 42);
    save(promises, 'prejs-07', 80);
    check('PREJS-04', 'PREJS-07');
    const saved = save(callbacks, 'PREJS-04', 81);
    expect(saved.completed).toBe(true);
    check('PREJS-07');
    for (const value of [81, 12]) {
      expect(save(callbacks, 'prejs-04', value)).toMatchObject({ completedAt: saved.completedAt, progressPercent: 81, completed: true });
    }
    save(promises, 'prejs-07', 81);
    check();
    // 历史标志与百分比不一致时，查询不能自行补算或修复。
    rawDb.prepare('UPDATE material_reading_progress SET completed=0 WHERE guide=? AND anchor=?').run(callbacks, 'prejs-04');
    check('PREJS-04');
    rawDb.prepare('UPDATE material_reading_progress SET progress_percent=10 WHERE guide=? AND anchor=?').run(promises, 'prejs-07');
    check('PREJS-04');
  } finally {
    rawDb.exec('ROLLBACK TO reading_hints; RELEASE reading_hints');
  }
});
