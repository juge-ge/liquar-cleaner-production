<template>
  <el-card class="plan-card" shadow="never">
    <template #header>
      <div class="card-header">
        <span class="title">
          <el-icon><Calendar /></el-icon>
          清洁生产审核工作计划
          <el-tag type="info" effect="plain" size="small" round>
            共 {{ sortedPlans.length }} 个阶段
          </el-tag>
        </span>
        <el-button type="primary" :icon="Plus" @click="handleAdd">
          新增阶段计划
        </el-button>
      </div>
    </template>

    <!-- 时间轴主视图 -->
    <el-timeline v-if="sortedPlans.length" class="plan-timeline">
      <el-timeline-item
        v-for="plan in sortedPlans"
        :key="plan.planId"
        :timestamp="formatTimestamp(plan)"
        placement="top"
        :type="getNodeType(plan)"
        :color="getNodeColor(plan)"
        :hollow="getNodeStatus(plan) === 'upcoming'"
        size="large"
      >
        <el-card shadow="hover" class="phase-card" :class="getNodeStatus(plan)">
          <template #header>
            <div class="phase-header">
              <div class="phase-title">
                <span class="phase-no">{{ plan.phaseSort }}.</span>
                <span class="phase-name">{{ plan.phaseName }}</span>
                <el-tag
                  :type="statusTagType(getNodeStatus(plan))"
                  effect="light"
                  size="small"
                  round
                  class="phase-status"
                >
                  {{ statusLabel(getNodeStatus(plan)) }}
                </el-tag>
              </div>
              <div class="phase-actions">
                <el-button
                  type="primary"
                  link
                  size="small"
                  :icon="EditPen"
                  @click="handleEdit(plan)"
                >
                  修改
                </el-button>
                <el-button
                  type="danger"
                  link
                  size="small"
                  :icon="Delete"
                  @click="handleDelete(plan)"
                >
                  删除
                </el-button>
              </div>
            </div>
          </template>

          <el-descriptions
            :column="2"
            border
            size="default"
            class="phase-desc"
            :label-style="{
              width: '110px',
              background: '#f5f7fa',
              fontWeight: 600,
              color: '#303133',
            }"
          >
            <el-descriptions-item label="责任部门" :span="1">
              <el-tag effect="plain" size="small" type="warning">
                {{ plan.responsibleDept || '-' }}
              </el-tag>
            </el-descriptions-item>

            <el-descriptions-item label="阶段周期" :span="1">
              <span class="duration-text">
                {{ formatDate(plan.startDate) }} ~ {{ formatDate(plan.endDate) }}
              </span>
              <el-tag
                v-if="plan.endDate"
                effect="dark"
                size="small"
                type="info"
                round
                class="duration-days"
              >
                {{ diffDays(plan.startDate, plan.endDate) }} 天
              </el-tag>
            </el-descriptions-item>

            <el-descriptions-item label="工作内容" :span="2">
              <p class="multi-line">{{ plan.workContent || '—' }}</p>
            </el-descriptions-item>

            <el-descriptions-item label="预期产出" :span="2">
              <p class="multi-line">{{ plan.expectedOutput || '—' }}</p>
            </el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-timeline-item>
    </el-timeline>

    <el-empty
      v-else
      description="暂无阶段计划，点击「新增阶段计划」开始排定时间表"
      :image-size="100"
      class="empty-block"
    />

    <!-- ============ 新增 / 编辑 弹窗 ============ -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogMode === 'add' ? '新增阶段计划' : '修改阶段计划'"
      width="720px"
      :close-on-click-modal="false"
      append-to-body
      destroy-on-close
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
        label-position="right"
        class="dialog-form"
      >
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="阶段序号" prop="phaseSort">
              <el-input-number
                v-model="formData.phaseSort"
                :min="1"
                :max="20"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="16">
            <el-form-item label="阶段名称" prop="phaseName">
              <el-input
                v-model="formData.phaseName"
                placeholder="如 前期准备 / 预评估 / 评估"
                maxlength="40"
                clearable
              />
            </el-form-item>
          </el-col>

          <el-col :span="14">
            <el-form-item label="起止时间" prop="dateRange">
              <el-date-picker
                v-model="formData.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
                :clearable="false"
              />
            </el-form-item>
          </el-col>
          <el-col :span="10">
            <el-form-item label="责任部门" prop="responsibleDept">
              <el-input
                v-model="formData.responsibleDept"
                placeholder="如 生产管理中心"
                maxlength="30"
                clearable
              />
            </el-form-item>
          </el-col>

          <el-col :span="24">
            <el-form-item label="工作内容" prop="workContent">
              <el-input
                v-model="formData.workContent"
                type="textarea"
                :rows="5"
                placeholder="多行编号录入，例如：
