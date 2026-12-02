// 统一测试入口：每个阶段在独立子进程运行，避免模块缓存污染
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const stages = process.argv.slice(2);
const files = stages.length
  ? stages.map(s => `s${s}.test.js`)
  : fs.readdirSync(__dirname).filter(f => /^s\d+\.test\.js$/.test(f)).sort();

let totalPass = 0, totalFail = 0;
for (const f of files) {
  const script = `
    require('./tests/runner');
    require('./tests/${f}');
    require('./tests/runner').report();
  `;
  try {
    const out = execFileSync(process.execPath, ['-e', script], {
      cwd: path.join(__dirname, '..'), encoding: 'utf8', timeout: 30000
    });
    process.stdout.write(out);
    const m = out.match(/(\d+) 通过，(\d+) 失败/);
    if (m) { totalPass += +m[1]; totalFail += +m[2]; }
  } catch (e) {
    const out = (e.stdout || '') + (e.stderr || '');
    process.stdout.write(out);
    const m = out.match(/(\d+) 通过，(\d+) 失败/);
    if (m) { totalPass += +m[1]; totalFail += +m[2]; }
    else { console.log(`\n阶段 ${f} 运行异常`); totalFail++; }
  }
}
console.log(`\n══════════════════════════════`);
console.log(`累计：${totalPass} 通过，${totalFail} 失败`);
process.exitCode = totalFail > 0 ? 1 : 0;
