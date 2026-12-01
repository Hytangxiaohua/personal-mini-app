// pages/index/index.js —— 总览首页（S6）+ 备份入口（S7）
const store = getApp().globalData.store
const sel = require('../../services/selectors')

Page({
  data: {
    todo: { total: 0, done: 0, percent: 0 },
    health: { done: 0, total: 0, percent: 0 },
    scoreText: '暂无',
    sleepText: '未记',
    exerciseText: '未记',
    wealth: { todayBalance: 0, totalAsset: 0, monthSideIncome: 0 },
    healthDiaryText: '待补记',
    wealthDiaryText: '待补记',
    healthDiaryClass: 'muted',
    wealthDiaryClass: 'muted'
  },

  onShow() { this.refresh() },

  refresh() {
    const score = sel.latestScore()
    const healthDone = sel.todayHealthDone()
    const diary = sel.diaryStatus()
    this.setData({
      todo: sel.todoSummary(),
      health: sel.healthCheckSummary(),
      scoreText: score === null ? '暂无' : score + ' / 10',
      sleepText: healthDone.sleep ? '已记' : '未记',
      exerciseText: healthDone.exercise ? '已记' : '未记',
      wealth: sel.wealthSummary(),
      healthDiaryText: diary.health ? '已写' : '待补记',
      wealthDiaryText: diary.wealth ? '已写' : '待补记',
      healthDiaryClass: diary.health ? '' : 'muted',
      wealthDiaryClass: diary.wealth ? '' : 'muted'
    })
  },

  goWork() { wx.switchTab({ url: '/pages/work/work' }) },
  goLife() { wx.switchTab({ url: '/pages/life/life' }) },
  goHealth() { wx.switchTab({ url: '/pages/health/health' }) },
  goWealth() { wx.switchTab({ url: '/pages/wealth/wealth' }) },

  // S7 导出备份
  exportData() {
    const json = store.exportBackup()
    wx.setClipboardData({
      data: json,
      success: () => wx.showToast({ title: '备份已复制，请粘贴保存', icon: 'none' })
    })
  },

  // S7 导入恢复
  importData() {
    wx.showModal({
      title: '导入恢复',
      content: '导入将覆盖当前全部本地数据，且不可恢复。确认继续？',
      success: (res) => {
        if (!res.confirm) return
        wx.getClipboardData({
          success: (r) => {
            try {
              store.importBackup(r.data)
              this.refresh()
              wx.showToast({ title: '恢复成功', icon: 'success' })
            } catch (e) {
              wx.showToast({ title: '备份格式无效', icon: 'none' })
            }
          }
        })
      }
    })
  }
})
