// S1 数据层与计算层测试
const T = require('./runner');
const mock = require('./mock-wx');

T.describe('S1 校验工具', () => {
  const v = require('../miniprogram/utils/validate');
  T.it('元转分：12.34 → 1234', () => T.eq(v.yuanToCents('12.34'), 1234));
  T.it('元转分无浮点误差：0.1 → 10', () => T.eq(v.yuanToCents('0.1'), 10));
  T.it('分转元：1234 → 12.34', () => T.eq(v.centsToYuan(1234), '12.34'));
  T.it('空金额转 0', () => T.eq(v.yuanToCents(''), 0));
  T.it('非法金额抛错', () => T.throws(() => v.yuanToCents('abc')));
  T.it('身体打分范围校验', () => {
    T.eq(v.validScore(8), 8);
    T.throws(() => v.validScore(0));
    T.throws(() => v.validScore(11));
  });
  T.it('必填校验', () => {
    T.eq(v.required('内容'), '内容');
    T.throws(() => v.required(''));
  });
});

T.describe('S1 日期工具', () => {
  const d = require('../miniprogram/utils/date');
  T.it('today 格式 YYYY-MM-DD', () => T.ok(/^\d{4}-\d{2}-\d{2}$/.test(d.today())));
  T.it('currentMonth 格式 YYYY-MM', () => T.ok(/^\d{4}-\d{2}$/.test(d.currentMonth())));
  T.it('monthOf 取月份前缀', () => T.eq(d.monthOf('2026-12-01'), '2026-12'));
  T.it('isOverdue 判断逾期', () => {
    T.eq(d.isOverdue('2026-11-30', new Date('2026-12-01T12:00:00')), true);
    T.eq(d.isOverdue('2026-12-02', new Date('2026-12-01T12:00:00')), false);
  });
  T.it('addDays 跨月', () => T.eq(d.addDays('2026-11-30', 1), '2026-12-01'));
});

T.describe('S1 打卡判定（PRD RK-05）', () => {
  const c = require('../miniprogram/utils/calc');
  T.it('H01 只勾早起不算完成', () => T.eq(c.isHComplete({ early: true, sleep: false }, 'H01'), false));
  T.it('H01 两项均勾算完成', () => T.eq(c.isHComplete({ early: true, sleep: true }, 'H01'), true));
  T.it('H02 只勾慢跑算完成（至少一项）', () => T.eq(c.isHComplete({ sun: false, run: true, eight: false }, 'H02'), true));
  T.it('H02 三项都不勾不算完成', () => T.eq(c.isHComplete({ sun: false, run: false, eight: false }, 'H02'), false));
  T.it('H06 只勾饮水不算完成', () => T.eq(c.isHComplete({ water: true, meals: false }, 'H06'), false));
  T.it('H06 两项均勾算完成', () => T.eq(c.isHComplete({ water: true, meals: true }, 'H06'), true));
  T.it('H03 单值 true 算完成', () => T.eq(c.isHComplete(true, 'H03'), true));
  T.it('H03 单值 false 不算完成', () => T.eq(c.isHComplete(false, 'H03'), false));
  T.it('未打卡项为 undefined 不算完成', () => T.eq(c.isHComplete(undefined, 'H01'), false));
  T.it('subsFromMain 主项全勾', () => T.deepEq(c.subsFromMain('H02', true), { sun: true, run: true, eight: true }));
  T.it('subsFromMain 主项全取消', () => T.deepEq(c.subsFromMain('H01', false), { early: false, sleep: false }));
  T.it('shouldMainChecked 联动', () => T.eq(c.shouldMainChecked('H06', { water: true, meals: true }), true));
});

T.describe('S1 打卡计数口径（A-19）', () => {
  const c = require('../miniprogram/utils/calc');
  T.it('完成 3 项返回 3/7', () => {
    const checkins = { '2026-12-01': { H01: { early: true, sleep: true }, H02: { run: true }, H03: true } };
    T.deepEq(c.getCheckinCount(checkins, '2026-12-01'), { done: 3, total: 7 });
  });
  T.it('H08/H09 不进入计数', () => {
    const checkins = { '2026-12-01': { H08: true, H09: 9 } };
    T.deepEq(c.getCheckinCount(checkins, '2026-12-01'), { done: 0, total: 7 });
  });
  T.it('空打卡返回 0/7', () => T.deepEq(c.getCheckinCount({}, '2026-12-01'), { done: 0, total: 7 }));
});

