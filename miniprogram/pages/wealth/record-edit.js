// F-01/F-02 记账编辑页：副业快捷录入 + 日常收支
const storage = require('../../utils/storage');
const validate = require('../../utils/validate');
const date = require('../../utils/date');

const CATEGORIES_INCOME = ['副业收入', '工资', '其他收入'];
const CATEGORIES_EXPENSE = ['餐饮', '交通', '购物', '其他支出'];

Page({
  data: {
    id: '',
    type: 'expense',
    amountYuan: '',
    category: '餐饮',
    date: '',
    note: '',
    categories: CATEGORIES_EXPENSE,
    incomeCats: CATEGORIES_INCOME,
    expenseCats: CATEGORIES_EXPENSE,
    isQuickSide: false
  },

  onLoad(options) {
    const today = date.today();
    this.setData({ date: today });
    // 副业快捷入口：预填分类与类型
    if (options.quick === 'side') {
      this.setData({ type: 'income', category: '副业收入', isQuickSide: true });
    }
    // 编辑已有记录
    if (options.id) {
      const r = storage.getRecords().find(x => x.id === options.id);
      if (r) {
        this.setData({
          id: r.id, type: r.type, amountYuan: validate.centsToYuan(r.amountCents),
          category: r.category, date: r.date, note: r.note || ''
        });
      }
    }
  },

  onTypeChange(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      type,
      category: type === 'income' ? CATEGORIES_INCOME[0] : CATEGORIES_EXPENSE[0]
    });
  },
  onCategoryChange(e) { this.setData({ category: e.currentTarget.dataset.cat }); },
  onAmountInput(e) { this.setData({ amountYuan: e.detail.value }); },
  onDateChange(e) { this.setData({ date: e.detail.value }); },
  onNoteInput(e) { this.setData({ note: e.detail.value }); },

  onSave() {
    validate.required(this.data.amountYuan, '金额');
    validate.required(this.data.category, '分类');
    const amountCents = validate.yuanToCents(this.data.amountYuan);
    const record = {
      id: this.data.id || 'r_' + Date.now(),
      type: this.data.type,
      category: this.data.category,
      amountCents,
      date: this.data.date || date.today(),
      note: this.data.note,
      createdAt: Date.now()
    };
    storage.saveRecord(record);
    wx.showToast({ title: '已保存' });
    wx.navigateBack();
  },

  onDelete() {
    if (!this.data.id) return;
    const self = this;
    wx.showModal({
      title: '确认删除', content: '删除后不可恢复',
      success(res) {
        if (res.confirm) { storage.deleteRecord(self.data.id); wx.navigateBack(); }
      }
    });
  }
});
