<template>
  <el-card class="equipment-card" shadow="never">
    <template #header>
      <div class="card-header">
        <span class="card-title">
          <el-icon><Cpu /></el-icon>
          全厂主要设备一览表
          <el-tag type="info" effect="plain" size="small" round>
            共 {{ realRowCount }} 台 / 套
          </el-tag>
          <el-tag type="warning" effect="plain" size="small" round>
            {{ groupCount }} 个车间
          </el-tag>
        </span>
        <span class="hint">
          点击单元格即可编辑；按车间自动归组，分组标题行只读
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
        content="点击「新增一行」后，请先在弹窗中指定所属车间与设备名称等关键信息"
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
      ref="gridRef"
      class="equipment-grid"
      :columns="columns"
      :data="tableData"
      :edit-config="editConfig"
      :row-config="rowConfig"
      :column-config="columnConfig"
      :span-method="mergeRowSpan"
      :row-class-name="rowClassName"
      border
      round
      stripe
      show-overflow
      auto-resize
      :min-height="320"
    >
      <!-- 所属车间：分组标题行渲染整行内容 -->
      <template #workshopCell="{ row }">
        <div v-if="row._isGroup" class="group-title">
          <el-icon class="group-icon"><Files /></el-icon>
          <span class="group-text">{{ row._groupName }}</span>
          <el-tag size="small" effect="plain" type="primary" round>
            {{ row._groupCount }} 项
          </el-tag>
        </div>
        <span v-else class="cell-text">
          {{ row.workshopName || '-' }}
        </span>
      </template>

      <!-- 数量：高亮数字 -->
      <template #quantityCell="{ row }">
        <span v-if="row._isGroup"></span>
        <span v-else class="num-cell">
          {{ formatQuantity(row.quantity) }}
        </span>
      </template>

      <!-- 状态/备注：彩色 Tag 展示 -->
      <template #statusCell="{ row }">
        <span v-if="row._isGroup"></span>
        <el-tag
          v-else-if="row.equipmentStatus"
          :type="STATUS_TAG_MAP[row.equipmentStatus] || 'info'"
          effect="light"
          size="small"
          round
        >
          {{ row.equipmentStatus }}
        </el-tag>
        <span v-else class="placeholder">-</span>
      </template>

      <!-- 操作列 -->
      <template #actionCell="{ row }">
        <span v-if="row._isGroup"></span>
        <el-button
          v-else
          type="danger"
          link
          size="small"
          :icon="Delete"
          @click="removeRow(row)"
        >
          删除
        </el-button>
      </template>
    </vxe-grid>

    <!-- ====== 新增设备弹窗 ====== -->
    <el-dialog
      v-model="addDialogVisible"
      title="新增设备记录"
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
        title="请先确认所属车间与设备名称，避免出现归属不明的空行"
      />
      <el-form
        ref="addFormRef"
        :model="addForm"
        :rules="addFormRules"
        label-width="100px"
        label-position="right"
      >
        <el-form-item label="所属车间" prop="workshopName">
          <el-select
            v-model="addForm.workshopName"
            placeholder="请选择所属车间（必填）"
            style="width: 100%"
            clearable
            filterable
            allow-create
            default-first-option
          >
            <el-option
              v-for="opt in WORKSHOP_OPTIONS"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="设备名称" prop="equipmentName">
          <el-input
            v-model="addForm.equipmentName"
            placeholder="请输入设备名称（必填）"
            maxlength="50"
            clearable
          />
        </el-form-item>

        <el-form-item label="型号 / 参数" prop="modelParams">
          <el-input
            v-model="addForm.modelParams"
            placeholder="请输入型号、规格或关键参数（选填）"
            maxlength="100"
            clearable
          />
        </el-form-item>

        <el-form-item label="数量 (台/套)" prop="quantity">
          <el-input-number
            v-model="addForm.quantity"
            :min="0"
            :precision="0"
            controls-position="right"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="状态 / 备注" prop="equipmentStatus">
          <el-radio-group v-model="addForm.equipmentStatus">
            <el-radio-button
              v-for="opt in STATUS_OPTIONS"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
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
  Cpu,
  Plus,
  Delete,
  Check,
  RefreshLeft,
  InfoFilled,
  Files,
} from '@element-plus/icons-vue'

