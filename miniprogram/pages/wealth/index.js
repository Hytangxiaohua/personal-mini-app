// P4 创富主页：三数概览 + 4 项功能入口
const storage = require('../../utils/storage');
const calc = require('../../utils/calc');
const date = require('../../utils/date');
const validate = require('../../utils/validate');

Page({
  data: {
    today: '',
    month: '',
    todayBalance: '0.00',
    assetTotal: '0.00',
    monthSideIncome: '0.00',
    records: [],
    showBaseEditor: false,
    baseYuan: ''
  },

  onShow() { this.refresh(); },

  refresh() {
    const today = date.today();
    const month = date.currentMonth();
    const records = storage.getRecords().slice().sort((a, b) => (b.date > a.date ? 1 : -1));
    const base = storage.getAssetBase();
    this.setData({
      today, month, records,
      todayBalance: validate.centsToYuan(calc.getTodayBalanceCents(records, today)),
      assetTotal: validate.centsToYuan(calc.getAssetTotalCents(base, records)),
      monthSideIncome: validate.centsToYuan(calc.getMonthSideIncomeCents(records, month))
    });
  },

  // F-01 副业快捷录入
  goSideQuick() { wx.navigateTo({ url: '/pages/wealth/record-edit?quick=side' }); },
  goRecordEdit() { wx.navigateTo({ url: '/pages/wealth/record-edit' }); },
  editRecord(e) { wx.navigateTo({ url: '/pages/wealth/record-edit?id=' + e.currentTarget.dataset.id }); },
  goGoals() { wx.navigateTo({ url: '/pages/wealth/goal-list' }); },
  goDiary() { wx.navigateTo({ url: '/pages/wealth/diary-edit' }); },

  // 资产基准
  toggleBaseEditor() {
    this.setData({ showBaseEditor: !this.data.showBaseEditor, baseYuan: validate.centsToYuan(storage.getAssetBase().amountCents) });
  },
  onBaseInput(e) { this.setData({ baseYuan: e.detail.value }); },
  saveBase() {
    validate.required(this.data.baseYuan, '资产基准');
    storage.saveAssetBase({
      amountCents: validate.yuanToCents(this.data.baseYuan),
      updatedAt: date.today()
    });
    this.setData({ showBaseEditor: false });
    this.refresh();
    wx.showToast({ title: '基准已更新' });
  }
});
