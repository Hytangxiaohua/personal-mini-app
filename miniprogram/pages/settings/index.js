// 备份设置页：导出/导入/清空 + 二次确认 + 版本兼容 + dev 示例数据
const storage = require('../../utils/storage');
const validate = require('../../utils/validate');

Page({
  data: {
    showDevTools: false,
    lastExport: ''
  },

  onLoad() {
    // dev 环境显示示例数据按钮，正式版隐藏
    let isDev = true;
    try {
      isDev = (typeof __wxConfig !== 'undefined' && __wxConfig.envVersion !== 'release');
    } catch (e) { isDev = true; }
    this.setData({ showDevTools: isDev });
  },

  // 导出备份：写文件 + 发起分享
  onExport() {
    const backup = storage.exportAll();
    const json = JSON.stringify(backup, null, 2);
    const filePath = wx.env.USER_DATA_PATH + '/backup-v' + backup.version + '.json';
    const fm = wx.getFileSystemManager();
    fm.writeFile({
      filePath, data: json, encoding: 'utf8',
      success: () => {
        wx.shareFileMessage({
          filePath,
          fileName: '个人工作台备份-v' + backup.version + '.json',
          success: () => { this.setData({ lastExport: backup.exportedAt }); }
        });
      },
      fail: () => wx.showToast({ title: '导出失败' })
    });
  },

  // 导入备份：从聊天选文件 → 校验版本 → 二次确认 → 恢复
  onImport() {
    wx.chooseMessageFile({
      count: 1, type: 'file', extension: ['json'],
      success: (res) => {
        const file = res.tempFiles[0];
        const fm = wx.getFileSystemManager();
        fm.readFile({
          filePath: file.path, encoding: 'utf8',
          success: (data) => {
            let backup;
            try { backup = JSON.parse(data.data); }
            catch (e) { wx.showToast({ title: '文件格式错误' }); return; }

            if (!storage.isVersionCompatible(backup)) {
              wx.showModal({
                title: '版本不兼容',
                content: '备份版本(' + backup.version + ')高于当前版本，无法导入',
                showCancel: false
              });
              return;
            }

            wx.showModal({
              title: '确认导入',
              content: '导入将覆盖当前全部数据，建议先导出当前备份。确认继续？',
              success: (r) => {
                if (r.confirm) {
                  storage.importAll(backup);
                  wx.showToast({ title: '导入成功' });
                  wx.navigateBack();
                }
              }
            });
          },
          fail: () => wx.showToast({ title: '读取文件失败' })
        });
      },
      fail: (err) => {
        if (err.errMsg && err.errMsg.indexOf('cancel') < 0) wx.showToast({ title: '选择文件失败' });
      }
    });
  },

  // 清空数据：二次确认
  onClear() {
    wx.showModal({
      title: '确认清空',
      content: '将清空全部数据且不可恢复，请务必先导出备份。确认清空？',
      success: (r) => {
        if (r.confirm) { storage.clearAll(); wx.showToast({ title: '已清空' }); }
      }
    });
  },

  // dev 示例数据（仅开发版）
  onFillDemo() {
    wx.showModal({
      title: '填充示例数据',
      content: '将覆盖当前数据，仅用于开发调试。确认？',
      success: (r) => {
        if (!r.confirm) return;
        storage.clearAll();
        const today = new Date();
        const ds = (n) => {
          const d = new Date(today); d.setDate(d.getDate() + n);
          return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        };
        storage.saveDayCheckins(ds(0), { H01: { early: true, sleep: true }, H02: { run: true }, H03: true });
        storage.saveAssetBase({ amountCents: 1000000, updatedAt: ds(0) });
        storage.saveRecord({ id: 'demo1', date: ds(0), type: 'income', category: '副业收入', amountCents: 30000, note: '示例稿费' });
        storage.saveRecord({ id: 'demo2', date: ds(0), type: 'expense', category: '餐饮', amountCents: 2500, note: '示例午餐' });
        storage.saveGoal({ id: 'demog', name: '攒钱目标', currentCents: 500000, targetCents: 1000000, nextFollowUp: ds(5), focus: true });
        storage.saveDiary(storage.KEYS.HEALTH_DIARIES, ds(0), '示例觉察日记');
        wx.showToast({ title: '示例数据已填充' });
      }
    });
  }
});
