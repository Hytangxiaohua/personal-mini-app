// 校验工具
// 金额：元转分（整数），禁止浮点误差
function yuanToCents(yuan) {
  if (yuan === '' || yuan === undefined || yuan === null) return 0;
  const n = Number(yuan);
  if (!isFinite(n)) throw new Error('金额不是有效数字');
  return Math.round(n * 100);
}

// 分转元字符串（展示用）
function centsToYuan(cents) {
  return (cents / 100).toFixed(2);
}

// 必填校验
function required(value, label) {
  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
    throw new Error((label || '该项') + '不能为空');
  }
  return value;
}

// 分数范围 1-10
function validScore(score) {
  const n = Number(score);
  if (!isFinite(n) || n < 1 || n > 10) throw new Error('身体状态打分须为 1-10');
  return n;
}

module.exports = { yuanToCents, centsToYuan, required, validScore };
