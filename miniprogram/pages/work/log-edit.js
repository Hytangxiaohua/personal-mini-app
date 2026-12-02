// 工作日志编辑页（W-03）
const storage = require('../../utils/storage');
const validate = require('../../utils/validate');
const date = require('../../utils/date');
Page({
  data: { id: '', content: '', date: '' },
  onLoad(o) {
    this.setData({ date: date.today() });
    if (o.id) {
      const l = storage.getList(storage.KEYS.WORK_LOGS).find(x => x.id === o.id);
      if (l) this.setData({ id: l.id, content: l.content, date: l.date });
    }
  },
  onInput(e) { this.setData({ content: e.detail.value }); },
  onDate(e) { this.setData({ date: e.detail.value }); },
  onSave() {
    validate.required(this.data.content, '日志内容');
    storage.saveItem(storage.KEYS.WORK_LOGS, {
      id: this.data.id || 'l_' + Date.now(), content: this.data.content, date: this.data.date
    });
    wx.navigateBack();
  },
  onDelete() {
    if (!this.data.id) return;
    const self = this;
    wx.showModal({ title: '确认删除', content: '删除后不可恢复', success(r) {
      if (r.confirm) { storage.deleteItem(storage.KEYS.WORK_LOGS, self.data.id); wx.navigateBack(); }
    }});
  }
});
