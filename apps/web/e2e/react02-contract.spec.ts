import { expect, test, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const guide='react-02-component-boundaries-data-flow-composition.md';
const href=`/knowledge/materials/${guide}/react-02`;
async function point(page:Page) {return (await (await page.request.get('/api/v1/knowledge/points/REACT-02')).json()).data;}
async function progress(page:Page) {return (await (await page.request.get('/api/v1/knowledge/material-progress')).json()).data.find((r:{guide:string})=>r.guide===guide)?.progressPercent ?? 0;}
test('REACT-02 从入口承接到新增正文、独立草稿、挑战入口与历史记录',async({page,browser},testInfo)=>{
  const evidence=testInfo.outputPath('evidence');await mkdir(evidence,{recursive:true});
  await page.request.post('/api/v1/import/reset-learning-progress',{data:{}});
  const pref=(await(await page.request.get('/api/v1/learning/preferences')).json()).data;
  await page.request.put('/api/v1/learning/preferences',{data:{frameworkChoice:'REACT',expectedRevision:pref.revision}});
  for(const code of ['JS-01','JS-03','WEB-01','REACT-01']) await page.request.post(`/api/v1/learning/points/${code}/complete`);
  await page.setViewportSize({width:1440,height:1000});
  const legacyProfiles = [];
  for (const [challengeMode, challengeProfile, profile, questionType, artifactType] of [
    ['THEORY', 'THEORY_ONLY', 'THEORY_ONLY', 'ESSAY', 'example'],
    ['PRACTICE', 'AUTO', 'TOOL_OPERATION', 'OUTPUT', 'tool-evidence'],
  ] as const) {
    const request = { knowledgePointCode: 'REACT-01', type: 'FIRST', durationMinutes: 30, masteryStage: 1, challengeMode, challengeProfile };
    const creation = await page.request.post('/api/v1/assessments', { data: request });
    expect(creation.ok()).toBe(true);
    const { id } = (await creation.json()).data;
    try {
      const response = await page.request.get(`/api/v1/assessments/${id}`);
      expect(response.ok()).toBe(true);
      const { session, questions } = (await response.json()).data;
      const question = questions.find((entry: { orderIndex: number }) => entry.orderIndex === 2);
      const content = JSON.parse(question.questionContent);
      expect(session.challengeProfile).toBe(challengeProfile);
      expect(question.questionType).toBe(questionType);
      expect(content).toMatchObject({ profile, artifactType });
      expect(content.question).toContain('手动释放回调');
      legacyProfiles.push({ request, sessionProfile: session.challengeProfile, questionProfile: content.profile, questionType: question.questionType, artifactType: content.artifactType });
    } finally {
      const cancellation = await page.request.post(`/api/v1/assessments/${id}/cancel`);
      expect(cancellation.ok()).toBe(true);
    }
  }
  await writeFile(join(evidence, 'legacy-react01-profiles.json'), JSON.stringify(legacyProfiles, null, 2));
  await page.goto('/knowledge/REACT-01');
  await page.getByRole('region',{name:'我的下一步',exact:true}).getByRole('link',{name:/REACT-02/}).click();
  await expect(page.locator('.point-hero h1 code')).toHaveText('REACT-02');
  await expect(page.getByLabel('练习合同状态')).toContainText('已发布考核合同');
  await page.getByLabel('练习合同状态').screenshot({path:join(evidence,'published-desktop.png')});
  const before=await point(page);
  await page.goto(`${href}#${encodeURIComponent('订单筛选采用另一项业务约定')}`);await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
  await page.getByRole('button',{name:'订单筛选采用另一项业务约定',exact:true}).click();
  await expect(page.locator('.markdown-body h3').filter({hasText:/^订单筛选采用另一项业务约定$/})).toBeFocused();
  await page.screenshot({path:join(evidence,'contract-desktop.png'),animations:'disabled'});
  const initial=await progress(page);
  await page.goto(`${href}#${encodeURIComponent('运行单选订单的完整工程')}`);
  await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
  await expect(page.locator('.section-visit-note')).toBeVisible();await page.waitForTimeout(750);
  expect(await progress(page)).toBe(initial);
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'打开本页目录'}).click();
  const toc=page.locator('.toc-rail').getByRole('button',{name:'运行单选订单的完整工程',exact:true});
  await toc.focus();await page.keyboard.press('Enter');
  await expect(page.locator('.markdown-body h3').filter({hasText:/^运行单选订单的完整工程$/})).toBeFocused();
  const block=page.locator('.code-block').filter({hasText:'type Payload ='});
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  await block.getByRole('button',{name:'复制代码'}).click();await expect(block.getByRole('button',{name:'已复制'})).toBeVisible();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(await block.locator('pre').textContent());
  const pre=block.locator('pre');await pre.scrollIntoViewIfNeeded();
  expect(await pre.evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
  await pre.evaluate(el=>{el.scrollLeft=el.scrollWidth;});expect(await pre.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
  await pre.evaluate(el=>{el.scrollLeft=0;});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:join(evidence,'code-narrow.png'),animations:'disabled'});
  for(const link of await page.locator('.markdown-body a[href^="https://"]').all()) {await expect(link).toHaveAttribute('target','_blank');await expect(link).toHaveAttribute('rel',/noopener/);}
  await page.goto(`${href}#${encodeURIComponent('订单筛选采用另一项业务约定')}`);await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
  await page.locator('.markdown-body').getByRole('link',{name:'REACT-01 的固定工程',exact:true}).click();await expect(page).toHaveURL(/react-01-render/);
  await page.goto('/knowledge/REACT-02');await page.getByRole('button',{name:'在系统中开始并完成 →'}).click();
  await page.getByLabel('在系统中完成练习',{exact:true}).fill('# 固定输入\nA/B 同步订单，独立版本页面草稿。');
  await page.getByRole('button',{name:'保存草稿',exact:true}).click();await expect(page.getByText('练习草稿、代码和执行输出已经保存。')).toBeVisible();
  await page.screenshot({path:join(evidence,'practice-narrow.png'),animations:'disabled'});
  const after=await point(page);expect({state:after.learningState,focus:after.currentFocus,mastery:after.masteryLevel}).toEqual({state:before.learningState,focus:before.currentFocus,mastery:before.masteryLevel});
  await page.request.post('/api/v1/learning/points/REACT-02/complete');await page.reload();
  await page.getByRole('button',{name:'掌握挑战 可选',exact:true}).click();
  await page.getByRole('button',{name:'检查并开始这一级挑战 →'}).click();
  await expect(page.getByRole('dialog')).toContainText('尚未配置 AI 密钥');
  await page.screenshot({path:join(evidence,'preflight-narrow.png'),animations:'disabled'});
  // API 创建只保存题目，不触达模型；页面预检保持原有保护。
  const creation=await page.request.post('/api/v1/assessments',{data:{knowledgePointCode:'REACT-02',type:'FIRST',durationMinutes:30,masteryStage:1,challengeMode:'PRACTICE',challengeProfile:'AUTO'}});
  expect(creation.ok()).toBe(true);const id=(await creation.json()).data.id;
  await page.goto(`/assessment/${id}`);await expect(page.getByRole('heading',{name:'REACT-02 掌握挑战',exact:true})).toBeVisible();
  await expect(page.locator('body')).not.toContainText('本次 M4 变式合同');
  const challenge = (await (await page.request.get(`/api/v1/assessments/${id}`)).json()).data;
  expect(challenge.session.challengeProfile).toBe('DESIGN_CASE');
  for (const q of challenge.questions) {
    const content = JSON.parse(q.questionContent);
    expect(content.profile).toBe('DESIGN_CASE');
    for (const field of ['question', 'givenInput', 'referenceDirection']) expect(content[field]).not.toMatch(/复测|openIds|双面板/);
  }
  await writeFile(join(evidence,'new-challenge.json'), JSON.stringify(challenge,null,2));
  await page.screenshot({path:join(evidence,'new-challenge-narrow.png'),animations:'disabled'});
  const require=createRequire(new URL('../../server/package.json',import.meta.url));const Database=require('better-sqlite3');
  const db=new Database(join(process.env.CAREER_ATLAS_E2E_DATA_DIR!,'career-atlas.db'));
  try {
    // 全量用例共享隔离数据库；路线用例可能已写入同一历史活动槽。
    // 只重建本用例的历史夹具，不能清除刚由页面保存的新版练习。
    const currentPractice = db.prepare("SELECT * FROM learning_practice_attempts WHERE knowledge_point_code='REACT-02' AND activity_id='strict-practice@framework-foundation-v1'").get();
    expect(currentPractice).toBeDefined();
    db.prepare("DELETE FROM learning_practice_attempts WHERE knowledge_point_code='REACT-02' AND activity_id IN ('strict-practice','foundation-structure-draft')").run();
    for(const [activity,id] of [['strict-practice','react02-ui-legacy'],['foundation-structure-draft','react02-ui-draft']]) db.prepare("INSERT INTO learning_practice_attempts (id,knowledge_point_code,activity_id,submission_md,code,execution_output,status,created_at,updated_at) VALUES (?,'REACT-02',?,'历史页面答卷','原代码','原输出','DRAFT','old','old')").run(id,activity);
    db.prepare("INSERT INTO assessment_sessions (id,knowledge_point_code,assessment_type,status,duration_minutes,created_at,updated_at) VALUES ('38107d0d-8a15-4f08-95ef-19144cdd8f11','REACT-02','FIRST','GRADED',30,'old','old')").run();
    db.prepare("INSERT INTO assessment_questions (id,session_id,question_type,dimension,question_content,max_score,order_index,created_at) VALUES ('94d48728-2190-430c-8588-20afacdf919c','38107d0d-8a15-4f08-95ef-19144cdd8f11','ESSAY','practice',?,20,0,'old')").run(JSON.stringify({question:'旧订单题目原文',sourceBasis:['旧依据']}));
    db.prepare("INSERT INTO assessment_answers (id,session_id,question_id,answer_content,answered_at,created_at,updated_at) VALUES ('6431792c-2574-4e21-8cf7-24f943c9d54a','38107d0d-8a15-4f08-95ef-19144cdd8f11','94d48728-2190-430c-8588-20afacdf919c','旧答案保留','old','old','old')").run();
    db.prepare("INSERT INTO assessment_results (id,session_id,verdict,confidence,feedback,created_at) VALUES ('c5cc1f75-3242-414a-b0fb-d98982b65e4d','38107d0d-8a15-4f08-95ef-19144cdd8f11','PASS','0.9','旧评分反馈保留','old')").run();
    db.prepare("UPDATE assessment_sessions SET result_id='c5cc1f75-3242-414a-b0fb-d98982b65e4d' WHERE id='38107d0d-8a15-4f08-95ef-19144cdd8f11'").run();
    expect(db.prepare("SELECT * FROM learning_practice_attempts WHERE knowledge_point_code='REACT-02' AND activity_id='strict-practice@framework-foundation-v1'").get()).toEqual(currentPractice);
  }finally{db.close();}
  await page.goto('/knowledge/REACT-02');await page.getByRole('button',{name:'在系统中开始并完成 →'}).click();
  for(const version of ['framework-foundation-legacy','framework-foundation-draft']) {
    await page.getByText(`历史练习 · ${version} · 只读证据`,{exact:true}).click();
    await expect(page.getByText('历史页面答卷',{exact:true}).last()).toBeVisible();
  }
  await page.screenshot({path:join(evidence,'history-practice-narrow.png'),animations:'disabled'});
  await page.goto('/assessment/38107d0d-8a15-4f08-95ef-19144cdd8f11');
  await expect(page.getByText(/历史依据限制：此挑战/)).toBeVisible();await expect(page.getByText('旧订单题目原文',{exact:true})).toBeVisible();
  await expect(page.getByText('旧答案保留',{exact:true})).toBeVisible();
  await expect(page.getByText('旧评分反馈保留',{exact:true})).toBeVisible();
  await expect(page.getByText('Result not available',{exact:true})).toHaveCount(0);
  await page.screenshot({path:join(evidence,'history-challenge-narrow.png'),animations:'disabled'});
  await writeFile(join(evidence,'pages.json'),JSON.stringify({time:new Date().toISOString(),browser:browser.version(),viewports:[{width:1440,height:1000},{width:390,height:844}],baseURL:'http://127.0.0.1:42731',paths:['/knowledge/REACT-01','/knowledge/REACT-02',href,`/assessment/${id}`,'/assessment/38107d0d-8a15-4f08-95ef-19144cdd8f11'],before,after,readingBefore:initial,checks:['承接链接','小节不增加进度','目录键盘焦点','代码复制和横滚','无页面溢出','链接跳转','独立草稿保存','学习状态不变','真实无配置预检','API无模型创建','历史两版草稿与旧挑战']},null,2));
});
