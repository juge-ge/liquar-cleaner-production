<template>
  <el-card class="ww-card" shadow="never">
    <template #header>
      <div class="card-header">
        <span class="card-title">
          <el-icon><Monitor /></el-icon>
          废水设施出口监测台账
          <el-tag type="info" effect="plain" size="small" round>
            {{ facilities.length }} 个设施 / 共 {{ totalRecordCount }} 条记录
          </el-tag>
        </span>
        <span class="hint">
          点击 Tab 上的「+」可新增设施；右侧「×」可关闭设施；表格内单元格点击即可编辑
        </span>
      </div>
    </template>

    <!-- ====== Tab 区 ====== -->
    <el-tabs
      v-model="activeFacility"
      type="card"
      class="facility-tabs"
      addable
      closable
      @tab-add="handleTabAdd"
      @tab-remove="handleTabRemove"
    >
      <el-tab-pane
        v-for="facility in facilities"
        :key="facility.id"
        :label="facility.name"
        :name="facility.id"
      >
        <template #label>
          <span class="tab-label">
            <el-icon class="tab-ico"><Filter /></el-icon>
            {{ facility.name }}
            <el-tag size="small" effect="plain" round class="tab-count">
              {{ facility.records.length }}
            </el-tag>
          </span>
        </template>

        <!-- ====== 表格工具栏 ====== -->
        <div class="grid-toolbar">
          <el-button
            type="primary"
            :icon="Plus"
            size="default"
            @click="addRecord(facility)"
          >
            新增监测项
          </el-button>
          <el-button
            :icon="EditPen"
            size="default"
            @click="renameFacility(facility)"
          >
            重命名设施
          </el-button>
          <el-tooltip
            content="监测值低于（或等于）标准值视为达标，可在「达标情况」列直接修改"
            placement="top"
          >
            <el-icon class="hint-icon"><InfoFilled /></el-icon>
          </el-tooltip>

          <span class="spacer" />

          <el-button :icon="RefreshLeft" size="default" @click="resetFacility(facility)">
            还原本设施 Mock
          </el-button>
          <el-button
            type="success"
            :icon="Check"
            size="default"
            @click="submitFacility(facility)"
          >
            保存本设施
          </el-button>
        </div>

        <!-- ====== vxe-grid 表格 ====== -->
        <vxe-grid
          class="ww-grid"
          :columns="columns"
          :data="facility.records"
          :edit-config="editConfig"
          :row-config="rowConfig"
          :column-config="columnConfig"
          border
          round
          stripe
          show-overflow
          auto-resize
          :min-height="320"
        >
          <!-- 监测值：超出标准值时高亮 -->
          <template #valueCell="{ row }">
            <span
              :class="{
                'over-limit': isOverLimit(row),
              }"
            >
              {{ row.monitorValue || '-' }}
            </span>
          </template>

          <!-- 标准值：以等宽字体展示 -->
          <template #standardCell="{ row }">
            <span class="standard-cell">{{ row.standardValue || '-' }}</span>
          </template>

          <!-- 达标情况：彩色 Tag -->
          <template #statusCell="{ row }">
            <el-tag
              v-if="row.complianceStatus === '达标'"
              type="success"
              effect="light"
              size="small"
              round
            >
              <el-icon class="tag-ico"><Select /></el-icon>
              达标
            </el-tag>
            <el-tag
              v-else-if="row.complianceStatus === '超标'"
              type="danger"
              effect="light"
              size="small"
              round
            >
              <el-icon class="tag-ico"><Warning /></el-icon>
              超标
            </el-tag>
            <span v-else class="placeholder">未填</span>
          </template>

          <!-- 操作列 -->
          <template #actionCell="{ row }">
            <el-button
              type="primary"
              link
              size="small"
              :icon="MagicStick"
              @click="autoEvaluate(facility, row)"
            >
              自动判定
            </el-button>
            <el-button
              type="danger"
              link
              size="small"
              :icon="Delete"
              @click="removeRecord(facility, row)"
            >
              删除
            </el-button>
          </template>
        </vxe-grid>
      </el-tab-pane>
    </el-tabs>

    <!-- ====== 底部全局操作 ====== -->
    <div class="bottom-actions">
      <el-button :icon="RefreshLeft" @click="resetAllMock">还原全部 Mock 数据</el-button>
      <el-button type="success" :icon="Check" @click="handleSubmitAll">
        保存全部设施
      </el-button>
    </div>

    <!-- ====== 重命名 / 新增设施 弹窗 ====== -->
    <el-dialog
      v-model="nameDialogVisible"
      :title="nameDialogMode === 'add' ? '新增污水处理设施' : '重命名设施'"
      width="480px"
      :close-on-click-modal="false"
      append-to-body
      destroy-on-close
    >
      <el-form
        ref="nameFormRef"
        :model="nameForm"
        :rules="nameFormRules"
        label-width="100px"
      >
        <el-form-item label="设施名称" prop="name">
          <el-input
            v-model="nameForm.name"
            placeholder="如：xxxm³/d污水处理设施"
            maxlength="50"
            clearable
          />
        </el-form-item>
        <el-form-item v-if="nameDialogMode === 'add'" label="初始化指标">
          <el-radio-group v-model="nameForm.useTemplate">
            <el-radio :value="true">沿用 8 项常规污染物模板</el-radio>
            <el-radio :value="false">空白</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="nameDialogVisible = false">取消</el-button>
          <el-button type="primary" :icon="Check" @click="confirmNameDialog">
            确认
          </el-button>
        </div>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Monitor,
  Filter,
  Plus,
  Delete,
  Check,
  RefreshLeft,
  EditPen,
  InfoFilled,
  Select,
  Warning,
  MagicStick,
} from '@element-plus/icons-vue'

