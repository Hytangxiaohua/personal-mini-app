// 日期工具：统一 YYYY-MM-DD / YYYY-MM，避免时区问题
function pad(n) { return n < 10 ? '0' + n : '' + n; }

// 取本地日期字符串（不用 toISOString，避免 UTC 偏移）
function today(base) {
  const d = base ? new Date(base) : new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function currentMonth(base) {
  const d = base ? new Date(base) : new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1);
}

function monthOf(dateStr) {
  return dateStr ? dateStr.slice(0, 7) : '';
}

// 判断日期是否逾期（早于今天）
function isOverdue(dateStr, base) {
  if (!dateStr) return false;
  return dateStr < today(base);
}

// 日期加天数，返回 YYYY-MM-DD
function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return today(d);
}

module.exports = { pad, today, currentMonth, monthOf, isOverdue, addDays };