1. 成立清洁生产审核小组；
2. 编制审核工作计划；
3. 召开动员大会，开展员工培训。"
                maxlength="500"
                show-word-limit
                resize="vertical"
              />
            </el-form-item>
          </el-col>

          <el-col :span="24">
            <el-form-item label="预期产出" prop="expectedOutput">
              <el-input
                v-model="formData.expectedOutput"
                type="textarea"
                :rows="5"
                placeholder="多行编号录入，例如：
1. 《领导小组成立文件》；
2. 《工作计划表》；
3. 《培训记录》及签到表。"
                maxlength="500"
                show-word-limit
                resize="vertical"
              />
            </el-form-item>
          </el-col>
        </el-row>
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
import { Calendar, Plus, EditPen, Delete } from '@element-plus/icons-vue'

defineOptions({ name: 'WorkPlanTimeline' })

defineProps({
  enterprise: { type: Object, default: () => ({}) },
})

// ====== Mock 数据：六大清洁生产审核阶段（含多行编号文本）======
const planList = ref([
  {
    planId: 1,
    phaseSort: 1,
    phaseName: '前期准备',
    startDate: '2025-09-01',
    endDate: '2025-09-30',
    responsibleDept: '总经理办公室、安全环保部',
    workContent:
      '1. 成立清洁生产审核领导小组与工作小组，明确组长、副组长及成员分工；\n2. 编制《清洁生产审核工作计划》，确定各阶段时间节点与责任部门；\n3. 召开清洁生产审核动员大会，宣贯审核目的、范围与考核要求；\n4. 组织全员培训，普及清洁生产相关法律法规、术语与方法学；\n5. 收集企业基础资料：营业执照、环评批复、排污许可证、上一轮审核报告等。',
    expectedOutput:
      '1. 《清洁生产审核领导小组及工作小组成立文件》；\n2. 《清洁生产审核工作计划表》；\n3. 《动员大会会议纪要》及《培训记录》（含签到表、影像资料）；\n4. 《企业基础资料汇编》（含证照、上一轮审核成果等）。',
  },
  {
    planId: 2,
    phaseSort: 2,
    phaseName: '预评估',
    startDate: '2025-10-01',
    endDate: '2025-10-31',
    responsibleDept: '生产管理中心、技术中心',
    workContent:
      '1. 现场踏勘各车间，识别原辅材料、工艺流程、生产设备等关键产污环节；\n2. 收集近三年（2023—2025）的生产、能耗、水耗、污染物排放与治理设施运行数据；\n3. 开展物料平衡、水量平衡与能量平衡的初步核算；\n4. 与同行业先进企业开展指标对标分析（含一/二/三级标准）；\n5. 初步识别清洁生产潜力点与重点审核环节，编制《预评估报告》。',
    expectedOutput:
      '1. 《企业生产工艺流程图》《主要产污环节图》；\n2. 《近三年生产经营与污染物排放数据汇编》；\n3. 《物料/水/能量平衡初步核算报告》；\n4. 《行业对标分析表》；\n5. 《清洁生产预评估报告》。',
  },
  {
    planId: 3,
    phaseSort: 3,
    phaseName: '评估',
    startDate: '2025-11-01',
    endDate: '2025-12-15',
    responsibleDept: '工作小组（生产 / 环保 / 技术联合）',
    workContent:
      '1. 深入开展物料/水/能量平衡的精细核算，定位损失大头；\n2. 设置考核指标体系（综合能耗、单位产品取水量、COD/SO₂ 产生量等）；\n3. 通过头脑风暴、价值工程等方法征集无/低费方案；\n4. 对方案进行技术、环境、经济多维度筛选与排序；\n5. 编制《清洁生产评估报告》。',
    expectedOutput:
      '1. 《物料/水/能量平衡精细核算报告》；\n2. 《清洁生产指标体系与现状评级表》；\n3. 《无/低费方案征集汇总表》（不少于 30 项）；\n4. 《清洁生产评估报告》。',
  },
  {
    planId: 4,
    phaseSort: 4,
    phaseName: '方案产生与筛选',
    startDate: '2025-12-16',
    endDate: '2026-01-31',
    responsibleDept: '设备工程部、技术中心、财务部',
    workContent:
      '1. 在评估基础上征集中/高费方案，开展技术可行性论证；\n2. 对方案进行投资估算、运行成本测算与回收期分析；\n3. 进行环境效益（节水、节能、减排）量化测算；\n4. 综合排序确定推荐实施的中/高费方案清单；\n5. 编制《清洁生产方案产生与筛选报告》。',
    expectedOutput:
      '1. 《中/高费方案技术可行性论证报告》；\n2. 《方案投资估算与经济效益分析表》；\n3. 《方案环境效益测算汇总》；\n4. 《推荐实施方案清单》；\n5. 《清洁生产方案产生与筛选报告》。',
  },
  {
    planId: 5,
    phaseSort: 5,
    phaseName: '方案实施与持续改进',
    startDate: '2026-02-01',
    endDate: '2026-06-30',
    responsibleDept: '生产管理中心、设备工程部',
    workContent:
      '1. 落实无/低费方案，跟踪实施进度与效果；\n2. 推进推荐的中/高费改造项目，明确责任人与里程碑；\n3. 建立清洁生产持续运行的台账与制度；\n4. 定期召开协调会，处理实施过程中的问题。',
    expectedOutput:
      '1. 《方案实施进度跟踪表》《验收记录》；\n2. 《中/高费方案改造完工资料》；\n3. 《清洁生产持续运行台账与管理制度》。',
  },
  {
    planId: 6,
    phaseSort: 6,
    phaseName: '审核报告与验收',
    startDate: '2026-07-01',
    endDate: '2026-08-31',
    responsibleDept: '安全环保部、领导小组',
    workContent:
      '1. 汇总各阶段成果，编制《清洁生产审核报告》；\n2. 组织内部评审，根据反馈修改完善；\n3. 提交主管部门评估验收，配合现场核查；\n4. 总结经验、归档资料，制定下一轮持续改进计划。',
    expectedOutput:
      '1. 《XX 公司清洁生产审核报告》（终版）；\n2. 《内部评审纪要》；\n3. 《主管部门评估验收意见》；\n4. 《审核档案清单》与《下一轮持续改进计划》。',
  },
])

