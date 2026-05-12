<template>
  <div class="ass-wrap">
    <!-- ====== 顶部信息 + 保存 ====== -->
    <el-card class="ass-header" shadow="never" body-style="padding: 14px 18px;">
      <div class="header-row">
        <div class="title-block">
          <el-icon class="ico"><Document /></el-icon>
          <span class="title">清洁生产评价指标填报台账</span>
          <el-tag type="info" effect="plain" size="small" round>
            共 {{ tableData.length }} 项
          </el-tag>
          <el-tag type="danger" effect="plain" size="small" round>
            限定性指标 {{ limitingList.length }} 项
          </el-tag>
          <el-tag type="warning" effect="plain" size="small" round>
            数据来源：T/CAEPI 92-2024 表 1
          </el-tag>
        </div>
        <div class="action-block">
          <el-button :icon="MagicStick" @click="batchEvaluate">
            智能批量判定（定性·一致）
          </el-button>
          <el-button :icon="DocumentAdd" @click="fillDemoData">
            填充演示数据
          </el-button>
          <el-button :icon="RefreshLeft" @click="resetMockHandler">
            还原 Mock
          </el-button>
          <el-button type="primary" :icon="Check" @click="handleSave">
            保存对标结果
          </el-button>
        </div>
      </div>

      <!-- 评级统计条 -->
      <div class="stat-row">
        <div class="comp-block">
          <span class="stat-label">填报完成度：</span>
          <el-progress
            :percentage="completionPct"
            :stroke-width="10"
            :show-text="false"
            class="comp-progress"
          />
          <span class="comp-text">
            {{ filledCount }} / {{ tableData.length }}（{{ completionPct }}%）
          </span>
        </div>
        <el-divider direction="vertical" />
        <div class="stat-tags">
          <span class="stat-label">评级分布：</span>
          <el-tag type="success" effect="plain" round>Ⅰ级 {{ levelStats['Ⅰ级'] }}</el-tag>
          <el-tag type="primary" effect="plain" round>Ⅱ级 {{ levelStats['Ⅱ级'] }}</el-tag>
          <el-tag type="warning" effect="plain" round>Ⅲ级 {{ levelStats['Ⅲ级'] }}</el-tag>
          <el-tag type="danger" effect="plain" round>不达标 {{ levelStats['不达标'] }}</el-tag>
          <el-divider direction="vertical" />
          <span class="stat-label">关键指标：</span>
          <el-tag type="danger" effect="plain" round>
            {{ limitingFilled }} / {{ limitingList.length }} 已评级
          </el-tag>
        </div>
      </div>
    </el-card>

    <!-- ====== 表格主体 ====== -->
    <vxe-grid
      ref="gridRef"
      class="ass-grid"
      :columns="columns"
      :data="tableData"
      :edit-config="editConfig"
      :row-config="rowConfig"
      :column-config="columnConfig"
      :span-method="spanMethod"
      :height="tableHeight"
      border="full"
      stripe
      round
      :show-overflow="false"
      :show-header-overflow="false"
      auto-resize
    >
      <!-- 一级指标权重 -->
      <template #catWeightCell="{ row }">
        <span class="cat-weight">{{ formatPercent(row.categoryWeight) }}</span>
      </template>

      <!-- 二级指标 -->
      <template #indicatorNameCell="{ row }">
        <div class="ind-cell">
          <span v-if="isKey(row)" class="key-mark" title="限定性指标">★</span>
          <span class="ind-text">{{ stripStar(row.indicatorName) }}</span>
        </div>
        <div class="ind-meta">
          <el-tag
            :type="TYPE_COLOR[row.indicatorType]"
            effect="plain"
            size="small"
          >
            {{ TYPE_LABEL[row.indicatorType] }}
          </el-tag>
          <el-tag effect="plain" size="small" round>
            权重 {{ row.weight }}
          </el-tag>
        </div>
      </template>

      <!-- 标准列 -->
      <template #stdCell="{ row, column }">
        <span class="std-text">{{ row[column.field] || '-' }}</span>
      </template>

      <!-- 审核前 ：default + edit -->
      <template #valueBeforeCell="{ row }">
        <template v-if="row.indicatorType === 2">
          <el-tag v-if="row.valueBefore === '符合'" type="success" effect="plain">
            符合
          </el-tag>
          <el-tag
            v-else-if="row.valueBefore === '不符合'"
            type="danger"
            effect="plain"
          >
            不符合
          </el-tag>
          <span v-else class="placeholder">未填写</span>
        </template>
        <span v-else class="value-text">{{ row.valueBefore || '-' }}</span>
      </template>
      <template #valueBeforeEdit="{ row }">
        <el-select
          v-if="row.indicatorType === 2"
          v-model="row.valueBefore"
          placeholder="请选择"
          clearable
          style="width: 100%"
        >
          <el-option label="符合" value="符合" />
          <el-option label="不符合" value="不符合" />
        </el-select>
        <el-input
          v-else
          v-model="row.valueBefore"
          placeholder="请填写实际情况"
        />
      </template>

      <!-- 审核后 ：default + edit -->
      <template #valueAfterCell="{ row }">
        <template v-if="row.indicatorType === 2">
          <el-tag v-if="row.valueAfter === '符合'" type="success" effect="plain">
            符合
          </el-tag>
          <el-tag
            v-else-if="row.valueAfter === '不符合'"
            type="danger"
            effect="plain"
          >
            不符合
          </el-tag>
          <span v-else class="placeholder">未填写</span>
        </template>
        <span v-else class="value-text">{{ row.valueAfter || '-' }}</span>
      </template>
      <template #valueAfterEdit="{ row }">
        <el-select
          v-if="row.indicatorType === 2"
          v-model="row.valueAfter"
          placeholder="请选择"
          clearable
          style="width: 100%"
          @change="onValueAfterChange(row)"
        >
          <el-option label="符合" value="符合" />
          <el-option label="不符合" value="不符合" />
        </el-select>
        <el-input
          v-else
          v-model="row.valueAfter"
          placeholder="请填写实际情况"
        />
      </template>

      <!-- 最终评级 -->
      <template #finalLevelCell="{ row }">
        <span v-if="row.finalLevel" :class="finalLevelClass(row.finalLevel)">
          {{ row.finalLevel }}
        </span>
        <span v-else class="placeholder">未评级</span>
      </template>
      <template #finalLevelEdit="{ row }">
        <el-select
          v-model="row.finalLevel"
          placeholder="请选择评级"
          style="width: 100%"
        >
          <el-option label="Ⅰ级" value="Ⅰ级" />
          <el-option label="Ⅱ级" value="Ⅱ级" />
          <el-option label="Ⅲ级" value="Ⅲ级" />
          <el-option label="不达标" value="不达标" />
        </el-select>
      </template>
    </vxe-grid>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Document,
  DocumentAdd,
  Check,
  RefreshLeft,
  MagicStick,
} from '@element-plus/icons-vue'
import {
  useAssessment,
  isKey,
  stripStar,
} from '../composables/useCleanProductionAssessment'

