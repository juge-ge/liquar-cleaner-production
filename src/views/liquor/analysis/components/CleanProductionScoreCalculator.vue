<template>
  <el-card class="calc-card" shadow="never">
    <template #header>
      <div class="calc-header">
        <span class="title">
          <el-icon><DataLine /></el-icon>
          清洁生产水平 综合评价指数
          <el-tag :type="overallTagType" effect="dark" round size="small">
            当前评定：{{ overallLevel }}
          </el-tag>
          <el-tag type="info" effect="plain" size="small" round>
            完成度 {{ completionPct }}%
          </el-tag>
        </span>
        <div class="header-actions">
          <el-tooltip content="公式说明 / 计算依据" placement="top">
            <el-button :icon="Reading" circle @click="formulaVisible = true" />
          </el-tooltip>
          <el-tooltip content="按一级指标查看得分明细" placement="top">
            <el-button :icon="DataAnalysis" circle @click="detailVisible = true" />
          </el-tooltip>
        </div>
      </div>
    </template>

    <!-- ====== 主体：4 列布局 ====== -->
    <el-row :gutter="14" class="main-row">
      <!-- 三个圆环：YⅠ / YⅡ / YⅢ -->
      <el-col :span="6">
        <ScoreRing
          label="YⅠ 指数"
          :value="y1"
          :threshold="85"
          desc="对应 Ⅰ级 标杆水平的隶属得分"
          :level-text="thresholdHint(y1, 85)"
          ring-color="#67c23a"
        />
      </el-col>
      <el-col :span="6">
        <ScoreRing
          label="YⅡ 指数"
          :value="y2"
          :threshold="85"
          desc="对应 Ⅱ级 准入水平的隶属得分"
          :level-text="thresholdHint(y2, 85)"
          ring-color="#409eff"
        />
      </el-col>
      <el-col :span="6">
        <ScoreRing
          label="YⅢ 指数"
          :value="y3"
          :threshold="100"
          desc="对应 Ⅲ级 一般水平的隶属得分"
          :level-text="thresholdHint(y3, 100)"
          ring-color="#e6a23c"
        />
      </el-col>
      <!-- 综合判定卡 -->
      <el-col :span="6">
        <div class="overall-card" :class="overallCardClass">
          <div class="overall-tag">
            <span class="lvl-text">{{ overallLevel }}</span>
            <span class="lvl-en">{{ OVERALL_EN[overallLevel] || '' }}</span>
          </div>
          <div class="overall-meta">
            <div class="meta-item">
              <el-icon><Star /></el-icon>
              <span>限定性指标 {{ limitingFilled }} / {{ limitingList.length }}</span>
            </div>
            <div class="meta-item">
              <el-icon><Document /></el-icon>
              <span>已评级 {{ filledCount }} / {{ tableData.length }}</span>
            </div>
            <div class="meta-item">
              <el-icon><Promotion /></el-icon>
              <span>{{ overallSubText }}</span>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- ====== 判定规则横条 ====== -->
    <el-alert
      class="rule-alert"
      :title="ruleTitle"
      :type="overallAlertType"
      :description="ruleDesc"
      show-icon
      :closable="false"
    />

    <!-- ====== 公式说明 Drawer ====== -->
    <el-drawer
      v-model="formulaVisible"
      title="计算公式说明（移植自 PCB 行业评分计算器）"
      direction="rtl"
      size="540"
      :destroy-on-close="false"
    >
      <div class="formula-doc">
        <h4>📐 公式 5-1：隶属函数 Y<sub>gk</sub>(x<sub>ij</sub>)</h4>
        <p class="formula-line">
          Y<sub>gk</sub>(x<sub>ij</sub>) =
          {{ '{' }} 100, 若指标 x<sub>ij</sub> 实际评级 ≤ 目标级别 g<sub>k</sub>; 0, 否则 {{ '}' }}
        </p>
        <p class="formula-tip">
          层次约束：Ⅰ级 ≤ Ⅱ级 ≤ Ⅲ级。所以达到 Ⅰ级的指标在计算 YⅡ 和 YⅢ 时同样获得 100 分。
        </p>

        <h4>📐 公式 5-2：综合评价指数</h4>
        <p class="formula-line">
          Y<sub>gk</sub> = ∑<sub>i</sub>( w<sub>i</sub> · ∑<sub>j</sub>( w'<sub>ij</sub> · Y<sub>gk</sub>(x<sub>ij</sub>) ) )
        </p>
        <p class="formula-tip">
          其中 w<sub>i</sub> 为一级指标权重（共 9 项，合计 1.0），w'<sub>ij</sub> 为调整后二级指标权重。
        </p>

        <h4>📐 公式 5-3：调整后二级指标权重</h4>
        <p class="formula-line">
          w'<sub>ij</sub> = w<sub>ij</sub> / ∑w<sub>ij</sub>
        </p>
        <p class="formula-tip">
          仅对该一级类别下"已评级"的指标求和，未评级的二级指标会从分母中剔除并触发自动归一化（避免缺项导致一级类别分数虚低）。
        </p>

        <el-divider />

        <h4>🎯 整体清洁生产水平判定</h4>
        <ul class="rule-list">
          <li>
            <b>Ⅰ级</b>（先进 / 标杆水平）：YⅠ ≥ 85 ∧ 限定性指标全部 Ⅰ级 ∧ 非限定性指标全部 Ⅱ级及以上
          </li>
          <li>
            <b>Ⅱ级</b>（准入水平）：YⅡ ≥ 85 ∧ 限定性指标全部 Ⅱ级及以上
          </li>
          <li><b>Ⅲ级</b>（一般水平）：YⅢ = 100</li>
          <li><b>不达标</b>：以上均不满足</li>
        </ul>

        <el-divider />

        <h4>🔧 一级指标权重表（T/CAEPI 92-2024）</h4>
        <vxe-grid
          class="cat-table"
          :data="categoryWeightList"
          :columns="catWeightCols"
          border
          round
          stripe
          show-overflow="tooltip"
          :max-height="320"
          :show-footer="true"
          :footer-method="catWeightFooter"
        />
      </div>
    </el-drawer>

    <!-- ====== 一级指标得分明细 Drawer ====== -->
    <el-drawer
      v-model="detailVisible"
      title="一级指标得分明细（按公式 5-2 拆解）"
      direction="rtl"
      size="780"
      :destroy-on-close="false"
    >
      <vxe-grid
        class="bd-table"
        :data="categoryBreakdown"
        :columns="bdColumns"
        border
        round
        stripe
        show-overflow="tooltip"
        :max-height="600"
        :show-footer="true"
        :footer-method="bdFooter"
      >
        <template #catCell="{ row }">
          <span class="bd-cat">{{ row.categoryName }}</span>
        </template>
        <template #cwCell="{ row }">
          <span class="bd-w">{{ formatPercent(row.categoryWeight) }}</span>
        </template>
        <template #fillCell="{ row }">
          <el-progress
            :percentage="
              row.total === 0 ? 0 : Math.round((row.filled / row.total) * 100)
            "
            :stroke-width="8"
            :color="row.filled === row.total ? '#67c23a' : '#e6a23c'"
            class="bd-progress"
          >
            <template #default>
              <span class="bd-prog-text">{{ row.filled }}/{{ row.total }}</span>
            </template>
          </el-progress>
        </template>
        <template #scoreCell="{ row, column }">
          <span :class="scoreClass(row[column.field])">
            {{ row[column.field].toFixed(1) }}
          </span>
        </template>
        <template #contribCell="{ row, column }">
          <span class="bd-contrib">{{ row[column.field].toFixed(2) }}</span>
        </template>
      </vxe-grid>

      <el-alert
        class="bd-tip"
        title="说明"
        type="info"
        :closable="false"
        show-icon
      >
        <p>
          每一行展示该一级指标在 <b>YⅠ / YⅡ / YⅢ</b> 三个目标级别下的小计得分，以及乘以一级权重后对总分的贡献。<br />
          表尾给出加权后总贡献的累加值，应与上方圆环指数一致。
        </p>
      </el-alert>
    </el-drawer>
  </el-card>
</template>

<script setup>
import { ref, computed } from 'vue'
import {
  DataLine,
  DataAnalysis,
  Reading,
  Star,
  Document,
  Promotion,
} from '@element-plus/icons-vue'
import {
  useAssessment,
  CATEGORY_WEIGHT_MAP,
} from '../composables/useCleanProductionAssessment'
import ScoreRing from './ScoreRing.vue'

defineOptions({ name: 'CleanProductionScoreCalculator' })

const {
  tableData,
  y1,
  y2,
  y3,
  overallLevel,
  filledCount,
  completionPct,
  limitingList,
  limitingFilled,
  categoryBreakdown,
} = useAssessment()

const formulaVisible = ref(false)
const detailVisible = ref(false)

const OVERALL_EN = {
  'Ⅰ级': 'Level Ⅰ - Advanced',
  'Ⅱ级': 'Level Ⅱ - Standard',
  'Ⅲ级': 'Level Ⅲ - General',
  不达标: 'Not Compliant',
  待评估: 'Pending',
}

const overallTagType = computed(() => {
  switch (overallLevel.value) {
    case 'Ⅰ级':
      return 'success'
    case 'Ⅱ级':
      return 'primary'
    case 'Ⅲ级':
      return 'warning'
    case '不达标':
      return 'danger'
    default:
      return 'info'
  }
})

const overallAlertType = computed(() => {
  switch (overallLevel.value) {
    case 'Ⅰ级':
      return 'success'
    case 'Ⅱ级':
      return 'info'
    case 'Ⅲ级':
      return 'warning'
    case '不达标':
      return 'error'
    default:
      return 'info'
  }
})

const overallCardClass = computed(() => `level-${overallLevel.value || 'pending'}`)

const overallSubText = computed(() => {
  if (overallLevel.value === '待评估') return '请完成全部 33 项指标评级'
  if (overallLevel.value === 'Ⅰ级') return '已达国内先进 / 标杆水平'
  if (overallLevel.value === 'Ⅱ级') return '已达清洁生产准入水平'
  if (overallLevel.value === 'Ⅲ级') return '已达一般水平，仍有提升空间'
  return '尚未达到 Ⅲ级及以上水平'
})

const ruleTitle = computed(() => {
  if (overallLevel.value === '待评估') return '尚未完成全部指标评级，结果仅供参考'
  return `判定结果：${overallLevel.value}`
})

const ruleDesc = computed(() => {
  const y1s = y1.value.toFixed(2)
  const y2s = y2.value.toFixed(2)
  const y3s = y3.value.toFixed(2)
  return `YⅠ=${y1s} | YⅡ=${y2s} | YⅢ=${y3s}；限定性指标已评 ${limitingFilled.value}/${limitingList.value.length}；已评级 ${filledCount.value}/${tableData.value.length}`
})

function thresholdHint(value, threshold) {
  if (threshold === 100) {
    return value === threshold ? '已达标' : `差 ${(threshold - value).toFixed(1)}`
  }
  return value >= threshold ? '已达标' : `差 ${(threshold - value).toFixed(1)} 分`
}

function formatPercent(v) {
  const n = Number(v)
  if (!Number.isFinite(n)) return '-'
  return `${(n * 100).toFixed(0)}%`
}

function scoreClass(s) {
  if (s >= 85) return 'sc-pass'
  if (s >= 60) return 'sc-mid'
  if (s > 0) return 'sc-low'
  return 'sc-zero'
}

/* ===== 公式说明 Drawer 中的一级权重表 ===== */
const categoryWeightList = computed(() => {
  return Object.entries(CATEGORY_WEIGHT_MAP).map(([name, w], idx) => {
    const items = tableData.value.filter((r) => r.categoryName === name)
    const filled = items.filter((r) => !!r.finalLevel).length
    return {
      idx: idx + 1,
      categoryName: name,
      categoryWeight: w,
      total: items.length,
      filled,
    }
  })
})

const catWeightCols = [
  { field: 'idx', title: '序号', width: 60, align: 'center' },
  { field: 'categoryName', title: '一级指标', minWidth: 180 },
  {
    field: 'categoryWeight',
    title: '权重 w_i',
    width: 100,
    align: 'right',
    formatter: ({ cellValue }) => `${(cellValue * 100).toFixed(0)}%`,
  },
  { field: 'total', title: '指标数', width: 80, align: 'right' },
  { field: 'filled', title: '已评级', width: 80, align: 'right' },
]

function catWeightFooter({ columns }) {
  const totalCount = categoryWeightList.value.reduce((s, c) => s + c.total, 0)
  const filledCnt = categoryWeightList.value.reduce((s, c) => s + c.filled, 0)
  return [
    columns.map((col) => {
      if (col.field === 'idx') return ''
      if (col.field === 'categoryName') return '合计（应 = 1.0）'
      if (col.field === 'categoryWeight') return '100%'
      if (col.field === 'total') return totalCount
      if (col.field === 'filled') return filledCnt
      return ''
    }),
  ]
}

/* ===== 一级指标得分明细表 ===== */
const bdColumns = [
  {
    field: 'categoryName',
    title: '一级指标',
    minWidth: 140,
    fixed: 'left',
    slots: { default: 'catCell' },
  },
  {
    field: 'categoryWeight',
    title: 'w_i',
    width: 70,
    align: 'right',
    slots: { default: 'cwCell' },
  },
  {
    field: 'filledRatio',
    title: '完成度',
    width: 130,
    slots: { default: 'fillCell' },
  },
  {
    field: 'y1Score',
    title: 'YⅠ 小计',
    width: 90,
    align: 'right',
    slots: { default: 'scoreCell' },
  },
  {
    field: 'y2Score',
    title: 'YⅡ 小计',
    width: 90,
    align: 'right',
    slots: { default: 'scoreCell' },
  },
  {
    field: 'y3Score',
    title: 'YⅢ 小计',
    width: 90,
    align: 'right',
    slots: { default: 'scoreCell' },
  },
  {
    field: 'contribY1',
    title: 'w_i·YⅠ',
    width: 90,
    align: 'right',
    slots: { default: 'contribCell' },
  },
  {
    field: 'contribY2',
    title: 'w_i·YⅡ',
    width: 90,
    align: 'right',
    slots: { default: 'contribCell' },
  },
  {
    field: 'contribY3',
    title: 'w_i·YⅢ',
    width: 90,
    align: 'right',
    slots: { default: 'contribCell' },
  },
]

function bdFooter({ columns }) {
  const totalContribY1 = categoryBreakdown.value.reduce((s, r) => s + r.contribY1, 0)
  const totalContribY2 = categoryBreakdown.value.reduce((s, r) => s + r.contribY2, 0)
  const totalContribY3 = categoryBreakdown.value.reduce((s, r) => s + r.contribY3, 0)
  return [
    columns.map((col) => {
      if (col.field === 'categoryName') return '合计 → 综合指数'
      if (col.field === 'contribY1') return totalContribY1.toFixed(2)
      if (col.field === 'contribY2') return totalContribY2.toFixed(2)
      if (col.field === 'contribY3') return totalContribY3.toFixed(2)
      return ''
    }),
  ]
}
</script>

<style scoped lang="scss">
.calc-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);

  :deep(.el-card__header) {
    padding: 12px 18px;
  }
  :deep(.el-card__body) {
    padding: 16px 18px 14px;
  }
}

