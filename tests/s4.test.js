// S4 总览页与分发测试（A-01, A-10~A-12, A-17）
const T = require('./runner');
const mock = require('./mock-wx');

function loadPage(file) {
  let def = null;
  global.Page = (d) => { def = d; };
  delete require.cache[require.resolve(file)];
  require(file);
  return def;
}
function makePage(def) {
  const p = Object.assign({}, def);
  p.data = JSON.parse(JSON.stringify(def.data));
  p.setData = function (patch) { Object.assign(this.data, patch); };
  return p;
}

const storage = require('../miniprogram/utils/storage');
const file = '../miniprogram/pages/overview/index.js';

T.describe('S4 总览跨模块取数', () => {
  T.it('O-01 待办数/完成数/进度正确', () => {
    mock.reset(); storage.initAll();
    storage.saveItem(storage.KEYS.WORK_TODOS, { id: 't1', done: true });
    storage.saveItem(storage.KEYS.WORK_TODOS, { id: 't2', done: false });
    const p = makePage(loadPage(file));
    p.refresh();
    T.eq(p.data.todoTotal, 2);
    T.eq(p.data.todoDone, 1);
    T.eq(p.data.todoProgress, 50);
  });

  T.it('O-01 健康打卡数来自 H01~H07', () => {
    mock.reset(); storage.initAll();
    storage.saveDayCheckins('2026-12-01', { H01: { early: true, sleep: true }, H08: true });
    const p = makePage(loadPage(file));
    p.data.today = '2026-12-01';
    p.refresh();
    T.eq(p.data.checkinDone, 1); // H08 不计
  });

  T.it('O-01 焦点目标进度与逾期标红', () => {
    mock.reset(); storage.initAll();
    storage.saveGoal({ id: 'g1', name: '攒钱', currentCents: 5000, targetCents: 10000, nextFollowUp: '2026-11-30', focus: true });
    const p = makePage(loadPage(file));
    p.data.today = '2026-12-01';
    p.refresh();
    T.eq(p.data.focusGoal.name, '攒钱');
    T.eq(p.data.focusGoal.percent, 50);
    T.eq(p.data.focusOverdue, true);
  });

  T.it('O-01 无焦点目标时 focusGoal 为 null', () => {
    mock.reset(); storage.initAll();
    const p = makePage(loadPage(file));
    p.refresh();
    T.eq(p.data.focusGoal, null);
  });

  T.it('O-02 健康速览取最近打分与作息/运动状态', () => {
    mock.reset(); storage.initAll();
    storage.saveBodyScore('2026-12-01', 9);
    storage.saveDayCheckins('2026-12-01', { H01: { early: true, sleep: true }, H02: { run: true } });
    const p = makePage(loadPage(file));
    p.data.today = '2026-12-01';
    p.refresh();
    T.eq(p.data.latestScore, 9);
    T.eq(p.data.todayRoutineDone, true);
    T.eq(p.data.todayExerciseDone, true);
  });

  T.it('O-03 创富速览三数与源模块一致', () => {
    mock.reset(); storage.initAll();
    storage.saveAssetBase({ amountCents: 1000000, updatedAt: '' });
    storage.saveRecord({ id: '1', date: '2026-12-01', type: 'income', category: '副业收入', amountCents: 30000 });
    const p = makePage(loadPage(file));
    p.data.today = '2026-12-01';
    p.data.month = '2026-12';
    p.refresh();
    T.eq(p.data.monthSideIncome, '300.00');
    T.eq(p.data.assetTotal, '10300.00');
    T.eq(p.data.todayBalance, '300.00');
  });

  T.it('O-04 日记入口状态', () => {
    mock.reset(); storage.initAll();
    storage.saveDiary(storage.KEYS.HEALTH_DIARIES, '2026-12-01', '觉察内容');
    const p = makePage(loadPage(file));
    p.data.today = '2026-12-01';
    p.refresh();
    T.eq(p.data.selfDiaryWritten, true);
    T.eq(p.data.wealthDiaryWritten, false);
  });
});

T.describe('S4 跳转规则', () => {
  const p = makePage(loadPage(file));
  T.it('O-01 待办/打卡 → switchTab 工作/健康', () => {
    mock.navCalls = [];
    p.goWork(); p.goHealth();
    T.eq(mock.navCalls[0].type, 'switchTab');
    T.eq(mock.navCalls[0].url, '/pages/work/index');
    T.eq(mock.navCalls[1].url, '/pages/health/index');
  });
  T.it('O-02 健康速览 → switchTab 健康', () => {
    mock.navCalls = [];
    p.goHealth();
    T.eq(mock.navCalls[0].type, 'switchTab');
  });
  T.it('O-03 创富速览 → switchTab 创富', () => {
    mock.navCalls = [];
    p.goWealth();
    T.eq(mock.navCalls[0].url, '/pages/wealth/index');
  });
  T.it('焦点目标 → navigateTo 目标详情', () => {
    mock.navCalls = [];
    p.data.focusGoal = { id: 'g1' };
    p.goFocusGoal();
    T.eq(mock.navCalls[0].type, 'navigateTo');
    T.ok(mock.navCalls[0].url.indexOf('goal-edit?id=g1') >= 0);
  });
  T.it('O-04 两篇日记分流到不同页', () => {
    mock.navCalls = [];
    p.goSelfDiary(); p.goWealthDiary();
    T.ok(mock.navCalls[0].url.indexOf('health/diary-edit') >= 0);
    T.ok(mock.navCalls[1].url.indexOf('wealth/diary-edit') >= 0);
  });
  T.it('O-05 生活入口 → switchTab 生活', () => {
    mock.navCalls = [];
    p.goLife();
    T.eq(mock.navCalls[0].url, '/pages/life/index');
  });
  T.it('设置入口 → navigateTo 备份设置', () => {
    mock.navCalls = [];
    p.goSettings();
    T.eq(mock.navCalls[0].type, 'navigateTo');
    T.eq(mock.navCalls[0].url, '/pages/settings/index');
  });
  T.it('Tab 切换不叠加栈（全部 switchTab）', () => {
    mock.navCalls = [];
    p.goWork(); p.goLife(); p.goHealth(); p.goWealth();
    T.eq(mock.navCalls.filter(c => c.type === 'switchTab').length, 4);
    T.eq(mock.navCalls.filter(c => c.type === 'navigateTo').length, 0);
  });
});
