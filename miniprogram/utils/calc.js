// 聚合计算层：纯函数，所有汇总数字的唯一计算入口
// 严格对应 PRD 第 4 节汇总口径与第 7 节验收标准

const CHECKIN_CODES = ['H01', 'H02', 'H03', 'H04', 'H05', 'H06', 'H07'];
const SIDE_INCOME_CATEGORY = '副业收入';

// 单项完成判定（RK-05：三种规则不可混用）
function isHComplete(item, code) {
  if (item === undefined || item === null) return false;
  switch (code) {
    case 'H01': // 作息：早起 + 睡眠，全部完成
      return !!(item.early && item.sleep);
    case 'H02': // 运动：晒太阳/慢跑/八段锦，至少一项
      return !!(item.sun || item.run || item.eight);
    case 'H06': // 饮食：饮水 + 三餐，全部完成
      return !!(item.water && item.meals);
    case 'H03': // 正念冥想
    case 'H04': // 护肤
    case 'H05': // 梳头
    case 'H07': // 睡前经络拍打
      return item === true;
    default:
      return false;
  }
}

// 今日健康打卡完成项数：只统计 H01~H07（排除 H08 日记、H09 打分）
function getCheckinCount(checkins, date) {
  const day = (checkins && checkins[date]) || {};
  let done = 0;
  CHECKIN_CODES.forEach(c => { if (isHComplete(day[c], c)) done++; });
  return { done, total: CHECKIN_CODES.length };
}

// 打卡行主子项联动：根据子项状态与判定规则，返回主项是否应勾选
function shouldMainChecked(code, sub) {
  return isHComplete(sub, code);
}

// 直接勾选/取消主项时，生成全勾/全取消的子项对象
function subsFromMain(code, checked) {
  switch (code) {
    case 'H01': return { early: checked, sleep: checked };
    case 'H02': return { sun: checked, run: checked, eight: checked };
    case 'H06': return { water: checked, meals: checked };
    default: return checked;
  }
}

// 当前资产总额 = 基准 + 收入流水 - 支出流水（单一计算路径）
function getAssetTotalCents(base, records) {
  const baseCents = (base && base.amountCents) || 0;
  let delta = 0;
  (records || []).forEach(r => {
    if (r.type === 'income') delta += r.amountCents;
    else if (r.type === 'expense') delta -= r.amountCents;
  });
  return baseCents + delta;
}

// 今日收支结余 = 当日收入 - 当日支出
function getTodayBalanceCents(records, date) {
  let balance = 0;
  (records || []).forEach(r => {
    if (r.date !== date) return;
    if (r.type === 'income') balance += r.amountCents;
    else if (r.type === 'expense') balance -= r.amountCents;
  });
  return balance;
}

// 本月副业收入（唯一源=F-02 流水，分类="副业收入"）
function getMonthSideIncomeCents(records, monthPrefix) {
  let sum = 0;
  (records || []).forEach(r => {
    if (r.type !== 'income') return;
    if (r.category !== SIDE_INCOME_CATEGORY) return;
    if (!r.date || r.date.slice(0, 7) !== monthPrefix) return;
    sum += r.amountCents;
  });
  return sum;
}

// 焦点目标（最多一个 focus=true）
function getFocusGoal(goals) {
  return (goals || []).find(g => g.focus === true) || null;
}

// 目标进度百分比（0-100，整数）
function getGoalProgressPercent(goal) {
  if (!goal || !goal.targetCents || goal.targetCents <= 0) return 0;
  return Math.min(100, Math.round((goal.currentCents / goal.targetCents) * 100));
}

// 日记是否已写
function hasDiary(diaries, date) {
  if (!diaries) return false;
  const entry = diaries[date];
  if (typeof entry === 'string') return entry.trim().length > 0;
  if (entry && typeof entry === 'object') return !!(entry.content && entry.content.trim());
  return false;
}

module.exports = {
  CHECKIN_CODES, SIDE_INCOME_CATEGORY,
  isHComplete, getCheckinCount, shouldMainChecked, subsFromMain,
  getAssetTotalCents, getTodayBalanceCents, getMonthSideIncomeCents,
  getFocusGoal, getGoalProgressPercent, hasDiary
};
