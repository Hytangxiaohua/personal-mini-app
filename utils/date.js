// utils/date.js —— 日期与时间格式化工具

function pad(n) { return n < 10 ? '0' + n : '' + n }

// 返回 YYYY-MM-DD（本地时区）
function today() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function formatDateTime(ts) {
  const d = new Date(ts)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

// 月初日期字符串（用于本月汇总）
function monthKey(dateStr) {
  return (dateStr || today()).slice(0, 7)
}

module.exports = { today, formatDateTime, uid, monthKey, pad }
