<template>
  <div class="phase-page">
    <!-- 产品产量填报 -->
    <el-card class="phase-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="title"><el-icon><DataAnalysis /></el-icon> 产品产量填报（近三年）</span>
          <div class="header-actions">
            <span class="year-range">年份范围：<b>{{ years[0] }} - {{ years[years.length - 1] }}</b></span>
            <el-button size="small" type="primary" :icon="Plus" @click="addRow">添加产品记录</el-button>
            <el-button size="small" type="success" :icon="Check" @click="submitProduction">提交</el-button>
          </div>
        </div>
      </template>

      <vxe-table
        ref="tableRef"
        :data="productionData"
        :edit-config="{ trigger: 'click', mode: 'cell', showStatus: true }"
        border
        round
        stripe
        show-overflow
        show-footer
        :footer-method="footerMethod"
        :row-config="{ height: 56 }"
        class="production-table"
      >
        <vxe-column type="seq" title="序号" width="64" align="center" />

        <vxe-column field="type" title="类型" width="120" :edit-render="{}">
          <template #edit="{ row }">
            <vxe-select v-model="row.type" :options="typeOptions" />
          </template>
          <template #default="{ row }">
            {{ typeOptions.find(o => o.value === row.type)?.label || '-' }}
          </template>
        </vxe-column>

        <vxe-column field="product" title="主要产品" min-width="180" :edit-render="{}">
          <template #edit="{ row }">
            <vxe-input v-model="row.product" placeholder="请输入产品名称" />
          </template>
        </vxe-column>

        <vxe-column field="unit" title="单位" width="100" align="center" :edit-render="{}">
          <template #edit="{ row }">
            <vxe-select v-model="row.unit" :options="unitOptions" />
          </template>
          <template #default="{ row }">
            {{ row.unit || '-' }}
          </template>
        </vxe-column>

        <vxe-column field="layers" title="层数" width="90" align="center" :edit-render="{}">
          <template #edit="{ row }">
            <vxe-input v-model="row.layers" type="integer" :min="0" />
          </template>
        </vxe-column>

        <vxe-column
          v-for="year in years"
          :key="year"
          :field="`y${year}`"
          :title="`${year}年产量`"
          width="140"
          align="right"
          :edit-render="{}"
        >
          <template #edit="{ row }">
            <vxe-input v-model="row[`y${year}`]" type="float" :min="0" :digits="2" />
          </template>
          <template #default="{ row }">
            {{ formatNum(row[`y${year}`]) }}
          </template>
        </vxe-column>

        <vxe-column title="总计" width="120" align="right">
          <template #default="{ row }">
            <span class="num-strong">{{ formatNum(rowTotal(row)) }}</span>
          </template>
        </vxe-column>

        <vxe-column title="平均产量" width="120" align="right">
          <template #default="{ row }">
            {{ formatNum(rowAverage(row)) }}
          </template>
        </vxe-column>

        <vxe-column title="操作" width="100" align="center" fixed="right">
          <template #default="{ rowIndex }">
            <el-button type="danger" link size="small" :icon="Delete" @click="removeRow(rowIndex)">删除</el-button>
          </template>
        </vxe-column>
      </vxe-table>
    </el-card>

    <!-- 企业近三年合格率 -->
    <el-card class="phase-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="title"><el-icon><Medal /></el-icon> 企业近三年合格率</span>
          <div class="header-actions">
            <el-button size="small" type="primary" :icon="Plus" @click="addQualifiedRow">添加合格率记录</el-button>
            <el-button size="small" type="success" :icon="Check" @click="submitQualified">提交</el-button>
          </div>
        </div>
      </template>

      <vxe-table
        :data="qualifiedData"
        :edit-config="{ trigger: 'click', mode: 'cell' }"
        border
        round
        stripe
        :row-config="{ height: 56 }"
      >
        <vxe-column field="year" title="年份" width="160" :edit-render="{}">
          <template #edit="{ row }">
            <vxe-input v-model="row.year" type="integer" :min="1900" :max="2100" />
          </template>
        </vxe-column>
        <vxe-column field="rate" title="合格率（%）" width="200" :edit-render="{}">
          <template #edit="{ row }">
            <vxe-input v-model="row.rate" type="float" :digits="2" :min="0" :max="100" />
          </template>
          <template #default="{ row }">
            {{ row.rate ?? '-' }}
          </template>
        </vxe-column>
        <vxe-column title="操作" align="center" width="100">
          <template #default="{ rowIndex }">
            <el-button type="danger" link size="small" :icon="Delete" @click="qualifiedData.splice(rowIndex, 1)">删除</el-button>
          </template>
        </vxe-column>
      </vxe-table>
    </el-card>

    <div class="phase-actions">
      <el-button :icon="ArrowLeft" @click="goPhase('organization')">上一步</el-button>
      <el-button type="primary" :icon="ArrowRight" @click="goPhase('analysis')">下一步：问题分析</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  DataAnalysis, Medal, Plus, Check, Delete, ArrowLeft, ArrowRight,
} from '@element-plus/icons-vue'

