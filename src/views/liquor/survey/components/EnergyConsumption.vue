<template>
  <el-card class="energy-card" shadow="never">
    <template #header>
      <div class="card-header">
        <span class="card-title">
          <el-icon><Lightning /></el-icon>
          能源与水资源消耗统计
          <el-tag type="info" effect="plain" size="small" round>
            共 {{ totalRowCount }} 条
          </el-tag>
        </span>
        <div class="header-controls">
          <span class="ctrl-label">
            <el-icon><Calendar /></el-icon>
            填报基准年份：
          </span>
          <el-date-picker
            v-model="baseYear"
            type="year"
            placeholder="选择基准年份"
            format="YYYY 年"
            value-format="YYYY"
            :clearable="false"
            style="width: 160px"
          />
          <el-tag type="info" effect="plain" round class="year-tag">
            自动展开 {{ yearList[0] }} / {{ yearList[1] }} / {{ yearList[2] }}（前年 / 去年 / 当年）
          </el-tag>
        </div>
      </div>
    </template>

    <!-- ====== 1. 用水 ====== -->
    <ResourceSection
      title="企业近三年用水情况统计"
      :icon="MagicStick"
      theme="water"
      :data="waterData"
      :columns="waterColumns"
      :footer-method="getWaterFooter"
      @add-row="addRow('water')"
      @remove-row="(idx) => removeRow('water', idx)"
      @submit="submitSection('water')"
      @reset="resetSection('water')"
    />

    <!-- ====== 2. 用电 ====== -->
    <ResourceSection
      title="企业近三年用电情况统计"
      :icon="Lightning"
      theme="electric"
      :data="electricData"
      :columns="electricColumns"
      :footer-method="getElectricFooter"
      @add-row="addRow('electric')"
      @remove-row="(idx) => removeRow('electric', idx)"
      @submit="submitSection('electric')"
      @reset="resetSection('electric')"
    />

    <!-- ====== 3. 天然气 ====== -->
    <ResourceSection
      title="企业近三年天然气（煤气）情况统计"
      :icon="Sunny"
      theme="gas"
      :data="gasData"
      :columns="gasColumns"
      :footer-method="getGasFooter"
      @add-row="addRow('gas')"
      @remove-row="(idx) => removeRow('gas', idx)"
      @submit="submitSection('gas')"
      @reset="resetSection('gas')"
    />

    <!-- ====== 底部全局操作 ====== -->
    <div class="bottom-actions">
      <el-button :icon="RefreshLeft" @click="resetAllMock">还原全部 Mock 数据</el-button>
      <el-button type="success" :icon="Check" @click="handleSubmitAll">
        全部提交
      </el-button>
    </div>
  </el-card>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Lightning,
  MagicStick,
  Sunny,
  Calendar,
  Check,
  RefreshLeft,
} from '@element-plus/icons-vue'
import ResourceSection from './ResourceSection.vue'

defineOptions({ name: 'EnergyConsumption' })

defineProps({
  enterprise: { type: Object, default: () => ({}) },
})

// ====== 字典 ======
const WATER_NAME_OPTIONS = [
  { value: '生产用水', label: '生产用水' },
  { value: '生活用水', label: '生活用水' },
]
const WATER_UNIT_OPTIONS = [
  { value: 'm³', label: 'm³' },
  { value: 'm³/a', label: 'm³/a' },
  { value: 'L', label: 'L' },
]

const ELECTRIC_NAME_OPTIONS = [
  { value: '生产用电', label: '生产用电' },
  { value: '非直接生产用电', label: '非直接生产用电' },
]
const ELECTRIC_UNIT_OPTIONS = [
  { value: 'kWh', label: 'kWh' },
  { value: 'kWh/a', label: 'kWh/a' },
  { value: 'MWh', label: 'MWh' },
]

const GAS_NAME_OPTIONS = [
  { value: '生产用气', label: '生产用气' },
  { value: '非直接生产用气', label: '非直接生产用气' },
]
const GAS_UNIT_OPTIONS = [
  { value: 'Nm³', label: 'Nm³' },
  { value: 'm³', label: 'm³' },
  { value: '吨', label: '吨' },
]

// ====== 基准年份（统一驱动三段表的年份列）======
// 默认基准年 2024，自动展开 [2022, 2023, 2024]，与 Mock 完美对齐
const baseYear = ref('2024')
const yearList = computed(() => {
  const y = parseInt(baseYear.value, 10)
  if (!Number.isFinite(y)) return [2022, 2023, 2024]
  return [y - 2, y - 1, y]
})

