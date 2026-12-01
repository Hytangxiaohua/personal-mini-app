// app.js —— 全局入口
App({
  onLaunch() {
    // 初始化数据层（本地存储优先，预留上云替换点）
    const store = require('./services/store')
    store.init()
    this.globalData.store = store
  },
  globalData: {
    store: null
  }
})
