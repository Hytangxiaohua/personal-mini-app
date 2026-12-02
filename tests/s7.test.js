// S7 第二批功能测试（A-13, A-14）+ 无回归检查
const T = require('./runner');
const mock = require('./mock-wx');
function loadPage(file) {
  let def = null; global.Page = (d) => { def = d; };
  delete require.cache[require.resolve(file)]; require(file); return def;
}
function makePage(def) {
  const p = Object.assign({}, def);
  p.data = JSON.parse(JSON.stringify(def.data));
  p.setData = function (patch) { Object.assign(this.data, patch); };
  return p;
}
function freshStorage() {
  delete require.cache[require.resolve('../miniprogram/utils/storage')];
  return require('../miniprogram/utils/storage');
}

T.describe('S7 工作模块（A-14）', () => {
  let s = freshStorage();
  T.it('待办新增、优先级、勾选完成', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const p = makePage(loadPage('../miniprogram/pages/work/todo-edit.js'));
    p.onLoad({}); p.data.content = '写PRD'; p.data.priority = 'P0'; p.onSave();
    const t = s.getList(s.KEYS.WORK_TODOS)[0];
    T.eq(t.content, '写PRD'); T.eq(t.priority, 'P0');
    const home = makePage(loadPage('../miniprogram/pages/work/index.js'));
    home.onShow(); home.toggleTodo({ currentTarget: { dataset: { id: t.id } } });
    T.eq(s.getList(s.KEYS.WORK_TODOS)[0].done, true);
  });
  T.it('项目推进字段完整', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const p = makePage(loadPage('../miniprogram/pages/work/project-edit.js'));
    p.onLoad({}); p.data.name = '电鸿项目'; p.data.stage = '设计'; p.data.milestone = 'PRD'; p.data.status = '进行中'; p.onSave();
    const proj = s.getList(s.KEYS.WORK_PROJECTS)[0];
    T.eq(proj.name, '电鸿项目'); T.eq(proj.milestone, 'PRD');
  });
  T.it('工作日志保存', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const p = makePage(loadPage('../miniprogram/pages/work/log-edit.js'));
    p.onLoad({}); p.data.content = '完成原型'; p.onSave();
    T.eq(s.getList(s.KEYS.WORK_LOGS)[0].content, '完成原型');
  });
});

T.describe('S7 生活模块（A-13）', () => {
  let s = freshStorage();
  T.it('6 宫格含 L01~L06 且 L06 单独跳深度链接', () => {
    const def = loadPage('../miniprogram/pages/life/index.js');
    T.eq(def.data.items.length, 6);
    T.deepEq(def.data.items.map(i => i.type), ['L01','L02','L03','L04','L05','L06']);
    mock.navCalls = [];
    const p = makePage(def);
    p.goItem({ currentTarget: { dataset: { type: 'L06' } } });
    T.ok(mock.navCalls[0].url.indexOf('deep-link') >= 0);
    mock.navCalls = [];
    p.goItem({ currentTarget: { dataset: { type: 'L02' } } });
    T.ok(mock.navCalls[0].url.indexOf('record-list?type=L02') >= 0);
  });
  T.it('通用记录列表按 type 隔离', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    s.saveItem(s.KEYS.LIFE_RECORDS, { id: 'a', type: 'L02', content: '记事', date: '2026-12-01' });
    s.saveItem(s.KEYS.LIFE_RECORDS, { id: 'b', type: 'L05', content: '微笑', date: '2026-12-01' });
    const p = makePage(loadPage('../miniprogram/pages/life/record-list.js'));
    p.onLoad({ type: 'L05' }); p.onShow();
    T.eq(p.data.list.length, 1);
    T.eq(p.data.list[0].content, '微笑');
  });
  T.it('L05 微笑拍照仅文字、预留图片字段', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const p = makePage(loadPage('../miniprogram/pages/life/record-list.js'));
    p.onLoad({ type: 'L05' }); p.data.content = '今天笑了'; p.onSave();
    const recs = s.getList(s.KEYS.LIFE_RECORDS).filter(x => x.type === 'L05');
    T.eq(recs.length, 1);
    T.eq(recs[0].imagePath, '');
  });
  T.it('深度链接事件与档案双区独立存储', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const p = makePage(loadPage('../miniprogram/pages/life/deep-link.js'));
    p.onLoad(); p.data.person = '张三'; p.data.eventDate = '2026-12-01'; p.data.talk = '聊工作'; p.saveEvent();
    p.data.pName = '张三'; p.data.relation = '朋友'; p.saveProfile();
    const dl = s.getDeepLinks();
    T.eq(dl.events.length, 1); T.eq(dl.profiles.length, 1);
    T.eq(dl.events[0].person, '张三'); T.eq(dl.profiles[0].relation, '朋友');
  });
});

T.describe('S7 日记与打分', () => {
  let s = freshStorage();
  T.it('觉察日记写入并 O-04 已写', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const p = makePage(loadPage('../miniprogram/pages/health/diary-edit.js'));
    p.onLoad({ date: '2026-12-01' }); p.data.content = '觉察'; p.onSave();
    const ov = makePage(loadPage('../miniprogram/pages/overview/index.js'));
    ov.data.today = '2026-12-01'; ov.refresh();
    T.eq(ov.data.selfDiaryWritten, true);
  });
  T.it('财富日记写入并 O-04 已写', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const p = makePage(loadPage('../miniprogram/pages/wealth/diary-edit.js'));
    p.onLoad({ date: '2026-12-01' }); p.data.content = '财富觉察'; p.onSave();
    const ov = makePage(loadPage('../miniprogram/pages/overview/index.js'));
    ov.data.today = '2026-12-01'; ov.refresh();
    T.eq(ov.data.wealthDiaryWritten, true);
  });
  T.it('身体打分 1-10 校验并 O-02 最近分值', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const p = makePage(loadPage('../miniprogram/pages/health/body-score.js'));
    p.onLoad({ date: '2026-12-01' }); p.data.score = 9; p.onSave();
    p.data.score = 11; T.throws(() => p.onSave());
    const ov = makePage(loadPage('../miniprogram/pages/overview/index.js'));
    ov.data.today = '2026-12-01'; ov.refresh();
    T.eq(ov.data.latestScore, 9);
  });
});

T.describe('S7 无回归检查', () => {
  T.it('第一批 13 个 Storage Key 仍完整', () => {
    const s = freshStorage(); mock.reset(); s.initAll();
    T.eq(mock.getStorageInfoSync().keys.length, 13);
  });
  T.it('健康打卡判定未受影响', () => {
    const c = require('../miniprogram/utils/calc');
    T.eq(c.isHComplete({ early:true, sleep:false }, 'H01'), false);
    T.eq(c.isHComplete({ run:true }, 'H02'), true);
  });
  T.it('副业不双计未受影响', () => {
    const c = require('../miniprogram/utils/calc');
    T.eq(c.getMonthSideIncomeCents([{date:'2026-12-01',type:'income',category:'副业收入',amountCents:300}], '2026-12'), 300);
  });
});
