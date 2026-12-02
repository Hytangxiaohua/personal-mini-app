// 生活通用记录列表（L-01~L-05，type 参数区分）
const storage = require('../../utils/storage');
const validate = require('../../utils/validate');
const date = require('../../utils/date');

const TITLES = { L01: '日常事项', L02: '生活记事', L03: '家庭育儿', L04: '休闲爱好', L05: '微笑拍照' };

Page({
  data: { type: '', title: '', content: '', itemDate: '', list: [], editingId: '' },
  onLoad(o) {
    this.setData({ type: o.type || 'L01', title: TITLES[o.type] || '生活记录', itemDate: date.today() });
  },
  onShow() { this.refresh(); },
  refresh() {
    const all = storage.getList(storage.KEYS.LIFE_RECORDS);
    this.setData({ list: all.filter(r => r.type === this.data.type) });
  },
  onInput(e) { this.setData({ content: e.detail.value }); },
  onDate(e) { this.setData({ itemDate: e.detail.value }); },
  onSave() {
    validate.required(this.data.content, '内容');
    const item = {
      id: this.data.editingId || 'l_' + Date.now(), type: this.data.type,
      content: this.data.content, date: this.data.itemDate, imagePath: ''
    };
    storage.saveItem(storage.KEYS.LIFE_RECORDS, item);
    this.setData({ content: '', editingId: '' });
    this.refresh();
  },
  onEdit(e) {
    const item = storage.getList(storage.KEYS.LIFE_RECORDS).find(x => x.id === e.currentTarget.dataset.id);
    if (item) this.setData({ editingId: item.id, content: item.content, itemDate: item.date });
  },
  onDelete(e) {
    const id = e.currentTarget.dataset.id;
    const self = this;
    wx.showModal({ title: '确认删除', content: '删除后不可恢复', success(r) {
      if (r.confirm) { storage.deleteItem(storage.KEYS.LIFE_RECORDS, id); self.refresh(); }
    }});
  }
});
