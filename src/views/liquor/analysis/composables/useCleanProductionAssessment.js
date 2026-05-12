import { ref, computed, provide, inject } from 'vue'

/**
 * 清洁生产评价指标 共享状态 + 计算公式
 *
 * 公式参照：
 *  5-1：隶属函数 Y_gk(x_ij) ∈ {0, 100}
 *       若指标实际评级层次 ≤ 目标级别（即更优），返回 100，否则 0
 *  5-2：综合评价指数 Y_gk = Σ(w_i · Σ(w_ij' · Y_gk(x_ij)))
 *       其中 w_i = 一级指标权重，w_ij' = 调整后的二级指标权重
 *  5-3：调整后二级指标权重 w_ij' = w_ij / Σw_ij（仅对该一级类别下"已评级"的指标求和）
 *
 * 整体清洁生产水平判定（依据 GB/T 33761、行业评价标准）：
 *  Ⅰ级（先进/标杆）：YⅠ ≥ 85 ∧ 限定性指标全部 Ⅰ级 ∧ 非限定性指标全部 Ⅱ级及以上
 *  Ⅱ级（准入水平）：YⅡ ≥ 85 ∧ 限定性指标全部 Ⅱ级及以上
 *  Ⅲ级（一般水平）：YⅢ = 100
 *  不达标：以上均不满足
 */

const KEY = Symbol('liquor-clean-production-assessment')

// 一级指标权重 来自 T/CAEPI 92-2024 表 1（图 1/2/3）
export const CATEGORY_WEIGHT_MAP = {
  生产工艺及装备: 0.1,
  能源消耗: 0.1,
  水资源消耗: 0.1,
  '原/辅料消耗': 0.05,
  资源综合利用: 0.15,
  污染物产生与排放: 0.1,
  碳排放: 0.1,
  产品特征: 0.1,
  清洁生产管理: 0.2,
}

// 评级层次：数字越小越优
const LEVEL_RANK = { 'Ⅰ级': 1, 'Ⅱ级': 2, 'Ⅲ级': 3, 不达标: 4 }
const TARGET_RANK = { 'Ⅰ级': 1, 'Ⅱ级': 2, 'Ⅲ级': 3 }

export const ALL_LEVELS = ['Ⅰ级', 'Ⅱ级', 'Ⅲ级', '不达标']

/* ====== 公式 5-1：隶属函数 ====== */
export function membershipFunction(level, targetLevel) {
  if (!level || level === '不达标') return 0
  const a = LEVEL_RANK[level]
  const t = TARGET_RANK[targetLevel]
  if (!a || !t) return 0
  return a <= t ? 100 : 0
}

/* ====== 公式 5-2 + 5-3：综合评价指数 Y_gk ====== */
export function calcEvaluationIndex(indicators, targetLevel) {
  const groups = {}
  indicators.forEach((ind) => {
    const key = ind.categoryName
    if (!groups[key]) groups[key] = []
    groups[key].push(ind)
  })

  let total = 0
  Object.values(groups).forEach((catInds) => {
    const cw = Number(catInds[0]?.categoryWeight || 0)
    if (cw === 0) return
    const filled = catInds.filter((i) => !!i.finalLevel)
    if (filled.length === 0) return
    const wSum = filled.reduce((s, i) => s + Number(i.weight || 0), 0)
    if (wSum === 0) return

    let categoryScore = 0
    filled.forEach((i) => {
      const adjusted = Number(i.weight) / wSum
      const m = membershipFunction(i.finalLevel, targetLevel)
      categoryScore += adjusted * m
    })

    total += cw * categoryScore
  })

  return total
}

