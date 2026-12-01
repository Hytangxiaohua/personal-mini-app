// services/selectors.js —— 首页看板与跨模块汇总计算（S6）
const { today, monthKey } = require('../utils/date')

function getStore() {
  return getApp().globalData.store
}

// 今日待办进度
function todoSummary() {
  const store = getStore()
  const todos = store.list('work', 'todos').filter(t => t.date === today())
  const done = todos.filter(t => t.done).length
  return { total: todos.length, done, percent: todos.length ? Math.round(done / todos.length * 100) : 0 }
}

// 今日健康打卡完成项数（作息/运动/冥想/护肤/梳头/饮食/拍打 计为 7 项打卡）
function healthCheckSummary() {
  const store = getStore()
  const t = today()
  const has = (section, module) => store.list(section, module).some(r => r.date === t)
  const checks = [
    has('health', 'sleep'),
    has('health', 'exercise'),
    has('health', 'meditation'),
    has('health', 'skincare'),
    has('health', 'combing'),
    has('health', 'diet'),
    has('health', 'tapping')
  ]
  const done = checks.filter(Boolean).length
  return { done, total: checks.length, percent: Math.round(done / checks.length * 100) }
}

// 最近一次身体状态打分
function latestScore() {
  const store = getStore()
  const arr = store.list('health', 'score')
  return arr.length ? arr[0].score : null
}

// 今日作息、运动是否完成
function todayHealthDone() {
  const store = getStore()
  const t = today()
  return {
    sleep: store.list('health', 'sleep').some(r => r.date === t),
    exercise: store.list('health', 'exercise').some(r => r.date === t)
  }
}

// 创富速览：今日收支结余、资产总额（收入-支出累计）、本月副业收入
function wealthSummary() {
  const store = getStore()
  const t = today()
  const mk = monthKey()
  let todayBalance = 0
  let totalAsset = 0
  let monthSideIncome = 0

  store.list('wealth', 'accounts').forEach(a => {
    const val = Number(a.amount) || 0
    totalAsset += a.type === 'income' ? val : -val
    if (a.date === t) todayBalance += a.type === 'income' ? val : -val
  })
  store.list('wealth', 'sideIncome').forEach(s => {
    const val = Number(s.amount) || 0
    totalAsset += val
    if (monthKey(s.date) === mk) monthSideIncome += val
  })
  return { todayBalance, totalAsset, monthSideIncome }
}

// 日记完成状态：健康觉察日记、财富日记今日是否已写
function diaryStatus() {
  const store = getStore()
  const t = today()
  return {
    health: store.list('health', 'diary').some(r => r.date === t),
    wealth: store.list('wealth', 'diary').some(r => r.date === t)
  }
}

module.exports = {
  todoSummary, healthCheckSummary, latestScore, todayHealthDone, wealthSummary, diaryStatus
}
