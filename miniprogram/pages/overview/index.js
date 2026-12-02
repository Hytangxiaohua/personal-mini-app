// P0 总览首页：5 卡数据汇聚 + 分发跳转
// 总览自身不存储业务数据，全部从各源模块读取聚合
const storage = require('../../utils/storage');
const calc = require('../../utils/calc');
const date = require('../../utils/date');
const validate = require('../../utils/validate');

Page({
  data: {
    today: '',
    // O-01 今日概览
    todoTotal: 0, todoDone: 0, todoProgress: 0,
    checkinDone: 0, checkinTotal: 7,
    focusGoal: null, focusOverdue: false,
    // O-02 健康速览
    latestScore: null,
    todayRoutineDone: false, todayExerciseDone: false,
    // O-03 创富速览
    todayBalance: '0.00', assetTotal: '0.00', monthSideIncome: '0.00',
    // O-04 日记入口
    selfDiaryWritten: false, wealthDiaryWritten: false
  },

  onShow() { this.refresh(); },

  refresh() {
    const today = date.today();
    const month = date.currentMonth();

    // O-01 待办
    const todos = storage.getList(storage.KEYS.WORK_TODOS);
    const todoDone = todos.filter(t => t.done).length;

    // O-01 健康打卡
    const count = calc.getCheckinCount(storage.getCheckins(), today);
    const day = storage.getDayCheckins(today);

    // O-01 焦点目标
    const goals = storage.getGoals();
    const focus = calc.getFocusGoal(goals);
    const focusGoal = focus ? Object.assign({}, focus, {
      currentYuan: validate.centsToYuan(focus.currentCents),
      targetYuan: validate.centsToYuan(focus.targetCents),
      percent: calc.getGoalProgressPercent(focus)
    }) : null;

    // O-02 健康速览
    const latestScore = storage.getLatestBodyScore();

    // O-03 创富速览
    const records = storage.getRecords();
    const base = storage.getAssetBase();

    // O-04 日记
    const selfDiary = storage.getDiaries(storage.KEYS.HEALTH_DIARIES);
    const wealthDiary = storage.getDiaries(storage.KEYS.WEALTH_DIARIES);

    this.setData({
      today,
      todoTotal: todos.length,
      todoDone,
      todoProgress: todos.length ? Math.round(todoDone / todos.length * 100) : 0,
      checkinDone: count.done,
      checkinTotal: count.total,
      focusGoal,
      focusOverdue: !!(focus && focus.nextFollowUp && date.isOverdue(focus.nextFollowUp, today)),
      latestScore,
      todayRoutineDone: calc.isHComplete(day.H01, 'H01'),
      todayExerciseDone: calc.isHComplete(day.H02, 'H02'),
      todayBalance: validate.centsToYuan(calc.getTodayBalanceCents(records, today)),
      assetTotal: validate.centsToYuan(calc.getAssetTotalCents(base, records)),
      monthSideIncome: validate.centsToYuan(calc.getMonthSideIncomeCents(records, month)),
      selfDiaryWritten: calc.hasDiary(selfDiary, today),
      wealthDiaryWritten: calc.hasDiary(wealthDiary, today)
    });
  },

  // 8 条跳转规则
  goWork() { wx.switchTab({ url: '/pages/work/index' }); },
  goHealth() { wx.switchTab({ url: '/pages/health/index' }); },
  goWealth() { wx.switchTab({ url: '/pages/wealth/index' }); },
  goLife() { wx.switchTab({ url: '/pages/life/index' }); },
  goFocusGoal() { wx.navigateTo({ url: '/pages/wealth/goal-edit?id=' + this.data.focusGoal.id }); },
  goSelfDiary() { wx.navigateTo({ url: '/pages/health/diary-edit' }); },
  goWealthDiary() { wx.navigateTo({ url: '/pages/wealth/diary-edit' }); },
  goSettings() { wx.navigateTo({ url: '/pages/settings/index' }); }
});
