# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: react02-contract.spec.ts >> REACT-02 从入口承接到新增正文、独立草稿、挑战入口与历史记录
- Location: e2e/react02-contract.spec.ts:9:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: '检查并开始这一级挑战 →' })

```

# Page snapshot

```yaml
- generic [ref=f3e3]:
  - link "跳到主要内容" [ref=f3e4] [cursor=pointer]:
    - /url: "#main-content"
  - navigation "主导航" [ref=f3e5]:
    - list [ref=f3e6]:
      - listitem [ref=f3e7]:
        - link [ref=f3e8] [cursor=pointer]:
          - /url: /
          - strong [ref=f3e13]: 学习台
      - listitem [ref=f3e14]:
        - link [ref=f3e15] [cursor=pointer]:
          - /url: /knowledge/map
          - strong [ref=f3e20]: 知识体系
      - listitem [ref=f3e21]:
        - link [ref=f3e22] [cursor=pointer]:
          - /url: /notes
          - strong [ref=f3e27]: 笔记中心
      - listitem [ref=f3e28]:
        - link [ref=f3e29] [cursor=pointer]:
          - /url: /plan
          - strong [ref=f3e34]: 核心路线
      - listitem [ref=f3e35]:
        - link [ref=f3e36] [cursor=pointer]:
          - /url: /jobs
          - strong [ref=f3e41]: 求职支线
  - generic [ref=f3e42]:
    - banner [ref=f3e43]:
      - generic [ref=f3e44]: 知识点详情
      - generic [ref=f3e46]:
        - button "快速查找，快捷键 Command 或 Control 加 K" [ref=f3e47] [cursor=pointer]
        - link "设置与数据" [ref=f3e50] [cursor=pointer]:
          - /url: /settings
    - main [ref=f3e53]:
      - paragraph [ref=f3e54]: 知识点详情页面已打开
      - generic [ref=f3e57]:
        - region "我的下一步" [ref=f3e58]:
          - generic [ref=f3e59]:
            - heading "我的下一步" [level=2] [ref=f3e60]
            - link "查看学习路线" [ref=f3e61] [cursor=pointer]:
              - /url: /plan
          - generic [ref=f3e62]:
            - generic [ref=f3e63]:
              - text: 框架方向
              - combobox "框架方向" [ref=f3e64]:
                - option "尚未选择"
                - option "React" [selected]
                - option "Vue"
                - option "暂不进入框架"
            - button "保存方向" [ref=f3e65] [cursor=pointer]
          - paragraph [ref=f3e66]: 选择只影响推荐，不改变当前学习点、暂缓状态或阅读进度。
          - status [ref=f3e67]: 按当前偏好与学习记录推荐；可自由查阅其他资料。
          - link "查看下一步 · REACT-03 →" [ref=f3e68] [cursor=pointer]:
            - /url: /knowledge/REACT-03
          - group [ref=f3e69]:
            - generic "本次已审范围：共同基础与一个可选框架方向" [ref=f3e70] [cursor=pointer]
          - link "浏览全部资料" [ref=f3e71] [cursor=pointer]:
            - /url: /knowledge
        - complementary "练习合同状态" [ref=f3e72]:
          - strong [ref=f3e73]: 已发布考核合同 · framework-foundation-v1
          - paragraph [ref=f3e74]: 新增可见订单、旧提交入口与双面板章节，可按目录补读；已有阅读进度和学习记录保留。合同发布不代表真实模型评分质量已验证。
          - paragraph [ref=f3e75]:
            - text: 本篇基础：
            - link "REACT-01" [ref=f3e76] [cursor=pointer]:
              - /url: /knowledge/REACT-01?entryReturn=REACT-02
            - text: 。可自由阅读、自主标记学完；掌握挑战可选。
        - generic [ref=f3e77]:
          - button "← 返回" [ref=f3e78] [cursor=pointer]
          - generic [ref=f3e79]:
            - paragraph [ref=f3e80]: 03 · React 原理、状态、Hooks、路由与性能 · 渲染与组件边界
            - heading [level=1] [ref=f3e81]:
              - code [ref=f3e82]: REACT-02
              - text: 组件边界、数据流与组合
            - generic [ref=f3e83]:
              - generic [ref=f3e84]: 已学完
              - generic [ref=f3e85]: M0 · 未评估
              - generic [ref=f3e86]: 方案设计型：围绕具体约束比较方案与代价。
              - generic [ref=f3e87]: 应用能力 · 主修必修
              - generic "按 Baseline、目标浏览器和运行环境做能力检测与渐进增强。隔离框架适配层，保留框架无关的业务、数据与测试契约。" [ref=f3e88]: 稳定 · 框架特定 · 核验 2026-08-09
              - generic [ref=f3e89]: 约束 框架特定
              - generic [ref=f3e90]: 学习路线 react
          - button "可选：掌握挑战" [ref=f3e92] [cursor=pointer]
        - group [ref=f3e93]:
          - generic "推荐学习方式 方案设计型：围绕具体约束比较方案与代价。" [ref=f3e94] [cursor=pointer]:
            - generic [ref=f3e95]:
              - generic [ref=f3e96]: 推荐学习方式
              - strong [ref=f3e97]: 方案设计型：围绕具体约束比较方案与代价。
        - navigation [ref=f3e99]:
          - button "学习资料" [ref=f3e100] [cursor=pointer]
          - button "我的笔记" [ref=f3e101] [cursor=pointer]
          - button [ref=f3e102] [cursor=pointer]:
            - text: 掌握挑战
            - emphasis [ref=f3e103]: 可选
        - main [ref=f3e104]:
          - article "学习资料" [ref=f3e106]:
            - paragraph [ref=f3e107]:
              - link "中文主讲义：REACT-02 组件边界、数据流与组合 未读" [ref=f3e108] [cursor=pointer]:
                - /url: /knowledge/materials/react-02-component-boundaries-data-flow-composition.md/react-02
                - text: 中文主讲义：REACT-02 组件边界、数据流与组合
                - generic [ref=f3e109]: 未读
              - text: 。覆盖范围：资料工作台保留筛选外详情；固定订单工程仅编辑可见订单；父层所有权、props/意图回调、children、稳定 key、函数更新与旧入口检查。render prop 与异步保存为延伸阅读，不计入考核。合同 framework-foundation-v1；夹具 react02-orders-v1（单选）、react02-orders-broken-v1（单函数错误补丁）、react02-orders-multi-v1（双面板补丁）。
          - complementary [ref=f3e110]:
            - generic [ref=f3e111]:
              - generic [ref=f3e112]: LEARNING ACTIVITIES
              - heading "学完资料后，可以这样练" [level=2] [ref=f3e113]
              - paragraph [ref=f3e114]: 每一项都给出实际任务，不再用没有入口的“项目时间”占位。
            - article [ref=f3e115]:
              - generic [ref=f3e116]: "01"
              - generic [ref=f3e117]:
                - heading [level=3] [ref=f3e118]:
                  - text: 资料阅读与笔记
                  - emphasis [ref=f3e119]: 学习完成条件
                - paragraph [ref=f3e120]: 读完列出的资料，记录核心概念、仍有疑问的地方，以及至少一个边界或反例。
                - generic [ref=f3e121]: 建议 105 分钟，可按实际情况调整
            - article [ref=f3e122]:
              - generic [ref=f3e123]: "02"
              - generic [ref=f3e124]:
                - heading [level=3] [ref=f3e125]:
                  - text: 站内方案取舍
                  - emphasis [ref=f3e126]: 可选
                - paragraph [ref=f3e127]: "运行主讲义 react02-orders-v1 完整工程，固定 A{id:1,title:'A 订单'}、B{id:2,title:'B 订单'}、selectedId=1、drafts={1:'A 草稿',2:'B 草稿'}、saved=[]，谓词 title.includes(query.trim())；输入 B 后关闭 A 且不自动选 B，清空筛选不恢复选择但保留按 ID 草稿；显式选 B、改为“B 已改”、同步保存得到 [{id:2,title:'B 已改'}]；筛选前保留 A 提交入口，筛选提交完成后调用，日志不得保存 A。交付组件树、各组件 props/意图回调、children 实现与筛选/切换/保存/失效提交断言"
                - generic [ref=f3e128]: 建议 315 分钟，可按实际情况调整
                - button "在系统中开始并完成 →" [ref=f3e129] [cursor=pointer]
        - generic [ref=f3e130]:
          - generic [ref=f3e131]:
            - text: LEARNING COMPLETION
            - heading "你已确认完成资料阅读与笔记" [level=2] [ref=f3e132]
            - paragraph [ref=f3e133]: 这个按钮只记录学习完成，不声称已经掌握。
          - generic [ref=f3e134]: 已学完 ✓
        - generic [ref=f3e135]:
          - generic [ref=f3e136]:
            - heading "个人推荐操作" [level=2] [ref=f3e137]
            - paragraph [ref=f3e138]: 与上方“我的下一步”使用同一规划结果。当前浏览点的基础单独说明，不改变个人方向。
          - article [ref=f3e140]:
            - generic [ref=f3e141]:
              - code [ref=f3e142]: REACT-03
              - generic [ref=f3e143]: 建议继续
            - heading "状态建模、派生状态与受控模式" [level=3] [ref=f3e144]
            - paragraph [ref=f3e145]: 按当前偏好与学习记录推荐；可自由查阅其他资料。
            - generic [ref=f3e146]:
              - generic [ref=f3e147]:
                - term [ref=f3e148]: 路线
                - definition [ref=f3e149]: 我的下一步
              - generic [ref=f3e150]:
                - term [ref=f3e151]: 本次建议
                - definition [ref=f3e152]: 当前这一步，非整条路线剩余量
              - generic [ref=f3e153]:
                - term [ref=f3e154]: 预计投入
                - definition [ref=f3e155]: 当前点约 420 分钟
              - generic [ref=f3e156]:
                - term [ref=f3e157]: 暂缓影响
                - definition [ref=f3e158]: 暂缓后路线会明确暂停，不会自动跨入其他框架。
            - generic [ref=f3e159]:
              - button "学习下一个 →" [ref=f3e160] [cursor=pointer]
              - button "暂缓此知识点" [ref=f3e161] [cursor=pointer]
  - button "打开 Atlas AI 助手" [ref=f3e162] [cursor=pointer]:
    - generic [aria-hidden] [ref=f3e163]: ✦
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
  22 |   await page.goto(href);await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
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
> 54 |   await page.getByRole('button',{name:'检查并开始这一级挑战 →'}).click();
     |                                                        ^ Error: locator.click: Test timeout of 30000ms exceeded.
  55 |   await expect(page.getByRole('dialog')).toContainText('尚未配置 AI 密钥');
  56 |   await page.screenshot({path:join(evidence,'preflight-narrow.png'),animations:'disabled'});
  57 |   // API 创建只保存题目，不触达模型；页面预检保持原有保护。
  58 |   const creation=await page.request.post('/api/v1/assessments',{data:{knowledgePointCode:'REACT-02',type:'FIRST',durationMinutes:30,masteryStage:1,challengeMode:'PRACTICE',challengeProfile:'AUTO'}});
  59 |   expect(creation.ok()).toBe(true);const id=(await creation.json()).data.id;
  60 |   await page.goto(`/assessment/${id}`);await expect(page.getByRole('heading',{name:'REACT-02 掌握挑战',exact:true})).toBeVisible();
  61 |   await page.screenshot({path:join(evidence,'new-challenge-narrow.png'),animations:'disabled'});
  62 |   const require=createRequire(new URL('../../server/package.json',import.meta.url));const Database=require('better-sqlite3');
  63 |   const db=new Database(join(process.env.CAREER_ATLAS_E2E_DATA_DIR!,'career-atlas.db'));
  64 |   try {
  65 |     for(const [activity,id] of [['strict-practice','react02-ui-legacy'],['foundation-structure-draft','react02-ui-draft']]) db.prepare("INSERT INTO learning_practice_attempts (id,knowledge_point_code,activity_id,submission_md,code,execution_output,status,created_at,updated_at) VALUES (?,'REACT-02',?,'历史页面答卷','原代码','原输出','DRAFT','old','old')").run(id,activity);
  66 |     db.prepare("INSERT INTO assessment_sessions (id,knowledge_point_code,assessment_type,status,duration_minutes,created_at,updated_at) VALUES ('38107d0d-8a15-4f08-95ef-19144cdd8f11','REACT-02','FIRST','GRADED',30,'old','old')").run();
  67 |     db.prepare("INSERT INTO assessment_questions (id,session_id,question_type,dimension,question_content,max_score,order_index,created_at) VALUES ('react02-ui-q','38107d0d-8a15-4f08-95ef-19144cdd8f11','ESSAY','practice',?,20,0,'old')").run(JSON.stringify({question:'旧订单题目原文',sourceBasis:['旧依据']}));
  68 |   }finally{db.close();}
  69 |   await page.goto('/knowledge/REACT-02');await page.getByRole('button',{name:'在系统中开始并完成 →'}).click();
  70 |   for(const version of ['framework-foundation-legacy','framework-foundation-draft']) {
  71 |     await page.getByText(`历史练习 · ${version} · 只读证据`,{exact:true}).click();
  72 |     await expect(page.getByText('历史页面答卷',{exact:true}).last()).toBeVisible();
  73 |   }
  74 |   await page.screenshot({path:join(evidence,'history-practice-narrow.png'),animations:'disabled'});
  75 |   await page.goto('/assessment/38107d0d-8a15-4f08-95ef-19144cdd8f11');
  76 |   await expect(page.getByText(/历史依据限制：此挑战/)).toBeVisible();await expect(page.getByText('旧订单题目原文',{exact:true})).toBeVisible();
  77 |   await page.screenshot({path:join(evidence,'history-challenge-narrow.png'),animations:'disabled'});
  78 |   await writeFile(join(evidence,'pages.json'),JSON.stringify({time:new Date().toISOString(),browser:browser.version(),viewports:[{width:1440,height:1000},{width:390,height:844}],baseURL:'http://127.0.0.1:42731',paths:['/knowledge/REACT-01','/knowledge/REACT-02',href,`/assessment/${id}`,'/assessment/38107d0d-8a15-4f08-95ef-19144cdd8f11'],before,after,readingBefore:initial,checks:['承接链接','小节不增加进度','目录键盘焦点','代码复制和横滚','无页面溢出','链接跳转','独立草稿保存','学习状态不变','真实无配置预检','API无模型创建','历史两版草稿与旧挑战']},null,2));
  79 | });
  80 | 
```