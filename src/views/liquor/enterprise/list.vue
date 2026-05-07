<template>
  <div class="liquor-org-page">
    <!-- 顶部页头 -->
    <div class="page-header">
      <div class="header-left">
        <div class="title-block">
          <h2 class="page-title">企业管理</h2>
          <span class="page-subtitle">白酒行业审核 / 企业列表</span>
        </div>
      </div>
      <div class="header-right">
        <el-tag type="info" effect="plain" round>共 {{ total }} 家企业</el-tag>
      </div>
    </div>

    <!-- 搜索 + 操作栏 -->
    <el-card class="action-card" shadow="never">
      <div class="action-bar">
        <div class="action-left">
          <el-input
            v-model="queryParams.keyword"
            placeholder="请输入企业名称 / 法人代表 / 地市"
            :prefix-icon="Search"
            clearable
            class="search-input"
            @keyup.enter="handleQuery"
            @clear="handleQuery"
          />
          <el-select
            v-model="queryParams.industry"
            placeholder="所属行业"
            clearable
            class="filter-select"
            @change="handleQuery"
          >
            <el-option
              v-for="item in INDUSTRY_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
          <el-select
            v-model="queryParams.nature"
            placeholder="企业性质"
            clearable
            class="filter-select"
            @change="handleQuery"
          >
            <el-option
              v-for="item in NATURE_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
          <el-button type="primary" :icon="Search" @click="handleQuery">查询</el-button>
          <el-button :icon="Refresh" @click="resetQuery">重置</el-button>
        </div>
        <div class="action-right">
          <el-button type="primary" :icon="Plus" @click="handleAdd">新增企业</el-button>
          <el-button type="danger" plain :icon="Delete" :disabled="!selected.length" @click="handleBatchDelete">
            批量删除
          </el-button>
          <el-button type="success" plain :icon="Download" @click="handleExport">导出</el-button>
        </div>
      </div>
    </el-card>

    <!-- vxe-table 列表 -->
    <el-card class="table-card" shadow="never">
      <vxe-table
        ref="tableRef"
        :data="tableData"
        :loading="loading"
        border
        round
        stripe
        show-overflow
        height="auto"
        max-height="640"
        class="enterprise-table"
        :row-config="{ isHover: true, isCurrent: true, height: 56 }"
        :column-config="{ resizable: true }"
        :checkbox-config="{ trigger: 'row', highlight: true }"
        @checkbox-change="handleSelectionChange"
        @checkbox-all="handleSelectionChange"
        @row-dblclick="(args) => goWorkspace(args.row)"
      >
        <vxe-column type="checkbox" width="48" align="center" />
        <vxe-column type="seq" title="序号" width="64" align="center" />

        <vxe-column field="name" title="企业名称" min-width="220" fixed="left">
          <template #default="{ row }">
            <div class="enterprise-name">
              <a class="name-link" @click.stop="goWorkspace(row)">{{ row.name }}</a>
              <el-tag v-if="row.isMain" size="small" type="warning" effect="light">主企业</el-tag>
            </div>
          </template>
        </vxe-column>

        <vxe-column field="creditCode" title="统一社会信用代码" min-width="200">
          <template #default="{ row }">
            <span class="code-text">{{ row.creditCode || '-' }}</span>
          </template>
        </vxe-column>

        <vxe-column field="city" title="所属地市" width="120" align="center" />
        <vxe-column field="county" title="所属县" width="120" align="center" />

        <vxe-column field="nature" title="企业性质" width="130" align="center">
          <template #default="{ row }">
            <el-tag :type="natureTagType(row.nature)" effect="light" size="small">
              {{ natureLabel(row.nature) }}
            </el-tag>
          </template>
        </vxe-column>

        <vxe-column field="legalPerson" title="法人代表" width="110" align="center" />

        <vxe-column field="mainProduct" title="主要产品" min-width="200" />

        <vxe-column field="industry" title="所属行业" width="120" align="center">
          <template #default="{ row }">
            <el-tag effect="plain" size="small">{{ industryLabel(row.industry) }}</el-tag>
          </template>
        </vxe-column>

        <vxe-column field="address" title="通讯地址" min-width="240" />

        <vxe-column title="审核进度" width="200" align="center">
          <template #default="{ row }">
            <div class="progress-mini">
              <span
                v-for="phase in PHASES"
                :key="phase.key"
                class="dot"
                :class="`status-${row.phaseStatus?.[phase.key] || 'pending'}`"
                :title="`${phase.title}: ${statusLabel(row.phaseStatus?.[phase.key])}`"
              />
            </div>
          </template>
        </vxe-column>

        <vxe-column title="操作" width="200" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" :icon="Promotion" @click="goWorkspace(row)">
              进入工作台
            </el-button>
            <el-button type="primary" link size="small" :icon="Edit" @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link size="small" :icon="Delete" @click="handleDelete(row)">删除</el-button>
          </template>
        </vxe-column>

        <template #empty>
          <div class="empty-block">
            <el-empty description="暂无企业数据，点击右上角「新增企业」开始录入" />
          </div>
        </template>
      </vxe-table>

      <!-- 分页 -->
      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="queryParams.pageNum"
          v-model:page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleQuery"
          @current-change="handleQuery"
        />
      </div>
    </el-card>

    <!-- 新增 / 编辑 弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogMode === 'add' ? '新增企业' : '编辑企业'"
      width="780px"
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
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="企业名称" prop="name">
              <el-input v-model="formData.name" placeholder="请输入企业全称" maxlength="80" show-word-limit />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="统一社会信用代码" prop="creditCode">
              <el-input v-model="formData.creditCode" placeholder="18位统一社会信用代码" maxlength="18" />
            </el-form-item>
          </el-col>

          <el-col :span="12">
            <el-form-item label="所属地市" prop="city">
              <el-input v-model="formData.city" placeholder="如：宿迁市" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属县" prop="county">
              <el-input v-model="formData.county" placeholder="如：泗洪县" />
            </el-form-item>
          </el-col>

          <el-col :span="12">
            <el-form-item label="企业性质" prop="nature">
              <el-select v-model="formData.nature" placeholder="请选择企业性质" style="width: 100%">
                <el-option
                  v-for="item in NATURE_OPTIONS"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="法人代表" prop="legalPerson">
              <el-input v-model="formData.legalPerson" placeholder="请输入法人代表姓名" />
            </el-form-item>
          </el-col>

          <el-col :span="12">
            <el-form-item label="所属行业" prop="industry">
              <el-select v-model="formData.industry" placeholder="请选择所属行业" style="width: 100%">
                <el-option
                  v-for="item in INDUSTRY_OPTIONS"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="主要产品" prop="mainProduct">
              <el-input v-model="formData.mainProduct" placeholder="如：浓香型白酒、酱香型白酒" />
            </el-form-item>
          </el-col>

          <el-col :span="24">
            <el-form-item label="通讯地址" prop="address">
              <el-input
                v-model="formData.address"
                type="textarea"
                :rows="2"
                placeholder="请输入详细通讯地址"
                maxlength="200"
                show-word-limit
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">
            {{ dialogMode === 'add' ? '确认新增' : '保存修改' }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Search, Refresh, Plus, Delete, Download, Edit, Promotion,
} from '@element-plus/icons-vue'
import useLiquorEnterpriseStore, {
  INDUSTRY_OPTIONS,
  NATURE_OPTIONS,
  PHASES,
  industryLabel,
  natureLabel,
  natureTagType,
} from '@/store/modules/liquorEnterprise'