// ====== Mock ======
function buildMockWater() {
  return [
    {
      id: 1,
      consumptionName: '生产用水',
      workshop: '制曲车间',
      unit: 'm³',
      amount_2022: 12026,
      amount_2023: 12500,
      amount_2024: 13100,
    },
    {
      id: 2,
      consumptionName: '生活用水',
      workshop: '食堂宿舍',
      unit: 'm³',
      amount_2022: 4218,
      amount_2023: 4350,
      amount_2024: 4500,
    },
  ]
}
function buildMockElectric() {
  return [
    {
      id: 1,
      consumptionName: '生产用电',
      workshop: '一车间',
      unit: 'kWh',
      amount_2022: 311663,
      amount_2023: 320500,
      amount_2024: 332000,
    },
    {
      id: 2,
      consumptionName: '生产用电',
      workshop: '二车间',
      unit: 'kWh',
      amount_2022: 829227,
      amount_2023: 845000,
      amount_2024: 866000,
    },
    {
      id: 3,
      consumptionName: '生产用电',
      workshop: '三车间',
      unit: 'kWh',
      amount_2022: 508406,
      amount_2023: 520200,
      amount_2024: 535400,
    },
    {
      id: 4,
      consumptionName: '非直接生产用电',
      workshop: '废水处理站',
      unit: 'kWh',
      amount_2022: 250347,
      amount_2023: 258900,
      amount_2024: 263400,
    },
    {
      id: 5,
      consumptionName: '非直接生产用电',
      workshop: '办公室',
      unit: 'kWh',
      amount_2022: 9742,
      amount_2023: 9980,
      amount_2024: 10120,
    },
    {
      id: 6,
      consumptionName: '非直接生产用电',
      workshop: '食堂宿舍',
      unit: 'kWh',
      amount_2022: 87681,
      amount_2023: 89500,
      amount_2024: 91200,
    },
  ]
}
function buildMockGas() {
  return [
    {
      id: 1,
      consumptionName: '生产用气',
      workshop: '锅炉房',
      unit: 'Nm³',
      amount_2022: 86000,
      amount_2023: 89500,
      amount_2024: 92800,
    },
    {
      id: 2,
      consumptionName: '非直接生产用气',
      workshop: '食堂',
      unit: 'Nm³',
      amount_2022: 3200,
      amount_2023: 3450,
      amount_2024: 3580,
    },
  ]
}

const waterData = ref(buildMockWater())
const electricData = ref(buildMockElectric())
const gasData = ref(buildMockGas())

const totalRowCount = computed(
  () => waterData.value.length + electricData.value.length + gasData.value.length
)

// ====== 通用列构造 ======
function numberFormatter({ cellValue }) {
  if (cellValue === null || cellValue === undefined || cellValue === '') return '-'
  const n = Number(cellValue)
  if (!Number.isFinite(n)) return '-'
  return n.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}

function buildBaseColumns({ nameOptions, unitOptions }) {
  return [
    {
      field: 'consumptionName',
      title: '项目',
      minWidth: 160,
      align: 'left',
      editRender: {
        name: 'VxeSelect',
        options: nameOptions,
        props: { transfer: true, placeholder: '请选择项目' },
      },
    },
    {
      field: 'workshop',
      title: '使用车间',
      minWidth: 180,
      align: 'left',
      editRender: {
        name: 'VxeInput',
        props: { placeholder: '请输入使用车间' },
      },
    },
    {
      field: 'unit',
      title: '单位',
      width: 110,
      align: 'center',
      editRender: {
        name: 'VxeSelect',
        options: unitOptions,
        props: { transfer: true, placeholder: '请选择' },
      },
    },
  ]
}

function buildYearColumns(years) {
  return years.map((y) => ({
    field: `amount_${y}`,
    title: `${y}年用量`,
    minWidth: 140,
    align: 'right',
    editRender: {
      name: 'VxeNumberInput',
      props: { min: 0, digits: 2, controls: true, placeholder: '请输入用量' },
    },
    formatter: numberFormatter,
  }))
}

const actionColumn = {
  field: 'action',
  title: '操作',
  width: 90,
  align: 'center',
  fixed: 'right',
  slots: { default: 'actionCell' },
}

const waterColumns = computed(() => [
  ...buildBaseColumns({
    nameOptions: WATER_NAME_OPTIONS,
    unitOptions: WATER_UNIT_OPTIONS,
  }),
  ...buildYearColumns(yearList.value),
  actionColumn,
])

const electricColumns = computed(() => [
  ...buildBaseColumns({
    nameOptions: ELECTRIC_NAME_OPTIONS,
    unitOptions: ELECTRIC_UNIT_OPTIONS,
  }),
  ...buildYearColumns(yearList.value),
  actionColumn,
])

const gasColumns = computed(() => [
  ...buildBaseColumns({
    nameOptions: GAS_NAME_OPTIONS,
    unitOptions: GAS_UNIT_OPTIONS,
  }),
  ...buildYearColumns(yearList.value),
  actionColumn,
])

// ====== 表尾汇总（vxe-grid footer-method）======
function buildFooterFactory({ data, defaultUnit, nameOptions, grandLabel }) {
  return ({ columns }) => {
    const rows = data.value || []
    const years = yearList.value

    const groupTotals = nameOptions.map((opt) => {
      const total = {
        label: `${opt.label}总计`,
        unit: defaultUnit,
        years: {},
      }
      years.forEach((y) => {
        let s = 0
        rows.forEach((r) => {
          if (r.consumptionName === opt.value) {
            const v = Number(r[`amount_${y}`] || 0)
            if (Number.isFinite(v)) s += v
          }
        })
        total.years[y] = s
      })
      return total
    })

    const grand = { label: grandLabel, unit: defaultUnit, years: {} }
    years.forEach((y) => {
      let s = 0
      groupTotals.forEach((g) => {
        s += Number(g.years[y] || 0)
      })
      grand.years[y] = s
    })

    const allRows = [...groupTotals, grand]

    return allRows.map((rowDef) =>
      columns.map((col) => {
        if (col.field === 'consumptionName') return rowDef.label
        if (col.field === 'workshop') return '-'
        if (col.field === 'unit') return rowDef.unit
        if (col.field?.startsWith('amount_')) {
          const y = col.field.split('_')[1]
          const v = rowDef.years[y] || 0
          return v.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
        }
        return ''
      })
    )
  }
}