defineOptions({ name: 'MainEquipmentList' })

defineProps({
  enterprise: { type: Object, default: () => ({}) },
})

// ====== 字典 ======
const WORKSHOP_OPTIONS = [
  { value: '制曲车间', label: '制曲车间' },
  { value: '制酒车间', label: '制酒车间' },
  { value: '酒库', label: '酒库' },
  { value: '包装车间', label: '包装车间' },
  { value: '动力车间', label: '动力车间' },
]

const STATUS_OPTIONS = [
  { value: '完好', label: '完好' },
  { value: '闲置', label: '闲置' },
  { value: '维修', label: '维修' },
]

const STATUS_TAG_MAP = {
  完好: 'success',
  闲置: 'info',
  维修: 'danger',
}

const CN_NUMS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']

// ====== 通用配置 ======
const editConfig = {
  trigger: 'click',
  mode: 'cell',
  showIcon: false,
  // 关键：分组标题行禁止进入编辑
  beforeEditMethod: ({ row }) => !row._isGroup,
}

const rowConfig = {
  isHover: true,
  height: 50,
  // 使用稳定 key，便于 vxe-grid 行追踪
  keyField: '_rowKey',
}

const columnConfig = { resizable: true }

// ====== 列定义 ======
const columns = computed(() => [
  {
    field: 'workshopName',
    title: '所属车间',
    width: 240,
    align: 'left',
    slots: { default: 'workshopCell' },
    editRender: {
      name: 'VxeSelect',
      options: WORKSHOP_OPTIONS,
      props: { transfer: true, placeholder: '请选择所属车间' },
    },
  },
  {
    field: 'equipmentName',
    title: '设备名称',
    minWidth: 200,
    align: 'left',
    editRender: {
      name: 'VxeInput',
      props: { placeholder: '请输入设备名称' },
    },
  },
  {
    field: 'modelParams',
    title: '型号 / 参数',
    minWidth: 240,
    align: 'left',
    editRender: {
      name: 'VxeInput',
      props: { placeholder: '请输入型号、规格或关键参数' },
    },
  },
  {
    field: 'quantity',
    title: '数量 (台/套)',
    width: 150,
    align: 'right',
    slots: { default: 'quantityCell' },
    editRender: {
      name: 'VxeNumberInput',
      props: {
        min: 0,
        digits: 0,
        controls: false,
        placeholder: '≥ 0',
      },
    },
  },
  {
    field: 'equipmentStatus',
    title: '状态 / 备注',
    width: 150,
    align: 'center',
    slots: { default: 'statusCell' },
    editRender: {
      name: 'VxeSelect',
      options: STATUS_OPTIONS,
      props: { transfer: true, placeholder: '请选择' },
    },
  },
  {
    field: 'action',
    title: '操作',
    width: 90,
    align: 'center',
    fixed: 'right',
    slots: { default: 'actionCell' },
  },
])

// ====== Mock 数据（必须包含用户指定的真实样本）======
function buildMockEquipment() {
  return [
    {
      id: 1,
      workshopName: '制曲车间',
      equipmentName: '磨粉机',
      modelParams: 'FZM-200 / 处理量 2.5 t·h⁻¹',
      quantity: 196,
      equipmentStatus: '完好',
    },
    {
      id: 2,
      workshopName: '制酒车间',
      equipmentName: '行车',
      modelParams: 'LD-5T / 跨度 18 m / 起升高度 9 m',
      quantity: 791,
      equipmentStatus: '完好',
    },
    {
      id: 3,
      workshopName: '酒库',
      equipmentName: '防爆酒泵 10T',
      modelParams: 'BPF-65 / 流量 10 t·h⁻¹ / Ex d IIB T4',
      quantity: 114,
      equipmentStatus: '完好',
    },
    {
      id: 4,
      workshopName: '酒库',
      equipmentName: '防爆酒泵 30T',
      modelParams: 'BPF-100 / 流量 30 t·h⁻¹ / Ex d IIB T4',
      quantity: 6,
      equipmentStatus: '完好',
    },
  ]
}

