# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: react02-contract.spec.ts >> REACT-02 从入口承接到新增正文、独立草稿、挑战入口与历史记录
- Location: e2e/react02-contract.spec.ts:9:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('旧评分反馈保留', { exact: true })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('旧评分反馈保留', { exact: true }) with timeout 5000ms
  - waiting for getByText('旧评分反馈保留', { exact: true })

```

```yaml
- link "跳到主要内容":
  - /url: "#main-content"
- navigation "主导航":
  - list:
    - listitem:
      - link "学习台":
        - /url: /
        - strong: 学习台
    - listitem:
      - link "知识体系":
        - /url: /knowledge/map
        - strong: 知识体系
    - listitem:
      - link "笔记中心":
        - /url: /notes
        - strong: 笔记中心
    - listitem:
      - link "核心路线":
        - /url: /plan
        - strong: 核心路线
    - listitem:
      - link "求职支线":
        - /url: /jobs
        - strong: 求职支线
- banner:
  - text: 掌握挑战
  - button "快速查找，快捷键 Command 或 Control 加 K"
  - link "设置与数据":
    - /url: /settings
- main:
  - paragraph: 掌握挑战页面已打开
  - main:
    - button "← 返回知识点"
    - paragraph: OPTIONAL MASTERY CHALLENGE · M3
    - heading "REACT-02 掌握挑战" [level=1]
    - paragraph: 1 个渐进任务 · 20 分 · 建议 30 分钟 · M3 首次合同
    - text: 评分完成
    - paragraph: 历史依据限制：此挑战未保存创建时机制快照，原题、答案与评分保留；不加载新版讲义重判旧合同。
    - alert: Result not available
    - article:
      - text: 01 practice · ESSAY
      - strong: 20 分
      - paragraph: 原题任务 · 本题合同
      - heading "旧订单题目原文" [level=2]
      - text: M 阶段 / 复测
      - paragraph: M3 · 首次挑战：完成后如需复测，将以变式验证迁移能力。
      - text: 否决项
      - paragraph: 本题未列出额外否决项；仍须满足题干、资料依据与验证清单。
      - text: 本地 Worker 自检（非安全沙箱 / 非服务端证明）
      - paragraph: 本题不启用本地自检；将按题目合同和语义评分复核。
      - text: 卡住了？选择恰好够用的帮助
      - button "解释题意" [disabled]
      - button "给一个提示" [disabled]
      - button "拆解步骤" [disabled]
      - button "给回答提纲" [disabled]
      - button "帮我起个头" [disabled]
      - button "看相似示例" [disabled]
      - button "查看完整思路" [disabled]
      - textbox "写下可以被追问、验证和复现的答案..." [disabled]: 旧答案保留