// 排序：phaseSort 升序，相同则按 startDate 升序
const sortedPlans = computed(() =>
  [...planList.value].sort((a, b) => {
    if (a.phaseSort !== b.phaseSort) return a.phaseSort - b.phaseSort
    return new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
  })
)

// ====== 进度状态推断 ======
function getNodeStatus(plan) {
  const now = new Date()
  const start = plan.startDate ? new Date(plan.startDate) : null
  const end = plan.endDate ? new Date(plan.endDate) : null
  if (end && now > end) return 'done'
  if (start && now >= start) return 'doing'
  return 'upcoming'
}
function getNodeType(plan) {
  const s = getNodeStatus(plan)
  if (s === 'done') return 'success'
  if (s === 'doing') return 'primary'
  return 'info'
}
function getNodeColor(plan) {
  const s = getNodeStatus(plan)
  if (s === 'done') return 'var(--el-color-success)'
  if (s === 'doing') return 'var(--el-color-primary)'
  return 'var(--el-color-info-light-3)'
}
function statusLabel(s) {
  return { done: '已完成', doing: '进行中', upcoming: '未开始' }[s]
}
function statusTagType(s) {
  return { done: 'success', doing: 'primary', upcoming: 'info' }[s]
}

// ====== 时间格式化 ======
function formatDate(d) {
  return d || '-'
}
function formatTimestamp(plan) {
  return `${formatDate(plan.startDate)} 至 ${formatDate(plan.endDate)}`
}
function diffDays(s, e) {
  if (!s || !e) return 0
  const ms = new Date(e).getTime() - new Date(s).getTime()
  return Math.max(0, Math.round(ms / 86400000) + 1)
}

// ====== 新增 / 编辑 弹窗 ======
const dialogVisible = ref(false)
const dialogMode = ref('add')
const submitting = ref(false)
const formRef = ref(null)

const defaultForm = () => ({
  planId: null,
  phaseSort: 1,
  phaseName: '',
  responsibleDept: '',
  workContent: '',
  expectedOutput: '',
  dateRange: [],
})
const formData = ref(defaultForm())

const formRules = reactive({
  phaseSort: [{ required: true, message: '请输入阶段序号', trigger: 'blur' }],
  phaseName: [{ required: true, message: '请输入阶段名称', trigger: 'blur' }],
  dateRange: [
    {
      required: true,
      validator: (_, value, cb) => {
        if (!value || value.length !== 2 || !value[0] || !value[1]) {
          cb(new Error('请选择起止时间'))
        } else {
          cb()
        }
      },
      trigger: 'change',
    },
  ],
  responsibleDept: [{ required: true, message: '请输入责任部门', trigger: 'blur' }],
  workContent:    [{ required: true, message: '请填写工作内容', trigger: 'blur' }],
  expectedOutput: [{ required: true, message: '请填写预期产出', trigger: 'blur' }],
})