T.describe('S1 资金口径（A-20~A-22）', () => {
  const c = require('../miniprogram/utils/calc');
  const records = [
    { id: '1', date: '2026-12-01', type: 'income', category: '副业收入', amountCents: 30000 },
    { id: '2', date: '2026-12-01', type: 'expense', category: '餐饮', amountCents: 1000 },
    { id: '3', date: '2026-11-30', type: 'income', category: '副业收入', amountCents: 50000 }
  ];
  T.it('资产总额 = 基准 + 全部收入 - 全部支出（跨月累计）', () => T.eq(c.getAssetTotalCents({ amountCents: 1000000 }, records), 1079000));
  T.it('今日结余 = 当日收入 - 当日支出', () => T.eq(c.getTodayBalanceCents(records, '2026-12-01'), 29000));
  T.it('本月副业收入只统计当月', () => T.eq(c.getMonthSideIncomeCents(records, '2026-12'), 30000));
  T.it('副业收入不含支出', () => {
    const r = [{ date: '2026-12-01', type: 'expense', category: '副业收入', amountCents: 100 }];
    T.eq(c.getMonthSideIncomeCents(r, '2026-12'), 0);
  });
  T.it('浮点金额累加无误差', () => {
    const r = [10, 20, 30].map((n, i) => ({ id: '' + i, date: '2026-12-01', type: 'income', amountCents: n }));
    T.eq(c.getTodayBalanceCents(r, '2026-12-01'), 60);
  });
  T.it('焦点目标进度百分比', () => {
    T.eq(c.getGoalProgressPercent({ currentCents: 5000, targetCents: 10000 }), 50);
    T.eq(c.getGoalProgressPercent({ currentCents: 12000, targetCents: 10000 }), 100);
  });
  T.it('getFocusGoal 取 focus=true', () => {
    const goals = [{ id: 'a', focus: false }, { id: 'b', focus: true }];
    T.eq(c.getFocusGoal(goals).id, 'b');
  });
  T.it('hasDiary 判断已写', () => {
    T.eq(c.hasDiary({ '2026-12-01': { content: '今天很好' } }, '2026-12-01'), true);
    T.eq(c.hasDiary({ '2026-12-01': { content: '' } }, '2026-12-01'), false);
  });
});

T.describe('S1 存储业务读写', () => {
  const s = require('../miniprogram/utils/storage');
  T.it('saveDayCheckins 后再 getDayCheckins', () => {
    mock.reset(); s.initAll();
    s.saveDayCheckins('2026-12-01', { H03: true });
    T.deepEq(s.getDayCheckins('2026-12-01'), { H03: true });
  });
  T.it('saveRecord 新增与更新', () => {
    mock.reset(); s.initAll();
    s.saveRecord({ id: 'r1', date: '2026-12-01', type: 'income', amountCents: 100 });
    s.saveRecord({ id: 'r1', date: '2026-12-01', type: 'income', amountCents: 200 });
    T.eq(s.getRecords().length, 1);
    T.eq(s.getRecords()[0].amountCents, 200);
  });
  T.it('deleteRecord 删除', () => {
    s.saveRecord({ id: 'r2', date: '2026-12-01', type: 'expense', amountCents: 50 });
    s.deleteRecord('r1');
    T.eq(s.getRecords().length, 1);
    T.eq(s.getRecords()[0].id, 'r2');
  });
  T.it('setFocusGoal 唯一焦点', () => {
    mock.reset(); s.initAll();
    s.saveGoal({ id: 'g1', focus: false });
    s.saveGoal({ id: 'g2', focus: false });
    s.setFocusGoal('g2');
    T.eq(s.getGoals().filter(g => g.focus).length, 1);
    T.eq(s.getFocusGoalId(), 'g2');
  });
  T.it('getLatestBodyScore 取最近日期', () => {
    mock.reset(); s.initAll();
    s.saveBodyScore('2026-11-30', 7);
    s.saveBodyScore('2026-12-01', 9);
    T.eq(s.getLatestBodyScore(), 9);
  });
});

T.describe('S1 备份收集与恢复', () => {
  const s = require('../miniprogram/utils/storage');
  T.it('exportAll 含 version 与全量 13 个 Key', () => {
    mock.reset(); s.initAll();
    s.saveRecord({ id: 'r1', date: '2026-12-01', type: 'income', amountCents: 100 });
    const backup = s.exportAll();
    T.eq(backup.version, 1);
    T.eq(Object.keys(backup.data).length, 13);
    T.eq(backup.data['finance.records'].length, 1);
  });
  T.it('importAll 恢复数据一致', () => {
    const backup = s.exportAll();
    mock.clearStorageSync();
    s.importAll(backup);
    T.deepEq(s.getRecords(), backup.data['finance.records']);
  });
  T.it('isVersionCompatible 低版本可导入', () => {
    T.eq(s.isVersionCompatible({ version: 1 }), true);
    T.eq(s.isVersionCompatible({ version: 3 }), false);
    T.eq(s.isVersionCompatible(null), false);
  });
  T.it('clearAll 恢复空数据', () => {
    s.clearAll();
    T.deepEq(s.getRecords(), []);
    T.deepEq(s.getCheckins(), {});
  });
});