defineOptions({ name: 'WastewaterMonitoring' })

defineProps({
  enterprise: { type: Object, default: () => ({}) },
})

// ====== 字典 ======
const COMPLIANCE_OPTIONS = [
  { value: '达标', label: '达标' },
  { value: '超标', label: '超标' },
]

// 8 项常规污染物模板（标准值参考 GB 8978/GB 21900 等综合排放限值）
function buildPollutantTemplate() {
  return [
    { pollutantName: 'PH', standardValue: '6~9', monitorValue: '', complianceStatus: '达标' },
    { pollutantName: 'SS（悬浮物）', standardValue: '20', monitorValue: '', complianceStatus: '达标' },
    { pollutantName: '色度', standardValue: '20', monitorValue: '', complianceStatus: '达标' },
    { pollutantName: 'COD（化学需氧量）', standardValue: '50', monitorValue: '', complianceStatus: '达标' },
    { pollutantName: 'BOD₅（生化需氧量）', standardValue: '10', monitorValue: '', complianceStatus: '达标' },
    { pollutantName: '氨氮（NH₃-N）', standardValue: '5', monitorValue: '', complianceStatus: '达标' },
    { pollutantName: '总磷（TP）', standardValue: '0.5', monitorValue: '', complianceStatus: '达标' },
    { pollutantName: '总铜（Cu²⁺）', standardValue: '0.5', monitorValue: '', complianceStatus: '达标' },
  ]
}

// ====== Mock 数据：两个 Tab ======
let recordIdCounter = 1
function nextRecordId() {
  recordIdCounter += 1
  return recordIdCounter
}

function buildMockFacility1() {
  // 4000m³/d污水处理设施 —— 主厂区，整体达标
  const tpl = buildPollutantTemplate()
  const monitor = ['7.5', '15', '18', '42', '8', '4.2', '0.42', '0.38']
  return tpl.map((it, idx) => ({
    id: nextRecordId(),
    pollutantName: it.pollutantName,
    monitorValue: monitor[idx],
    standardValue: it.standardValue,
    complianceStatus: '达标',
  }))
}

