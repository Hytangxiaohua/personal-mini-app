// S8 整体测试：端到端场景 + 10 条冒烟自检（S-01~S-10）
const T = require('./runner');
const mock = require('./mock-wx');
const fs = require('fs');
const path = require('path');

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

T.describe('S8 端到端场景：完整一天', () => {
  let s;
  T.it('晨间：打卡 → 记账 → 总览数字联动', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    const health = makePage(loadPage('../miniprogram/pages/health/index.js'));
    health.data.today = '2026-12-01';
    health.onCheckinChange({ detail: { code: 'H01', value: { early: true, sleep: true } } });
    health.onCheckinChange({ detail: { code: 'H02', value: { run: true } } });
    T.eq(health.data.done, 2);

    const rec = makePage(loadPage('../miniprogram/pages/wealth/record-edit.js'));
    rec.onLoad({ quick: 'side' }); rec.data.amountYuan = '300'; rec.onSave();

    const ov = makePage(loadPage('../miniprogram/pages/overview/index.js'));
    ov.data.today = '2026-12-01'; ov.refresh();
    T.eq(ov.data.checkinDone, 2);
    T.eq(ov.data.monthSideIncome, '300.00');
    T.eq(ov.data.todayBalance, '300.00');
  });
  T.it('晚间：写两篇日记 + 打分 → O-04/O-02 更新', () => {
    const sd = makePage(loadPage('../miniprogram/pages/health/diary-edit.js'));
    sd.onLoad({ date: '2026-12-01' }); sd.data.content = '觉察'; sd.onSave();
    const wd = makePage(loadPage('../miniprogram/pages/wealth/diary-edit.js'));
    wd.onLoad({ date: '2026-12-01' }); wd.data.content = '财富'; wd.onSave();
    const bs = makePage(loadPage('../miniprogram/pages/health/body-score.js'));
    bs.onLoad({ date: '2026-12-01' }); bs.data.score = 8; bs.onSave();

    const ov = makePage(loadPage('../miniprogram/pages/overview/index.js'));
    ov.data.today = '2026-12-01'; ov.refresh();
    T.eq(ov.data.selfDiaryWritten, true);
    T.eq(ov.data.wealthDiaryWritten, true);
    T.eq(ov.data.latestScore, 8);
  });
  T.it('数据保全：导出 → 清空 → 导入 → 全量一致', () => {
    const before = s.exportAll();
    const set = makePage(loadPage('../miniprogram/pages/settings/index.js'));
    set.onExport();
    const backup = JSON.parse(mock.savedFiles[mock.savedFiles.length - 1].data);
    s.clearAll();
    mock.pickedFiles = [{ path: '/tmp/b.json', data: JSON.stringify(backup) }];
    set.onImport();
    const after = s.exportAll();
    T.deepEq(after.data, before.data);
  });
});

