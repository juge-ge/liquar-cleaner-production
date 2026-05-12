<template>
  <el-card class="noise-card" shadow="never">
    <template #header>
      <div class="card-header">
        <span class="card-title">
          <el-icon><Microphone /></el-icon>
          噪声监测台账
          <el-tag type="info" effect="plain" size="small" round>
            共 {{ realRowCount }} 条 / {{ areaCount }} 个厂区
          </el-tag>
        </span>
        <span class="hint">
          单元格点击编辑；输入"昼/夜数值"失焦后自动判定达标，超过对应限值即标"超标"
        </span>
      </div>
    </template>

    <!-- ====== 工具栏 ====== -->
    <div class="grid-toolbar">
      <el-button
        type="primary"
        :icon="Plus"
        size="default"
        @click="openAddDialog"
      >
        新增一行
      </el-button>

      <el-divider direction="vertical" />

      <el-tooltip
        content="点击「新增一行」需先选择所属厂区，避免出现归属不明的孤儿行"
        placement="top"
      >
        <el-icon class="hint-icon"><InfoFilled /></el-icon>
      </el-tooltip>

      <span class="spacer" />

      <el-button :icon="RefreshLeft" size="default" @click="resetMock">
        还原 Mock 数据
      </el-button>
      <el-button
        type="success"
        :icon="Check"
        size="default"
        @click="handleSubmit"
      >
        保存提交
      </el-button>
    </div>

    <!-- ====== 表格 ====== -->
    <vxe-grid
      class="noise-grid"
      :columns="columns"
      :data="tableData"
      :edit-config="editConfig"
      :row-config="rowConfig"
      :column-config="columnConfig"
      :span-method="mergeRowSpan"
      :row-class-name="rowClassName"
      :show-footer="true"
      :footer-method="footerMethod"
      :footer-span-method="footerSpanMethod"
      :footer-cell-class-name="footerCellClassName"
      border
      round
      stripe
      show-overflow
      auto-resize
      :min-height="320"
      @edit-closed="onEditClosed"
    >
      <!-- 厂区列：分组标题行渲染整行内容 -->
      <template #areaCell="{ row }">
        <div v-if="row._isGroup" class="group-title">
          <el-icon class="group-icon"><OfficeBuilding /></el-icon>
          <span class="group-text">{{ row._groupName }}</span>
          <el-tag size="small" effect="plain" type="primary" round>
            {{ row._groupCount }} 个监测点
          </el-tag>
        </div>
        <span v-else class="cell-text">
          {{ row.factoryArea || '-' }}
        </span>
      </template>

      <!-- 数值列（昼/夜）：超出限值高亮 -->
      <template #dayValueCell="{ row }">
        <span v-if="row._isGroup"></span>
        <span v-else :class="{ 'over-limit': isDayOver(row) }">
          {{ formatNumber(row.dayNoise) }}
        </span>
      </template>
      <template #nightValueCell="{ row }">
        <span v-if="row._isGroup"></span>
        <span v-else :class="{ 'over-limit': isNightOver(row) }">
          {{ formatNumber(row.nightNoise) }}
        </span>
      </template>

      <!-- 限值列：等宽字体 -->
      <template #dayLimitCell="{ row }">
        <span v-if="row._isGroup"></span>
        <span v-else class="limit-cell">{{ row.dayLimit ?? '-' }}</span>
      </template>
      <template #nightLimitCell="{ row }">
        <span v-if="row._isGroup"></span>
        <span v-else class="limit-cell">{{ row.nightLimit ?? '-' }}</span>
      </template>

      <!-- 达标情况：彩色文本（只读，自动判定）-->
      <template #statusCell="{ row }">
        <span v-if="row._isGroup"></span>
        <span
          v-else-if="row.complianceStatus === '达标'"
          class="status-pass"
        >
          <el-icon class="status-ico"><Select /></el-icon>
          达标
        </span>
        <span
          v-else-if="row.complianceStatus === '超标'"
          class="status-fail"
        >
          <el-icon class="status-ico"><Warning /></el-icon>
          超标
        </span>
        <span v-else class="placeholder">未判定</span>
      </template>

      <!-- 操作列 -->
      <template #actionCell="{ row }">
        <span v-if="row._isGroup"></span>
        <template v-else>
          <el-button
            type="primary"
            link
            size="small"
            :icon="MagicStick"
            @click="autoJudge(row)"
          >
            判定
          </el-button>
          <el-button
            type="danger"
            link
            size="small"
            :icon="Delete"
            @click="removeRow(row)"
          >
            删除
          </el-button>
        </template>
      </template>
    </vxe-grid>

    <!-- ====== 新增弹窗 ====== -->
    <el-dialog
      v-model="addDialogVisible"
      title="新增噪声监测点"
      width="560px"
      :close-on-click-modal="false"
      append-to-body
      destroy-on-close
    >
      <el-alert
        type="info"
        show-icon
        :closable="false"
        class="mb-12"
        title="请先确认所属厂区与点位编号，便于自动按厂区分组归类"
      />
      <el-form
        ref="addFormRef"
        :model="addForm"
        :rules="addFormRules"
        label-width="110px"
        label-position="right"
      >
        <el-form-item label="所属厂区" prop="factoryArea">
          <el-select
            v-model="addForm.factoryArea"
            placeholder="请选择所属厂区（必填）"
            style="width: 100%"
            filterable
            allow-create
            default-first-option
          >
            <el-option
              v-for="opt in AREA_OPTIONS"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="点位编号" prop="pointCode">
          <el-input
            v-model="addForm.pointCode"
            placeholder="如 N1 / N2 / N3"
            maxlength="20"
            clearable
          />
        </el-form-item>

        <el-form-item label="监测点名称" prop="pointName">
          <el-input
            v-model="addForm.pointName"
            placeholder="如 北侧厂界 / 东侧厂界"
            maxlength="50"
            clearable
          />
        </el-form-item>

        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="昼间数值" prop="dayNoise">
              <el-input-number
                v-model="addForm.dayNoise"
                :min="0"
                :precision="1"
                placeholder="dB(A)"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="夜间数值" prop="nightNoise">
              <el-input-number
                v-model="addForm.nightNoise"
                :min="0"
                :precision="1"
                placeholder="dB(A)"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="昼间限值" prop="dayLimit">
              <el-input-number
                v-model="addForm.dayLimit"
                :min="0"
                :precision="0"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="夜间限值" prop="nightLimit">
              <el-input-number
                v-model="addForm.nightLimit"
                :min="0"
                :precision="0"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="addDialogVisible = false">取消</el-button>
          <el-button type="primary" :icon="Check" @click="confirmAddRow">
            确认新增
          </el-button>
        </div>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Microphone,
  OfficeBuilding,
  Plus,
  Delete,
  Check,
  RefreshLeft,
  InfoFilled,
  Select,
  Warning,
  MagicStick,
} from '@element-plus/icons-vue'

