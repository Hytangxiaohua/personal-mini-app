// S6 第一批验收：A-01~A-12, A-15~A-27（PRD §7.5 第一批条件）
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
function freshStorage() {
  delete require.cache[require.resolve('../miniprogram/utils/storage')];
  return require('../miniprogram/utils/storage');
}

T.describe('S6 第一批功能完整性 A-01~A-12', () => {
  let s = freshStorage();
  T.it('A-01 Tab 导航 5 入口', () => {
    const fs = require('fs'), path = require('path');
    const app = JSON.parse(fs.readFileSync(path.join(__dirname, '../miniprogram/app.json'), 'utf8'));
    T.eq(app.tabBar.list.length, 5);
  });
  T.it('A-02 健康打卡勾选完成数+1', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const p = makePage(loadPage('../miniprogram/pages/health/index.js'));
    p.data.today = '2026-12-01'; p.onShow();
    const before = p.data.done;
    p.onCheckinChange({ detail: { code: 'H03', value: true } });
    T.eq(p.data.done, before + 1);
  });
  T.it('A-03 H01 两项均记录才完成', () => {
    const c = require('../miniprogram/utils/calc');
    T.eq(c.isHComplete({ early: true, sleep: false }, 'H01'), false);
    T.eq(c.isHComplete({ early: true, sleep: true }, 'H01'), true);
  });
  T.it('A-04 H02 至少一项', () => {
    const c = require('../miniprogram/utils/calc');
    T.eq(c.isHComplete({ run: true }, 'H02'), true);
    T.eq(c.isHComplete({}, 'H02'), false);
  });
  T.it('A-05 H06 两项均完成', () => {
    const c = require('../miniprogram/utils/calc');
    T.eq(c.isHComplete({ water: true }, 'H06'), false);
    T.eq(c.isHComplete({ water: true, meals: true }, 'H06'), true);
  });
  T.it('A-06 主子项联动（直接勾主项→子项全勾）', () => {
    global.Component = (d) => { global.__comp = d; };
    delete require.cache[require.resolve('../miniprogram/components/checkin-row/checkin-row.js')];
    require('../miniprogram/components/checkin-row/checkin-row.js');
    const c = Object.assign({}, global.__comp, global.__comp.methods);
    c.data = Object.assign({}, global.__comp.data, { code: 'H02', subs: [{key:'sun'},{key:'run'},{key:'eight'}] });
    c.events = []; c.triggerEvent = (n, d) => c.events.push(d);
    c.onMainChange({ detail: { value: true } });
    T.deepEq(c.events[0].value, { sun: true, run: true, eight: true });
  });
  T.it('A-07 完成 5 项显示 5/7', () => {
    const c = require('../miniprogram/utils/calc');
    const checkins = { '2026-12-01': { H01:{early:true,sleep:true}, H02:{run:true}, H03:true, H04:true, H05:true } };
    T.deepEq(c.getCheckinCount(checkins, '2026-12-01'), { done: 5, total: 7 });
  });
  T.it('A-08 副业快捷录入写入 F-02', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const p = makePage(loadPage('../miniprogram/pages/wealth/record-edit.js'));
    p.onLoad({ quick: 'side' }); p.data.amountYuan = '300'; p.onSave();
    T.eq(s.getRecords()[0].category, '副业收入');
  });
  T.it('A-09 金额以分存储', () => {
    const v = require('../miniprogram/utils/validate');
    T.eq(v.yuanToCents('12.34'), 1234);
  });
  T.it('A-10 焦点目标进度与逾期标红', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    s.saveGoal({ id:'g1', name:'攒钱', currentCents:5000, targetCents:10000, nextFollowUp:'2026-11-30', focus:true });
    const p = makePage(loadPage('../miniprogram/pages/overview/index.js'));
    p.data.today = '2026-12-01'; p.refresh();
    T.eq(p.data.focusGoal.percent, 50);
    T.eq(p.data.focusOverdue, true);
  });
  T.it('A-11 日记入口已写/待补记', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    s.saveDiary(s.KEYS.HEALTH_DIARIES, '2026-12-01', '内容');
    const p = makePage(loadPage('../miniprogram/pages/overview/index.js'));
    p.data.today = '2026-12-01'; p.refresh();
    T.eq(p.data.selfDiaryWritten, true);
    T.eq(p.data.wealthDiaryWritten, false);
  });
  T.it('A-12 总览分发跳转', () => {
    mock.navCalls = [];
    const p = makePage(loadPage('../miniprogram/pages/overview/index.js'));
    p.goWork(); p.goHealth(); p.goWealth(); p.goLife();
    T.eq(mock.navCalls.filter(c => c.type === 'switchTab').length, 4);
  });
});