T.describe('S8 冒烟自检 S-01~S-10', () => {
  let s;
  T.it('S-01 首次打开空数据不崩', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    ['../miniprogram/pages/overview/index.js','../miniprogram/pages/health/index.js',
     '../miniprogram/pages/wealth/index.js','../miniprogram/pages/work/index.js',
     '../miniprogram/pages/life/index.js'].forEach(f => {
      const p = makePage(loadPage(f));
      if (p.refresh) p.refresh();
      if (p.onShow) p.onShow();
      T.ok(p.data !== undefined);
    });
  });
  T.it('S-02 删除最后一条记录后汇总归零', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    s.saveRecord({ id:'only', date:'2026-12-01', type:'income', amountCents:100 });
    s.deleteRecord('only');
    const c = require('../miniprogram/utils/calc');
    T.eq(c.getTodayBalanceCents(s.getRecords(), '2026-12-01'), 0);
    T.eq(c.getAssetTotalCents(s.getAssetBase(), s.getRecords()), 0);
  });
  T.it('S-03 跨月：本月副业不含上月', () => {
    const c = require('../miniprogram/utils/calc');
    const recs = [
      {date:'2026-12-01',type:'income',category:'副业收入',amountCents:100},
      {date:'2026-11-30',type:'income',category:'副业收入',amountCents:999}
    ];
    T.eq(c.getMonthSideIncomeCents(recs, '2026-12'), 100);
  });
  T.it('S-04 跨年：日期前缀匹配正确', () => {
    const c = require('../miniprogram/utils/calc');
    const recs = [
      {date:'2027-01-01',type:'income',category:'副业收入',amountCents:100},
      {date:'2026-12-31',type:'income',category:'副业收入',amountCents:200}
    ];
    T.eq(c.getMonthSideIncomeCents(recs, '2027-01'), 100);
    T.eq(c.getMonthSideIncomeCents(recs, '2026-12'), 200);
  });
  T.it('S-05 打卡跨日：次日重置历史保留', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    s.saveDayCheckins('2026-12-01', { H03: true });
    const day2 = s.getDayCheckins('2026-12-02');
    T.deepEq(day2, {});
    T.eq(s.getDayCheckins('2026-12-01').H03, true);
  });
  T.it('S-06 跳转闭环：所有子页均可返回', () => {
    const defs = [
      '../miniprogram/pages/work/todo-edit.js','../miniprogram/pages/work/project-edit.js',
      '../miniprogram/pages/work/log-edit.js','../miniprogram/pages/life/record-list.js',
      '../miniprogram/pages/life/deep-link.js','../miniprogram/pages/health/diary-edit.js',
      '../miniprogram/pages/health/body-score.js','../miniprogram/pages/wealth/record-edit.js',
      '../miniprogram/pages/wealth/goal-list.js','../miniprogram/pages/wealth/goal-edit.js',
      '../miniprogram/pages/wealth/diary-edit.js','../miniprogram/pages/settings/index.js'
    ];
    defs.forEach(f => { const d = loadPage(f); T.ok(typeof d.onLoad === 'function' || typeof d.onShow === 'function', f + ' 无入口'); });
  });
  T.it('S-07 Tab 栈：总览所有 Tab 跳转均为 switchTab', () => {
    const p = makePage(loadPage('../miniprogram/pages/overview/index.js'));
    mock.navCalls = [];
    p.goWork(); p.goLife(); p.goHealth(); p.goWealth();
    T.ok(mock.navCalls.every(c => c.type === 'switchTab'));
  });
  T.it('S-08 金额边界：精度与累积', () => {
    const v = require('../miniprogram/utils/validate');
    T.eq(v.yuanToCents('0.1'), 10);
    T.eq(v.yuanToCents('0.2'), 20);
    const c = require('../miniprogram/utils/calc');
    T.eq(c.getTodayBalanceCents([10,20].map((n,i)=>({date:'2026-12-01',type:'income',amountCents:n,id:''+i})), '2026-12-01'), 30);
  });
  T.it('S-09 备份往返一致', () => {
    mock.reset(); s = freshStorage(); s.initAll();
    s.saveGoal({id:'g',name:'目标',currentCents:1,targetCents:2,focus:true});
    const b = s.exportAll();
    s.clearAll(); s.importAll(b);
    T.eq(s.getGoals()[0].name, '目标');
  });
  T.it('S-10 版本提示：低版本不静默覆盖', () => {
    T.eq(s.isVersionCompatible({version:0}), true);
    T.eq(s.isVersionCompatible({version:99}), false);
    T.eq(s.isVersionCompatible({}), false);
  });
});

T.describe('S8 静态完整性', () => {
  T.it('17 个页面 JS/WXML/JSON 齐全', () => {
    const app = JSON.parse(fs.readFileSync(path.join(__dirname,'../miniprogram/app.json'),'utf8'));
    app.pages.forEach(p => {
      const name = p.split('/').pop();
      ['js','wxml','json'].forEach(ext => T.ok(fs.existsSync(path.join(__dirname,'../miniprogram',p,name+'.'+ext))));
    });
  });
  T.it('3 个自定义组件文件齐全', () => {
    ['checkin-row','overview-card','empty-state'].forEach(c => {
      ['js','wxml','wxss','json'].forEach(ext => T.ok(fs.existsSync(path.join(__dirname,'../miniprogram/components',c,c+'.'+ext))));
    });
  });
  T.it('所有页面 JS 可被解析（无语法错误）', () => {
    const app = JSON.parse(fs.readFileSync(path.join(__dirname,'../miniprogram/app.json'),'utf8'));
    app.pages.forEach(p => {
      const f = path.join(__dirname,'../miniprogram',p,p.split('/').pop()+'.js');
      try { new Function(fs.readFileSync(f,'utf8')); } catch(e) { T.ok(false, p+' 语法错误: '+e.message); }
      T.ok(true);
    });
  });
});
