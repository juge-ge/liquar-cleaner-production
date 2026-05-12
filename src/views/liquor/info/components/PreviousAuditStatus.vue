<template>
  <el-card class="audit-status-card" shadow="never">
    <template #header>
      <div class="card-header">
        <span class="title">
          <el-icon><DataLine /></el-icon>
          「上一轮」清洁生产审核情况
        </span>
        <span class="hint">
          梳理上一轮清洁生产审核中各项物理量指标的对比与最终评级
        </span>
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
      <el-form-item label="所属大类" prop="categoryName">
        <el-select
          v-model="queryParams.categoryName"
          placeholder="全部大类"
          clearable
          style="width: 220px"
        >
          <el-option
            v-for="item in CATEGORY_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="指标名称" prop="indicatorName">
        <el-input
          v-model="queryParams.indicatorName"
          placeholder="请输入指标名称关键词"
          clearable
          style="width: 220px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>

      <el-form-item label="最终评级" prop="finalLevel">
        <el-select
          v-model="queryParams.finalLevel"
          placeholder="全部评级"
          clearable
          style="width: 160px"
        >
          <el-option
            v-for="item in LEVEL_OPTIONS"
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

    <!-- ====== 2. 数据统计概览 ====== -->
    <div class="stat-bar">
      <el-tag effect="plain" type="info" round>
        共 {{ rawCount }} 项指标
      </el-tag>
      <el-tag effect="light" type="success" round>
        达标（一级）：{{ levelCount('一级') }}
      </el-tag>
      <el-tag effect="light" type="warning" round>
        二级：{{ levelCount('二级') }} / 三级：{{ levelCount('三级') }}
      </el-tag>
      <el-tag effect="light" type="danger" round>
        不达标：{{ levelCount('不达标') }}
      </el-tag>
    </div>

    <!-- ====== 3. 多级表头 + 分组数据表格 ====== -->
    <el-table
      :data="groupedList"
      border
      class="audit-table"
      :span-method="spanMethod"
      :row-class-name="rowClassName"
      :header-cell-style="{
        background: '#f0f4fa',
        color: '#303133',
        fontWeight: 600,
      }"
    >
      <!-- 序号 -->
      <el-table-column label="序号" width="70" align="center">
        <template #default="{ row }">
          <template v-if="row._isGroup">
            <span class="group-title">{{ row.categoryName }}</span>
          </template>
          <template v-else>
            {{ row._indicatorIndex }}
          </template>
        </template>
      </el-table-column>

      <!-- 第一组：清洁生产指标等级 -->
      <el-table-column label="清洁生产指标等级" align="center" header-align="center">
        <el-table-column
          prop="indicatorName"
          label="指标名称"
          min-width="220"
          align="left"
          header-align="center"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <span v-if="!row._isGroup" class="indicator-name">
              {{ row.indicatorName }}
            </span>
          </template>
        </el-table-column>
      </el-table-column>

      <!-- 第二组：标准阈值参考 -->
      <el-table-column label="标准阈值参考" align="center" header-align="center">
        <el-table-column
          prop="level1Std"
          label="一级"
          min-width="130"
          align="center"
          header-align="center"
        />
        <el-table-column
          prop="level2Std"
          label="二级"
          min-width="130"
          align="center"
          header-align="center"
        />
        <el-table-column
          prop="level3Std"
          label="三级"
          min-width="130"
          align="center"
          header-align="center"
        />
      </el-table-column>

      <!-- 第三组：上一轮审核达标情况 -->
      <el-table-column label="上一轮审核达标情况" align="center" header-align="center">
        <el-table-column
          prop="valueBefore"
          label="审核前"
          min-width="120"
          align="center"
          header-align="center"
          class-name="cell-before"
        >
          <template #default="{ row }">
            <span v-if="!row._isGroup" class="value-text">{{ row.valueBefore }}</span>
          </template>
        </el-table-column>

        <el-table-column
          prop="valueAfter"
          label="审核后"
          min-width="120"
          align="center"
          header-align="center"
          class-name="cell-after"
        >
          <template #default="{ row }">
            <span v-if="!row._isGroup" class="value-text after">{{ row.valueAfter }}</span>
          </template>
        </el-table-column>

        <el-table-column
          prop="finalLevel"
          label="最终评级"
          min-width="120"
          align="center"
          header-align="center"
        >
          <template #default="{ row }">
            <el-tag
              v-if="!row._isGroup"
              :type="finalLevelTagType(row.finalLevel)"
              effect="dark"
              size="small"
              round
            >
              {{ row.finalLevel }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table-column>

      <template #empty>
        <el-empty description="暂无审核指标数据" :image-size="80" />
      </template>
    </el-table>
  </el-card>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { DataLine, Search, Refresh } from '@element-plus/icons-vue'

defineOptions({ name: 'PreviousAuditStatus' })

defineProps({
  enterprise: { type: Object, default: () => ({}) },
})

// ====== 字典选项 ======
const CATEGORY_OPTIONS = [
  { value: '一、资源能源利用指标', label: '一、资源能源利用指标' },
  { value: '二、污染物产生指标',   label: '二、污染物产生指标'   },
  { value: '三、产品特征指标',     label: '三、产品特征指标'     },
]

const LEVEL_OPTIONS = [
  { value: '一级',   label: '一级（达标）' },
  { value: '二级',   label: '二级' },
  { value: '三级',   label: '三级' },
  { value: '不达标', label: '不达标' },
]

// 总列数 = 序号(1) + 指标名称(1) + 标准阈值(3) + 审核情况(3) = 8
const TOTAL_COLUMNS = 8

// ====== Mock 数据：3 大类 / 共 8 条物理量指标 ======
const mockList = ref([
  // —— 一、资源能源利用指标 ——
  {
    id: 1,
    categoryName: '一、资源能源利用指标',
    indicatorName: '单位产品综合能耗 (kgce/kL)',
    level1Std: '≤120',
    level2Std: '≤150',
    level3Std: '≤180',
    valueBefore: '172',
    valueAfter:  '128',
    finalLevel:  '二级',
  },
  {
    id: 2,
    categoryName: '一、资源能源利用指标',
    indicatorName: '单位产品取水量 (m³/kL)',
    level1Std: '≤8.0',
    level2Std: '≤12.0',
    level3Std: '≤16.0',
    valueBefore: '14.6',
    valueAfter:  '7.5',
    finalLevel:  '一级',
  },
  {
    id: 3,
    categoryName: '一、资源能源利用指标',
    indicatorName: '冷却水循环利用率 (%)',
    level1Std: '≥95',
    level2Std: '≥90',
    level3Std: '≥85',
    valueBefore: '78',
    valueAfter:  '96',
    finalLevel:  '一级',
  },

  // —— 二、污染物产生指标 ——
  {
    id: 4,
    categoryName: '二、污染物产生指标',
    indicatorName: '单位产品 COD 产生量 (kg/kL)',
    level1Std: '≤2.0',
    level2Std: '≤3.0',
    level3Std: '≤4.0',
    valueBefore: '4.6',
    valueAfter:  '2.8',
    finalLevel:  '二级',
  },
  {
    id: 5,
    categoryName: '二、污染物产生指标',
    indicatorName: '单位产品 SO₂ 产生量 (kg/kL)',
    level1Std: '≤0.30',
    level2Std: '≤0.50',
    level3Std: '≤0.80',
    valueBefore: '0.92',
    valueAfter:  '0.45',
    finalLevel:  '二级',
  },
  {
    id: 6,
    categoryName: '二、污染物产生指标',
    indicatorName: '单位产品废水产生量 (m³/kL)',
    level1Std: '≤6.0',
    level2Std: '≤9.0',
    level3Std: '≤12.0',
    valueBefore: '11.8',
    valueAfter:  '5.6',
    finalLevel:  '一级',
  },

  // —— 三、产品特征指标 ——
  {
    id: 7,
    categoryName: '三、产品特征指标',
    indicatorName: '原辅材料利用率 (%)',
    level1Std: '≥98',
    level2Std: '≥95',
    level3Std: '≥92',
    valueBefore: '90.2',
    valueAfter:  '94.6',
    finalLevel:  '三级',
  },
  {
    id: 8,
    categoryName: '三、产品特征指标',
    indicatorName: '产品一次合格率 (%)',
    level1Std: '≥99.5',
    level2Std: '≥99.0',
    level3Std: '≥98.0',
    valueBefore: '97.6',
    valueAfter:  '99.2',
    finalLevel:  '二级',
  },
])

// ====== 搜索 ======
const searchFormRef = ref(null)
const queryParams = reactive({
  categoryName: '',
  indicatorName: '',
  finalLevel: '',
})

const filteredList = computed(() => {
  return mockList.value.filter((row) => {
    if (queryParams.categoryName && row.categoryName !== queryParams.categoryName) return false
    if (queryParams.indicatorName) {
      const kw = queryParams.indicatorName.trim()
      if (kw && !row.indicatorName.includes(kw)) return false
    }
    if (queryParams.finalLevel && row.finalLevel !== queryParams.finalLevel) return false
    return true
  })
})

const rawCount = computed(() => filteredList.value.length)

function levelCount(level) {
  return filteredList.value.filter((r) => r.finalLevel === level).length
}

function handleQuery() {
  // computed 已自动响应，仅作为占位事件
}

function resetQuery() {
  searchFormRef.value?.resetFields()
  queryParams.categoryName = ''
  queryParams.indicatorName = ''
  queryParams.finalLevel = ''
}

// ====== 扁平数组 → 按 categoryName 分组（插入分组标题行）======
const groupedList = computed(() => {
  const result = []
  const map = new Map()

  filteredList.value.forEach((item) => {
    if (!map.has(item.categoryName)) map.set(item.categoryName, [])
    map.get(item.categoryName).push(item)
  })

  map.forEach((items, categoryName) => {
    result.push({
      _isGroup: true,
      id: `__group__${categoryName}`,
      categoryName,
    })
    items.forEach((item, idx) => {
      result.push({ ...item, _indicatorIndex: idx + 1 })
    })
  })

  return result
})

// ====== 合并单元格：分组标题行跨满整行 ======
function spanMethod({ row, columnIndex }) {
  if (!row._isGroup) return
  if (columnIndex === 0) {
    return { rowspan: 1, colspan: TOTAL_COLUMNS }
  }
  return { rowspan: 0, colspan: 0 }
}

// ====== 行样式 ======
function rowClassName({ row }) {
  return row._isGroup ? 'group-row' : ''
}

// ====== 评级 → Tag 颜色 ======
function finalLevelTagType(value) {
  if (value === '一级' || value === '达标') return 'success'
  if (value === '二级' || value === '三级') return 'warning'
  if (value === '不达标') return 'danger'
  return 'info'
}
</script>

<style scoped lang="scss">
.audit-status-card {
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

.stat-bar {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  padding: 6px 0 12px;
  border-bottom: 1px dashed var(--el-border-color-lighter);
  margin-bottom: 12px;
}

.audit-table {
  border-radius: 6px;
  overflow: hidden;

  .indicator-name {
    color: var(--el-text-color-primary);
    font-weight: 500;
  }

  .value-text {
    font-family: 'Consolas', 'Monaco', monospace;
    font-weight: 600;
    color: var(--el-text-color-regular);

    &.after {
      color: var(--el-color-primary);
    }
  }

  /* 「审核前」列：淡灰底，提示这是改造前的旧值 */
  :deep(td.cell-before) {
    background-color: #f5f5f7;
  }

  /* 「审核后」列：淡蓝底，突出改造后的新值 */
  :deep(td.cell-after) {
    background-color: #ecf5ff;
  }

  /* 分组标题行：灰底 + 加粗主色文字 */
  :deep(tr.group-row) {
    > td {
      background: linear-gradient(
        90deg,
        var(--el-color-primary-light-9) 0%,
        #f0f2f5 100%
      ) !important;
      padding: 10px 0 !important;
      border-top: 1px solid var(--el-border-color-light);
      border-bottom: 1px solid var(--el-border-color-light);
    }

    .group-title {
      display: inline-block;
      width: 100%;
      padding-left: 14px;
      font-size: 14px;
      font-weight: 700;
      color: var(--el-color-primary);
      letter-spacing: 1px;
      text-align: left;
    }
  }
}
</style>