// 原始扁平数据（用户编辑直接作用于这些行对象）
const rawData = ref(buildMockEquipment())

// 自增 ID（用于新增行）
let autoId = 1000

// ====== 行分组：根据 workshopName 自动构造分组标题行 ======
const tableData = computed(() => {
  // 1. 按 workshopName 分组（保留首次出现的顺序）
  const groupMap = new Map()
  rawData.value.forEach((item) => {
    const key = item.workshopName || '__未分配__'
    if (!groupMap.has(key)) groupMap.set(key, [])
    groupMap.get(key).push(item)
  })

  // 2. 平铺生成 [分组标题行, 数据行, 数据行, ..., 分组标题行, ...]
  const flat = []
  let idx = 0
  groupMap.forEach((items, key) => {
    const seq = CN_NUMS[idx] || idx + 1
    const label = key === '__未分配__' ? '未分配车间' : key
    flat.push({
      _isGroup: true,
      _groupKey: key,
      _groupName: `${seq}、${label}`,
      _groupCount: items.length,
      _rowKey: `__group__${key}__${idx}`,
    })
    items.forEach((row) => {
      // 给数据行标注稳定 key（不影响业务字段）
      if (!row._rowKey) row._rowKey = `__data__${row.id}`
      flat.push(row)
    })
    idx++
  })
  return flat
})

const realRowCount = computed(() => rawData.value.length)
const groupCount = computed(
  () => new Set(rawData.value.map((r) => r.workshopName || '__未分配__')).size
)

// ====== 单元格合并：分组标题行整行合并 ======
function mergeRowSpan({ row, columnIndex }) {
  if (row._isGroup) {
    if (columnIndex === 0) {
      return { rowspan: 1, colspan: columns.value.length }
    }
    return { rowspan: 0, colspan: 0 }
  }
  return null
}

// 给分组标题行加自定义 className，便于样式覆盖
function rowClassName({ row }) {
  return row._isGroup ? 'group-header-row' : ''
}

// ====== 工具方法 ======
function formatQuantity(v) {
  if (v === null || v === undefined || v === '') return '-'
  const n = Number(v)
  if (!Number.isFinite(n)) return '-'
  return n.toLocaleString('zh-CN')
}

// ====== 行操作 ======
const gridRef = ref(null)

// —— 新增弹窗相关 ——
const addDialogVisible = ref(false)
const addFormRef = ref(null)
const defaultAddForm = () => ({
  workshopName: '',
  equipmentName: '',
  modelParams: '',
  quantity: 0,
  equipmentStatus: '完好',
})
const addForm = ref(defaultAddForm())

const addFormRules = {
  workshopName: [
    { required: true, message: '请选择或输入所属车间', trigger: 'change' },
  ],
  equipmentName: [
    { required: true, message: '请输入设备名称', trigger: 'blur' },
  ],
  quantity: [
    {
      validator: (_, value, cb) => {
        if (value === null || value === undefined || value === '') {
          cb(new Error('请输入数量'))
        } else if (Number(value) < 0) {
          cb(new Error('数量必须 ≥ 0'))
        } else {
          cb()
        }
      },
      trigger: 'change',
    },
  ],
  equipmentStatus: [
    { required: true, message: '请选择设备状态', trigger: 'change' },
  ],
}