defineOptions({ name: 'LiquorPhaseSurvey' })

const props = defineProps({ enterprise: { type: Object, required: true } })
const router = useRouter()

const tableRef = ref(null)

// 年份范围
const years = [2022, 2023, 2024]

// 类型 / 单位 字典
const typeOptions = [
  { value: 'rigid', label: '刚性' },
  { value: 'flexible', label: '柔性' },
]
const unitOptions = [
  { value: 'm2', label: 'm²' },
  { value: 'kl', label: 'kL' },
  { value: 'ton', label: '吨' },
  { value: 'piece', label: '件' },
]

// Mock 行数据
const productionData = ref([
  { type: 'rigid', product: '刚性双面板', unit: 'm2', layers: 2, y2022: 21769, y2023: 26987, y2024: 24030 },
  { type: 'rigid', product: '刚性单面板', unit: 'm2', layers: 1, y2022: 37095, y2023: 44518, y2024: 43426 },
])

const qualifiedData = ref([
  { year: 2022, rate: 99.21 },
  { year: 2023, rate: 99.22 },
  { year: 2024, rate: 99.20 },
])

function rowTotal(row) {
  return years.reduce((sum, y) => sum + Number(row[`y${y}`] || 0), 0)
}
function rowAverage(row) {
  return rowTotal(row) / years.length
}
function formatNum(v) {
  if (v === null || v === undefined || v === '') return '-'
  const n = Number(v)
  if (!Number.isFinite(n)) return '-'
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function addRow() {
  productionData.value.push({
    type: 'rigid', product: '', unit: 'm2', layers: 1,
    y2022: 0, y2023: 0, y2024: 0,
  })
}
function removeRow(idx) {
  productionData.value.splice(idx, 1)
}
function addQualifiedRow() {
  const lastYear = qualifiedData.value.at(-1)?.year || years[years.length - 1]
  qualifiedData.value.push({ year: Number(lastYear) + 1, rate: 99 })
}

function submitProduction() {
  ElMessage.success(`已暂存「${props.enterprise.name}」近三年产量数据（${productionData.value.length} 条）`)
}
function submitQualified() {
  ElMessage.success(`已暂存合格率数据（${qualifiedData.value.length} 条）`)
}

// 合计行：仅对数值列做合计
function footerMethod({ columns, data }) {
  return [columns.map((col, idx) => {
    if (idx === 0) return '合计'
    if (years.some(y => col.field === `y${y}`)) {
      return formatNum(data.reduce((sum, row) => sum + Number(row[col.field] || 0), 0))
    }
    return ''
  })]
}

function goPhase(key) {
  router.push(`/liquor/enterprise/${props.enterprise.id}/${key}`)
}
</script>

<style scoped lang="scss">
.phase-page { display: flex; flex-direction: column; gap: 16px; }

.phase-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);
  :deep(.el-card__header) { padding: 14px 18px; }
}

.card-header {
  display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
  .title { display: inline-flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 600; }
  .header-actions {
    display: inline-flex; align-items: center; gap: 10px;
    .year-range { color: var(--el-text-color-secondary); font-size: 13px; margin-right: 6px; }
  }
}

.production-table {
  --vxe-ui-table-header-background-color: #f5f7fa;
  --vxe-ui-table-row-hover-background-color: #f0f7ff;
  --vxe-ui-table-footer-background-color: #fafbfc;
}

.num-strong { color: var(--el-color-primary); font-weight: 600; }

.phase-actions {
  display: flex; justify-content: flex-end; gap: 10px;
}
</style>
