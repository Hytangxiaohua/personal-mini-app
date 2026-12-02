// H-09 身体状态打分（1-10）
const storage = require('../../utils/storage');
const validate = require('../../utils/validate');
const date = require('../../utils/date');
Page({
  data: { date: '', score: 5 },
  onLoad(o) {
    this.setData({ date: o.date || date.today() });
    const s = storage.getBodyScores()[this.data.date];
    if (s) this.setData({ score: s });
  },
  onChange(e) { this.setData({ score: e.detail.value }); },
  onSave() {
    validate.validScore(this.data.score);
    storage.saveBodyScore(this.data.date, Number(this.data.score));
    wx.showToast({ title: '已记录' });
    wx.navigateBack();
  }
});