defineOptions({ name: 'CleanProductionAssessment' })

defineProps({
  enterprise: { type: Object, default: () => ({}) },
})

// 接入共享状态（由 analysis/index.vue 通过 provideAssessment() 注入）
const {
  tableData,
  filledCount,
  completionPct,
  levelStats,
  limitingList,
  limitingFilled,
  resetMock,
  loadDemoData,
} = useAssessment()

// ====== 字典 ======
const TYPE_LABEL = { 1: '定量', 2: '定性·一致', 3: '定性·递进' }
const TYPE_COLOR = { 1: 'primary', 2: 'warning', 3: 'success' }

const gridRef = ref(null)

function formatPercent(v) {
  const n = Number(v)
  if (!Number.isFinite(n)) return '-'
  return `${(n * 100).toFixed(0)}%`
}

// ====== 列定义（含多级表头 + 冻结） ======
const columns = [
  {
    field: 'categoryName',
    title: '一级指标',
    width: 120,
    fixed: 'left',
    align: 'center',
    headerAlign: 'center',
    className: 'cat-cell',
  },
  {
    field: 'categoryWeight',
    title: '一级指标\n权重',
    width: 100,
    fixed: 'left',
    align: 'center',
    headerAlign: 'center',
    className: 'cat-w-cell',
    slots: { default: 'catWeightCell' },
  },
  {
    field: 'indicatorName',
    title: '二级指标',
    minWidth: 280,
    fixed: 'left',
    align: 'left',
    slots: { default: 'indicatorNameCell' },
  },
  {
    title: '评价基准值',
    align: 'center',
    headerAlign: 'center',
    children: [
      {
        field: 'level1Std',
        title: 'Ⅰ级标准',
        minWidth: 220,
        align: 'left',
        slots: { default: 'stdCell' },
        className: 'std-i',
      },
      {
        field: 'level2Std',
        title: 'Ⅱ级标准',
        minWidth: 220,
        align: 'left',
        slots: { default: 'stdCell' },
        className: 'std-ii',
      },
      {
        field: 'level3Std',
        title: 'Ⅲ级标准',
        minWidth: 220,
        align: 'left',
        slots: { default: 'stdCell' },
        className: 'std-iii',
      },
    ],
  },
  {
    field: 'valueBefore',
    title: '审核前实际情况',
    minWidth: 180,
    align: 'left',
    editRender: {},
    slots: { default: 'valueBeforeCell', edit: 'valueBeforeEdit' },
  },
  {
    field: 'valueAfter',
    title: '审核后实际情况',
    minWidth: 180,
    align: 'left',
    editRender: {},
    slots: { default: 'valueAfterCell', edit: 'valueAfterEdit' },
  },
  {
    field: 'finalLevel',
    title: '最终评级',
    width: 120,
    align: 'center',
    fixed: 'right',
    editRender: {},
    slots: { default: 'finalLevelCell', edit: 'finalLevelEdit' },
  },
]

