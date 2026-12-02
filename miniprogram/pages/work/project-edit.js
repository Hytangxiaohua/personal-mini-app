// 项目推进编辑页（W-02）
const storage = require('../../utils/storage');
const validate = require('../../utils/validate');
const STATUSES = ['进行中', '已完成', '暂停'];
Page({
  data: { id: '', name: '', stage: '', milestone: '', status: '进行中', statuses: STATUSES },
  onLoad(o) {
    if (o.id) {
      const p = storage.getList(storage.KEYS.WORK_PROJECTS).find(x => x.id === o.id);
      if (p) this.setData({ id: p.id, name: p.name, stage: p.stage, milestone: p.milestone, status: p.status });
    }
  },
  onInput(e) { this.setData({ [e.currentTarget.dataset.field]: e.detail.value }); },
  onStatus(e) { this.setData({ status: e.currentTarget.dataset.s }); },
  onSave() {
    validate.required(this.data.name, '项目名称');
    storage.saveItem(storage.KEYS.WORK_PROJECTS, {
      id: this.data.id || 'p_' + Date.now(), name: this.data.name,
      stage: this.data.stage, milestone: this.data.milestone, status: this.data.status
    });
    wx.navigateBack();
  },
  onDelete() {
    if (!this.data.id) return;
    const self = this;
    wx.showModal({ title: '确认删除', content: '删除后不可恢复', success(r) {
      if (r.confirm) { storage.deleteItem(storage.KEYS.WORK_PROJECTS, self.data.id); wx.navigateBack(); }
    }});
  }
});
