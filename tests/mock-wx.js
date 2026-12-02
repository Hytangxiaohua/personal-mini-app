// 模拟微信运行环境，让小程序 utils 可在 Node 下直接测试
class MockWx {
  constructor() {
    this.store = {};
    this.modals = [];      // 记录 showModal 调用，供断言
    this.toasts = [];
    this.navCalls = [];    // 记录跳转调用
    this.savedFiles = [];
    this.pickedFiles = [];
    this.failNextChoose = false;
  }

  getStorageSync(key) {
    return Object.prototype.hasOwnProperty.call(this.store, key) ? this.store[key] : '';
  }
  setStorageSync(key, value) { this.store[key] = value; }
  removeStorageSync(key) { delete this.store[key]; }
  clearStorageSync() { this.store = {}; }

  getStorageInfoSync() {
    return { keys: Object.keys(this.store) };
  }

  showModal(opts) {
    this.modals.push(opts);
    // 默认模拟用户点"确认"；可被测试覆盖 confirmModalResult
    if (opts.success) opts.success({ confirm: this.modalConfirm !== false, cancel: this.modalConfirm === false });
  }
  showToast(opts) { this.toasts.push(opts); }

  navigateTo(opts) { this.navCalls.push({ type: 'navigateTo', ...opts }); }
  switchTab(opts) { this.navCalls.push({ type: 'switchTab', ...opts }); }
  navigateBack(opts) { this.navCalls.push({ type: 'navigateBack', ...opts }); }
  redirectTo(opts) { this.navCalls.push({ type: 'redirectTo', ...opts }); }

  getFileSystemManager() {
    const self = this;
    return {
      writeFile(opts) {
        self.savedFiles.push({ path: opts.filePath, data: opts.data });
        if (opts.success) opts.success();
      },
      readFile(opts) {
        const f = self.pickedFiles.find(x => x.path === opts.filePath);
        if (f && opts.success) opts.success({ data: f.data });
        else if (opts.fail) opts.fail(new Error('file not found'));
      }
    };
  }
  env = { USER_DATA_PATH: '/tmp' };

  chooseMessageFile(opts) {
    if (this.failNextChoose) {
      this.failNextChoose = false;
      if (opts.fail) opts.fail({ errMsg: 'chooseMessageFile:fail cancel' });
      return;
    }
    if (opts.success) opts.success({ tempFiles: this.pickedFiles });
  }
  shareFileMessage(opts) { if (opts.success) opts.success(); }

  // 测试辅助
  reset() {
    this.store = {};
    this.modals = [];
    this.toasts = [];
    this.navCalls = [];
    this.savedFiles = [];
    this.pickedFiles = [];
    this.modalConfirm = undefined;
    this.failNextChoose = false;
  }
}

const mock = new MockWx();
global.wx = mock;
module.exports = mock;
