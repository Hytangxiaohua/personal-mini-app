// P2 生活主页：6 项宫格入口
const ITEMS = [
  { type: 'L01', title: '日常事项', desc: '习惯打卡' },
  { type: 'L02', title: '生活记事', desc: '随手记' },
  { type: 'L03', title: '家庭育儿', desc: '安排' },
  { type: 'L04', title: '休闲爱好', desc: '兴趣' },
  { type: 'L05', title: '微笑拍照', desc: '正向瞬间' },
  { type: 'L06', title: '深度链接', desc: '人际关系' }
];
Page({
  data: { items: ITEMS },
  goItem(e) {
    const type = e.currentTarget.dataset.type;
    if (type === 'L06') wx.navigateTo({ url: '/pages/life/deep-link' });
    else wx.navigateTo({ url: '/pages/life/record-list?type=' + type });
  }
});