function buildMockFacility2() {
  // 中华片区7000m³/d污水处理设施 —— 部分指标接近临界，含 1 项超标演示
  const tpl = buildPollutantTemplate()
  const monitor = ['7.8', '17', '22', '48', '9.1', '4.7', '0.46', '0.43']
  const status = ['达标', '达标', '超标', '达标', '达标', '达标', '达标', '达标']
  return tpl.map((it, idx) => ({
    id: nextRecordId(),
    pollutantName: it.pollutantName,
    monitorValue: monitor[idx],
    standardValue: it.standardValue,
    complianceStatus: status[idx],
  }))
}

let facilityIdCounter = 0
function nextFacilityId() {
  facilityIdCounter += 1
  return `facility-${facilityIdCounter}`
}

function buildInitialFacilities() {
  facilityIdCounter = 0
  recordIdCounter = 1
  return [
    {
      id: nextFacilityId(),
      name: '4000m³/d污水处理设施',
      records: buildMockFacility1(),
    },
    {
      id: nextFacilityId(),
      name: '中华片区7000m³/d污水处理设施',
      records: buildMockFacility2(),
    },
  ]
}

const facilities = ref([])
const activeFacility = ref('')

const totalRecordCount = computed(() =>
  facilities.value.reduce((s, f) => s + f.records.length, 0)
)

onMounted(() => {
  facilities.value = buildInitialFacilities()
  activeFacility.value = facilities.value[0]?.id || ''
})

// ====== vxe-grid 配置 ======
const editConfig = { trigger: 'click', mode: 'cell', showIcon: false }
const rowConfig = { isHover: true, height: 50, keyField: 'id' }
const columnConfig = { resizable: true }

const columns = computed(() => [
  {
    type: 'seq',
    title: '#',
    width: 60,
    align: 'center',
  },
  {
    field: 'pollutantName',
    title: '监测项目',
    minWidth: 200,
    align: 'left',
    editRender: {
      name: 'VxeInput',
      props: { placeholder: '请输入监测项目' },
    },
  },
  {
    field: 'monitorValue',
    title: '监测值',
    minWidth: 160,
    align: 'right',
    slots: { default: 'valueCell' },
    editRender: {
      name: 'VxeInput',
      props: { placeholder: '请输入监测值' },
    },
  },
  {
    field: 'standardValue',
    title: '标准值',
    minWidth: 160,
    align: 'right',
    slots: { default: 'standardCell' },
    editRender: {
      name: 'VxeInput',
      props: { placeholder: '请输入标准值' },
    },
  },
  {
    field: 'complianceStatus',
    title: '达标情况',
    width: 130,
    align: 'center',
    slots: { default: 'statusCell' },
    editRender: {
      name: 'VxeSelect',
      options: COMPLIANCE_OPTIONS,
      props: { transfer: true, placeholder: '请选择' },
    },
  },
  {
    field: 'action',
    title: '操作',
    width: 180,
    align: 'center',
    fixed: 'right',
    slots: { default: 'actionCell' },
  },
])

// ====== 工具方法 ======
// 将 "6~9" 解析为 [6, 9]，单值返回 [v, v]
function parseStandard(s) {
  if (s === null || s === undefined) return null
  const str = String(s).trim()
  if (!str) return null
  const m = str.match(/^([\d.]+)\s*[~～\-到至]\s*([\d.]+)$/)
  if (m) {
    const lo = parseFloat(m[1])
    const hi = parseFloat(m[2])
    return Number.isFinite(lo) && Number.isFinite(hi) ? [lo, hi] : null
  }
  const v = parseFloat(str)
  return Number.isFinite(v) ? [null, v] : null
}

function parseMonitor(s) {
  if (s === null || s === undefined || s === '') return null
  const v = parseFloat(String(s))
  return Number.isFinite(v) ? v : null
}

function judgeCompliance(monitor, standard) {
  if (monitor === null || !standard) return null
  const [lo, hi] = standard
  if (lo !== null && hi !== null) {
    return monitor >= lo && monitor <= hi ? '达标' : '超标'
  }
  if (hi !== null) {
    return monitor <= hi ? '达标' : '超标'
  }
  return null
}

function isOverLimit(row) {
  return row.complianceStatus === '超标'
}

