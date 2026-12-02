// F-04 目标列表页
const storage = require('../../utils/storage');
const calc = require('../../utils/calc');
const validate = require('../../utils/validate');

Page({
  data: { goals: [] },
  onShow() { this.refresh(); },
  refresh() {
    const goals = storage.getGoals().map(g => Object.assign({}, g, {
      currentYuan: validate.centsToYuan(g.currentCents),
      targetYuan: validate.centsToYuan(g.targetCents),
      percent: calc.getGoalProgressPercent(g)
    }));
    this.setData({ goals });
  },
  addGoal() { wx.navigateTo({ url: '/pages/wealth/goal-edit' }); },
  editGoal(e) { wx.navigateTo({ url: '/pages/wealth/goal-edit?id=' + e.currentTarget.dataset.id }); },
  setFocus(e) {
    storage.setFocusGoal(e.currentTarget.dataset.id);
    this.refresh();
  }
});
