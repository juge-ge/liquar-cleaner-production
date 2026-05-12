<template>
  <div class="phase-page">
    <!-- ============ 1. 清洁生产审核领导小组 ============ -->
    <el-card class="org-card leadership-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="title">
            <el-icon><UserFilled /></el-icon>
            清洁生产审核领导小组
            <el-tag type="success" effect="plain" size="small" round>
              共 {{ leadershipList.length }} 人
            </el-tag>
          </span>
          <el-button
            type="warning"
            :icon="Plus"
            size="default"
            @click="handleAdd('1')"
          >
            添加成员
          </el-button>
        </div>
      </template>

      <el-table
        :data="leadershipList"
        stripe
        border
        class="org-table"
        :header-cell-style="headerStyle"
      >
        <el-table-column type="index" label="序号" width="64" align="center" />
        <el-table-column
          prop="memberName"
          label="姓名"
          min-width="110"
          align="center"
        >
          <template #default="{ row }">
            <span class="member-name">
              <el-avatar :size="26" class="avatar">
                {{ row.memberName?.charAt(0) }}
              </el-avatar>
              {{ row.memberName }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="position" label="职位" min-width="160" />
        <el-table-column prop="department" label="部门" min-width="160" />
        <el-table-column
          prop="roleType"
          label="角色"
          width="110"
          align="center"
        >
          <template #default="{ row }">
            <el-tag
              :type="roleTagType(row.roleType)"
              :effect="row.roleType === '1' ? 'dark' : 'light'"
              size="small"
              round
            >
              {{ roleLabel(row.roleType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="responsibilities"
          label="职责"
          min-width="280"
          show-overflow-tooltip
        />
        <el-table-column
          prop="phone"
          label="联系电话"
          width="150"
          align="center"
        >
          <template #default="{ row }">
            <span class="phone-text">{{ row.phone || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="center" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              link
              size="small"
              :icon="EditPen"
              @click="handleEdit(row)"
            >
              修改
            </el-button>
            <el-button
              type="danger"
              link
              size="small"
              :icon="Delete"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty description="暂未登记领导小组成员，请点击「添加成员」开始组建" :image-size="80" />
        </template>
      </el-table>
    </el-card>

    <!-- ============ 2. 清洁生产工作小组 ============ -->
    <el-card class="org-card work-team-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="title">
            <el-icon><Avatar /></el-icon>
            清洁生产工作小组
            <el-tag type="primary" effect="plain" size="small" round>
              共 {{ workTeamList.length }} 人
            </el-tag>
          </span>
          <el-button
            type="warning"
            :icon="Plus"
            size="default"
            @click="handleAdd('2')"
          >
            添加成员
          </el-button>
        </div>
      </template>

      <el-table
        :data="workTeamList"
        stripe
        border
        class="org-table"
        :header-cell-style="headerStyle"
      >
        <el-table-column type="index" label="序号" width="64" align="center" />
        <el-table-column
          prop="memberName"
          label="姓名"
          min-width="110"
          align="center"
        >
          <template #default="{ row }">
            <span class="member-name">
              <el-avatar :size="26" class="avatar work">
                {{ row.memberName?.charAt(0) }}
              </el-avatar>
              {{ row.memberName }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="position" label="职位" min-width="160" />
        <el-table-column prop="department" label="部门" min-width="160" />
        <el-table-column
          prop="roleType"
          label="角色"
          width="110"
          align="center"
        >
          <template #default="{ row }">
            <el-tag
              :type="roleTagType(row.roleType)"
              :effect="row.roleType === '1' ? 'dark' : 'light'"
              size="small"
              round
            >
              {{ roleLabel(row.roleType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="responsibilities"
          label="职责"
          min-width="280"
          show-overflow-tooltip
        />
        <el-table-column
          prop="phone"
          label="联系电话"
          width="150"
          align="center"
        >
          <template #default="{ row }">
            <span class="phone-text">{{ row.phone || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="center" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              link
              size="small"
              :icon="EditPen"
              @click="handleEdit(row)"
            >
              修改
            </el-button>
            <el-button
              type="danger"
              link
              size="small"
              :icon="Delete"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty description="暂未登记工作小组成员，请点击「添加成员」开始组建" :image-size="80" />
        </template>
      </el-table>
    </el-card>

    <!-- ============ 3. 清洁生产审核工作计划（时间轴 + 卡片）============ -->
    <WorkPlanTimeline :enterprise="enterprise" />

    <!-- ============ 4. 阶段操作（保留原导航） ============ -->
    <el-card class="phase-actions-card" shadow="never" body-style="padding: 14px 18px;">
      <div class="phase-actions">
        <el-button :icon="ArrowLeft" @click="goPhase('info')">上一步</el-button>
        <el-button type="primary" :icon="ArrowRight" @click="goPhase('survey')">
          下一步：现状调研
        </el-button>
      </div>
    </el-card>

    <!-- ============ 4. 共用新增成员弹窗 ============ -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="640px"
      :close-on-click-modal="false"
      append-to-body
      destroy-on-close
    >
      <el-alert
        :title="dialogTip"
        :type="formData.groupType === '1' ? 'success' : 'info'"
        show-icon
        :closable="false"
        class="dialog-tip"
      />

      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
        label-position="right"
        class="dialog-form"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="姓名" prop="memberName">
              <el-input
                v-model="formData.memberName"
                placeholder="请输入成员姓名"
                maxlength="20"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话" prop="phone">
              <el-input
                v-model="formData.phone"
                placeholder="请输入联系电话"
                maxlength="20"
                clearable
              />
            </el-form-item>
          </el-col>

          <el-col :span="12">
            <el-form-item label="职位" prop="position">
              <el-input
                v-model="formData.position"
                placeholder="如 总经理 / 工程师"
                maxlength="30"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="部门" prop="department">
              <el-input
                v-model="formData.department"
                placeholder="如 生产管理中心"
                maxlength="30"
                clearable
              />
            </el-form-item>
          </el-col>

          <el-col :span="12">
            <el-form-item label="角色" prop="roleType">
              <el-select
                v-model="formData.roleType"
                placeholder="请选择角色"
                style="width: 100%"
              >
                <el-option
                  v-for="item in ROLE_OPTIONS"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属小组">
              <el-tag
                :type="formData.groupType === '1' ? 'success' : 'primary'"
                effect="dark"
                size="default"
                round
              >
                {{ formData.groupType === '1' ? '清洁生产审核领导小组' : '清洁生产工作小组' }}
              </el-tag>
            </el-form-item>
          </el-col>

          <el-col :span="24">
            <el-form-item label="职责" prop="responsibilities">
              <el-input
                v-model="formData.responsibilities"
                type="textarea"
                :rows="4"
                placeholder="请描述该成员在清洁生产审核中的具体职责…"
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
          <el-button type="primary" :loading="submitting" @click="handleSubmit">
            {{ dialogMode === 'add' ? '确认添加' : '保存修改' }}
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
  UserFilled, Avatar,
  Plus, Delete, EditPen,
  ArrowLeft, ArrowRight,
} from '@element-plus/icons-vue'
import WorkPlanTimeline from './components/WorkPlanTimeline.vue'

defineOptions({ name: 'LiquorPhaseOrganization' })

const props = defineProps({
  enterprise: { type: Object, required: true },
})

const router = useRouter()
function goPhase(key) {
  router.push(`/liquor/enterprise/${props.enterprise.enterpriseId}/${key}`)
}

// ====== 字典 ======
const ROLE_OPTIONS = [
  { value: '1', label: '组长' },
  { value: '2', label: '副组长' },
  { value: '3', label: '成员' },
]
const ROLE_TAG_TYPE = { 1: 'success', 2: 'primary', 3: 'info' }
const roleLabel = (v) => ROLE_OPTIONS.find((i) => i.value === v)?.label || '-'
const roleTagType = (v) => ROLE_TAG_TYPE[v] || ''

// ====== 全量 Mock 数据（前端筛选 → 双表分离）======
const memberList = ref([
  // —— 领导小组（groupType: '1'）——
  {
    memberId: 1001,
    groupType: '1',
    memberName: '张明远',
    position: '总经理',
    department: '总裁办公室',
    roleType: '1',
    responsibilities: '全面统筹清洁生产审核工作，组织召开领导小组会议，对重大方案与投资进行决策审批。',
    phone: '138-0001-0001',
  },
  {
    memberId: 1002,
    groupType: '1',
    memberName: '李建华',
    position: '副总经理(分管生产)',
    department: '生产管理中心',
    roleType: '2',
    responsibilities: '协助组长推进各阶段任务落地，重点把控生产工艺端的清洁生产改造与节能降耗。',
    phone: '138-0001-0002',
  },
  {
    memberId: 1003,
    groupType: '1',
    memberName: '王雪芬',
    position: '副总经理(分管财务)',
    department: '财务部',
    roleType: '2',
    responsibilities: '审核清洁生产改造投资预算与资金保障方案，把控经济效益分析的合理性。',
    phone: '138-0001-0003',
  },
  {
    memberId: 1004,
    groupType: '1',
    memberName: '陈志远',
    position: '党委办公室主任',
    department: '党群工作部',
    roleType: '3',
    responsibilities: '协调全员宣贯与培训工作，督导清洁生产理念在各车间班组的落地。',
    phone: '138-0001-0004',
  },

  // —— 工作小组（groupType: '2'）——
  {
    memberId: 2001,
    groupType: '2',
    memberName: '刘大成',
    position: '生产部部长',
    department: '生产管理中心',
    roleType: '1',
    responsibilities: '牵头开展生产现场调研、物料/能源平衡核算与无低费方案征集，编制阶段成果报告。',
    phone: '139-0002-0001',
  },
  {
    memberId: 2002,
    groupType: '2',
    memberName: '周红',
    position: '环保科科长',
    department: '安全环保部',
    roleType: '2',
    responsibilities: '负责污染物监测数据收集、台账建立、清洁生产审核报告撰写与外部沟通。',
    phone: '139-0002-0002',
  },
  {
    memberId: 2003,
    groupType: '2',
    memberName: '赵磊',
    position: '设备主管',
    department: '设备工程部',
    roleType: '3',
    responsibilities: '工艺设备改造方案的可行性论证与实施跟踪，参与中/高费方案的技术评估。',
    phone: '139-0002-0003',
  },
  {
    memberId: 2004,
    groupType: '2',
    memberName: '孙小雨',
    position: '工艺工程师',
    department: '技术中心',
    roleType: '3',
    responsibilities: '物料平衡与水量平衡核算，协助识别工艺过程中的清洁生产潜力点。',
    phone: '139-0002-0004',
  },
  {
    memberId: 2005,
    groupType: '2',
    memberName: '吴鹏',
    position: '财务专员',
    department: '财务部',
    roleType: '3',
    responsibilities: '清洁生产方案的经济效益分析、投资估算与回收期测算。',
    phone: '139-0002-0005',
  },
])

// ====== 双表数据分离（核心：前端按 groupType 过滤）======
const leadershipList = computed(() =>
  memberList.value.filter((m) => m.groupType === '1')
)
const workTeamList = computed(() =>
  memberList.value.filter((m) => m.groupType === '2')
)

// ====== 共用弹窗（新增 / 编辑 双模式）======
const dialogVisible = ref(false)
const dialogMode = ref('add')
const submitting = ref(false)
const formRef = ref(null)

const defaultForm = () => ({
  memberId: null,
  groupType: '1',
  memberName: '',
  position: '',
  department: '',
  roleType: '3',
  responsibilities: '',
  phone: '',
})
const formData = ref(defaultForm())

const dialogTitle = computed(() => {
  const groupName = formData.value.groupType === '1' ? '领导小组成员' : '工作小组成员'
  return dialogMode.value === 'add' ? `新增 — ${groupName}` : `修改 — ${groupName}`
})
const dialogTip = computed(() =>
  formData.value.groupType === '1'
    ? '当前正在为「清洁生产审核领导小组」维护成员，建议挂入分管副总以上职务'
    : '当前正在为「清洁生产工作小组」维护成员，建议覆盖生产/技术/环保/财务等关键岗位'
)

const PHONE_REGEX = /^(1[3-9]\d{9}|(\d{3,4}-?)?\d{7,8}(-?\d{1,4})?|\d{3}-\d{4}-\d{4})$/

const formRules = {
  memberName:       [{ required: true, message: '请输入姓名',     trigger: 'blur'   }],
  position:         [{ required: true, message: '请输入职位',     trigger: 'blur'   }],
  department:       [{ required: true, message: '请输入部门',     trigger: 'blur'   }],
  roleType:         [{ required: true, message: '请选择角色',     trigger: 'change' }],
  responsibilities: [{ required: true, message: '请填写职责',     trigger: 'blur'   }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    {
      validator: (_, value, cb) => {
        if (!value) return cb()
        cb(PHONE_REGEX.test(value) ? undefined : new Error('联系电话格式不正确'))
      },
      trigger: 'blur',
    },
  ],
}

// 上方"添加" → groupType = '1'；下方"添加" → groupType = '2'
function handleAdd(groupType) {
  dialogMode.value = 'add'
  formData.value = { ...defaultForm(), groupType }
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
      const newId = Math.max(0, ...memberList.value.map((i) => i.memberId)) + 1
      memberList.value.push({ ...formData.value, memberId: newId })
      ElMessage.success(
        formData.value.groupType === '1'
          ? '已添加至「领导小组」'
          : '已添加至「工作小组」'
      )
    } else {
      const idx = memberList.value.findIndex((i) => i.memberId === formData.value.memberId)
      if (idx > -1) memberList.value[idx] = { ...formData.value }
      ElMessage.success('成员信息已更新')
    }
    dialogVisible.value = false
  } finally {
    submitting.value = false
  }
}

function handleDelete(row) {
  ElMessageBox.confirm(
    `确认从「${row.groupType === '1' ? '领导小组' : '工作小组'}」中移除成员「${row.memberName}」吗？`,
    '删除确认',
    { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
  )
    .then(() => {
      memberList.value = memberList.value.filter((i) => i.memberId !== row.memberId)
      ElMessage.success('删除成功')
    })
    .catch(() => {})
}

// ====== 表格表头样式（统一）======
const headerStyle = {
  background: '#f0f4fa',
  color: '#303133',
  fontWeight: 600,
}
</script>

<style scoped lang="scss">
.phase-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.org-card {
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
}

.org-table {
  border-radius: 6px;
  overflow: hidden;

  .member-name {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 500;
    color: var(--el-text-color-primary);
  }
  .avatar {
    background: var(--el-color-success);
    color: #fff;
    font-size: 12px;
    font-weight: 600;

    &.work { background: var(--el-color-primary); }
  }

  .phone-text {
    font-family: 'Consolas', 'Monaco', monospace;
    color: var(--el-text-color-regular);
    letter-spacing: 0.5px;
  }
}

.phase-actions-card {
  position: sticky;
  bottom: 0;
  z-index: 10;
  background: #fff;
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);
}

.phase-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.dialog-tip {
  margin-bottom: 16px;
  border-radius: 6px;
}

.dialog-form {
  :deep(.el-form-item) { margin-bottom: 18px; }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