/* ====== 整体水平判定 ====== */
export function determineOverallLevel({ y1, y2, y3, indicators }) {
  const limiting = indicators.filter(isKey)
  const nonLimiting = indicators.filter((i) => !isKey(i))
  const limFilled = limiting.filter((i) => !!i.finalLevel)
  const nonLimFilled = nonLimiting.filter((i) => !!i.finalLevel)
  const allFilled = indicators.every((i) => !!i.finalLevel)

  if (y1 >= 85) {
    const limMeetI =
      limFilled.length === limiting.length &&
      limFilled.every((i) => i.finalLevel === 'Ⅰ级')
    const nonLimMeetII =
      nonLimFilled.every((i) => ['Ⅰ级', 'Ⅱ级'].includes(i.finalLevel))
    if (allFilled && limMeetI && nonLimMeetII) return 'Ⅰ级'
  }

  if (y2 >= 85) {
    const limMeetII =
      limFilled.length === limiting.length &&
      limFilled.every((i) => ['Ⅰ级', 'Ⅱ级'].includes(i.finalLevel))
    if (allFilled && limMeetII) return 'Ⅱ级'
  }

  if (y3 === 100 && allFilled) return 'Ⅲ级'

  return allFilled ? '不达标' : '待评估'
}

export function isKey(row) {
  return typeof row?.indicatorName === 'string' && row.indicatorName.startsWith('*')
}

export function stripStar(name) {
  return (name || '').replace(/^\*/, '')
}

