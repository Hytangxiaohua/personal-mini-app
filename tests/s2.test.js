// S2 健康打卡页测试（A-02~A-07, A-19）
const T = require('./runner');
const mock = require('./mock-wx');

// 捕获 Page 定义，让页面 JS 可在 Node 下实例化测试
function loadPage(file) {
  let def = null;
  global.Page = (d) => { def = d; };
  delete require.cache[require.resolve(file)];
  require(file);
  return def;
}

function makePage(def) {
  const page = Object.assign({}, def);
  page.data = JSON.parse(JSON.stringify(def.data));
  page.setData = function (patch) { Object.assign(this.data, patch); };
  return page;
}

T.describe('S2 健康主页逻辑', () => {
  const storage = require('../miniprogram/utils/storage');
  const file = '../miniprogram/pages/health/index.js';

  T.it('7 项打卡定义完整且顺序正确', () => {
    const def = loadPage(file);
    const codes = def.data.items.map(x => x.code);
    T.deepEq(codes, ['H01', 'H02', 'H03', 'H04', 'H05', 'H06', 'H07']);
  });

  T.it('onShow 从存储读取当日打卡并计算完成数', () => {
    mock.reset(); storage.initAll();
    storage.saveDayCheckins('2026-12-01', { H03: true, H02: { run: true } });
    const page = makePage(loadPage(file));
    // 固定 today 为测试数据日期
    page.data.today = '2026-12-01';
    page.onShow();
    T.eq(page.data.done, 2);
    T.eq(page.data.total, 7);
    T.eq(page.data.progress, 29);
  });

  T.it('onCheckinChange 保存打卡并刷新完成数', () => {
    mock.reset(); storage.initAll();
    const page = makePage(loadPage(file));
    page.data.today = '2026-12-01';
    page.onCheckinChange({ detail: { code: 'H01', value: { early: true, sleep: true } } });
    T.eq(page.data.done, 1);
    T.deepEq(storage.getDayCheckins('2026-12-01').H01, { early: true, sleep: true });
  });

  T.it('改动不影响其他日期（跨日隔离）', () => {
    storage.saveDayCheckins('2026-11-30', { H03: true });
    const page = makePage(loadPage(file));
    page.data.today = '2026-12-01';
    page.onCheckinChange({ detail: { code: 'H03', value: true } });
    T.eq(storage.getDayCheckins('2026-11-30').H03, true, '历史日期被改动');
  });

  T.it('取消打卡后完成数下降', () => {
    const page = makePage(loadPage(file));
    page.data.today = '2026-12-01';
    page.onCheckinChange({ detail: { code: 'H03', value: false } });
    T.eq(page.data.done, 0);
  });
});

T.describe('S2 打卡组件联动逻辑', () => {
  let componentDef = null;
  global.Component = (d) => { componentDef = d; };
  delete require.cache[require.resolve('../miniprogram/components/checkin-row/checkin-row.js')];
  require('../miniprogram/components/checkin-row/checkin-row.js');

  function makeComp(props) {
    const c = Object.assign({}, componentDef, componentDef.methods || {});
    c.data = Object.assign({}, componentDef.data, props);
    c.setData = function (patch) { Object.assign(this.data, patch); };
    c.events = [];
    c.triggerEvent = function (name, detail) { this.events.push({ name, detail }); };
    return c;
  }

  T.it('H02 子项满足后主项应勾选', () => {
    const c = makeComp({ code: 'H02', value: { sun: false, run: true, eight: false }, subs: [{ key: 'sun' }, { key: 'run' }, { key: 'eight' }] });
    c.syncFromValue(c.data.value, c.data.subs);
    T.eq(c.data.mainChecked, true);
    T.eq(c.data.subState.run, true);
  });

  T.it('H06 只勾饮水时主项不勾选', () => {
    const c = makeComp({ code: 'H06', value: { water: true, meals: false }, subs: [{ key: 'water' }, { key: 'meals' }] });
    c.syncFromValue(c.data.value, c.data.subs);
    T.eq(c.data.mainChecked, false);
  });

  T.it('点主项勾全 → 触发 change 事件带全勾子项', () => {
    const c = makeComp({ code: 'H02', value: false, subs: [{ key: 'sun' }, { key: 'run' }, { key: 'eight' }] });
    c.onMainChange({ detail: { value: true } });
    T.eq(c.events.length, 1);
    T.deepEq(c.events[0].detail.value, { sun: true, run: true, eight: true });
  });

  T.it('点子项 → 触发 change 事件带更新后的子项', () => {
    const c = makeComp({ code: 'H02', value: { sun: false, run: false, eight: false }, subs: [{ key: 'sun' }, { key: 'run' }, { key: 'eight' }] });
    c.onSubChange({ currentTarget: { dataset: { key: 'run' } }, detail: { value: true } });
    T.deepEq(c.events[0].detail.value, { sun: false, run: true, eight: false });
  });
});
