// F-03 财富觉察日记（纯文字）
const storage = require('../../utils/storage');
const validate = require('../../utils/validate');
const date = require('../../utils/date');
Page({
  data: { date: '', content: '' },
  onLoad(o) {
    this.setData({ date: o.date || date.today() });
    const entry = storage.getDiaries(storage.KEYS.WEALTH_DIARIES)[this.data.date];
    if (entry) this.setData({ content: entry.content || '' });
  },
  onInput(e) { this.setData({ content: e.detail.value }); },
  onSave() {
    validate.required(this.data.content, '日记内容');
    storage.saveDiary(storage.KEYS.WEALTH_DIARIES, this.data.date, this.data.content);
    wx.showToast({ title: '已保存' });
    wx.navigateBack();
  }
});