const getWaterFooter = buildFooterFactory({
  data: waterData,
  defaultUnit: 'm³',
  nameOptions: WATER_NAME_OPTIONS,
  grandLabel: '总用水量',
})
const getElectricFooter = buildFooterFactory({
  data: electricData,
  defaultUnit: 'kWh',
  nameOptions: ELECTRIC_NAME_OPTIONS,
  grandLabel: '总用电量',
})
const getGasFooter = buildFooterFactory({
  data: gasData,
  defaultUnit: 'Nm³',
  nameOptions: GAS_NAME_OPTIONS,
  grandLabel: '总用气量',
})

// ====== 行操作 ======
const TYPE_MAP = {
  water: {
    data: waterData,
    label: '用水',
    defaultUnit: 'm³',
    defaultName: '生产用水',
  },
  electric: {
    data: electricData,
    label: '用电',
    defaultUnit: 'kWh',
    defaultName: '生产用电',
  },
  gas: {
    data: gasData,
    label: '天然气',
    defaultUnit: 'Nm³',
    defaultName: '生产用气',
  },
}

let autoIdCounter = 9000
function nextId() {
  autoIdCounter += 1
  return autoIdCounter
}

function addRow(type) {
  const cfg = TYPE_MAP[type]
  const newRow = {
    id: nextId(),
    consumptionName: cfg.defaultName,
    workshop: '',
    unit: cfg.defaultUnit,
  }
  yearList.value.forEach((y) => {
    newRow[`amount_${y}`] = null
  })
  cfg.data.value.push(newRow)
}

function removeRow(type, rowIndex) {
  TYPE_MAP[type].data.value.splice(rowIndex, 1)
}

function resetSection(type) {
  if (type === 'water') waterData.value = buildMockWater()
  if (type === 'electric') electricData.value = buildMockElectric()
  if (type === 'gas') gasData.value = buildMockGas()
  ElMessage.info(`已还原${TYPE_MAP[type].label} Mock 数据`)
}

function resetAllMock() {
  waterData.value = buildMockWater()
  electricData.value = buildMockElectric()
  gasData.value = buildMockGas()
  ElMessage.info('已还原全部 Mock 数据')
}

function buildPayload(type) {
  const cfg = TYPE_MAP[type]
  return cfg.data.value.map((row) => {
    const payload = {
      consumptionName: row.consumptionName,
      workshop: row.workshop || null,
      unit: row.unit,
    }
    yearList.value.forEach((y) => {
      payload[`amount_${y}`] = row[`amount_${y}`] ?? null
    })
    return payload
  })
}

function submitSection(type) {
  const payload = buildPayload(type)
  // eslint-disable-next-line no-console
  console.group(`[能源水耗-${TYPE_MAP[type].label}] 保存提交`)
  // eslint-disable-next-line no-console
  console.log('基准年份:', baseYear.value, '展开年份:', yearList.value)
  // eslint-disable-next-line no-console
  console.log('提交数据:', payload)
  // eslint-disable-next-line no-console
  console.groupEnd()
  ElMessage.success(`${TYPE_MAP[type].label}数据已收集 ${payload.length} 条，详情见控制台`)
}

function handleSubmitAll() {
  const flat = [
    ...buildPayload('water').map((r) => ({ ...r, resourceType: '水能' })),
    ...buildPayload('electric').map((r) => ({ ...r, resourceType: '电能' })),
    ...buildPayload('gas').map((r) => ({ ...r, resourceType: '天然气' })),
  ]
  // eslint-disable-next-line no-console
  console.group('[能源与水资源消耗统计] 全部提交')
  // eslint-disable-next-line no-console
  console.log('基准年份:', baseYear.value, '展开年份:', yearList.value)
  // eslint-disable-next-line no-console
  console.log('扁平合并 (推荐发给后端):', flat)
  // eslint-disable-next-line no-console
  console.groupEnd()
  ElMessage.success(`已合并提交 ${flat.length} 条记录，详情见控制台`)
}
</script>

<style scoped lang="scss">
.energy-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);

  :deep(.el-card__header) { padding: 14px 18px; }
  :deep(.el-card__body)   { padding: 12px 14px 16px; }
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.card-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.header-controls {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;

  .ctrl-label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    color: var(--el-text-color-secondary);
  }

  .year-tag {
    font-family: 'Consolas', 'Monaco', monospace;
    letter-spacing: 0.3px;
  }
}

.bottom-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed var(--el-border-color-lighter);
}
</style>
