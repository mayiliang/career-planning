import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(new URL('../../server/package.json', import.meta.url));
const Database = require('better-sqlite3');

export function openTestDatabase() {
  const directory = process.env.CAREER_ATLAS_E2E_DATA_DIR;
  if (!directory) throw new Error('测试需要 globalSetup 的隔离数据库');
  return new Database(join(directory, 'career-atlas.db'));
}

export function seedLegacyEvidence(code: string, prefix: string) {
  const historicalSession = prefix + '8107d0d-8a15-4f08-95ef-19a44cdd8f13';
  const historicalQuestion = prefix + '4d48728-2190-430c-8588-20afacdf913c';
  const historicalAnswer = prefix + '431792c-2574-4e21-8cf7-24f943c9d513';
  const historicalResult = prefix + '5cc1f75-3242-414a-b0fb-d98982b65e13';

  const db = openTestDatabase();
  try {
    db.transaction(() => {
      const savePractice = db.prepare(
        `INSERT OR REPLACE INTO learning_practice_attempts
        (id,knowledge_point_code,activity_id,submission_md,code,execution_output,status,created_at,updated_at)
        VALUES (?,?,?,?,?,'旧输出','DRAFT','2026-10-02','2026-10-02')`,
      );
      savePractice.run(code+'-legacy', code, 'strict-practice', '早期练习原答卷', '旧源码');
      savePractice.run(code+'-structure', code, 'foundation-structure-draft', '待修订期结构草稿原文', '结构草稿源码');
      db.prepare(
        `INSERT OR IGNORE INTO assessment_sessions
        (id,knowledge_point_code,assessment_type,status,duration_minutes,created_at,updated_at)
        VALUES (?,?,'FIRST','GRADED',30,'2026-10-02','2026-10-02')`,
      ).run(historicalSession, code);
      db.prepare(
        `INSERT OR IGNORE INTO assessment_questions
        (id,session_id,question_type,dimension,question_content,max_score,order_index,created_at)
        VALUES (?,?,'ESSAY','practice',?,20,0,'2026-10-02')`,
      ).run(historicalQuestion, historicalSession, JSON.stringify({ question: '发布前的挑战原题' }));
      db.prepare(
        `INSERT OR IGNORE INTO assessment_answers
        (id,session_id,question_id,answer_content,answered_at,created_at,updated_at)
        VALUES (?,?,?,'旧挑战答案保留','2026-10-02','2026-10-02','2026-10-02')`,
      ).run(historicalAnswer, historicalSession, historicalQuestion);
      db.prepare(
        `INSERT OR IGNORE INTO assessment_results
        (id,session_id,verdict,confidence,feedback,created_at)
        VALUES (?,?,'FAIL','0.9','旧挑战评分反馈保留','2026-10-02')`,
      ).run(historicalResult, historicalSession);
      db.prepare('UPDATE assessment_sessions SET result_id=? WHERE id=?').run(historicalResult, historicalSession);
    })();
    return historicalSession;
  } finally {
    db.close();
  }
}
