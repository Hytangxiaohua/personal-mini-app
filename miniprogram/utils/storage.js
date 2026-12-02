// 存储层：读写、全量备份收集、恢复、清空、初始化 + 各模块业务读写
const { KEYS, DATA_VERSION, defaults } = require('./keys');

function get(key, fallback) {
  const v = wx.getStorageSync(key);
  return v === '' || v === undefined || v === null ? fallback : v;
}

function set(key, value) {
  wx.setStorageSync(key, value);
}

function ensure(key, value) {
  const v = wx.getStorageSync(key);
  if (v === '' || v === undefined || v === null) {
    wx.setStorageSync(key, value);
  }
}

function initAll() {
  const d = defaults();
  Object.keys(d).forEach(k => ensure(k, d[k]));
}

// ---------- 业务读写 ----------

// 健康打卡
function getCheckins() { return get(KEYS.HEALTH_CHECKINS, {}); }
function saveDayCheckins(date, dayData) {
  const all = getCheckins();
  all[date] = dayData;
  set(KEYS.HEALTH_CHECKINS, all);
}
function getDayCheckins(date) { return getCheckins()[date] || {}; }

// 收支流水
function getRecords() { return get(KEYS.FINANCE_RECORDS, []); }
function saveRecord(record) {
  const all = getRecords();
  const idx = all.findIndex(r => r.id === record.id);
  if (idx >= 0) all[idx] = record; else all.push(record);
  set(KEYS.FINANCE_RECORDS, all);
}
function deleteRecord(id) {
  set(KEYS.FINANCE_RECORDS, getRecords().filter(r => r.id !== id));
}

// 资产基准
function getAssetBase() { return get(KEYS.META_ASSET_BASE, { amountCents: 0, updatedAt: '' }); }
function saveAssetBase(base) { set(KEYS.META_ASSET_BASE, base); }

// 目标
function getGoals() { return get(KEYS.FINANCE_GOALS, []); }
function saveGoal(goal) {
  const all = getGoals();
  const idx = all.findIndex(g => g.id === goal.id);
  if (idx >= 0) all[idx] = goal; else all.push(goal);
  set(KEYS.FINANCE_GOALS, all);
}
function deleteGoal(id) { set(KEYS.FINANCE_GOALS, getGoals().filter(g => g.id !== id)); }
function setFocusGoal(id) {
  const all = getGoals().map(g => Object.assign({}, g, { focus: g.id === id }));
  set(KEYS.FINANCE_GOALS, all);
}
function getFocusGoalId() {
  const g = getGoals().find(x => x.focus === true);
  return g ? g.id : null;
}

// 日记（觉察 / 财富）
function getDiaries(key) { return get(key, {}); }
function saveDiary(key, date, content) {
  const all = getDiaries(key);
  all[date] = { content, updatedAt: new Date().toISOString() };
  set(key, all);
}

// 身体打分
function getBodyScores() { return get(KEYS.HEALTH_BODY_SCORES, {}); }
function saveBodyScore(date, score) {
  const all = getBodyScores();
  all[date] = score;
  set(KEYS.HEALTH_BODY_SCORES, all);
}
function getLatestBodyScore() {
  const all = getBodyScores();
  const dates = Object.keys(all).sort();
  return dates.length ? all[dates[dates.length - 1]] : null;
}

// 工作：待办 / 项目 / 日志（通用数组读写）
function getList(key) { return get(key, []); }
function saveItem(key, item) {
  const all = getList(key);
  const idx = all.findIndex(x => x.id === item.id);
  if (idx >= 0) all[idx] = item; else all.push(item);
  set(key, all);
}
function deleteItem(key, id) { set(key, getList(key).filter(x => x.id !== id)); }

// 生活深度链接
function getDeepLinks() { return get(KEYS.LIFE_DEEP_LINKS, { events: [], profiles: [] }); }
function saveDeepLinks(obj) { set(KEYS.LIFE_DEEP_LINKS, obj); }

// ---------- 备份 ----------

function exportAll() {
  const d = defaults();
  const data = {};
  Object.keys(d).forEach(k => { data[k] = get(k, d[k]); });
  return { version: DATA_VERSION, exportedAt: new Date().toISOString(), data };
}

function isVersionCompatible(backup) {
  if (!backup || typeof backup.version !== 'number') return false;
  return backup.version <= DATA_VERSION;
}

function importAll(backup) {
  if (!backup || !backup.data) throw new Error('备份格式无效');
  Object.keys(backup.data).forEach(k => wx.setStorageSync(k, backup.data[k]));
}

function clearAll() {
  const d = defaults();
  Object.keys(d).forEach(k => wx.setStorageSync(k, d[k]));
}

module.exports = {
  KEYS, DATA_VERSION,
  get, set, ensure, initAll,
  getCheckins, saveDayCheckins, getDayCheckins,
  getRecords, saveRecord, deleteRecord,
  getAssetBase, saveAssetBase,
  getGoals, saveGoal, deleteGoal, setFocusGoal, getFocusGoalId,
  getDiaries, saveDiary,
  getBodyScores, saveBodyScore, getLatestBodyScore,
  getList, saveItem, deleteItem,
  getDeepLinks, saveDeepLinks,
  exportAll, importAll, clearAll, isVersionCompatible
};