// ====== 配置 ======
const editConfig = {
  trigger: 'click',
  mode: 'cell',
  showIcon: false,
  beforeEditMethod: ({ column }) =>
    ['valueBefore', 'valueAfter', 'finalLevel'].includes(column.field),
}
const rowConfig = { isHover: true, useKey: true, keyField: '_id' }
const columnConfig = { resizable: true }

// ====== 行/列合并 ======
function spanMethod({ row, _rowIndex, $rowIndex, rowIndex, column }) {
  const idx = _rowIndex ?? $rowIndex ?? rowIndex
  const rows = tableData.value

  // 1) categoryName & categoryWeight 同步行合并
  if (column.field === 'categoryName' || column.field === 'categoryWeight') {
    const prev = rows[idx - 1]
    if (prev && prev.categoryName === row.categoryName) {
      return { rowspan: 0, colspan: 0 }
    }
    let count = 1
    for (let i = idx + 1; i < rows.length; i++) {
      if (rows[i].categoryName === row.categoryName) count++
      else break
    }
    return { rowspan: count, colspan: 1 }
  }

  // 2) indicatorType === 2 时：三个标准列横向合并为一格
  if (row.indicatorType === 2) {
    if (column.field === 'level1Std') {
      return { rowspan: 1, colspan: 3 }
    }
    if (column.field === 'level2Std' || column.field === 'level3Std') {
      return { rowspan: 0, colspan: 0 }
    }
  }

  return null
}

// ====== 工具方法 ======
function finalLevelClass(level) {
  return {
    'lvl-pass': level === 'Ⅰ级',
    'lvl-mid': level === 'Ⅱ级',
    'lvl-low': level === 'Ⅲ级',
    'lvl-fail': level === '不达标',
  }
}

// ====== 智能联动 ======
function onValueAfterChange(row) {
  if (row.indicatorType !== 2) return
  if (row.valueAfter === '符合') row.finalLevel = 'Ⅰ级'
  else if (row.valueAfter === '不符合') row.finalLevel = '不达标'
  else row.finalLevel = ''
}

function batchEvaluate() {
  let updated = 0
  tableData.value.forEach((r) => {
    if (r.indicatorType !== 2 || !r.valueAfter) return
    const newLv = r.valueAfter === '符合' ? 'Ⅰ级' : '不达标'
    if (r.finalLevel !== newLv) {
      r.finalLevel = newLv
      updated++
    }
  })
  if (updated === 0) {
    ElMessage.info('没有可批量判定的"定性·一致"型指标，请先填写"审核后实际情况"')
  } else {
    ElMessage.success(`已自动判定 ${updated} 条"定性·一致"型指标`)
  }
}

