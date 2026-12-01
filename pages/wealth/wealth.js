// pages/wealth/wealth.js —— 创富板块（S5）
const store = getApp().globalData.store
const GOAL_TYPE = { saving: '攒钱', side: '副业', asset: '资产里程碑' }

Page({
  data: {
    tabs: [
      { key: 'sideIncome', label: '副业收入' },
      { key: 'accounts', label: '收支记账' },
      { key: 'diary', label: '财富日记' },
      { key: 'goals', label: '目标进度' }
    ],
    active: 'sideIncome',
    list: []
  },

  onShow() { this.refresh() },
  switchTab(e) { this.setData({ active: e.currentTarget.dataset.key }); this.refresh() },

  decorateTabs(active) {
    return this.data.tabs.map(t => ({ key: t.key, label: t.label, tabClass: active === t.key ? 'section-tab active' : 'section-tab' }))
  },

  refresh() {
    const key = this.data.active
    let list = store.list('wealth', key)
    if (key === 'goals') list = list.map(g => ({
      ...g,
      typeLabel: GOAL_TYPE[g.type] || g.type,
      deadlineText: g.deadline || '未定'
    }))
    if (key === 'accounts') list = list.map(a => ({
      ...a,
      amountClass: a.type === 'income' ? '' : 'muted',
      amountSign: a.type === 'income' ? '+' : '-'
    }))
    const switches = {}
    this.data.tabs.forEach(t => { switches['show' + t.key[0].toUpperCase() + t.key.slice(1)] = key === t.key })
    this.setData({ tabs: this.decorateTabs(key), list, ...switches })
  },

  addSide() {
    wx.showModal({ title: '副业来源', editable: true, placeholderText: '如：自媒体', success: (r1) => {
      if (!r1.confirm || !r1.content) return
      wx.showModal({ title: '金额', editable: true, placeholderText: '金额(元)', success: (r2) => {
        if (!r2.confirm) return
        wx.showModal({ title: '备注(可选)', editable: true, success: (r3) => {
          store.add('wealth', 'sideIncome', { source: r1.content, amount: Number(r2.content) || 0, note: r3.content || '' })
          this.refresh()
        }})
      }})
    }})
  },

  addAccount() {
    wx.showActionSheet({
      itemList: ['收入', '支出'],
      success: (act) => {
        const type = act.tapIndex === 0 ? 'income' : 'expense'
        wx.showModal({ title: '分类', editable: true, placeholderText: '如：工资/餐饮', success: (r1) => {
          if (!r1.confirm) return
          wx.showModal({ title: '金额', editable: true, placeholderText: '金额(元)', success: (r2) => {
            if (!r2.confirm) return
            wx.showModal({ title: '备注(可选)', editable: true, success: (r3) => {
              store.add('wealth', 'accounts', { type, category: r1.content || '未分类', amount: Number(r2.content) || 0, note: r3.content || '' })
              this.refresh()
            }})
          }})
        }})
      }
    })
  },

  addDiary() {
    wx.showModal({ title: '财富觉察日记', editable: true, placeholderText: '记录财富觉察', success: (res) => {
      if (res.confirm && res.content) { store.add('wealth', 'diary', { content: res.content }); this.refresh() }
    }})
  },

  addGoal() {
    wx.showActionSheet({
      itemList: ['攒钱', '副业', '资产里程碑'],
      success: (act) => {
        const type = ['saving', 'side', 'asset'][act.tapIndex]
        wx.showModal({ title: '目标值', editable: true, placeholderText: '如 10000', success: (r1) => {
          if (!r1.confirm) return
          wx.showModal({ title: '截止日期(可选)', editable: true, placeholderText: 'YYYY-MM-DD', success: (r2) => {
            store.add('wealth', 'goals', { type, target: Number(r1.content) || 0, current: 0, deadline: r2.content || '' })
            this.refresh()
          }})
        }})
      }
    })
  },

  addProgress(e) {
    const id = e.currentTarget.dataset.id
    const item = this.data.list.find(x => x.id === id)
    wx.showModal({ title: '更新当前进度', editable: true, placeholderText: `当前 ${item.current} / ${item.target}`, success: (res) => {
      if (!res.confirm) return
      const current = Math.max(0, Number(res.content) || 0)
      store.update('wealth', 'goals', id, { current })
      this.refresh()
    }})
  },

  remove(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({ title: '确认删除', content: '删除后不可恢复', success: (res) => {
      if (res.confirm) { store.remove('wealth', this.data.active, id); this.refresh() }
    }})
  }
})
