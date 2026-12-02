// Storage Key 字典（一次建全，13 个 Key）
const KEYS = {
  META_VERSION: 'meta.version',
  META_ASSET_BASE: 'meta.assetBase',
  HEALTH_CHECKINS: 'health.checkins',
  HEALTH_DIARIES: 'health.diaries',
  HEALTH_BODY_SCORES: 'health.bodyScores',
  FINANCE_RECORDS: 'finance.records',
  FINANCE_GOALS: 'finance.goals',
  WORK_TODOS: 'work.todos',
  WORK_PROJECTS: 'work.projects',
  WORK_LOGS: 'work.logs',
  LIFE_RECORDS: 'life.records',
  LIFE_DEEP_LINKS: 'life.deepLinks',
  WEALTH_DIARIES: 'wealth.diaries'
};

const DATA_VERSION = 1;

// 所有 Key 的默认值（空数据）
function defaults() {
  return {
    [KEYS.META_VERSION]: DATA_VERSION,
    [KEYS.META_ASSET_BASE]: { amountCents: 0, updatedAt: '' },
    [KEYS.HEALTH_CHECKINS]: {},
    [KEYS.HEALTH_DIARIES]: {},
    [KEYS.HEALTH_BODY_SCORES]: {},
    [KEYS.FINANCE_RECORDS]: [],
    [KEYS.FINANCE_GOALS]: [],
    [KEYS.WORK_TODOS]: [],
    [KEYS.WORK_PROJECTS]: [],
    [KEYS.WORK_LOGS]: [],
    [KEYS.LIFE_RECORDS]: [],
    [KEYS.LIFE_DEEP_LINKS]: { events: [], profiles: [] },
    [KEYS.WEALTH_DIARIES]: {}
  };
}

module.exports = { KEYS, DATA_VERSION, defaults };
