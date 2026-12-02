// 打卡行组件：主子项双向联动
// 规则：H01/H06 全部子项完成；H02 至少一项；H03/H04/H05/H07 单值
const calc = require('../../utils/calc');

Component({
  properties: {
    code: { type: String, value: '' },
    title: { type: String, value: '' },
    subtitle: { type: String, value: '' },
    // value: 单项数据（boolean 或对象）
    value: { type: null, value: false },
    // subs: 子项定义 [{ key, label }]
    subs: { type: Array, value: [] }
  },

  data: {
    mainChecked: false,
    subState: {}
  },

  observers: {
    'value, subs': function (value, subs) {
      this.syncFromValue(value, subs);
    }
  },

  methods: {
    syncFromValue(value, subs) {
      const mainChecked = calc.isHComplete(value, this.data.code);
      const subState = {};
      (subs || []).forEach(s => {
        subState[s.key] = (value && typeof value === 'object') ? !!value[s.key] : value === true;
      });
      this.setData({ mainChecked, subState });
    },

    // 主项勾选切换
    onMainChange(e) {
      const checked = e.detail.value;
      const newValue = calc.subsFromMain(this.data.code, checked);
      this.triggerEvent('change', { code: this.data.code, value: newValue });
    },

    // 子项勾选切换
    onSubChange(e) {
      const key = e.currentTarget.dataset.key;
      const checked = e.detail.value;
      const prev = this.data.value;
      const next = (prev && typeof prev === 'object') ? Object.assign({}, prev) : {};
      next[key] = checked;
      // 若任一子项被操作，需把其他未定义子项补 false
      (this.data.subs || []).forEach(s => {
        if (next[s.key] === undefined) next[s.key] = false;
      });
      this.triggerEvent('change', { code: this.data.code, value: next });
    }
  }
});
