// 轻量测试运行器：无第三方依赖，支持 describe/it/assert
const assert = require('assert');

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