// ====== 行操作 ======
function addRecord(facility) {
  facility.records.push({
    id: nextRecordId(),
    pollutantName: '',
    monitorValue: '',
    standardValue: '',
    complianceStatus: '达标',
  })
}

function removeRecord(facility, row) {
  const idx = facility.records.findIndex((r) => r.id === row.id)
  if (idx === -1) return
  ElMessageBox.confirm(
    `确认删除监测项「${row.pollutantName || '未命名'}」吗？`,
    '删除确认',
    { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
  )
    .then(() => {
      facility.records.splice(idx, 1)
      ElMessage.success('删除成功')
    })
    .catch(() => {})
}

function autoEvaluate(facility, row) {
  const monitor = parseMonitor(row.monitorValue)
  const standard = parseStandard(row.standardValue)
  const result = judgeCompliance(monitor, standard)
  if (!result) {
    ElMessage.warning('监测值或标准值无效，无法自动判定')
    return
  }
  row.complianceStatus = result
  ElMessage.success(`已自动判定为「${result}」`)
}

function resetFacility(facility) {
  if (facility.id === facilities.value[0]?.id) {
    facility.records = buildMockFacility1()
  } else if (facility.id === facilities.value[1]?.id) {
    facility.records = buildMockFacility2()
  } else {
    facility.records = buildPollutantTemplate().map((r) => ({
      id: nextRecordId(),
      ...r,
    }))
  }
  ElMessage.info(`已还原「${facility.name}」Mock 数据`)
}

function resetAllMock() {
  facilities.value = buildInitialFacilities()
  activeFacility.value = facilities.value[0]?.id || ''
  ElMessage.info('已还原全部 Mock 数据')
}

// ====== Tab 增删 ======
const nameDialogVisible = ref(false)
const nameDialogMode = ref('add') // 'add' | 'rename'
const nameFormRef = ref(null)
const nameForm = ref({ name: '', useTemplate: true, _facilityId: '' })

const nameFormRules = {
  name: [
    { required: true, message: '请输入设施名称', trigger: 'blur' },
    {
      validator: (_, value, cb) => {
        const trimmed = (value || '').trim()
        if (!trimmed) {
          cb(new Error('请输入设施名称'))
          return
        }
        const exists = facilities.value.find(
          (f) =>
            f.name === trimmed &&
            f.id !== nameForm.value._facilityId
        )
        if (exists) {
          cb(new Error('该设施名称已存在'))
        } else {
          cb()
        }
      },
      trigger: 'blur',
    },
  ],
}

function handleTabAdd() {
  nameDialogMode.value = 'add'
  nameForm.value = { name: '', useTemplate: true, _facilityId: '' }
  nameDialogVisible.value = true
}

function renameFacility(facility) {
  nameDialogMode.value = 'rename'
  nameForm.value = {
    name: facility.name,
    useTemplate: false,
    _facilityId: facility.id,
  }
  nameDialogVisible.value = true
}

async function confirmNameDialog() {
  if (!nameFormRef.value) return
  try {
    await nameFormRef.value.validate()
  } catch {
    return
  }
  const trimmed = nameForm.value.name.trim()

  if (nameDialogMode.value === 'add') {
    const newFacility = {
      id: nextFacilityId(),
      name: trimmed,
      records: nameForm.value.useTemplate
        ? buildPollutantTemplate().map((r) => ({
            id: nextRecordId(),
            ...r,
          }))
        : [],
    }
    facilities.value.push(newFacility)
    nameDialogVisible.value = false
    await nextTick()
    activeFacility.value = newFacility.id
    ElMessage.success(`已新增设施「${trimmed}」`)
  } else {
    const target = facilities.value.find((f) => f.id === nameForm.value._facilityId)
    if (target) target.name = trimmed
    nameDialogVisible.value = false
    ElMessage.success('设施名称已更新')
  }
}

function handleTabRemove(targetName) {
  const facility = facilities.value.find((f) => f.id === targetName)
  if (!facility) return
  if (facilities.value.length <= 1) {
    ElMessage.warning('至少保留一个设施')
    return
  }
  ElMessageBox.confirm(
    `确认删除设施「${facility.name}」？该设施下所有监测记录将一并删除。`,
    '删除确认',
    { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
  )
    .then(() => {
      const idx = facilities.value.findIndex((f) => f.id === targetName)
      if (idx === -1) return
      facilities.value.splice(idx, 1)
      if (activeFacility.value === targetName) {
        activeFacility.value = facilities.value[0]?.id || ''
      }
      ElMessage.success('设施已删除')
    })
    .catch(() => {})
}

// ====== 提交 ======
function buildFacilityPayload(facility) {
  return facility.records.map((r) => ({
    facilityName: facility.name,
    pollutantName: r.pollutantName,
    monitorValue: r.monitorValue,
    standardValue: r.standardValue,
    complianceStatus: r.complianceStatus,
  }))
}

function submitFacility(facility) {
  const payload = buildFacilityPayload(facility)
  const invalid = payload.find(
    (r) => !r.pollutantName || !r.standardValue || !r.complianceStatus
  )
  if (invalid) {
    ElMessage.warning('存在未填写的"监测项目/标准值/达标情况"，请检查')
    return
  }
  // eslint-disable-next-line no-console
  console.group(`[废水监测台账] 设施「${facility.name}」保存提交`)
  // eslint-disable-next-line no-console
  console.log('提交数据:', payload)
  // eslint-disable-next-line no-console
  console.groupEnd()
  ElMessage.success(`设施「${facility.name}」已收集 ${payload.length} 条记录`)
}

function handleSubmitAll() {
  const flat = facilities.value.flatMap((f) => buildFacilityPayload(f))
  const invalid = flat.find(
    (r) => !r.pollutantName || !r.standardValue || !r.complianceStatus
  )
  if (invalid) {
    ElMessage.warning('存在未填写的"监测项目/标准值/达标情况"，请检查')
    return
  }
  // eslint-disable-next-line no-console
  console.group('[废水监测台账] 全部提交')
  // eslint-disable-next-line no-console
  console.log(`共 ${facilities.value.length} 个设施 / ${flat.length} 条记录`)
  // eslint-disable-next-line no-console
  console.log('扁平合并 (推荐发给后端):', flat)
  // eslint-disable-next-line no-console
  console.groupEnd()
  ElMessage.success(`已合并提交 ${flat.length} 条监测记录，详情见控制台`)
}
</script>

<style scoped lang="scss">
.ww-card {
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

/* ====== Tab 视觉 ====== */
.facility-tabs {
  :deep(.el-tabs__header) {
    margin-bottom: 12px;
  }

  :deep(.el-tabs__item) {
    border-radius: 8px 8px 0 0;
    transition: background 0.2s ease;

    &.is-active {
      background: var(--el-color-primary-light-9);
      color: var(--el-color-primary);
      font-weight: 600;
    }
  }
}

.tab-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  .tab-ico {
    font-size: 14px;
  }
  .tab-count {
    font-size: 11px;
    margin-left: 2px;
  }
}

/* ====== 工具栏 ====== */
.grid-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 0 10px;

  .spacer {
    flex: 1;
  }
}

.hint-icon {
  font-size: 16px;
  color: var(--el-color-info);
  cursor: help;
}

/* ====== 表格 ====== */
.ww-grid :deep(.vxe-table) {
  --vxe-ui-table-header-background-color: #f5f7fa;
  --vxe-ui-table-row-hover-background-color: #f0f7ff;
  --vxe-ui-table-cell-padding-left: 10px;
  --vxe-ui-table-cell-padding-right: 10px;
}

.over-limit {
  color: var(--el-color-danger);
  font-weight: 600;
  font-family: 'Consolas', 'Monaco', monospace;
}

.standard-cell {
  color: var(--el-text-color-secondary);
  font-family: 'Consolas', 'Monaco', monospace;
}

.placeholder {
  color: var(--el-text-color-placeholder);
}

.tag-ico {
  font-size: 12px;
  margin-right: 2px;
  vertical-align: -1px;
}

/* ====== 底部操作 ====== */
.bottom-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px dashed var(--el-border-color-lighter);
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
