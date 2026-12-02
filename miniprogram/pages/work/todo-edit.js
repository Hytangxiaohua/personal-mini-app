// 待办编辑页（W-01）
const storage = require('../../utils/storage');
const validate = require('../../utils/validate');
const PRIORITIES = ['P0', 'P1', 'P2'];
Page({
  data: { id: '', content: '', priority: 'P1', done: false, priorities: PRIORITIES },
  onLoad(o) {
    if (o.id) {
      const t = storage.getList(storage.KEYS.WORK_TODOS).find(x => x.id === o.id);
      if (t) this.setData({ id: t.id, content: t.content, priority: t.priority, done: t.done });
    }
  },
  onInput(e) { this.setData({ content: e.detail.value }); },
  onPriority(e) { this.setData({ priority: e.currentTarget.dataset.p }); },
  onSave() {
    validate.required(this.data.content, '待办内容');
    storage.saveItem(storage.KEYS.WORK_TODOS, {
      id: this.data.id || 't_' + Date.now(), content: this.data.content,
      priority: this.data.priority, done: this.data.done
    });
    wx.navigateBack();
  },
  onDelete() {
    if (!this.data.id) return;
    const self = this;
    wx.showModal({ title: '确认删除', content: '删除后不可恢复', success(r) {
      if (r.confirm) { storage.deleteItem(storage.KEYS.WORK_TODOS, self.data.id); wx.navigateBack(); }
    }});
  }
});