// ====== 演示数据填充 ======
function fillDemoData() {
  const demoMap = {
    '加工方式': { valueBefore: '通过有机加工认证', valueAfter: '通过有机加工认证', finalLevel: 'Ⅰ级' },
    '包装环节（洗瓶、灌装、封装）自动控制系统': { valueBefore: '半自动包装系统', valueAfter: '半自动包装系统', finalLevel: 'Ⅱ级' },
    '*除尘装置（筛分、原料粉碎、制曲等环节）': { valueBefore: '符合', valueAfter: '符合', finalLevel: 'Ⅰ级' },
    '*单位产品综合能耗 (kgce/kL)': { valueBefore: '1620', valueAfter: '1580', finalLevel: 'Ⅱ级' },
    '单位产品生产用水量(基酒) (m³/kL)': { valueBefore: '32', valueAfter: '28', finalLevel: 'Ⅱ级' },
    '单位产品生产用水量(成品酒) (m³/kL)': { valueBefore: '5.4', valueAfter: '4.8', finalLevel: 'Ⅰ级' },
    '原材料': { valueBefore: '通过绿色食品认证', valueAfter: '通过绿色食品认证', finalLevel: 'Ⅰ级' },
    '出酒率 (%)': { valueBefore: '78', valueAfter: '80', finalLevel: 'Ⅱ级' },
    '酒粮耗 (kg/kL)': { valueBefore: '1820', valueAfter: '1780', finalLevel: 'Ⅰ级' },
    '酒曲耗 (kg/kL)': { valueBefore: '1850', valueAfter: '1820', finalLevel: 'Ⅱ级' },
    '冷却水循环利用率 (%)': { valueBefore: '88', valueAfter: '92', finalLevel: 'Ⅰ级' },
    '洗瓶水循环利用率 (%)': { valueBefore: '78', valueAfter: '85', finalLevel: 'Ⅱ级' },
    '窖泥综合利用率 (%)': { valueBefore: '90', valueAfter: '100', finalLevel: 'Ⅰ级' },
    '曲草综合利用率 (%)': { valueBefore: '符合', valueAfter: '符合', finalLevel: 'Ⅰ级' },
    '酒糟综合利用率 (%)': { valueBefore: '符合', valueAfter: '符合', finalLevel: 'Ⅰ级' },
    '窖底水收集处置': { valueBefore: '窖底水与其他生产废水混合收集', valueAfter: '窖底水单独收集', finalLevel: 'Ⅰ级' },
    '单位产品废水产生量 (m³/kL)': { valueBefore: '28', valueAfter: '22', finalLevel: 'Ⅱ级' },
    '单位产品固态酒糟产生量(含水率55%计) (t/kL)': { valueBefore: '5.2', valueAfter: '4.8', finalLevel: 'Ⅱ级' },
    '*单位产品二氧化碳排放量 (t/kL)': { valueBefore: '5.5', valueAfter: '4.8', finalLevel: 'Ⅱ级' },
    '产品品质': { valueBefore: '符合GB/T 10781.4 一级', valueAfter: '符合GB/T 10781.4 优级', finalLevel: 'Ⅰ级' },
    '成品酒一次交检合格率': { valueBefore: '97.5%', valueAfter: '99.2%', finalLevel: 'Ⅰ级' },
    '*环境法律法规标准': { valueBefore: '符合', valueAfter: '符合', finalLevel: 'Ⅰ级' },
    '*产业政策': { valueBefore: '符合', valueAfter: '符合', finalLevel: 'Ⅰ级' },
    '环境管理体系': { valueBefore: '运行管理制度，未通过认证', valueAfter: '已建立体系并通过认证', finalLevel: 'Ⅰ级' },
    '一般工业固体废物处理处置': { valueBefore: '符合', valueAfter: '符合', finalLevel: 'Ⅰ级' },
    '危险废物管理': { valueBefore: '符合', valueAfter: '符合', finalLevel: 'Ⅰ级' },
    '*清洁生产组织、管理及实施': { valueBefore: '符合', valueAfter: '符合', finalLevel: 'Ⅰ级' },
    '污染物排放监测': { valueBefore: '符合', valueAfter: '符合', finalLevel: 'Ⅰ级' },
    '节能管理': { valueBefore: '已开展评估', valueAfter: '通过 GB/T 23331 第三方认证', finalLevel: 'Ⅰ级' },
    '*生产工艺用水管理': { valueBefore: '安装二级计量', valueAfter: '三级计量配备齐全', finalLevel: 'Ⅰ级' },
    '温室气体排放管理': { valueBefore: '开展核算', valueAfter: '通过第三方核查并开展技改', finalLevel: 'Ⅰ级' },
    '环境应急管理': { valueBefore: '符合', valueAfter: '符合', finalLevel: 'Ⅰ级' },
    '企业环境信息披露': { valueBefore: '符合', valueAfter: '符合', finalLevel: 'Ⅰ级' },
  }
  loadDemoData(demoMap)
  ElMessage.info(`已填充演示数据，可在表格内进一步调整；上方计算器已实时更新评分`)
}

function resetMockHandler() {
  resetMock()
  ElMessage.info('已还原为 Mock 初始数据')
}

// ====== 保存 ======
function buildPayload() {
  return tableData.value.map((row) => {
    const { _id, ...payload } = row
    return payload
  })
}

function handleSave() {
  const unfilled = tableData.value.filter((r) => !r.finalLevel)
  if (unfilled.length > 0) {
    ElMessageBox.confirm(
      `还有 ${unfilled.length} 项指标未完成评级，是否仍要提交？`,
      '保存确认',
      { type: 'warning', confirmButtonText: '仍要提交', cancelButtonText: '继续填写' }
    )
      .then(() => doSave())
      .catch(() => {})
  } else {
    doSave()
  }
}