defineOptions({ name: 'LiquorEnterpriseList' })

const router = useRouter()
const store = useLiquorEnterpriseStore()

// ====== 查询参数 / 分页 ======
const queryParams = reactive({
  keyword: '',
  industry: '',
  nature: '',
  pageNum: 1,
  pageSize: 10,
})

const loading = ref(false)
const selected = ref([])
const tableRef = ref(null)

const filteredData = computed(() => {
  const kw = queryParams.keyword.trim().toLowerCase()
  return store.list.filter((item) => {
    if (queryParams.industry && item.industry !== queryParams.industry) return false
    if (queryParams.nature && item.nature !== queryParams.nature) return false
    if (kw) {
      const target = `${item.name}${item.legalPerson}${item.city}${item.county}`.toLowerCase()
      if (!target.includes(kw)) return false
    }
    return true
  })
})

const total = computed(() => filteredData.value.length)

const tableData = computed(() => {
  const start = (queryParams.pageNum - 1) * queryParams.pageSize
  return filteredData.value.slice(start, start + queryParams.pageSize)
})

// ====== 表格事件 ======
function handleQuery() { queryParams.pageNum = 1 }
function resetQuery() {
  queryParams.keyword = ''
  queryParams.industry = ''
  queryParams.nature = ''
  handleQuery()
}
function handleSelectionChange() {
  selected.value = tableRef.value?.getCheckboxRecords?.() || []
}

// ====== 进入工作台 ======
function goWorkspace(row) {
  store.setCurrentById(row.id)
  router.push(`/liquor/enterprise/${row.id}/info`)
}

// ====== 弹窗 ======
const dialogVisible = ref(false)
const dialogMode = ref('add')
const formRef = ref(null)
const defaultForm = () => ({
  id: null,
  name: '',
  creditCode: '',
  city: '',
  county: '',
  nature: '',
  legalPerson: '',
  mainProduct: '',
  industry: '',
  address: '',
  isMain: false,
})
const formData = ref(defaultForm())