/* ====== Mock 数据（与 T/CAEPI 92-2024 表 1 完全一致） ====== */
function buildRawMock() {
  // categoryWeight 自动从 CATEGORY_WEIGHT_MAP 注入
  return [
    { categoryName: '生产工艺及装备', indicatorName: '加工方式', indicatorType: 3, weight: 0.4, level1Std: '依据 GB/T 19630 等，通过有机加工认证', level2Std: '未通过有机加工认证', level3Std: '未通过有机加工认证', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '生产工艺及装备', indicatorName: '包装环节（洗瓶、灌装、封装）自动控制系统', indicatorType: 3, weight: 0.3, level1Std: '全自动包装控制系统', level2Std: '半自动包装系统', level3Std: '采用人工包装', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '生产工艺及装备', indicatorName: '*除尘装置（筛分、原料粉碎、制曲等环节）', indicatorType: 2, weight: 0.3, level1Std: '配备粉尘回收装置', level2Std: '配备粉尘回收装置', level3Std: '配备粉尘回收装置', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '能源消耗', indicatorName: '*单位产品综合能耗 (kgce/kL)', indicatorType: 1, weight: 1.0, level1Std: '≤1500', level2Std: '≤1750', level3Std: '≤2000', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '水资源消耗', indicatorName: '单位产品生产用水量(基酒) (m³/kL)', indicatorType: 1, weight: 0.7, level1Std: '≤25', level2Std: '≤34', level3Std: '≤42', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '水资源消耗', indicatorName: '单位产品生产用水量(成品酒) (m³/kL)', indicatorType: 1, weight: 0.3, level1Std: '≤5', level2Std: '≤5.5', level3Std: '≤6', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '原/辅料消耗', indicatorName: '原材料', indicatorType: 3, weight: 0.25, level1Std: '通过绿色食品或有机产品认证', level2Std: '未通过绿色食品或有机产品认证', level3Std: '未通过绿色食品或有机产品认证', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '原/辅料消耗', indicatorName: '出酒率 (%)', indicatorType: 1, weight: 0.25, level1Std: '≥82', level2Std: '≥79', level3Std: '≥77', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '原/辅料消耗', indicatorName: '酒粮耗 (kg/kL)', indicatorType: 1, weight: 0.25, level1Std: '≤1750', level2Std: '≤1800', level3Std: '≤1900', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '原/辅料消耗', indicatorName: '酒曲耗 (kg/kL)', indicatorType: 1, weight: 0.25, level1Std: '≤1750', level2Std: '≤1800', level3Std: '≤1900', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '资源综合利用', indicatorName: '冷却水循环利用率 (%)', indicatorType: 1, weight: 0.2, level1Std: '≥90%', level2Std: '≥85%', level3Std: '≥80%', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '资源综合利用', indicatorName: '洗瓶水循环利用率 (%)', indicatorType: 1, weight: 0.2, level1Std: '≥90%', level2Std: '≥80%', level3Std: '≥70%', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '资源综合利用', indicatorName: '窖泥综合利用率 (%)', indicatorType: 1, weight: 0.2, level1Std: '100', level2Std: '90', level3Std: '80', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '资源综合利用', indicatorName: '曲草综合利用率 (%)', indicatorType: 2, weight: 0.2, level1Std: '100', level2Std: '100', level3Std: '100', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '资源综合利用', indicatorName: '酒糟综合利用率 (%)', indicatorType: 2, weight: 0.2, level1Std: '100', level2Std: '100', level3Std: '100', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '污染物产生与排放', indicatorName: '窖底水收集处置', indicatorType: 3, weight: 0.4, level1Std: '窖底水单独收集', level2Std: '窖底水与其他生产废水混合收集', level3Std: '窖底水与其他生产废水混合收集', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '污染物产生与排放', indicatorName: '单位产品废水产生量 (m³/kL)', indicatorType: 1, weight: 0.4, level1Std: '20', level2Std: '25', level3Std: '30', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '污染物产生与排放', indicatorName: '单位产品固态酒糟产生量(含水率55%计) (t/kL)', indicatorType: 1, weight: 0.2, level1Std: '≤4', level2Std: '≤5', level3Std: '≤6', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '碳排放', indicatorName: '*单位产品二氧化碳排放量 (t/kL)', indicatorType: 1, weight: 1.0, level1Std: '≤4', level2Std: '≤5', level3Std: '≤6', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '产品特征', indicatorName: '产品品质', indicatorType: 3, weight: 0.5, level1Std: '符合GB/T 10781.4 优级产品品质属性指标要求', level2Std: '符合GB/T 10781.4 一级产品品质属性指标要求', level3Std: '符合GB/T 10781.4 一级产品品质属性指标要求', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '产品特征', indicatorName: '成品酒一次交检合格率', indicatorType: 1, weight: 0.5, level1Std: '≥99%', level2Std: '≥98%', level3Std: '≥97%', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '*环境法律法规标准', indicatorType: 2, weight: 0.1, level1Std: '符合国家和地方有关环境法律、法规；污染物排放达到国家和地方排放标准；满足环境影响评价、环保"三同时"制度、总量控制和排污许可证管理要求', level2Std: '符合国家和地方有关环境法律、法规；污染物排放达到国家和地方排放标准；满足环境影响评价、环保"三同时"制度、总量控制和排污许可证管理要求', level3Std: '符合国家和地方有关环境法律、法规；污染物排放达到国家和地方排放标准；满足环境影响评价、环保"三同时"制度、总量控制和排污许可证管理要求', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '*产业政策', indicatorType: 2, weight: 0.1, level1Std: '符合国家和地方相关产业政策，不使用国家和地方明令淘汰或禁止的落后工艺和装备', level2Std: '符合国家和地方相关产业政策，不使用国家和地方明令淘汰或禁止的落后工艺和装备', level3Std: '符合国家和地方相关产业政策，不使用国家和地方明令淘汰或禁止的落后工艺和装备', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '环境管理体系', indicatorType: 3, weight: 0.05, level1Std: '按照 GB/T 24001 建立、运行环境管理体系，并获得认证；环境管理手册、程序文件及作业文件齐备', level2Std: '对生产过程中的环境因素进行控制，有严格的操作规程，建立相关方管理程序、清洁生产审核制度和各种环境管理制度', level3Std: '对生产过程中的主要环境因素进行控制，有操作规程，建立相关方管理程序和必要环境管理制度', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '一般工业固体废物处理处置', indicatorType: 2, weight: 0.1, level1Std: '按照 GB18599 相关规定对暂时不利用或者不能利用的一般工业固体废物进行贮存或处置', level2Std: '按照 GB18599 相关规定对暂时不利用或者不能利用的一般工业固体废物进行贮存或处置', level3Std: '按照 GB18599 相关规定对暂时不利用或者不能利用的一般工业固体废物进行贮存或处置', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '危险废物管理', indicatorType: 2, weight: 0.1, level1Std: '危险废物贮存、转移和处置，应按照 GB 18597、HJ 2025 及《危险废物转移管理办法》的相关规定执行', level2Std: '危险废物贮存、转移和处置，应按照 GB 18597、HJ 2025 及《危险废物转移管理办法》的相关规定执行', level3Std: '危险废物贮存、转移和处置，应按照 GB 18597、HJ 2025 及《危险废物转移管理办法》的相关规定执行', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '*清洁生产组织、管理及实施', indicatorType: 2, weight: 0.1, level1Std: '设有专门负责清洁生产的领导机构，各成员单位及主管人员职责分工明确，有至少1名环境类大专及以上学历专职管理人员；有健全的制度和奖励办法；认真组织落实', level2Std: '设有专门负责清洁生产的领导机构，各成员单位及主管人员职责分工明确，有至少1名环境类大专及以上学历专职管理人员；有健全的制度和奖励办法；认真组织落实', level3Std: '设有专门负责清洁生产的领导机构，各成员单位及主管人员职责分工明确，有至少1名环境类大专及以上学历专职管理人员；有健全的制度和奖励办法；认真组织落实', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '污染物排放监测', indicatorType: 2, weight: 0.05, level1Std: '按照排污许可证规定的方案开展监测工作，安排专人专职对监测数据进行记录、整理、统计和分析，公开信息', level2Std: '按照排污许可证规定的方案开展监测工作，安排专人专职对监测数据进行记录、整理、统计和分析，公开信息', level3Std: '按照排污许可证规定的方案开展监测工作，安排专人专职对监测数据进行记录、整理、统计和分析，公开信息', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '节能管理', indicatorType: 3, weight: 0.1, level1Std: '按照 GB/T 23331 建立、运行能源管理体系，通过第三方认证', level2Std: '按要求开展评估审计；能源计量器具配备率符合 GB 17167 三级要求', level3Std: '按要求开展评估审计；能源计量器具配备率符合 GB 17167 三级要求', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '*生产工艺用水管理', indicatorType: 3, weight: 0.1, level1Std: '用水计量器具配备率符合 GB/T 24789 三级计量要求，制定用水点位定量考核制度', level2Std: '安装二级计量仪表，制定用水点位定量考核制度', level3Std: '安装二级计量仪表，制定用水点位定量考核制度', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '温室气体排放管理', indicatorType: 3, weight: 0.1, level1Std: '按有关规定开展二氧化碳排放核算工作，通过第三方核查，并开展技术改造', level2Std: '按有关规定，开展温室气体排放核算工作', level3Std: '按有关规定，开展温室气体排放核算工作', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '环境应急管理', indicatorType: 2, weight: 0.05, level1Std: '建立、制定环境突发性事件应急预案（预案要通过相应生态环境主管部门备案）并定期演练', level2Std: '建立、制定环境突发性事件应急预案（预案要通过相应生态环境主管部门备案）并定期演练', level3Std: '建立、制定环境突发性事件应急预案（预案要通过相应生态环境主管部门备案）并定期演练', valueBefore: '', valueAfter: '', finalLevel: '' },
    { categoryName: '清洁生产管理', indicatorName: '企业环境信息披露', indicatorType: 2, weight: 0.05, level1Std: '按照《企业环境信息依法披露管理办法》要求定期开展信息公开', level2Std: '按照《企业环境信息依法披露管理办法》要求定期开展信息公开', level3Std: '按照《企业环境信息依法披露管理办法》要求定期开展信息公开', valueBefore: '', valueAfter: '', finalLevel: '' },
  ]
}