.calc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;

  .title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .header-actions {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
}

.main-row {
  margin-bottom: 12px;
}

/* ====== 综合判定卡 ====== */
.overall-card {
  height: 100%;
  min-height: 168px;
  border-radius: 10px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: linear-gradient(
    135deg,
    var(--el-color-info-light-9) 0%,
    var(--el-fill-color-light) 100%
  );
  border: 1px solid var(--el-border-color-lighter);

  &.level-Ⅰ级 {
    background: linear-gradient(
      135deg,
      var(--el-color-success-light-7) 0%,
      var(--el-color-success-light-9) 100%
    );
    border-color: var(--el-color-success-light-5);
    .lvl-text {
      color: var(--el-color-success);
    }
  }
  &.level-Ⅱ级 {
    background: linear-gradient(
      135deg,
      var(--el-color-primary-light-7) 0%,
      var(--el-color-primary-light-9) 100%
    );
    border-color: var(--el-color-primary-light-5);
    .lvl-text {
      color: var(--el-color-primary);
    }
  }
  &.level-Ⅲ级 {
    background: linear-gradient(
      135deg,
      var(--el-color-warning-light-7) 0%,
      var(--el-color-warning-light-9) 100%
    );
    border-color: var(--el-color-warning-light-5);
    .lvl-text {
      color: var(--el-color-warning);
    }
  }
  &.level-不达标 {
    background: linear-gradient(
      135deg,
      var(--el-color-danger-light-7) 0%,
      var(--el-color-danger-light-9) 100%
    );
    border-color: var(--el-color-danger-light-5);
    .lvl-text {
      color: var(--el-color-danger);
    }
  }

  .overall-tag {
    text-align: center;
    .lvl-text {
      display: block;
      font-size: 36px;
      font-weight: 800;
      line-height: 1.1;
      letter-spacing: 1px;
      color: var(--el-text-color-secondary);
    }
    .lvl-en {
      display: block;
      font-size: 12px;
      color: var(--el-text-color-secondary);
      margin-top: 2px;
      letter-spacing: 0.5px;
    }
  }

  .overall-meta {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
    color: var(--el-text-color-regular);

    .meta-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
  }
}

