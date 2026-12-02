// P3 健康主页：7 项打卡表（H-01~H-07）+ 日记/打分入口
const storage = require('../../utils/storage');
const calc = require('../../utils/calc');
const date = require('../../utils/date');

// 7 项打卡定义
const ITEMS = [
  { code: 'H01', title: '作息', subtitle: '早起 + 睡眠均记录',
    subs: [{ key: 'early', label: '早起' }, { key: 'sleep', label: '睡眠' }] },
  { code: 'H02', title: '运动', subtitle: '晒太阳 / 慢跑 / 八段锦，至少一项',
    subs: [{ key: 'sun', label: '晒太阳' }, { key: 'run', label: '慢跑' }, { key: 'eight', label: '八段锦' }] },
  { code: 'H03', title: '正念冥想', subtitle: '当日打卡', subs: [] },
  { code: 'H04', title: '护肤', subtitle: '古法美颜', subs: [] },
  { code: 'H05', title: '梳头', subtitle: '当日打卡', subs: [] },
  { code: 'H06', title: '饮食', subtitle: '饮水 + 三餐均完成',
    subs: [{ key: 'water', label: '饮水达标' }, { key: 'meals', label: '三餐已记录' }] },
  { code: 'H07', title: '睡前经络拍打', subtitle: '当日打卡', subs: [] }
];

Page({
  data: {
    today: '',
    items: ITEMS,
    dayData: {},
    done: 0,
    total: 7,
    progress: 0
  },

  onLoad() {
    this.setData({ today: date.today() });
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const dayData = storage.getDayCheckins(this.data.today);
    const count = calc.getCheckinCount(storage.getCheckins(), this.data.today);
    this.setData({
      dayData,
      done: count.done,
      total: count.total,
      progress: Math.round(count.done / count.total * 100)
    });
  },

  // checkin-row 的 change 事件
  onCheckinChange(e) {
    const { code, value } = e.detail;
    const dayData = Object.assign({}, this.data.dayData);
    dayData[code] = value;
    storage.saveDayCheckins(this.data.today, dayData);
    this.refresh();
  },

  goDiary() { wx.navigateTo({ url: '/pages/health/diary-edit' }); },
  goBodyScore() { wx.navigateTo({ url: '/pages/health/body-score' }); }
});

module.exports = { ITEMS };
