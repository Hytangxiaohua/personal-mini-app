// S3 创富记账与资产测试（A-08~A-10, A-20~A-22）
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

T.describe('S3 记账编辑页', () => {
  const storage = require('../miniprogram/utils/storage');
  const file = '../miniprogram/pages/wealth/record-edit.js';

  T.it('副业快捷入口预填分类=副业收入、类型=income', () => {
    mock.reset(); storage.initAll();
    const p = makePage(loadPage(file));
    p.onLoad({ quick: 'side' });
    T.eq(p.data.category, '副业收入');
    T.eq(p.data.type, 'income');
    T.eq(p.data.isQuickSide, true);
  });

  T.it('保存副业收入写入 F-02 流水且金额以分存储', () => {
    const p = makePage(loadPage(file));
    p.onLoad({ quick: 'side' });
    p.data.amountYuan = '300';
    p.onSave();
    const recs = storage.getRecords();
    T.eq(recs.length, 1);
    T.eq(recs[0].category, '副业收入');
    T.eq(recs[0].amountCents, 30000);
    T.eq(recs[0].type, 'income');
  });

  T.it('保存支出金额转分正确', () => {
    mock.reset(); storage.initAll();
    const p = makePage(loadPage(file));
    p.onLoad({});
    p.data.type = 'expense'; p.data.category = '餐饮'; p.data.amountYuan = '12.34';
    p.onSave();
    T.eq(storage.getRecords()[0].amountCents, 1234);
  });

  T.it('编辑已有记录不新增', () => {
    const rec = storage.getRecords()[0];
    const p = makePage(loadPage(file));
    p.onLoad({ id: rec.id });
    p.data.amountYuan = '20';
    p.onSave();
    T.eq(storage.getRecords().length, 1);
    T.eq(storage.getRecords()[0].amountCents, 2000);
  });

  T.it('金额为空抛错不保存', () => {
    mock.reset(); storage.initAll();
    const p = makePage(loadPage(file));
    p.onLoad({}); p.data.amountYuan = '';
    T.throws(() => p.onSave());
    T.eq(storage.getRecords().length, 0);
  });
});

T.describe('S3 创富主页三数', () => {
  const storage = require('../miniprogram/utils/storage');
  const file = '../miniprogram/pages/wealth/index.js';

  T.it('三数展示与计算口径一致', () => {
    mock.reset(); storage.initAll();
    storage.saveAssetBase({ amountCents: 1000000, updatedAt: '2026-11-01' });
    storage.saveRecord({ id: '1', date: '2026-12-01', type: 'income', category: '副业收入', amountCents: 30000 });
    storage.saveRecord({ id: '2', date: '2026-12-01', type: 'expense', category: '餐饮', amountCents: 1000 });
    const p = makePage(loadPage(file));
    p.refresh();
    T.eq(p.data.todayBalance, '290.00');
    T.eq(p.data.assetTotal, '10290.00');
    T.eq(p.data.monthSideIncome, '300.00');
  });

  T.it('保存资产基准留痕 updatedAt', () => {
    const p = makePage(loadPage(file));
    p.data.baseYuan = '20000';
    p.saveBase();
    T.eq(storage.getAssetBase().amountCents, 2000000);
    T.ok(/^\d{4}-\d{2}-\d{2}$/.test(storage.getAssetBase().updatedAt));
  });
});

T.describe('S3 目标页', () => {
  const storage = require('../miniprogram/utils/storage');
  const listFile = '../miniprogram/pages/wealth/goal-list.js';
  const editFile = '../miniprogram/pages/wealth/goal-edit.js';

  T.it('目标列表映射进度百分比', () => {
    mock.reset(); storage.initAll();
    storage.saveGoal({ id: 'g1', name: '攒钱', currentCents: 5000, targetCents: 10000, nextFollowUp: '' });
    const p = makePage(loadPage(listFile));
    p.refresh();
    T.eq(p.data.goals[0].percent, 50);
    T.eq(p.data.goals[0].currentYuan, '50.00');
  });

  T.it('设为焦点时其他目标取消焦点', () => {
    storage.saveGoal({ id: 'g2', name: '副业', currentCents: 0, targetCents: 10000, focus: false });
    const p = makePage(loadPage(listFile));
    p.setFocus({ currentTarget: { dataset: { id: 'g2' } } });
    const goals = storage.getGoals();
    T.eq(goals.filter(g => g.focus).length, 1);
    T.eq(goals.find(g => g.focus).id, 'g2');
  });

  T.it('目标编辑保存金额转分', () => {
    mock.reset(); storage.initAll();
    const p = makePage(loadPage(editFile));
    p.onLoad({});
    p.data.name = '资产里程碑'; p.data.currentYuan = '12.34'; p.data.targetYuan = '100';
    p.onSave();
    const g = storage.getGoals()[0];
    T.eq(g.currentCents, 1234);
    T.eq(g.targetCents, 10000);
  });
});