T.describe('S6 第一批数据持久化 A-15~A-18', () => {
  let s = freshStorage();
  T.it('A-15 保存后重开不丢', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    s.saveRecord({ id:'r1', date:'2026-12-01', type:'income', amountCents:100 });
    const s2 = freshStorage();
    T.eq(s2.getRecords()[0].id, 'r1');
  });
  T.it('A-16 杀进程（清空模块缓存）后数据仍在', () => {
    const s3 = freshStorage();
    T.eq(s3.getRecords().length, 1);
  });
  T.it('A-17 子页保存后 onShow 刷新', () => {
    const p = makePage(loadPage('../miniprogram/pages/overview/index.js'));
    p.data.todoTotal = 0;
    s.saveItem(s.KEYS.WORK_TODOS, { id:'t1', done:false });
    p.onShow();
    T.eq(p.data.todoTotal, 1);
  });
  T.it('A-18 断网可用（无网络调用）', () => {
    const fs = require('fs'), path = require('path');
    const files = ['utils/storage.js','utils/calc.js','pages/overview/index.js','pages/health/index.js'];
    files.forEach(f => {
      const src = fs.readFileSync(path.join(__dirname, '../miniprogram', f), 'utf8');
      T.ok(!/wx\.request|fetch\(/.test(src), f + ' 含网络调用');
    });
  });
});

T.describe('S6 第一批数据一致性 A-19~A-22（阻断项复测）', () => {
  const c = require('../miniprogram/utils/calc');
  T.it('A-19 打卡口径只统计 H01~H07', () => {
    const checkins = { '2026-12-01': { H01:{early:true,sleep:true}, H08:true, H09:9 } };
    T.deepEq(c.getCheckinCount(checkins, '2026-12-01'), { done:1, total:7 });
  });
  T.it('A-20 资产口径 = 基准+全部流水', () => {
    const recs = [
      {date:'2026-12-01',type:'income',amountCents:30000},
      {date:'2026-11-30',type:'income',amountCents:50000},
      {date:'2026-12-01',type:'expense',amountCents:1000}
    ];
    T.eq(c.getAssetTotalCents({amountCents:1000000}, recs), 1079000);
  });
  T.it('A-21 副业不双计（单一源）', () => {
    const recs = [
      {date:'2026-12-01',type:'income',category:'副业收入',amountCents:30000},
      {date:'2026-12-01',type:'income',category:'工资',amountCents:100000}
    ];
    T.eq(c.getMonthSideIncomeCents(recs, '2026-12'), 30000);
    T.eq(c.getTodayBalanceCents(recs, '2026-12-01'), 130000);
  });
  T.it('A-22 金额精度无浮点误差', () => {
    const recs = [10,20,30].map((n,i)=>({date:'2026-12-01',type:'income',amountCents:n,id:''+i}));
    T.eq(c.getTodayBalanceCents(recs, '2026-12-01'), 60);
  });
});

T.describe('S6 第一批备份 A-23~A-27', () => {
  let s = freshStorage();
  T.it('A-23 导出含 version 与全量', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const p = makePage(loadPage('../miniprogram/pages/settings/index.js'));
    p.onExport();
    const b = JSON.parse(mock.savedFiles[0].data);
    T.eq(b.version, 1);
    T.eq(Object.keys(b.data).length, 13);
  });
  T.it('A-24 导入恢复一致', () => {
    s.saveRecord({ id:'x', date:'2026-12-01', type:'income', amountCents:77 });
    const b = s.exportAll();
    s.clearAll();
    mock.pickedFiles = [{ path:'/tmp/b.json', data: JSON.stringify(b) }];
    const p = makePage(loadPage('../miniprogram/pages/settings/index.js'));
    p.onImport();
    T.eq(s.getRecords()[0].amountCents, 77);
  });
  T.it('A-25 覆盖确认可取消', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    s.saveRecord({ id:'keep', date:'2026-12-01', type:'income', amountCents:1 });
    mock.modalConfirm = false;
    const p = makePage(loadPage('../miniprogram/pages/settings/index.js'));
    p.onClear();
    T.eq(s.getRecords().length, 1);
  });
  T.it('A-26 清空确认', () => {
    mock.modalConfirm = true;
    const p = makePage(loadPage('../miniprogram/pages/settings/index.js'));
    p.onClear();
    T.deepEq(s.getRecords(), []);
  });
  T.it('A-27 版本兼容提示', () => {
    T.eq(s.isVersionCompatible({ version: 0 }), true);
    T.eq(s.isVersionCompatible({ version: 9 }), false);
  });
});