/* ====== 规则提示 ====== */
.rule-alert {
  border-radius: 6px;
}

/* ====== 公式 Drawer ====== */
.formula-doc {
  padding: 0 4px;
  color: var(--el-text-color-primary);

  h4 {
    margin: 16px 0 6px;
    font-size: 14px;
    font-weight: 600;
    color: var(--el-color-primary);
  }
  .formula-line {
    background: var(--el-fill-color-light);
    padding: 10px 12px;
    border-radius: 6px;
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 14px;
    color: var(--el-text-color-primary);
    line-height: 1.7;
    margin: 4px 0;
  }
  .formula-tip {
    color: var(--el-text-color-secondary);
    font-size: 12px;
    margin: 4px 0 8px;
    line-height: 1.6;
  }
  .rule-list {
    padding-left: 18px;
    line-height: 1.8;
    font-size: 13px;
    color: var(--el-text-color-regular);
    li b {
      color: var(--el-color-primary);
    }
  }
}

.cat-table :deep(.vxe-table) {
  --vxe-ui-table-header-background-color: #f5f7fa;
}

/* ====== 明细 Drawer ====== */
.bd-table {
  margin-bottom: 14px;
}
.bd-cat {
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.bd-w {
  font-family: 'Consolas', 'Monaco', monospace;
  font-weight: 700;
  color: var(--el-color-primary);
}
.bd-progress {
  width: 110px;
}
.bd-prog-text {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 11px;
  color: var(--el-text-color-secondary);
}
.bd-contrib {
  font-family: 'Consolas', 'Monaco', monospace;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

/* 小计得分配色 */
.sc-pass {
  color: var(--el-color-success);
  font-weight: 700;
  font-family: 'Consolas', 'Monaco', monospace;
}
.sc-mid {
  color: var(--el-color-primary);
  font-weight: 600;
  font-family: 'Consolas', 'Monaco', monospace;
}
.sc-low {
  color: var(--el-color-warning);
  font-weight: 600;
  font-family: 'Consolas', 'Monaco', monospace;
}
.sc-zero {
  color: var(--el-text-color-placeholder);
  font-family: 'Consolas', 'Monaco', monospace;
}

.bd-tip {
  border-radius: 6px;
}
</style>