defineOptions({ name: 'NoiseMonitoring' })

defineProps({
  enterprise: { type: Object, default: () => ({}) },
})

// ====== 字典 ======
const AREA_OPTIONS = [
  { value: '老厂区', label: '老厂区' },
  { value: '中华片区', label: '中华片区' },
  { value: '新厂区', label: '新厂区' },
  { value: '包装园区', label: '包装园区' },
]

const CN_NUMS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']

// 标准默认限值（GB 12348-2008 工业企业厂界环境噪声排放标准 2 类标准）
const DEFAULT_DAY_LIMIT = 60
const DEFAULT_NIGHT_LIMIT = 50

// ====== Mock 数据 ======
function buildMockNoise() {
  return [
    {
      id: 1,
      factoryArea: '老厂区',
      pointCode: 'N1',
      pointName: '北侧厂界',
      dayNoise: 56.2,
      nightNoise: 47.5,
      dayLimit: 60,
      nightLimit: 50,
      complianceStatus: '达标',
    },
    {
      id: 2,
      factoryArea: '老厂区',
      pointCode: 'N2',
      pointName: '东侧厂界',
      dayNoise: 58.4,
      nightNoise: 49.1,
      dayLimit: 60,
      nightLimit: 50,
      complianceStatus: '达标',
    },
    {
      id: 3,
      factoryArea: '中华片区',
      pointCode: 'N3',
      pointName: '南侧厂界',
      dayNoise: 62.1,
      nightNoise: 51.5,
      dayLimit: 60,
      nightLimit: 50,
      complianceStatus: '超标',
    },
    {
      id: 4,
      factoryArea: '中华片区',
      pointCode: 'N4',
      pointName: '西侧厂界',
      dayNoise: 55.8,
      nightNoise: 46.2,
      dayLimit: 60,
      nightLimit: 50,
      complianceStatus: '达标',
    },
  ]
}

