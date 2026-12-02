// 轻量测试运行器：无第三方依赖，支持 describe/it/assert
const assert = require('assert');

// 冻结测试的"今天"为 2026-12-01，消除测试对真实系统日期的依赖。
// 原因：业务代码 refresh() 用动态 date.today()，而测试用例中的当日数据
// 写明 2026-12-01；若按真实日期运行，跨日后两者错开导致假失败。
// 做法：仅替换无参 new Date()；带参构造与 Date 静态方法保持原生，
// 避免影响 addDays / isOverdue 等显式日期计算测试。
(function freezeTestDate() {
  const NativeDate = Date;
  const FIXED = '2026-12-01T12:00:00';
  function FrozenDate(...args) {
    if (args.length === 0) {
      // 无参：返回固定日期对象（用原生带参构造保证方法完整）
      return new NativeDate(FIXED);
    }
    // 带参：保持原生行为
    return new NativeDate(...args);
  }
  FrozenDate.prototype = NativeDate.prototype;
  FrozenDate.now = () => new NativeDate(FIXED).getTime();
  FrozenDate.parse = NativeDate.parse;
  FrozenDate.UTC = NativeDate.UTC;
  global.Date = FrozenDate;
})();

let passed = 0, failed = 0, currentSuite = '';
const failures = [];

function describe(name, fn) {
  currentSuite = name;
  console.log('\n▶ ' + name);
  fn();
}
function it(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ✓ ' + name);
  } catch (e) {
    failed++;
    failures.push({ suite: currentSuite, name, error: e });
    console.log('  ✗ ' + name + ' — ' + (e && e.message ? e.message.split('\n')[0] : e));
  }
}

function runSuiteFile(file) {
  require(file);
}
function report() {
  console.log('\n──────────────────────────────');
  console.log(`测试完成：${passed} 通过，${failed} 失败`);
  if (failed > 0) {
    console.log('\n失败详情：');
    failures.forEach((f, i) => {
      console.log(`\n[${i + 1}] ${f.suite} > ${f.name}`);
      console.log((f.error && f.error.stack) || f.error);
    });
    process.exitCode = 1;
  } else {
    console.log('全部通过 ✓');
  }
}

module.exports = {
  describe, it, assert,
  eq: assert.strictEqual.bind(assert),
  deepEq: assert.deepStrictEqual.bind(assert),
  ok: assert.ok.bind(assert),
  throws: assert.throws.bind(assert),
  report
};