const formRules = {
  name: [{ required: true, message: '请输入企业名称', trigger: 'blur' }],
  creditCode: [
    { required: true, message: '请输入统一社会信用代码', trigger: 'blur' },
    { pattern: /^[0-9A-HJ-NPQRTUWXY]{18}$/, message: '请输入正确的18位社会信用代码', trigger: 'blur' },
  ],
  city: [{ required: true, message: '请输入所属地市', trigger: 'blur' }],
  county: [{ required: true, message: '请输入所属县', trigger: 'blur' }],
  nature: [{ required: true, message: '请选择企业性质', trigger: 'change' }],
  legalPerson: [{ required: true, message: '请输入法人代表', trigger: 'blur' }],
  industry: [{ required: true, message: '请选择所属行业', trigger: 'change' }],
  mainProduct: [{ required: true, message: '请输入主要产品', trigger: 'blur' }],
  address: [{ required: true, message: '请输入通讯地址', trigger: 'blur' }],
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
  try { await formRef.value.validate() } catch { return }
  if (dialogMode.value === 'add') {
    store.create({ ...formData.value })
    ElMessage.success('新增成功')
  } else {
    store.update(formData.value.id, { ...formData.value })
    ElMessage.success('修改成功')
  }
  dialogVisible.value = false
}

// ====== 删除 ======
function handleDelete(row) {
  ElMessageBox.confirm(`确认删除企业「${row.name}」吗？此操作不可恢复。`, '删除确认', {
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => {
    store.remove(row.id)
    ElMessage.success('删除成功')
  }).catch(() => {})
}
function handleBatchDelete() {
  if (!selected.value.length) return
  ElMessageBox.confirm(`确认删除选中的 ${selected.value.length} 家企业吗？`, '批量删除', {
    type: 'warning',
  }).then(() => {
    const ids = selected.value.map(i => i.id)
    store.removeBatch(ids)
    selected.value = []
    ElMessage.success('批量删除成功')
  }).catch(() => {})
}

function handleExport() {
  ElMessage.info('导出功能将在接入后端后启用')
}

// ====== 进度小圆点 ======
function statusLabel(s) {
  return ({ done: '已完成', 'in-progress': '进行中', pending: '待开始', locked: '锁定' })[s] || '待开始'
}
</script>

<style scoped lang="scss">
.liquor-org-page {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  background: var(--el-bg-color-page, #f4f6f9);
  min-height: 100%;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 4px 0;

  .title-block { display: flex; align-items: baseline; gap: 12px; }
  .page-title {
    margin: 0; font-size: 20px; font-weight: 600; color: var(--el-text-color-primary);
    position: relative; padding-left: 12px;
    &::before {
      content: ''; position: absolute; left: 0; top: 5px; bottom: 5px;
      width: 4px; border-radius: 2px;
      background: linear-gradient(180deg, var(--el-color-primary) 0%, #2b7a3d 100%);
    }
  }
  .page-subtitle { color: var(--el-text-color-secondary); font-size: 13px; }
}

.action-card,
.table-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);
  :deep(.el-card__body) { padding: 16px; }
}

.action-bar {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;
  .action-left, .action-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .search-input { width: 280px; }
  .filter-select { width: 150px; }
}

.enterprise-table {
  --vxe-ui-table-header-background-color: #f5f7fa;
  --vxe-ui-table-row-hover-background-color: #f0f7ff;
  border-radius: 8px;
  overflow: hidden;
}

.enterprise-name {
  display: flex; align-items: center; gap: 8px;
  .name-link {
    font-weight: 600;
    color: var(--el-color-primary);
    cursor: pointer;
    &:hover { text-decoration: underline; }
  }
}

.code-text {
  font-family: 'Consolas', 'Monaco', monospace;
  letter-spacing: 0.5px;
  color: var(--el-text-color-regular);
}

.progress-mini {
  display: inline-flex; gap: 6px; justify-content: center;
  .dot {
    width: 12px; height: 12px; border-radius: 50%;
    background: var(--el-fill-color);
    border: 1px solid var(--el-border-color);
    &.status-done { background: var(--el-color-success); border-color: var(--el-color-success); }
    &.status-in-progress { background: var(--el-color-warning); border-color: var(--el-color-warning); }
    &.status-pending { background: #fff; }
    &.status-locked { background: var(--el-color-info-light-7); }
  }
}

.empty-block { padding: 40px 0; }

.pagination-wrap { display: flex; justify-content: flex-end; margin-top: 16px; }

.dialog-footer { display: flex; justify-content: flex-end; gap: 10px; }

@media (max-width: 1200px) {
  .action-bar {
    .search-input { width: 220px; }
    .filter-select { width: 140px; }
  }
}
</style>