const rawData = ref(buildMockNoise())
let autoId = 1000

// ====== 行分组（同 MainEquipmentList 模式）======
const tableData = computed(() => {
  const groupMap = new Map()
  rawData.value.forEach((item) => {
    const key = item.factoryArea || '__未分配__'
    if (!groupMap.has(key)) groupMap.set(key, [])
    groupMap.get(key).push(item)
  })

  const flat = []
  let idx = 0
  groupMap.forEach((items, key) => {
    const seq = CN_NUMS[idx] || idx + 1
    const label = key === '__未分配__' ? '未分配厂区' : key
    flat.push({
      _isGroup: true,
      _groupKey: key,
      _groupName: `${seq}、${label}`,
      _groupCount: items.length,
      _rowKey: `__group__${key}__${idx}`,
    })
    items.forEach((row) => {
      if (!row._rowKey) row._rowKey = `__data__${row.id}`
      flat.push(row)
    })
    idx++
  })
  return flat
})

const realRowCount = computed(() => rawData.value.length)
const areaCount = computed(
  () => new Set(rawData.value.map((r) => r.factoryArea || '__未分配__')).size
)

// ====== 列定义（含多级表头）======
const columns = computed(() => [
  {
    field: 'factoryArea',
    title: '厂区名称',
    width: 240,
    align: 'left',
    slots: { default: 'areaCell' },
    editRender: {
      name: 'VxeSelect',
      options: AREA_OPTIONS,
      props: { transfer: true, placeholder: '请选择厂区' },
    },
  },
  {
    field: 'pointCode',
    title: '点位编号',
    width: 130,
    align: 'center',
    editRender: {
      name: 'VxeInput',
      props: { placeholder: '如 N1' },
    },
  },
  {
    field: 'pointName',
    title: '监测点名称',
    minWidth: 200,
    align: 'left',
    editRender: {
      name: 'VxeInput',
      props: { placeholder: '如 北侧厂界' },
    },
  },
  // —— 多级表头：监测结果 dB(A) ——
  {
    title: '监测结果 dB(A)',
    align: 'center',
    children: [
      {
        field: 'dayNoise',
        title: '昼间',
        width: 120,
        align: 'right',
        slots: { default: 'dayValueCell' },
        editRender: {
          name: 'VxeNumberInput',
          props: { min: 0, digits: 1, controls: false, placeholder: 'dB(A)' },
        },
      },
      {
        field: 'nightNoise',
        title: '夜间',
        width: 120,
        align: 'right',
        slots: { default: 'nightValueCell' },
        editRender: {
          name: 'VxeNumberInput',
          props: { min: 0, digits: 1, controls: false, placeholder: 'dB(A)' },
        },
      },
    ],
  },
  // —— 多级表头：限值 dB(A) ——
  {
    title: '限值 dB(A)',
    align: 'center',
    children: [
      {
        field: 'dayLimit',
        title: '昼间',
        width: 100,
        align: 'right',
        slots: { default: 'dayLimitCell' },
        editRender: {
          name: 'VxeNumberInput',
          props: { min: 0, digits: 0, controls: false, placeholder: '默认 60' },
        },
      },
      {
        field: 'nightLimit',
        title: '夜间',
        width: 100,
        align: 'right',
        slots: { default: 'nightLimitCell' },
        editRender: {
          name: 'VxeNumberInput',
          props: { min: 0, digits: 0, controls: false, placeholder: '默认 50' },
        },
      },
    ],
  },
  {
    field: 'complianceStatus',
    title: '达标情况',
    width: 130,
    align: 'center',
    slots: { default: 'statusCell' },
    // 关键：达标情况只读，由 dayNoise / nightNoise 自动判定
  },
  {
    field: 'action',
    title: '操作',
    width: 150,
    align: 'center',
    fixed: 'right',
    slots: { default: 'actionCell' },
  },
])

