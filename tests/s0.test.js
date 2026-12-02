// S0 工程初始化测试
const T = require('./runner');
const mock = require('./mock-wx');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MP = path.join(ROOT, 'miniprogram');

T.describe('S0 工程初始化', () => {

  T.it('app.json 存在且可解析', () => {
    const app = JSON.parse(fs.readFileSync(path.join(MP, 'app.json'), 'utf8'));
    T.ok(app.pages && Array.isArray(app.pages));
  });

  T.it('tabBar 含 5 个入口且顺序为总览/工作/生活/健康/创富', () => {
    const app = JSON.parse(fs.readFileSync(path.join(MP, 'app.json'), 'utf8'));
    T.eq(app.tabBar.list.length, 5);
    const texts = app.tabBar.list.map(x => x.text);
    T.deepEq(texts, ['总览', '工作', '生活', '健康', '创富']);
  });

  T.it('5 个 tab 页面路径均在 pages 中注册', () => {
    const app = JSON.parse(fs.readFileSync(path.join(MP, 'app.json'), 'utf8'));
    app.tabBar.list.forEach(tab => {
      T.ok(app.pages.indexOf(tab.pagePath) >= 0, tab.pagePath + ' 未注册');
    });
  });

  T.it('app.json 的全部 17 个页面均有四件套文件', () => {
    const app = JSON.parse(fs.readFileSync(path.join(MP, 'app.json'), 'utf8'));
    T.eq(app.pages.length, 17);
    app.pages.forEach(p => {
      const name = p.split('/').pop();
      ['js', 'wxml', 'wxss', 'json'].forEach(ext => {
        T.ok(fs.existsSync(path.join(MP, p, name + '.' + ext)), `缺少 ${p}/${name}.${ext}`);
      });
    });
  });

  T.it('storage.initAll 初始化 13 个 Key 且幂等', () => {
    mock.reset();
    const storage = require('../miniprogram/utils/storage');
    storage.initAll();
    const info = mock.getStorageInfoSync();
    T.eq(info.keys.length, 13);
    // 幂等：再执行一次，Key 数量不变
    mock.setStorageSync(storage.KEYS.FINANCE_RECORDS, [{ id: 'x' }]);
    storage.initAll();
    T.deepEq(mock.getStorageSync(storage.KEYS.FINANCE_RECORDS), [{ id: 'x' }], 'initAll 覆盖了已有数据');
  });

  T.it('app.js / app.wxss / sitemap.json 存在', () => {
    ['app.js', 'app.wxss', 'sitemap.json'].forEach(f => {
      T.ok(fs.existsSync(path.join(MP, f)), '缺少 ' + f);
    });
  });
});