function doSave() {
  const payload = buildPayload()
  // eslint-disable-next-line no-console
  console.group('[清洁生产评价指标] 保存对标结果')
  // eslint-disable-next-line no-console
  console.log('提交数据:', payload)
  // eslint-disable-next-line no-console
  console.log('评级统计:', levelStats.value)
  // eslint-disable-next-line no-console
  console.log('完成度:', `${filledCount.value}/${tableData.value.length}`)
  // eslint-disable-next-line no-console
  console.groupEnd()
  ElMessage.success(
    `已保存 ${payload.length} 条对标结果（Ⅰ ${levelStats.value['Ⅰ级']} / Ⅱ ${levelStats.value['Ⅱ级']} / Ⅲ ${levelStats.value['Ⅲ级']} / 不达标 ${levelStats.value['不达标']}），详情见控制台`
  )
}

// ====== 表格自适应高度 ======
const tableHeight = ref(620)
function calcHeight() {
  // 顶部计算器 + 顶部 header + 阶段导航 ≈ 760px
  const h = window.innerHeight - 760
  tableHeight.value = Math.max(420, h)
}
onMounted(() => {
  calcHeight()
  window.addEventListener('resize', calcHeight)
})
onUnmounted(() => {
  window.removeEventListener('resize', calcHeight)
})
</script>

<style scoped lang="scss">
.ass-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* ====== 顶部 ====== */
.ass-header {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.title-block {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;

  .ico {
    font-size: 18px;
    color: var(--el-color-primary);
  }
  .title {
    font-size: 16px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }
}

.action-block {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.stat-row {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed var(--el-border-color-lighter);
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 13px;
}

.comp-block {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 320px;

  .comp-progress {
    width: 160px;
  }
  .comp-text {
    font-family: 'Consolas', 'Monaco', monospace;
    color: var(--el-text-color-regular);
  }
}

.stat-tags {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.stat-label {
  color: var(--el-text-color-secondary);
}

/* ====== 表格 ====== */
.ass-grid {
  border-radius: 10px;
  overflow: hidden;
}

.ass-grid :deep(.vxe-table) {
  --vxe-ui-table-header-background-color: #f5f7fa;
  --vxe-ui-table-row-hover-background-color: #f0f7ff;
  --vxe-ui-table-cell-padding-left: 10px;
  --vxe-ui-table-cell-padding-right: 10px;

  /* 一级指标列：底色稍深，加重字体 */
  td.cat-cell .vxe-cell {
    background: var(--el-fill-color-light);
    font-weight: 600;
    color: var(--el-text-color-primary);
  }
  /* 一级指标权重列 */
  td.cat-w-cell .vxe-cell {
    background: var(--el-fill-color-lighter);
  }

  /* 三级标准列底色：呈现 渐进式 视觉对比 */
  td.std-i .vxe-cell {
    background: rgba(103, 194, 58, 0.04);
  }
  td.std-iii .vxe-cell {
    background: rgba(245, 108, 108, 0.04);
  }
}

/* 一级指标权重 */
.cat-weight {
  font-family: 'Consolas', 'Monaco', monospace;
  font-weight: 700;
  font-size: 14px;
  color: var(--el-color-primary);
}

/* 二级指标自定义渲染 */
.ind-cell {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  line-height: 1.5;
}
.key-mark {
  color: var(--el-color-danger);
  font-weight: 700;
  font-size: 14px;
  margin-top: 1px;
}
.ind-text {
  flex: 1;
  word-break: break-word;
  color: var(--el-text-color-primary);
  font-weight: 500;
}
.ind-meta {
  margin-top: 4px;
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
}

/* 标准文本 */
.std-text {
  display: block;
  word-break: break-word;
  line-height: 1.5;
  color: var(--el-text-color-regular);
  font-size: 13px;
}

/* 实际情况 */
.value-text {
  display: block;
  word-break: break-word;
  line-height: 1.5;
  color: var(--el-text-color-primary);
  font-family: 'Consolas', 'Monaco', monospace;
}

.placeholder {
  color: var(--el-text-color-placeholder);
  font-style: italic;
}

/* 最终评级 */
.lvl-pass {
  color: var(--el-color-success);
  font-weight: 700;
  font-size: 14px;
}
.lvl-mid {
  color: var(--el-color-primary);
  font-weight: 600;
}
.lvl-low {
  color: var(--el-color-warning);
  font-weight: 600;
}
.lvl-fail {
  color: var(--el-color-danger);
  font-weight: 700;
  font-size: 14px;
}
</style>
