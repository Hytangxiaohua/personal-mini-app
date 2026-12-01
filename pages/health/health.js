// pages/health/health.js —— 健康板块（S4）
const store = getApp().globalData.store

Page({
  data: {
    tabs: [
      { key: 'sleep', label: '作息' },
      { key: 'exercise', label: '运动' },
      { key: 'meditation', label: '冥想' },
      { key: 'skincare', label: '护肤' },
      { key: 'combing', label: '梳头' },
      { key: 'diet', label: '饮食' },
      { key: 'tapping', label: '拍打' },
      { key: 'diary', label: '觉察日记' },
      { key: 'score', label: '打分' }
    ],
    active: 'sleep',
    list: []
  },

  onShow() { this.refresh() },
  switchTab(e) { this.setData({ active: e.currentTarget.dataset.key }); this.refresh() },

  // 由 JS 生成各 Tab 的开关与高亮 class，模板不再写内联三元/字符串
  decorateTabs(active) {
    return this.data.tabs.map(t => ({ key: t.key, label: t.label, tabClass: active === t.key ? 'section-tab active' : 'section-tab' }))
  },

  // 派生文本统一在 JS 侧算好，避免模板内联三元/引号
  decorate(list) {
    return list.map(item => {
      const it = Object.assign({}, item)
      if (it.items) {
        const ex = it.items
        const fmt = (x) => (x && x.done ? '已完成' + (x.duration ? ' ' + x.duration + ' 分钟' : '') : '未完成')
        it.exerciseText = '晒太阳：' + fmt(ex.sun) + '；慢跑：' + fmt(ex.run) + '；八段锦：' + fmt(ex.baduanjin)
      }
      if (it.breakfast !== undefined) {
        it.breakfast = it.breakfast || '—'
        it.lunch = it.lunch || '—'
        it.dinner = it.dinner || '—'
      }
      return it
    })
  },

  refresh() {
    const a = this.data.active
    const switches = {}
    this.data.tabs.forEach(t => { switches['show' + t.key[0].toUpperCase() + t.key.slice(1)] = a === t.key })
    this.setData({
      tabs: this.decorateTabs(a),
      list: this.decorate(store.list('health', a)),
      ...switches
    })
  },

  addSleep() {
    wx.showModal({ title: '起床时间', editable: true, placeholderText: '如 07:00', success: (r1) => {
      if (!r1.confirm || !r1.content) return
      wx.showModal({ title: '睡觉时间', editable: true, placeholderText: '如 23:30', success: (r2) => {
        store.add('health', 'sleep', { wakeTime: r1.content, sleepTime: r2.content || '', duration: '—' })
        this.refresh()
      }})
    }})
  },

  addExercise() {
    const empty = { done: false, duration: '' }
    const items = { sun: { ...empty }, run: { ...empty }, baduanjin: { ...empty } }
    wx.showModal({ title: '晒太阳(分钟)', editable: true, placeholderText: '不填则未做', success: (r1) => {
      if (r1.confirm) items.sun = { done: !!r1.content, duration: r1.content || '' }
      wx.showModal({ title: '慢跑(分钟)', editable: true, success: (r2) => {
        if (r2.confirm) items.run = { done: !!r2.content, duration: r2.content || '' }
        wx.showModal({ title: '八段锦(分钟)', editable: true, success: (r3) => {
          if (r3.confirm) items.baduanjin = { done: !!r3.content, duration: r3.content || '' }
          store.add('health', 'exercise', { items })
          this.refresh()
        }})
      }})
    }})
  },

  addMeditation() {
    wx.showModal({ title: '冥想时长(分钟)', editable: true, placeholderText: '如 10', success: (res) => {
      if (res.confirm) { store.add('health', 'meditation', { done: true, duration: Number(res.content) || 0 }); this.refresh() }
    }})
  },

  addSkincare() {
    wx.showModal({ title: '古法美颜备注', editable: true, placeholderText: '可选', success: (res) => {
      if (res.confirm) { store.add('health', 'skincare', { done: true, note: res.content || '' }); this.refresh() }
    }})
  },

  addCombing() {
    wx.showModal({ title: '梳头次数', editable: true, placeholderText: '如 100', success: (res) => {
      if (res.confirm) { store.add('health', 'combing', { done: true, times: Number(res.content) || 0 }); this.refresh() }
    }})
  },

  addDiet() {
    wx.showModal({ title: '饮水(杯)', editable: true, placeholderText: '如 8', success: (r1) => {
      if (!r1.confirm) return
      wx.showModal({ title: '早餐', editable: true, success: (r2) => {
        wx.showModal({ title: '午餐', editable: true, success: (r3) => {
          wx.showModal({ title: '晚餐', editable: true, success: (r4) => {
            store.add('health', 'diet', { water: Number(r1.content) || 0, breakfast: r2.content || '', lunch: r3.content || '', dinner: r4.content || '' })
            this.refresh()
          }})
        }})
      }})
    }})
  },

  addTapping() {
    wx.showModal({ title: '经络拍打备注', editable: true, placeholderText: '可选', success: (res) => {
      if (res.confirm) { store.add('health', 'tapping', { done: true, note: res.content || '' }); this.refresh() }
    }})
  },

  addDiary() {
    wx.showModal({ title: '觉察日记', editable: true, placeholderText: '记录今日觉察', success: (res) => {
      if (res.confirm && res.content) { store.add('health', 'diary', { content: res.content }); this.refresh() }
    }})
  },

  addScore() {
    wx.showModal({ title: '身体状态打分(1-10)', editable: true, placeholderText: '如 8', success: (r1) => {
      if (!r1.confirm || !r1.content) return
      const score = Math.max(1, Math.min(10, Number(r1.content) || 0))
      wx.showModal({ title: '备注(可选)', editable: true, success: (r2) => {
        store.add('health', 'score', { score, note: r2.content || '' })
        this.refresh()
      }})
    }})
  },

  remove(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({ title: '确认删除', content: '删除后不可恢复', success: (res) => {
      if (res.confirm) { store.remove('health', this.data.active, id); this.refresh() }
    }})
  }
})