function handleAdd() {
  dialogMode.value = 'add'
  const nextSort = (planList.value.length
    ? Math.max(...planList.value.map((p) => p.phaseSort))
    : 0) + 1
  formData.value = { ...defaultForm(), phaseSort: nextSort }
  dialogVisible.value = true
}

function handleEdit(plan) {
  dialogMode.value = 'edit'
  formData.value = {
    ...plan,
    dateRange: [plan.startDate, plan.endDate],
  }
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
    const [startDate, endDate] = formData.value.dateRange || []
    const payload = {
      planId: formData.value.planId,
      phaseSort: formData.value.phaseSort,
      phaseName: formData.value.phaseName,
      responsibleDept: formData.value.responsibleDept,
      workContent: formData.value.workContent,
      expectedOutput: formData.value.expectedOutput,
      startDate,
      endDate,
    }

    if (dialogMode.value === 'add') {
      const newId = (planList.value.length
        ? Math.max(...planList.value.map((p) => p.planId))
        : 0) + 1
      planList.value.push({ ...payload, planId: newId })
      ElMessage.success('阶段计划已新增')
    } else {
      const idx = planList.value.findIndex((p) => p.planId === payload.planId)
      if (idx > -1) planList.value[idx] = { ...payload }
      ElMessage.success('阶段计划已更新')
    }
    dialogVisible.value = false
  } finally {
    submitting.value = false
  }
}

function handleDelete(plan) {
  ElMessageBox.confirm(
    `确认删除阶段「${plan.phaseSort}. ${plan.phaseName}」吗？此操作不可恢复。`,
    '删除确认',
    { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
  )
    .then(() => {
      planList.value = planList.value.filter((p) => p.planId !== plan.planId)
      ElMessage.success('删除成功')
    })
    .catch(() => {})
}
</script>

<style scoped lang="scss">
.plan-card {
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

.empty-block {
  padding: 30px 0;
}

/* ====== 时间轴整体 ====== */
.plan-timeline {
  padding: 12px 8px 0 14px;

  :deep(.el-timeline-item__timestamp) {
    font-family: 'Consolas', 'Monaco', monospace;
    color: var(--el-color-primary);
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0.3px;
    margin-bottom: 8px;
  }

  :deep(.el-timeline-item__node--large) {
    width: 16px;
    height: 16px;
    box-shadow: 0 0 0 3px var(--el-fill-color-light);
  }

  :deep(.el-timeline-item__tail) {
    border-left-style: dashed;
    border-left-color: var(--el-border-color);
  }
}

/* ====== 阶段卡片 ====== */
.phase-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);
  transition: all 0.25s ease;

  &.done {
    border-left: 3px solid var(--el-color-success);
    background: linear-gradient(
      90deg,
      var(--el-color-success-light-9) 0%,
      #fff 30%
    );
  }
  &.doing {
    border-left: 3px solid var(--el-color-primary);
    background: linear-gradient(
      90deg,
      var(--el-color-primary-light-9) 0%,
      #fff 30%
    );
  }
  &.upcoming {
    border-left: 3px solid var(--el-border-color);
  }

  :deep(.el-card__header) { padding: 12px 16px; }
  :deep(.el-card__body)   { padding: 14px 16px 16px; }
}

.phase-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.phase-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;

  .phase-no {
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 16px;
    font-weight: 700;
    color: var(--el-color-primary);
  }
  .phase-name {
    font-size: 15px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }
  .phase-status { margin-left: 4px; }
}

.phase-actions {
  display: inline-flex;
  gap: 4px;
}

/* ====== 描述列表 ====== */
.phase-desc {
  :deep(.el-descriptions__cell) {
    padding: 12px 14px;
    vertical-align: top;
  }
}

.duration-text {
  font-family: 'Consolas', 'Monaco', monospace;
  color: var(--el-text-color-regular);
  letter-spacing: 0.3px;
}
.duration-days {
  margin-left: 8px;
}

/* 关键：多行 pre-wrap 保持用户的换行排版 */
.multi-line {
  margin: 0;
  white-space: pre-wrap;
  line-height: 1.6;
  color: var(--el-text-color-regular);
  word-break: break-word;
  font-size: 14px;
}

/* ====== 弹窗 ====== */
.dialog-form {
  :deep(.el-form-item) { margin-bottom: 18px; }
}
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