function openAddDialog() {
  // 默认沿用最后一行的车间，便于连续录入
  const lastReal = rawData.value[rawData.value.length - 1]
  addForm.value = {
    ...defaultAddForm(),
    workshopName: lastReal?.workshopName || '',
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
    workshopName: addForm.value.workshopName,
    equipmentName: addForm.value.equipmentName.trim(),
    modelParams: addForm.value.modelParams?.trim() || '',
    quantity: Number(addForm.value.quantity) || 0,
    equipmentStatus: addForm.value.equipmentStatus,
  }

  // 关键：把新行插入到「同车间」最后一条之后，保证分组归属正确
  const lastIdxOfWorkshop = (() => {
    let lastIdx = -1
    rawData.value.forEach((r, i) => {
      if (r.workshopName === newRow.workshopName) lastIdx = i
    })
    return lastIdx
  })()

  if (lastIdxOfWorkshop === -1) {
    rawData.value.push(newRow)
  } else {
    rawData.value.splice(lastIdxOfWorkshop + 1, 0, newRow)
  }

  addDialogVisible.value = false
  ElMessage.success(
    `已添加：${newRow.workshopName} - ${newRow.equipmentName}（${newRow.quantity} 台/套）`
  )
}

function removeRow(row) {
  const idx = rawData.value.findIndex((r) => r.id === row.id)
  if (idx === -1) return
  ElMessageBox.confirm(
    `确认删除「${row.equipmentName || '该设备'}」吗？此操作不可撤销。`,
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
  rawData.value = buildMockEquipment()
  ElMessage.info('已还原为 Mock 初始数据')
}

function handleSubmit() {
  // 提交时只取真实业务行（剔除分组头）
  const payload = rawData.value.map((row) => ({
    workshopName: row.workshopName,
    equipmentName: row.equipmentName,
    modelParams: row.modelParams,
    quantity: row.quantity,
    equipmentStatus: row.equipmentStatus,
  }))

  // 简单校验
  const invalid = payload.find(
    (r) =>
      !r.workshopName ||
      !r.equipmentName ||
      r.quantity === null ||
      r.quantity === undefined ||
      Number(r.quantity) < 0
  )
  if (invalid) {
    ElMessage.warning('存在未填写的车间 / 设备名称或非法数量，请检查')
    return
  }

  // eslint-disable-next-line no-console
  console.group('[全厂主要设备一览表] 保存提交')
  // eslint-disable-next-line no-console
  console.log('提交数据：', payload)
  // eslint-disable-next-line no-console
  console.groupEnd()
  ElMessage.success(`已收集 ${payload.length} 条设备记录，详情见控制台`)
}
</script>

<style scoped lang="scss">
.equipment-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);

  :deep(.el-card__header) {
    padding: 14px 18px;
  }

  :deep(.el-card__body) {
    padding: 12px 14px 16px;
  }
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

  .spacer {
    flex: 1;
  }
}

/* ====== 表格视觉调优 ====== */
.equipment-grid :deep(.vxe-table) {
  --vxe-ui-table-header-background-color: #f5f7fa;
  --vxe-ui-table-row-hover-background-color: #f0f7ff;
  --vxe-ui-table-cell-padding-left: 10px;
  --vxe-ui-table-cell-padding-right: 10px;
}

/* 分组标题行：醒目的色带 + 较小内边距 */
.equipment-grid :deep(.group-header-row) {
  background: linear-gradient(
    90deg,
    var(--el-color-primary-light-9) 0%,
    var(--el-color-primary-light-9) 60%,
    #fff 100%
  );

  /* 让分组行不被 stripe 覆盖 */
  td {
    background: transparent !important;
  }

  /* 分组行禁用悬浮变色 */
  &:hover td {
    background: transparent !important;
  }

  /* 分组行不显示编辑提示样式 */
  .vxe-cell {
    cursor: default;
  }
}

.group-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 14px;
  color: var(--el-color-primary);
  letter-spacing: 0.3px;

  .group-icon {
    font-size: 16px;
  }

  .group-text {
    line-height: 1.4;
  }
}

.cell-text {
  color: var(--el-text-color-regular);
}

.num-cell {
  font-family: 'Consolas', 'Monaco', monospace;
  font-weight: 600;
  color: var(--el-color-warning-dark-2);
}

.placeholder {
  color: var(--el-text-color-placeholder);
}

/* ====== 新增弹窗 ====== */
.mb-12 {
  margin-bottom: 12px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
