// S5 备份设置测试（A-23~A-27, A-15/A-16）
const T = require('./runner');
const mock = require('./mock-wx');

function loadPage(file) {
  let def = null;
  global.Page = (d) => { def = d; };
  delete require.cache[require.resolve(file)];
  require(file);
  return def;
}
function makePage(def) {
  const p = Object.assign({}, def);
  p.data = JSON.parse(JSON.stringify(def.data));
  p.setData = function (patch) { Object.assign(this.data, patch); };
  return p;
}

const storage = require('../miniprogram/utils/storage');
const file = '../miniprogram/pages/settings/index.js';

T.describe('S5 导出备份（A-23）', () => {
  T.it('导出生成含 version 与全量数据的文件', () => {
    mock.reset(); storage.initAll();
    storage.saveRecord({ id: 'r1', date: '2026-12-01', type: 'income', amountCents: 100 });
    const p = makePage(loadPage(file));
    p.onExport();
    T.eq(mock.savedFiles.length, 1);
    const parsed = JSON.parse(mock.savedFiles[0].data);
    T.eq(parsed.version, 1);
    T.eq(Object.keys(parsed.data).length, 13);
    T.eq(parsed.data['finance.records'].length, 1);
    T.ok(mock.savedFiles[0].path.indexOf('backup-v1.json') >= 0);
  });
});

T.describe('S5 导入恢复（A-24/A-25/A-27）', () => {
  T.it('导入后数据完整恢复', () => {
    mock.reset(); storage.initAll();
    storage.saveRecord({ id: 'r1', date: '2026-12-01', type: 'income', amountCents: 500 });
    const backup = storage.exportAll();
    storage.clearAll();
    mock.pickedFiles = [{ path: '/tmp/b.json', data: JSON.stringify(backup) }];
    const p = makePage(loadPage(file));
    p.onImport();
    T.eq(mock.modals.length, 1, '应弹二次确认');
    T.eq(mock.modals[0].title, '确认导入');
    T.eq(storage.getRecords().length, 1);
    T.eq(storage.getRecords()[0].amountCents, 500);
  });

  T.it('取消确认不覆盖', () => {
    mock.reset(); storage.initAll();
    storage.saveRecord({ id: 'new', date: '2026-12-01', type: 'income', amountCents: 999 });
    const backup = storage.exportAll();
    backup.data['finance.records'] = [{ id: 'old', date: '2026-11-01', type: 'income', amountCents: 1 }];
    mock.pickedFiles = [{ path: '/tmp/b.json', data: JSON.stringify(backup) }];
    mock.modalConfirm = false;
    const p = makePage(loadPage(file));
    p.onImport();
    T.eq(storage.getRecords()[0].id, 'new', '取消后数据被覆盖');
  });

  T.it('版本不兼容给出提示且不导入', () => {
    mock.reset(); storage.initAll();
    storage.saveRecord({ id: 'keep', date: '2026-12-01', type: 'income', amountCents: 100 });
    mock.pickedFiles = [{ path: '/tmp/b.json', data: JSON.stringify({ version: 99, data: { 'finance.records': [] } }) }];
    const p = makePage(loadPage(file));
    p.onImport();
    T.eq(mock.modals[0].title, '版本不兼容');
    T.eq(storage.getRecords().length, 1);
  });

  T.it('格式错误的 JSON 不崩溃', () => {
    mock.reset(); storage.initAll();
    mock.pickedFiles = [{ path: '/tmp/b.json', data: 'not json' }];
    const p = makePage(loadPage(file));
    p.onImport();
    T.ok(mock.toasts.some(t => t.title === '文件格式错误'));
  });
});

T.describe('S5 清空数据（A-26）', () => {
  T.it('清空需二次确认，取消则保留', () => {
    mock.reset(); storage.initAll();
    storage.saveRecord({ id: 'r1', date: '2026-12-01', type: 'income', amountCents: 100 });
    mock.modalConfirm = false;
    const p = makePage(loadPage(file));
    p.onClear();
    T.eq(mock.modals[0].title, '确认清空');
    T.eq(storage.getRecords().length, 1);
  });
  T.it('确认后清空为默认空数据', () => {
    mock.modalConfirm = true;
    const p = makePage(loadPage(file));
    p.onClear();
    T.deepEq(storage.getRecords(), []);
  });
});

T.describe('S5 持久化（A-15/A-16）', () => {
  T.it('写入后数据存于 storage，重开可读取（模拟）', () => {
    mock.reset(); storage.initAll();
    storage.saveRecord({ id: 'persist', date: '2026-12-01', type: 'income', amountCents: 123 });
    // 模拟重新打开：新建 storage 模块实例读取同一 mock store
    delete require.cache[require.resolve('../miniprogram/utils/storage')];
    const s2 = require('../miniprogram/utils/storage');
    T.eq(s2.getRecords()[0].id, 'persist');
  });
});
