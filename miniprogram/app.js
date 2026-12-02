// app.js 全局初始化：版本迁移 + 空数据初始化
const storage = require('./utils/storage');

App({
  onLaunch() {
    storage.initAll();
  },
  globalData: {
    version: 1
  }
});