// 叶子列总数（用于 span-method 的 colspan）
const leafColumnCount = computed(() => {
  let n = 0
  const walk = (cols) => {
    cols.forEach((c) => {
      if (c.children?.length) walk(c.children)
      else n += 1
    })
  }
  walk(columns.value)
  return n
})

// ====== 配置 ======
const editConfig = {
  trigger: 'click',
  mode: 'cell',
  showIcon: false,
  // 分组标题行禁止编辑；达标情况列只读
  beforeEditMethod: ({ row, column }) => {
    if (row._isGroup) return false
    if (column.field === 'complianceStatus') return false
    return true
  },
}
const rowConfig = { isHover: true, height: 50, keyField: '_rowKey' }
const columnConfig = { resizable: true }

// ====== 行合并 ======
function mergeRowSpan({ row, columnIndex }) {
  if (row._isGroup) {
    if (columnIndex === 0) {
      return { rowspan: 1, colspan: leafColumnCount.value }
    }
    return { rowspan: 0, colspan: 0 }
  }
  return null
}

function rowClassName({ row }) {
  return row._isGroup ? 'group-header-row' : ''
}

// ====== 工具方法 ======
function formatNumber(v) {
  if (v === null || v === undefined || v === '') return '-'
  const n = Number(v)
  if (!Number.isFinite(n)) return '-'
  return n.toFixed(1)
}

function isDayOver(row) {
  const v = Number(row.dayNoise)
  const lim = Number(row.dayLimit ?? DEFAULT_DAY_LIMIT)
  return Number.isFinite(v) && Number.isFinite(lim) && v > lim
}

function isNightOver(row) {
  const v = Number(row.nightNoise)
  const lim = Number(row.nightLimit ?? DEFAULT_NIGHT_LIMIT)
  return Number.isFinite(v) && Number.isFinite(lim) && v > lim
}

// 智能判定：昼/夜均 ≤ 限值 = 达标，否则超标
function autoJudge(row) {
  const day = Number(row.dayNoise)
  const night = Number(row.nightNoise)
  const dl = Number(row.dayLimit ?? DEFAULT_DAY_LIMIT)
  const nl = Number(row.nightLimit ?? DEFAULT_NIGHT_LIMIT)
  if (!Number.isFinite(day) || !Number.isFinite(night)) {
    row.complianceStatus = ''
    return
  }
  row.complianceStatus = day <= dl && night <= nl ? '达标' : '超标'
}

// 监听 vxe-grid 编辑闭合事件，触发自动判定
function onEditClosed({ row, column }) {
  if (!row || row._isGroup) return
  const watchedFields = ['dayNoise', 'nightNoise', 'dayLimit', 'nightLimit']
  if (watchedFields.includes(column.field)) {
    autoJudge(row)
  }
}

