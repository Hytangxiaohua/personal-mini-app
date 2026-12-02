// F-04 目标详情/编辑页
const storage = require('../../utils/storage');
const validate = require('../../utils/validate');

const TYPES = ['攒钱', '副业', '资产里程碑'];

Page({
  data: {
    id: '', name: '', type: '攒钱',
    currentYuan: '', targetYuan: '', nextFollowUp: '', focus: false,
    types: TYPES
  },
  onLoad(options) {
    if (options.id) {
      const g = storage.getGoals().find(x => x.id === options.id);
      if (g) {
        this.setData({
          id: g.id, name: g.name, type: g.type || '攒钱',
          currentYuan: validate.centsToYuan(g.currentCents),
          targetYuan: validate.centsToYuan(g.targetCents),
          nextFollowUp: g.nextFollowUp || '', focus: !!g.focus
        });
      }
    }
  },
  onInput(e) { this.setData({ [e.currentTarget.dataset.field]: e.detail.value }); },
  onTypeChange(e) { this.setData({ type: e.currentTarget.dataset.type }); },
  onFocusChange(e) { this.setData({ focus: e.detail.value }); },
  onSave() {
    validate.required(this.data.name, '目标名称');
    validate.required(this.data.targetYuan, '目标值');
    const goal = {
      id: this.data.id || 'g_' + Date.now(),
      name: this.data.name, type: this.data.type,
      currentCents: validate.yuanToCents(this.data.currentYuan),
      targetCents: validate.yuanToCents(this.data.targetYuan),
      nextFollowUp: this.data.nextFollowUp, focus: this.data.focus
    };
    storage.saveGoal(goal);
    if (goal.focus) storage.setFocusGoal(goal.id);
    wx.navigateBack();
  },
  onDelete() {
    if (!this.data.id) return;
    const self = this;
    wx.showModal({
      title: '确认删除', content: '删除后不可恢复',
      success(res) { if (res.confirm) { storage.deleteGoal(self.data.id); wx.navigateBack(); } }
    });
  }
});
