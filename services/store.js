// services/store.js —— 本地存储层（S1）
// 分层：板块 -> 模块 -> 记录；字段预留云端映射。所有页面只通过本服务读写，便于后续替换为云数据库。

const { today, uid } = require('../utils/date')

const STORAGE_KEY = 'personal_app_db'
const DB_VERSION = 1

// 各模块空数据结构（预留扩展字段：voice/image/stat 第一版不启用）
const EMPTY_SCHEMA = {
  work: {
    todos: [],        // { id, title, priority: high|mid|low, done, date, createdAt }
    projects: [],     // { id, name, stage, milestones: [], status, createdAt }
    logs: [],         // { id, date, content, createdAt }
    contacts: []      // { id, name, note, followUps: [{time, content}], createdAt }
  },
  life: {
    habits: [],       // { id, name, doneToday, streak, createdAt }
    notes: [],        // { id, date, content, createdAt }
    family: [],       // { id, item, related, time, done, createdAt }
    hobbies: [],      // { id, item, createdAt }
    smile: [],        // { id, date, note, createdAt }
    photos: [],       // { id, date, note, image?:预留, createdAt }
    relations: []     // { id, name, note, followUps: [{time, content}], createdAt }
  },
  health: {
    sleep: [],        // { id, date, wakeTime, sleepTime, duration, createdAt }
    exercise: [],     // { id, date, items: { sun:{done,duration}, run:{done,duration}, baduanjin:{done,duration} }, createdAt }
    meditation: [],   // { id, date, done, duration, createdAt }
    skincare: [],     // { id, date, done, note, createdAt }
    combing: [],      // { id, date, done, times, createdAt }
    diet: [],         // { id, date, water, breakfast, lunch, dinner, createdAt }
    tapping: [],      // { id, date, done, note, createdAt }
    diary: [],        // { id, date, content, voice?:预留, createdAt }
    score: []         // { id, date, score, note, createdAt }
  },
  wealth: {
    sideIncome: [],   // { id, date, source, amount, note, createdAt }
    accounts: [],     // { id, date, type: income|expense, amount, category, note, createdAt }
    diary: [],        // { id, date, content, createdAt }
    goals: []         // { id, type, target, current, deadline, createdAt }
  },
  settings: {
    backupNote: '数据保存在本机小程序缓存中，建议定期导出备份；清除缓存或卸载可能导致数据丢失。'
  }
}

function readDb() {
  try {
    const raw = wx.getStorageSync(STORAGE_KEY)
    if (raw && raw.version) return raw
  } catch (e) { /* 忽略损坏数据，重建 */ }
  return null
}

function writeDb(db) {
  wx.setStorageSync(STORAGE_KEY, db)
}

function init() {
  const existing = readDb()
  if (!existing) {
    writeDb({ version: DB_VERSION, ...JSON.parse(JSON.stringify(EMPTY_SCHEMA)) })
  }
}

// 通用：取某模块全部记录（按 createdAt 倒序）
function list(section, module) {
  const db = readDb()
  const arr = (db && db[section] && db[section][module]) || []
  return arr.slice().sort((a, b) => b.createdAt - a.createdAt)
}

function add(section, module, record) {
  const db = readDb()
  const item = Object.assign({ id: uid(), createdAt: Date.now(), date: today() }, record)
  db[section][module].push(item)
  writeDb(db)
  return item
}

function update(section, module, id, patch) {
  const db = readDb()
  const arr = db[section][module]
  const idx = arr.findIndex(r => r.id === id)
  if (idx >= 0) {
    arr[idx] = Object.assign({}, arr[idx], patch)
    writeDb(db)
    return arr[idx]
  }
  return null
}

function remove(section, module, id) {
  const db = readDb()
  db[section][module] = db[section][module].filter(r => r.id !== id)
  writeDb(db)
}

// 备份：导出整库
function exportBackup() {
  const db = readDb()
  return JSON.stringify({ version: DB_VERSION, exportedAt: Date.now(), data: db }, null, 2)
}

// 导入：覆盖整库（调用方需先弹确认）
function importBackup(jsonStr) {
  const parsed = JSON.parse(jsonStr)
  const data = parsed && parsed.data ? parsed.data : parsed
  // 合并缺失模块，避免旧备份缺字段
  const base = JSON.parse(JSON.stringify(EMPTY_SCHEMA))
  const merged = Object.assign(base, data)
  writeDb({ version: DB_VERSION, ...merged })
  return true
}

function resetAll() {
  writeDb({ version: DB_VERSION, ...JSON.parse(JSON.stringify(EMPTY_SCHEMA)) })
}

module.exports = { init, list, add, update, remove, exportBackup, importBackup, resetAll, DB_VERSION }
