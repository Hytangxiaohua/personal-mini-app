// pages/life/life.js —— 生活板块（S3）
const store = getApp().globalData.store

Page({
  data: {
    tabs: [
      { key: 'habits', label: '习惯' },
      { key: 'notes', label: '记事' },
      { key: 'family', label: '家庭育儿' },
      { key: 'hobbies', label: '爱好' },
      { key: 'smile', label: '微笑' },
      { key: 'photos', label: '拍照' },
      { key: 'relations', label: '人际' }
    ],
    active: 'habits',
    list: []
  },

  onShow() { this.refresh() },
  switchTab(e) { this.setData({ active: e.currentTarget.dataset.key }); this.refresh() },

  decorateTabs(active) {
    return this.data.tabs.map(t => ({ key: t.key, label: t.label, tabClass: active === t.key ? 'section-tab active' : 'section-tab' }))
  },

  decorate(list, key) {
    return list.map(item => {
      const it = Object.assign({}, item)
      if (key === 'habits') {
        it.statusClass = it.doneToday ? '' : 'muted'
        it.statusText = it.doneToday ? '今日已打卡' : '今日未打卡'
        it.toggleLabel = it.doneToday ? '取消' : '打卡'
      }
      if (key === 'family') {
        it.itemClass = it.done ? 'muted' : ''
        it.toggleLabel = it.done ? '还原' : '完成'
      }
      return it
    })
  },

  refresh() {
    const key = this.data.active
    const switches = {}
    this.data.tabs.forEach(t => { switches['show' + t.key[0].toUpperCase() + t.key.slice(1)] = key === t.key })
    this.setData({ tabs: this.decorateTabs(key), list: this.decorate(store.list('life', key), key), ...switches })
  },

  addHabit() {
    wx.showModal({ title: '新增习惯', editable: true, placeholderText: '习惯名称', success: (res) => {
      if (res.confirm && res.content) { store.add('life', 'habits', { name: res.content, doneToday: false, streak: 0 }); this.refresh() }
    }})
  },
  toggleHabit(e) {
    const id = e.currentTarget.dataset.id
    const item = this.data.list.find(x => x.id === id)
    const doneToday = !item.doneToday
    const streak = doneToday ? item.streak + 1 : Math.max(0, item.streak - 1)
    store.update('life', 'habits', id, { doneToday, streak })
    this.refresh()
  },

  addNote() {
    wx.showModal({ title: '生活记事', editable: true, placeholderText: '记录点滴', success: (res) => {
      if (res.confirm && res.content) { store.add('life', 'notes', { content: res.content }); this.refresh() }
    }})
  },

  addFamily() {
    wx.showModal({ title: '家庭/育儿安排', editable: true, placeholderText: '事项', success: (r1) => {
      if (!r1.confirm || !r1.content) return
      wx.showModal({ title: '关联对象', editable: true, placeholderText: '如：孩子/家庭', success: (r2) => {
        store.add('life', 'family', { item: r1.content, related: r2.content || '家庭', time: '', done: false })
        this.refresh()
      }})
    }})
  },
  toggleFamily(e) {
    const id = e.currentTarget.dataset.id
    const item = this.data.list.find(x => x.id === id)
    store.update('life', 'family', id, { done: !item.done })
    this.refresh()
  },

  addHobby() {
    wx.showModal({ title: '爱好记录', editable: true, placeholderText: '爱好/活动', success: (res) => {
      if (res.confirm && res.content) { store.add('life', 'hobbies', { item: res.content }); this.refresh() }
    }})
  },

  addSmile() {
    wx.showModal({ title: '今日微笑打卡', editable: true, placeholderText: '备注（可选）', success: (res) => {
      if (res.confirm) { store.add('life', 'smile', { note: res.content || '' }); this.refresh() }
    }})
  },

  addPhoto() {
    wx.showModal({ title: '拍照记录', editable: true, placeholderText: '照片说明（图片后续版本支持）', success: (res) => {
      if (res.confirm && res.content) { store.add('life', 'photos', { note: res.content }); this.refresh() }
    }})
  },

  addRelation() {
    wx.showModal({ title: '人际关系', editable: true, placeholderText: '对象', success: (r1) => {
      if (!r1.confirm || !r1.content) return
      wx.showModal({ title: '往来备注', editable: true, placeholderText: '备注', success: (r2) => {
        store.add('life', 'relations', { name: r1.content, note: r2.content || '', followUps: [] })
        this.refresh()
      }})
    }})
  },
  openFollow(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({ title: '追加往来', editable: true, placeholderText: '内容', success: (res) => {
      if (!res.confirm || !res.content) return
      const item = this.data.list.find(x => x.id === id)
      const followUps = item.followUps.concat({ time: new Date().toLocaleString(), content: res.content })
      store.update('life', 'relations', id, { followUps })
      this.refresh()
    }})
  },

  remove(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({ title: '确认删除', content: '删除后不可恢复', success: (res) => {
      if (res.confirm) { store.remove('life', this.data.active, id); this.refresh() }
    }})
  }
})