- button "打开 Atlas AI 助手"
```

# Test source

```ts
  1  | import { expect, test, type Page } from '@playwright/test';
  2  | import { mkdir, writeFile } from 'node:fs/promises';
  3  | import { join } from 'node:path';
  4  | import { createRequire } from 'node:module';
  5  | const guide='react-02-component-boundaries-data-flow-composition.md';
  6  | const href=`/knowledge/materials/${guide}/react-02`;
  7  | async function point(page:Page) {return (await (await page.request.get('/api/v1/knowledge/points/REACT-02')).json()).data;}
  8  | async function progress(page:Page) {return (await (await page.request.get('/api/v1/knowledge/material-progress')).json()).data.find((r:{guide:string})=>r.guide===guide)?.progressPercent ?? 0;}
  9  | test('REACT-02 从入口承接到新增正文、独立草稿、挑战入口与历史记录',async({page,browser},testInfo)=>{
  10 |   const evidence=testInfo.outputPath('evidence');await mkdir(evidence,{recursive:true});
  11 |   await page.request.post('/api/v1/import/reset-learning-progress',{data:{}});
  12 |   const pref=(await(await page.request.get('/api/v1/learning/preferences')).json()).data;
  13 |   await page.request.put('/api/v1/learning/preferences',{data:{frameworkChoice:'REACT',expectedRevision:pref.revision}});
  14 |   for(const code of ['JS-01','JS-03','WEB-01','REACT-01']) await page.request.post(`/api/v1/learning/points/${code}/complete`);
  15 |   await page.setViewportSize({width:1440,height:1000});
  16 |   await page.goto('/knowledge/REACT-01');
  17 |   await page.getByRole('region',{name:'我的下一步',exact:true}).getByRole('link',{name:/REACT-02/}).click();
  18 |   await expect(page.locator('.point-hero h1 code')).toHaveText('REACT-02');
  19 |   await expect(page.getByLabel('练习合同状态')).toContainText('已发布考核合同');
  20 |   await page.getByLabel('练习合同状态').screenshot({path:join(evidence,'published-desktop.png')});
  21 |   const before=await point(page);
  22 |   await page.goto(`${href}#${encodeURIComponent('订单筛选采用另一项业务约定')}`);await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
  23 |   await page.getByRole('button',{name:'订单筛选采用另一项业务约定',exact:true}).click();
  24 |   await expect(page.locator('.markdown-body h3').filter({hasText:/^订单筛选采用另一项业务约定$/})).toBeFocused();
  25 |   await page.screenshot({path:join(evidence,'contract-desktop.png'),animations:'disabled'});
  26 |   const initial=await progress(page);
  27 |   await page.goto(`${href}#${encodeURIComponent('运行单选订单的完整工程')}`);
  28 |   await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
  29 |   await expect(page.locator('.section-visit-note')).toBeVisible();await page.waitForTimeout(750);
  30 |   expect(await progress(page)).toBe(initial);
  31 |   await page.setViewportSize({width:390,height:844});
  32 |   await page.getByRole('button',{name:'打开本页目录'}).click();
  33 |   const toc=page.locator('.toc-rail').getByRole('button',{name:'运行单选订单的完整工程',exact:true});
  34 |   await toc.focus();await page.keyboard.press('Enter');
  35 |   await expect(page.locator('.markdown-body h3').filter({hasText:/^运行单选订单的完整工程$/})).toBeFocused();
  36 |   const block=page.locator('.code-block').filter({hasText:'type Payload ='});
  37 |   await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  38 |   await block.getByRole('button',{name:'复制代码'}).click();await expect(block.getByRole('button',{name:'已复制'})).toBeVisible();
  39 |   expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(await block.locator('pre').textContent());
  40 |   const pre=block.locator('pre');await pre.scrollIntoViewIfNeeded();
  41 |   expect(await pre.evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
  42 |   await pre.evaluate(el=>{el.scrollLeft=el.scrollWidth;});expect(await pre.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
  43 |   await pre.evaluate(el=>{el.scrollLeft=0;});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  44 |   await page.screenshot({path:join(evidence,'code-narrow.png'),animations:'disabled'});
  45 |   for(const link of await page.locator('.markdown-body a[href^="https://"]').all()) {await expect(link).toHaveAttribute('target','_blank');await expect(link).toHaveAttribute('rel',/noopener/);}
  46 |   await page.goto(`${href}#${encodeURIComponent('订单筛选采用另一项业务约定')}`);await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
  47 |   await page.locator('.markdown-body').getByRole('link',{name:'REACT-01 的固定工程',exact:true}).click();await expect(page).toHaveURL(/react-01-render/);
  48 |   await page.goto('/knowledge/REACT-02');await page.getByRole('button',{name:'在系统中开始并完成 →'}).click();
  49 |   await page.getByLabel('在系统中完成练习',{exact:true}).fill('# 固定输入\nA/B 同步订单，独立版本页面草稿。');
  50 |   await page.getByRole('button',{name:'保存草稿',exact:true}).click();await expect(page.getByText('练习草稿、代码和执行输出已经保存。')).toBeVisible();
  51 |   await page.screenshot({path:join(evidence,'practice-narrow.png'),animations:'disabled'});
  52 |   const after=await point(page);expect({state:after.learningState,focus:after.currentFocus,mastery:after.masteryLevel}).toEqual({state:before.learningState,focus:before.currentFocus,mastery:before.masteryLevel});
  53 |   await page.request.post('/api/v1/learning/points/REACT-02/complete');await page.reload();
  54 |   await page.getByRole('button',{name:'掌握挑战 可选',exact:true}).click();
  55 |   await page.getByRole('button',{name:'检查并开始这一级挑战 →'}).click();
  56 |   await expect(page.getByRole('dialog')).toContainText('尚未配置 AI 密钥');
  57 |   await page.screenshot({path:join(evidence,'preflight-narrow.png'),animations:'disabled'});
  58 |   // API 创建只保存题目，不触达模型；页面预检保持原有保护。
  59 |   const creation=await page.request.post('/api/v1/assessments',{data:{knowledgePointCode:'REACT-02',type:'FIRST',durationMinutes:30,masteryStage:1,challengeMode:'PRACTICE',challengeProfile:'AUTO'}});
  60 |   expect(creation.ok()).toBe(true);const id=(await creation.json()).data.id;
  61 |   await page.goto(`/assessment/${id}`);await expect(page.getByRole('heading',{name:'REACT-02 掌握挑战',exact:true})).toBeVisible();
  62 |   await page.screenshot({path:join(evidence,'new-challenge-narrow.png'),animations:'disabled'});
  63 |   const require=createRequire(new URL('../../server/package.json',import.meta.url));const Database=require('better-sqlite3');
  64 |   const db=new Database(join(process.env.CAREER_ATLAS_E2E_DATA_DIR!,'career-atlas.db'));
  65 |   try {
  66 |     for(const [activity,id] of [['strict-practice','react02-ui-legacy'],['foundation-structure-draft','react02-ui-draft']]) db.prepare("INSERT INTO learning_practice_attempts (id,knowledge_point_code,activity_id,submission_md,code,execution_output,status,created_at,updated_at) VALUES (?,'REACT-02',?,'历史页面答卷','原代码','原输出','DRAFT','old','old')").run(id,activity);
  67 |     db.prepare("INSERT INTO assessment_sessions (id,knowledge_point_code,assessment_type,status,duration_minutes,created_at,updated_at) VALUES ('38107d0d-8a15-4f08-95ef-19144cdd8f11','REACT-02','FIRST','GRADED',30,'old','old')").run();
  68 |     db.prepare("INSERT INTO assessment_questions (id,session_id,question_type,dimension,question_content,max_score,order_index,created_at) VALUES ('94d48728-2190-430c-8588-20afacdf919c','38107d0d-8a15-4f08-95ef-19144cdd8f11','ESSAY','practice',?,20,0,'old')").run(JSON.stringify({question:'旧订单题目原文',sourceBasis:['旧依据']}));
  69 |     db.prepare("INSERT INTO assessment_answers (id,session_id,question_id,answer_content,answered_at,created_at,updated_at) VALUES ('6431792c-2574-4e21-8cf7-24f943c9d54a','38107d0d-8a15-4f08-95ef-19144cdd8f11','94d48728-2190-430c-8588-20afacdf919c','旧答案保留','old','old','old')").run();
  70 |     db.prepare("INSERT INTO assessment_results (id,session_id,verdict,confidence,feedback,created_at) VALUES ('c5cc1f75-3242-414a-b0fb-d98982b65e4d','38107d0d-8a15-4f08-95ef-19144cdd8f11','PASS','0.9','旧评分反馈保留','old')").run();
  71 |   }finally{db.close();}
  72 |   await page.goto('/knowledge/REACT-02');await page.getByRole('button',{name:'在系统中开始并完成 →'}).click();
  73 |   for(const version of ['framework-foundation-legacy','framework-foundation-draft']) {
  74 |     await page.getByText(`历史练习 · ${version} · 只读证据`,{exact:true}).click();
  75 |     await expect(page.getByText('历史页面答卷',{exact:true}).last()).toBeVisible();
  76 |   }
  77 |   await page.screenshot({path:join(evidence,'history-practice-narrow.png'),animations:'disabled'});
  78 |   await page.goto('/assessment/38107d0d-8a15-4f08-95ef-19144cdd8f11');
  79 |   await expect(page.getByText(/历史依据限制：此挑战/)).toBeVisible();await expect(page.getByText('旧订单题目原文',{exact:true})).toBeVisible();
> 80 |   await expect(page.getByText('旧评分反馈保留',{exact:true})).toBeVisible();
     |                                                        ^ Error: expect(locator).toBeVisible() failed
  81 |   await expect(page.getByText('Result not available',{exact:true})).toHaveCount(0);
  82 |   await page.screenshot({path:join(evidence,'history-challenge-narrow.png'),animations:'disabled'});
  83 |   await writeFile(join(evidence,'pages.json'),JSON.stringify({time:new Date().toISOString(),browser:browser.version(),viewports:[{width:1440,height:1000},{width:390,height:844}],baseURL:'http://127.0.0.1:42731',paths:['/knowledge/REACT-01','/knowledge/REACT-02',href,`/assessment/${id}`,'/assessment/38107d0d-8a15-4f08-95ef-19144cdd8f11'],before,after,readingBefore:initial,checks:['承接链接','小节不增加进度','目录键盘焦点','代码复制和横滚','无页面溢出','链接跳转','独立草稿保存','学习状态不变','真实无配置预检','API无模型创建','历史两版草稿与旧挑战']},null,2));
  84 | });
  85 | 
```