// ====== 表尾参考值 ======
function footerMethod({ columns: cols }) {
  return [
    cols.map((col) => {
      if (col.field === 'factoryArea') {
        return '《工业企业厂界环境噪声排放标准》2类标准'
      }
      if (col.field === 'dayNoise') return DEFAULT_DAY_LIMIT
      if (col.field === 'nightNoise') return DEFAULT_NIGHT_LIMIT
      return ''
    }),
  ]
}

// 表尾首列合并：跨越 厂区 + 点位编号 + 监测点名称
function footerSpanMethod({ _columnIndex, columnIndex }) {
  const idx = _columnIndex ?? columnIndex
  if (idx === 0) {
    return { rowspan: 1, colspan: 3 }
  }
  if (idx === 1 || idx === 2) {
    return { rowspan: 0, colspan: 0 }
  }
  return null
}

function footerCellClassName({ _columnIndex, columnIndex, column }) {
  const idx = _columnIndex ?? columnIndex
  if (idx === 0) return 'footer-standard-cell'
  if (column.field === 'dayNoise' || column.field === 'nightNoise') {
    return 'footer-ref-cell'
  }
  return ''
}

// ====== 行操作 ======
function removeRow(row) {
  const idx = rawData.value.findIndex((r) => r.id === row.id)
  if (idx === -1) return
  ElMessageBox.confirm(
    `确认删除监测点「${row.pointCode || ''} ${row.pointName || '该点位'}」吗？`,
    '删除确认',
    { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
  )
    .then(() => {
      rawData.value.splice(idx, 1)
      ElMessage.success('删除成功')
    })
    .catch(() => {})
}

function resetMock() {
  rawData.value = buildMockNoise()
  ElMessage.info('已还原为 Mock 初始数据')
}

// ====== 新增弹窗 ======
const addDialogVisible = ref(false)
const addFormRef = ref(null)
const defaultAddForm = () => ({
  factoryArea: '',
  pointCode: '',
  pointName: '',
  dayNoise: 0,
  nightNoise: 0,
  dayLimit: DEFAULT_DAY_LIMIT,
  nightLimit: DEFAULT_NIGHT_LIMIT,
})
const addForm = ref(defaultAddForm())

const addFormRules = {
  factoryArea: [
    { required: true, message: '请选择或输入所属厂区', trigger: 'change' },
  ],
  pointCode: [{ required: true, message: '请输入点位编号', trigger: 'blur' }],
  pointName: [{ required: true, message: '请输入监测点名称', trigger: 'blur' }],
  dayNoise: [{ required: true, message: '请输入昼间数值', trigger: 'change' }],
  nightNoise: [{ required: true, message: '请输入夜间数值', trigger: 'change' }],
  dayLimit: [{ required: true, message: '请输入昼间限值', trigger: 'change' }],
  nightLimit: [{ required: true, message: '请输入夜间限值', trigger: 'change' }],
}

function openAddDialog() {
  const lastReal = rawData.value[rawData.value.length - 1]
  addForm.value = {
    ...defaultAddForm(),
    factoryArea: lastReal?.factoryArea || '',
  }
  addDialogVisible.value = true
}

async function confirmAddRow() {
  if (!addFormRef.value) return
  try {
    await addFormRef.value.validate()
  } catch {
    return
  }
  autoId += 1
  const newRow = {
    id: autoId,
    factoryArea: addForm.value.factoryArea,
    pointCode: addForm.value.pointCode.trim(),
    pointName: addForm.value.pointName.trim(),
    dayNoise: Number(addForm.value.dayNoise) || 0,
    nightNoise: Number(addForm.value.nightNoise) || 0,
    dayLimit: Number(addForm.value.dayLimit) || DEFAULT_DAY_LIMIT,
    nightLimit: Number(addForm.value.nightLimit) || DEFAULT_NIGHT_LIMIT,
    complianceStatus: '',
  }
  // 自动判定一次
  autoJudge(newRow)

  // 插入到同厂区最后一条之后
  let lastIdx = -1
  rawData.value.forEach((r, i) => {
    if (r.factoryArea === newRow.factoryArea) lastIdx = i
  })
  if (lastIdx === -1) {
    rawData.value.push(newRow)
  } else {
    rawData.value.splice(lastIdx + 1, 0, newRow)
  }

  addDialogVisible.value = false
  ElMessage.success(
    `已添加：${newRow.factoryArea} - ${newRow.pointCode} ${newRow.pointName}（${newRow.complianceStatus}）`
  )
}

// ====== 提交 ======
function handleSubmit() {
  const payload = rawData.value.map((row) => ({
    factoryArea: row.factoryArea,
    pointCode: row.pointCode,
    pointName: row.pointName,
    dayNoise: row.dayNoise,
    nightNoise: row.nightNoise,
    dayLimit: row.dayLimit,
    nightLimit: row.nightLimit,
    complianceStatus: row.complianceStatus,
  }))

  const invalid = payload.find(
    (r) =>
      !r.factoryArea ||
      !r.pointCode ||
      r.dayNoise === null ||
      r.nightNoise === null
  )
  if (invalid) {
    ElMessage.warning('存在未填写的厂区/点位编号或噪声数值，请检查')
    return
  }

  // eslint-disable-next-line no-console
  console.group('[噪声监测台账] 保存提交')
  // eslint-disable-next-line no-console
  console.log('提交数据：', payload)
  // eslint-disable-next-line no-console
  console.groupEnd()
  ElMessage.success(`已收集 ${payload.length} 条监测记录，详情见控制台`)
}
</script>

<style scoped lang="scss">
.noise-card {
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
  gap: 8px;
}

.card-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.hint {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.hint-icon {
  font-size: 16px;
  color: var(--el-color-info);
  cursor: help;
}

/* ====== 工具栏 ====== */
.grid-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 4px 12px;

  .spacer { flex: 1; }
}

/* ====== 表格 ====== */
.noise-grid :deep(.vxe-table) {
  --vxe-ui-table-header-background-color: #f5f7fa;
  --vxe-ui-table-row-hover-background-color: #f0f7ff;
  --vxe-ui-table-cell-padding-left: 10px;
  --vxe-ui-table-cell-padding-right: 10px;
}

/* 分组标题行 */
.noise-grid :deep(.group-header-row) {
  background: linear-gradient(
    90deg,
    var(--el-color-primary-light-9) 0%,
    var(--el-color-primary-light-9) 60%,
    #fff 100%
  );

  td { background: transparent !important; }
  &:hover td { background: transparent !important; }
  .vxe-cell { cursor: default; }
}

.group-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 14px;
  color: var(--el-color-primary);

  .group-icon { font-size: 16px; }
}

.cell-text {
  color: var(--el-text-color-regular);
}

/* 数值列：超出限值红色加粗 */
.over-limit {
  color: var(--el-color-danger);
  font-weight: 700;
  font-family: 'Consolas', 'Monaco', monospace;
}

.limit-cell {
  font-family: 'Consolas', 'Monaco', monospace;
  color: var(--el-text-color-secondary);
}

/* 达标情况 */
.status-pass {
  color: var(--el-color-success);
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.status-fail {
  color: var(--el-color-danger);
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.status-ico {
  font-size: 12px;
}
.placeholder {
  color: var(--el-text-color-placeholder);
}

/* 表尾：标准说明 + 参考值 */
.noise-grid :deep(.vxe-table--footer-wrapper) {
  td.footer-standard-cell {
    background: var(--el-fill-color);
    color: #000;
    font-weight: 700;
    text-align: left;
    padding-left: 14px;
    letter-spacing: 0.3px;
  }
  td.footer-ref-cell {
    background: var(--el-fill-color-light);
    color: #000;
    font-weight: 700;
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 14px;
  }
}

/* ====== 弹窗 ====== */
.mb-12 {
  margin-bottom: 12px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