export function buildMockAssessment() {
  return buildRawMock().map((row, idx) => ({
    ...row,
    categoryWeight: CATEGORY_WEIGHT_MAP[row.categoryName] ?? 0,
    _id: idx + 1,
  }))
}

/* ====== provide / inject 模式 ====== */
function createState() {
  const tableData = ref(buildMockAssessment())

  // —— 评分指数 ——
  const y1 = computed(() => calcEvaluationIndex(tableData.value, 'Ⅰ级'))
  const y2 = computed(() => calcEvaluationIndex(tableData.value, 'Ⅱ级'))
  const y3 = computed(() => calcEvaluationIndex(tableData.value, 'Ⅲ级'))

  // —— 整体水平判定 ——
  const overallLevel = computed(() =>
    determineOverallLevel({
      y1: y1.value,
      y2: y2.value,
      y3: y3.value,
      indicators: tableData.value,
    })
  )

  // —— 统计 ——
  const filledCount = computed(
    () => tableData.value.filter((r) => !!r.finalLevel).length
  )
  const completionPct = computed(() =>
    tableData.value.length === 0
      ? 0
      : Math.round((filledCount.value / tableData.value.length) * 100)
  )

  const levelStats = computed(() => {
    const m = { 'Ⅰ级': 0, 'Ⅱ级': 0, 'Ⅲ级': 0, 不达标: 0 }
    tableData.value.forEach((r) => {
      if (r.finalLevel && m[r.finalLevel] !== undefined) m[r.finalLevel]++
    })
    return m
  })

  const limitingList = computed(() => tableData.value.filter(isKey))
  const limitingFilled = computed(
    () => limitingList.value.filter((r) => !!r.finalLevel).length
  )

  // —— 一级指标得分明细（按 5-2/5-3 拆解） ——
  const categoryBreakdown = computed(() => {
    const groups = {}
    tableData.value.forEach((ind) => {
      const k = ind.categoryName
      if (!groups[k]) groups[k] = []
      groups[k].push(ind)
    })

    return Object.entries(groups).map(([name, list]) => {
      const cw = Number(list[0]?.categoryWeight || 0)
      const filled = list.filter((i) => !!i.finalLevel)
      const wSum = filled.reduce((s, i) => s + Number(i.weight || 0), 0)

      const y1Score = calcCategoryScore(filled, wSum, 'Ⅰ级')
      const y2Score = calcCategoryScore(filled, wSum, 'Ⅱ级')
      const y3Score = calcCategoryScore(filled, wSum, 'Ⅲ级')

      return {
        categoryName: name,
        categoryWeight: cw,
        total: list.length,
        filled: filled.length,
        y1Score,
        y2Score,
        y3Score,
        contribY1: cw * y1Score,
        contribY2: cw * y2Score,
        contribY3: cw * y3Score,
      }
    })
  })

  // —— 操作 ——
  function resetMock() {
    tableData.value = buildMockAssessment()
  }

  function loadDemoData(demoMap) {
    tableData.value.forEach((r) => {
      const d = demoMap[r.indicatorName]
      if (d) {
        if (d.valueBefore !== undefined) r.valueBefore = d.valueBefore
        if (d.valueAfter !== undefined) r.valueAfter = d.valueAfter
        if (d.finalLevel !== undefined) r.finalLevel = d.finalLevel
      }
    })
  }

  function clearAllLevels() {
    tableData.value.forEach((r) => {
      r.finalLevel = ''
    })
  }

  return {
    tableData,
    y1,
    y2,
    y3,
    overallLevel,
    filledCount,
    completionPct,
    levelStats,
    limitingList,
    limitingFilled,
    categoryBreakdown,
    resetMock,
    loadDemoData,
    clearAllLevels,
  }
}

function calcCategoryScore(filled, wSum, target) {
  if (!filled.length || wSum === 0) return 0
  let s = 0
  filled.forEach((i) => {
    const adj = Number(i.weight) / wSum
    s += adj * membershipFunction(i.finalLevel, target)
  })
  return s
}

export function provideAssessment() {
  const state = createState()
  provide(KEY, state)
  return state
}

export function useAssessment() {
  const state = inject(KEY)
  if (!state) {
    throw new Error('useAssessment must be called inside a component that called provideAssessment()')
  }
  return state
}
