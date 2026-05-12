<template>
  <el-card class="ledger-card" shadow="never">
    <template #header>
      <div class="card-header">
        <span class="title">
          <el-icon><Tickets /></el-icon>
          「上一轮」无低费方案持续实施情况台账
        </span>
        <span class="hint">登记上一轮清洁生产审核结束后，无/低费方案的持续运行与变更情况</span>
      </div>
    </template>

    <!-- ====== 1. 顶部搜索区 ====== -->
    <el-form
      ref="searchFormRef"
      :model="queryParams"
      :inline="true"
      class="search-form"
      label-width="80px"
    >
      <el-form-item label="方案编号" prop="schemeCode">
        <el-input
          v-model="queryParams.schemeCode"
          placeholder="如 WLF-2022-001"
          clearable
          style="width: 180px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="方案名称" prop="schemeName">
        <el-input
          v-model="queryParams.schemeName"
          placeholder="请输入方案名称"
          clearable
          style="width: 200px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="方案类型" prop="schemeType">
        <el-select
          v-model="queryParams.schemeType"
          placeholder="全部类型"
          clearable
          style="width: 160px"
        >
          <el-option
            v-for="item in SCHEME_TYPE_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="变更情况" prop="changeStatus">
        <el-select
          v-model="queryParams.changeStatus"
          placeholder="全部状态"
          clearable
          style="width: 140px"
        >
          <el-option
            v-for="item in CHANGE_STATUS_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :icon="Search" @click="handleQuery">搜索</el-button>
        <el-button :icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- ====== 2. 操作按钮区 ====== -->
    <div class="action-bar">
      <div class="action-left">
        <el-button type="primary" plain :icon="Plus" @click="handleAdd">新增方案</el-button>
        <el-button type="success" plain :icon="Download" @click="handleExport">导出</el-button>
      </div>
      <div class="action-right">
        <el-tag type="info" effect="plain" round>共 {{ filteredList.length }} 条记录</el-tag>
      </div>
    </div>

    <!-- ====== 3. 数据表格 ====== -->
    <el-table
      :data="pagedList"
      stripe
      border
      class="ledger-table"
      :header-cell-style="{
        background: '#fafafa',
        color: '#303133',
        fontWeight: 600,
      }"
    >
      <!-- 展开行 -->
      <el-table-column type="expand">
        <template #default="{ row }">
          <div class="expand-content">
            <el-descriptions
              :column="1"
              border
              size="default"
              class="expand-desc"
              :label-style="{
                width: '160px',
                background: '#eef1f6',
                fontWeight: 600,
                color: '#303133',
              }"
            >
              <el-descriptions-item>
                <template #label>
                  <el-icon><Tools /></el-icon>
                  实际实施内容
                </template>
                <p class="long-text">{{ row.actualContent || '—' }}</p>
              </el-descriptions-item>

              <el-descriptions-item>
                <template #label>
                  <el-icon><DataAnalysis /></el-icon>
                  效益（含节能减排数据）
                </template>
                <p class="long-text">{{ row.benefits || '—' }}</p>
              </el-descriptions-item>

              <el-descriptions-item>
                <template #label>
                  <el-icon><CircleCheck /></el-icon>
                  持续实施保障措施
                </template>
                <p class="long-text">{{ row.safeguardMeasure || '—' }}</p>
              </el-descriptions-item>
            </el-descriptions>
          </div>
        </template>
      </el-table-column>

      <el-table-column type="index" label="序号" width="64" align="center" />
      <el-table-column prop="schemeCode" label="方案编号" width="160" align="center">
        <template #default="{ row }">
          <span class="code-text">{{ row.schemeCode }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="schemeName" label="方案名称" min-width="240" show-overflow-tooltip>
        <template #default="{ row }">
          <span class="scheme-name">{{ row.schemeName }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="schemeType" label="方案类型" width="120" align="center">
        <template #default="{ row }">
          <el-tag :type="schemeTypeTag(row.schemeType)" effect="light" size="small">
            {{ schemeTypeLabel(row.schemeType) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="changeStatus" label="变更情况" width="110" align="center">
        <template #default="{ row }">
          <el-tag
            :type="row.changeStatus === 'normal' ? 'success' : 'danger'"
            effect="dark"
            size="small"
          >
            {{ row.changeStatus === 'normal' ? '正常运行' : '已取消' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="center" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link size="small" :icon="Edit" @click="handleEdit(row)">
            修改
          </el-button>
          <el-button type="danger" link size="small" :icon="Delete" @click="handleDelete(row)">
            删除
          </el-button>
        </template>
      </el-table-column>

      <template #empty>
        <el-empty description="暂无台账记录，点击「新增方案」开始登记" :image-size="80" />
      </template>
    </el-table>

    <!-- ====== 4. 分页 ====== -->
    <div class="pagination-wrap">
      <el-pagination
        v-model:current-page="pagination.pageNum"
        v-model:page-size="pagination.pageSize"
        :page-sizes="[5, 10, 20, 50]"
        :total="filteredList.length"
        background
        layout="total, sizes, prev, pager, next, jumper"
      />
    </div>

    <!-- ====== 5. 新增/编辑弹窗 ====== -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogMode === 'add' ? '新增方案台账' : '修改方案台账'"
      width="820px"
      :close-on-click-modal="false"
      append-to-body
      destroy-on-close
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="120px"
        label-position="right"
        class="dialog-form"
      >
        <!-- 上半：双列网格放短字段 -->
        <div class="form-section">
          <h4 class="section-title">基本信息</h4>
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="方案编号" prop="schemeCode">
                <el-input v-model="formData.schemeCode" placeholder="如 WLF-2022-001" maxlength="32" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="方案名称" prop="schemeName">
                <el-input v-model="formData.schemeName" placeholder="请输入方案名称" maxlength="100" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="方案类型" prop="schemeType">
                <el-select v-model="formData.schemeType" placeholder="请选择方案类型" style="width: 100%">
                  <el-option
                    v-for="item in SCHEME_TYPE_OPTIONS"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="变更情况" prop="changeStatus">
                <el-select
                  v-model="formData.changeStatus"
                  placeholder="请选择变更情况"
                  style="width: 100%"
                >
                  <el-option
                    v-for="item in CHANGE_STATUS_OPTIONS"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <!-- 下半：单列长文本 -->
        <div class="form-section">
          <h4 class="section-title">实施详情</h4>
          <el-form-item label="实际实施内容" prop="actualContent">
            <el-input
              v-model="formData.actualContent"
              type="textarea"
              :rows="4"
              placeholder="请填写方案的实际实施内容，包括工艺改进、设备更新、操作规范调整等具体措施…"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
          <el-form-item label="效益" prop="benefits">
            <el-input
              v-model="formData.benefits"
              type="textarea"
              :rows="4"
              placeholder="请详细填写节能减排数据，例如：年节水 X 吨、年节电 X 千瓦时、COD 减排 X 吨、经济效益 X 万元等…"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
          <el-form-item label="保障措施" prop="safeguardMeasure">
            <el-input
              v-model="formData.safeguardMeasure"
              type="textarea"
              :rows="4"
              placeholder="请说明持续实施的保障措施，包括责任人、检查频次、维护制度、培训计划、应急预案等…"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
        </div>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">
            {{ dialogMode === 'add' ? '确认新增' : '保存修改' }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Tickets, Tools, DataAnalysis, CircleCheck,
  Search, Refresh, Plus, Download, Edit, Delete,
} from '@element-plus/icons-vue'

defineOptions({ name: 'PreviousSchemeLedger' })

const props = defineProps({
  enterprise: { type: Object, default: () => ({}) },
})

// ====== 字典选项 ======
const SCHEME_TYPE_OPTIONS = [
  { value: 'process',  label: '工艺改进' },
  { value: 'equipment', label: '设备更新' },
  { value: 'energy',   label: '能源管理' },
  { value: 'material', label: '原料替代' },
  { value: 'manage',   label: '管理优化' },
]

const CHANGE_STATUS_OPTIONS = [
  { value: 'normal',    label: '正常运行' },
  { value: 'cancelled', label: '已取消' },
]

const SCHEME_TYPE_TAG_MAP = {
  process: 'primary',
  equipment: 'success',
  energy: 'warning',
  material: 'danger',
  manage: 'info',
}

const schemeTypeLabel = (v) => SCHEME_TYPE_OPTIONS.find((i) => i.value === v)?.label || '-'
const schemeTypeTag = (v) => SCHEME_TYPE_TAG_MAP[v] || ''

// ====== Mock 初始数据（3 条）======
const mockList = ref([
  {
    id: 1,
    schemeCode: 'WLF-2022-001',
    schemeName: '酿造车间冷却循环水回用系统改造',
    schemeType: 'process',
    changeStatus: 'normal',
    actualContent:
      '将原有的一次性冷却水排放工艺改造为闭式循环冷却系统，新增循环水池 200m³ 与板式换热器 4 台，配置自动补水与水质监测装置。改造范围覆盖一号、二号酿造车间共 12 条生产线。系统于 2022 年 10 月投运，运行稳定，水质指标全部达到《工业循环冷却水处理设计规范》要求。',
    benefits:
      '年节约新鲜水量 4.8 万吨，节水率达 87%；年减少废水排放 4.5 万吨，COD 减排约 12.6 吨；年节约水费 24 万元，节约污水处理费 18 万元，合计经济效益 42 万元；同时降低了车间的湿度和热负荷，改善了作业环境。',
    safeguardMeasure:
      '设立循环水系统专职运维人员 2 名，由设备部主任担任责任人；每日进行水质检测（pH、电导率、浊度），每周清洗过滤器，每季度全面检修一次；制定《循环水系统操作规程》和《应急停水预案》；2023 年起每年开展 1 次全员节水培训，培训覆盖率 100%。',
  },
  {
    id: 2,
    schemeCode: 'WLF-2022-002',
    schemeName: '蒸馏塔蒸汽冷凝水回收',
    schemeType: 'energy',
    changeStatus: 'normal',
    actualContent:
      '在蒸馏车间 8 台蒸馏塔的蒸汽出口处加装疏水阀和冷凝水回收管路，新增 50m³ 冷凝水缓冲罐 1 座、回水泵 2 台（一用一备）。回收的高温冷凝水（90~95℃）直接送回锅炉房作为锅炉补水，减少新鲜软化水使用量与燃料消耗。',
    benefits:
      '年回收冷凝水 1.2 万吨，节约软化水 1.2 万吨；年节约燃煤 360 吨，减少 CO₂ 排放约 940 吨，减少 SO₂ 排放约 5.8 吨；年节约燃料成本约 28 万元，节约软化水处理费约 6 万元，合计经济效益 34 万元。',
    safeguardMeasure:
      '由动力车间负责日常运维，设立点检表每班次记录回水量与温度；每月校验疏水阀工作状态，及时更换损坏件；每年雨季前对管路保温层进行检修；与生产部建立联动机制，确保蒸馏负荷调整时回水系统同步响应。',
  },
  {
    id: 3,
    schemeCode: 'WLF-2022-003',
    schemeName: '包装车间 LED 灯具更换项目',
    schemeType: 'equipment',
    changeStatus: 'cancelled',
    actualContent:
      '原计划将包装车间 380 盏荧光灯全部更换为 LED 节能灯具。2022 年 11 月已完成 120 盏改造，但因 2023 年 6 月厂区整体规划调整，包装车间将于 2024 年搬迁至新厂房，剩余灯具更换工作暂停，改在新厂房直接采用 LED 设计。',
    benefits:
      '已改造的 120 盏 LED 灯实际节电率 62%，年节约用电约 3.2 万千瓦时，年节约电费约 2.5 万元；CO₂ 减排约 25 吨。新厂房将整体采用 LED + 智能照明控制系统，预期节能效果更好。',
    safeguardMeasure:
      '已改造灯具继续维持运行至搬迁日，由设备部按月进行光照度和故障率监测；剩余未改造灯具不再投入资金，做好故障维修即可；新厂房照明节能方案已纳入新厂房设计任务书，由项目部跟进。',
  },
])

// ====== 搜索 ======
const searchFormRef = ref(null)
const queryParams = reactive({
  schemeCode: '',
  schemeName: '',
  schemeType: '',
  changeStatus: '',
})

const filteredList = computed(() => {
  return mockList.value.filter((row) => {
    if (queryParams.schemeCode && !row.schemeCode.includes(queryParams.schemeCode.trim())) return false
    if (queryParams.schemeName && !row.schemeName.includes(queryParams.schemeName.trim())) return false
    if (queryParams.schemeType && row.schemeType !== queryParams.schemeType) return false
    if (queryParams.changeStatus && row.changeStatus !== queryParams.changeStatus) return false
    return true
  })
})

function handleQuery() {
  pagination.pageNum = 1
}

function resetQuery() {
  searchFormRef.value?.resetFields()
  queryParams.schemeCode = ''
  queryParams.schemeName = ''
  queryParams.schemeType = ''
  queryParams.changeStatus = ''
  pagination.pageNum = 1
}

// ====== 分页 ======
const pagination = reactive({
  pageNum: 1,
  pageSize: 5,
})

const pagedList = computed(() => {
  const start = (pagination.pageNum - 1) * pagination.pageSize
  return filteredList.value.slice(start, start + pagination.pageSize)
})

// ====== 新增 / 编辑 ======
const dialogVisible = ref(false)
const dialogMode = ref('add')
const submitting = ref(false)
const formRef = ref(null)

const defaultForm = () => ({
  id: null,
  schemeCode: '',
  schemeName: '',
  schemeType: '',
  changeStatus: 'normal',
  actualContent: '',
  benefits: '',
  safeguardMeasure: '',
})
const formData = ref(defaultForm())

const formRules = {
  schemeCode: [{ required: true, message: '请输入方案编号', trigger: 'blur' }],
  schemeName: [{ required: true, message: '请输入方案名称', trigger: 'blur' }],
  schemeType: [{ required: true, message: '请选择方案类型', trigger: 'change' }],
  changeStatus: [{ required: true, message: '请选择变更情况', trigger: 'change' }],
  actualContent: [{ required: true, message: '请填写实际实施内容', trigger: 'blur' }],
  benefits: [{ required: true, message: '请填写效益情况', trigger: 'blur' }],
  safeguardMeasure: [{ required: true, message: '请填写保障措施', trigger: 'blur' }],
}

function handleAdd() {
  dialogMode.value = 'add'
  formData.value = defaultForm()
  dialogVisible.value = true
}

function handleEdit(row) {
  dialogMode.value = 'edit'
  formData.value = { ...row }
  dialogVisible.value = true
}

async function handleSubmit() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  submitting.value = true
  try {
    if (dialogMode.value === 'add') {
      const newId = Math.max(0, ...mockList.value.map((i) => i.id)) + 1
      mockList.value.unshift({ ...formData.value, id: newId })
      ElMessage.success('新增成功')
    } else {
      const idx = mockList.value.findIndex((i) => i.id === formData.value.id)
      if (idx > -1) mockList.value[idx] = { ...formData.value }
      ElMessage.success('修改成功')
    }
    dialogVisible.value = false
  } finally {
    submitting.value = false
  }
}

function handleDelete(row) {
  ElMessageBox.confirm(
    `确认删除方案「${row.schemeName}」吗？此操作不可恢复。`,
    '删除确认',
    { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
  )
    .then(() => {
      mockList.value = mockList.value.filter((i) => i.id !== row.id)
      ElMessage.success('删除成功')
    })
    .catch(() => {})
}

function handleExport() {
  ElMessage.info(`导出 ${filteredList.value.length} 条方案台账（演示功能）`)
}
</script>

<style scoped lang="scss">
.ledger-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);

  :deep(.el-card__header) { padding: 14px 18px; }
}

.card-header {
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
  .hint {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }
}

.search-form {
  padding: 4px 0 0;
  :deep(.el-form-item) { margin-bottom: 14px; margin-right: 12px; }
}

.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 6px 0 12px;
  border-bottom: 1px dashed var(--el-border-color-lighter);
  margin-bottom: 12px;

  .action-left { display: flex; gap: 8px; }
}

.ledger-table {
  border-radius: 6px;
  overflow: hidden;

  .scheme-name { font-weight: 500; color: var(--el-text-color-primary); }
  .code-text {
    font-family: 'Consolas', 'Monaco', monospace;
    color: var(--el-color-primary);
    font-weight: 500;
  }
}

/* ===== 展开行样式（呼吸感）===== */
.expand-content {
  background: #f8f8f9;
  padding: 18px 24px;
  border-radius: 4px;
}

.expand-desc {
  background: #fff;
  border-radius: 6px;
  overflow: hidden;

  :deep(.el-descriptions__cell) {
    padding: 14px 16px;
    vertical-align: top;
  }
  :deep(.el-descriptions__label) {
    .el-icon {
      margin-right: 6px;
      color: var(--el-color-primary);
      vertical-align: -2px;
    }
  }

  .long-text {
    margin: 0;
    line-height: 1.75;
    color: var(--el-text-color-regular);
    white-space: pre-wrap;
    word-break: break-all;
    font-size: 14px;
  }
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

/* ===== 弹窗内表单分段标题 ===== */
.dialog-form .form-section {
  margin-bottom: 8px;
  .section-title {
    margin: 0 0 14px;
    padding: 6px 10px;
    font-size: 14px;
    font-weight: 600;
    color: var(--el-color-primary);
    border-left: 3px solid var(--el-color-primary);
    background: linear-gradient(
      90deg,
      var(--el-color-primary-light-9) 0%,
      transparent 100%
    );
  }
}

.dialog-footer { display: flex; justify-content: flex-end; gap: 10px; }
</style>
