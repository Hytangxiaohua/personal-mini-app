// pages/work/work.js —— 工作板块（S2）
const store = getApp().globalData.store
const PRIORITY = { high: '高', mid: '中', low: '低' }
const STATUS = { doing: '进行中', done: '已完成', hold: '搁置' }

Page({
  data: {
    tabs: [
      { key: 'todos', label: '待办' },
      { key: 'projects', label: '项目' },
      { key: 'logs', label: '日志' },
      { key: 'contacts', label: '客户沟通' }
    ],
    active: 'todos',
    list: []
  },

  onShow() { this.refresh() },

  switchTab(e) { this.setData({ active: e.currentTarget.dataset.key }); this.refresh() },

  decorateTabs(active) {
    return this.data.tabs.map(t => ({ key: t.key, label: t.label, tabClass: active === t.key ? 'section-tab active' : 'section-tab' }))
  },

  refresh() {
    const key = this.data.active
    let list = store.list('work', key)
    if (key === 'todos') list = list.map(t => ({
      ...t,
      priorityLabel: PRIORITY[t.priority] || '中',
      priorityClass: 'tag pri-' + (t.priority || 'mid'),
      titleClass: t.done ? 'muted' : '',
      toggleLabel: t.done ? '取消完成' : '完成'
    }))
    if (key === 'projects') list = list.map(p => ({
      ...p,
      statusLabel: STATUS[p.status] || '进行中',
      stageText: p.stage || '未设置',
      milestoneText: (p.milestones && p.milestones.length) ? p.milestones.join('、') : ''
    }))
    const switches = {}
    this.data.tabs.forEach(t => { switches['show' + t.key[0].toUpperCase() + t.key.slice(1)] = key === t.key })
    this.setData({ tabs: this.decorateTabs(key), list, ...switches })
  },

  openTodoForm() {
    wx.showModal({
      title: '新增待办', editable: true, placeholderText: '输入任务内容',
      success: (res) => {
        if (!res.confirm || !res.content) return
        store.add('work', 'todos', { title: res.content, priority: 'mid', done: false })
        this.refresh()
      }
    })
  },

  toggleDone(e) {
    const id = e.currentTarget.dataset.id
    const item = this.data.list.find(x => x.id === id)
    store.update('work', 'todos', id, { done: !item.done })
    this.refresh()
  },

  openProjectForm() {
    wx.showModal({
      title: '新增项目', editable: true, placeholderText: '项目名称',
      success: (res) => {
        if (!res.confirm || !res.content) return
        store.add('work', 'projects', { name: res.content, stage: '启动', milestones: [], status: 'doing' })
        this.refresh()
      }
    })
  },

  openLogForm() {
    wx.showModal({
      title: '工作日志/复盘', editable: true, placeholderText: '记录今天的工作与复盘',
      success: (res) => {
        if (!res.confirm || !res.content) return
        store.add('work', 'logs', { content: res.content })
        this.refresh()
      }
    })
  },

  openContactForm() {
    wx.showModal({
      title: '客户/沟通记录', editable: true, placeholderText: '对象名称',
      success: (res) => {
        if (!res.confirm || !res.content) return
        wx.showModal({
          title: '补充情况', editable: true, placeholderText: '沟通情况备注',
          success: (r2) => {
            store.add('work', 'contacts', { name: res.content, note: r2.content || '', followUps: [] })
            this.refresh()
          }
        })
      }
    })
  },

  openFollow(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '追加跟进', editable: true, placeholderText: '跟进内容',
      success: (res) => {
        if (!res.confirm || !res.content) return
        const item = this.data.list.find(x => x.id === id)
        const followUps = item.followUps.concat({ time: new Date().toLocaleString(), content: res.content })
        store.update('work', 'contacts', id, { followUps })
        this.refresh()
      }
    })
  },

  remove(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除', content: '删除后不可恢复', success: (res) => {
        if (res.confirm) { store.remove('work', this.data.active, id); this.refresh() }
      }
    })
  }
})
