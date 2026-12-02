// P1 工作主页：今日待办 / 项目推进 / 工作日志
const storage = require('../../utils/storage');

Page({
  data: {
    tab: 'todo',
    todos: [], projects: [], logs: []
  },
  onShow() { this.refresh(); },
  refresh() {
    this.setData({
      todos: storage.getList(storage.KEYS.WORK_TODOS),
      projects: storage.getList(storage.KEYS.WORK_PROJECTS),
      logs: storage.getList(storage.KEYS.WORK_LOGS)
    });
  },
  switchTab(e) { this.setData({ tab: e.currentTarget.dataset.tab }); },
  toggleTodo(e) {
    const id = e.currentTarget.dataset.id;
    const todo = storage.getList(storage.KEYS.WORK_TODOS).find(t => t.id === id);
    if (todo) { todo.done = !todo.done; storage.saveItem(storage.KEYS.WORK_TODOS, todo); this.refresh(); }
  },
  addTodo() { wx.navigateTo({ url: '/pages/work/todo-edit' }); },
  addProject() { wx.navigateTo({ url: '/pages/work/project-edit' }); },
  addLog() { wx.navigateTo({ url: '/pages/work/log-edit' }); },
  editTodo(e) { wx.navigateTo({ url: '/pages/work/todo-edit?id=' + e.currentTarget.dataset.id }); },
  editProject(e) { wx.navigateTo({ url: '/pages/work/project-edit?id=' + e.currentTarget.dataset.id }); },
  editLog(e) { wx.navigateTo({ url: '/pages/work/log-edit?id=' + e.currentTarget.dataset.id }); }
});
