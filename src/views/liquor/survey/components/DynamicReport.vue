<template>
  <div class="dynamic-report">
    <!-- ============ 顶部全局年份控制 ============ -->
    <el-card class="control-card" shadow="never">
      <div class="control-bar">
        <div class="control-left">
          <span class="ctrl-label">
            <el-icon><Calendar /></el-icon>
            填报基准年份
          </span>
          <el-date-picker
            v-model="baseYear"
            type="year"
            placeholder="选择基准年份"
            format="YYYY 年"
            value-format="YYYY"
            :clearable="false"
            style="width: 180px"
          />
          <el-tag type="primary" effect="plain" round class="year-tag">
            自动展开 {{ yearList[0] }} / {{ yearList[1] }} / {{ yearList[2] }}（前年 / 去年 / 当年）
          </el-tag>
        </div>
        <div class="control-right">
          <el-tooltip
            content="基准年改变后，两个表格的表头年份会自动同步刷新"
            placement="top"
          >
            <el-icon class="hint-icon"><InfoFilled /></el-icon>
          </el-tooltip>
        </div>
      </div>
    </el-card>

    <!-- ============ 表格 1：产品产能表 ============ -->
    <el-card class="grid-card" shadow="never">
      <template #header>
        <span class="card-title">
          <el-icon><Goods /></el-icon>
          产品产能表
          <el-tag size="small" effect="plain" type="info" round>
            共 {{ productData.length }} 条
          </el-tag>
        </span>
      </template>

      <vxe-grid
        ref="productGridRef"
        :columns="productColumns"
        :data="productData"
        :edit-config="editConfig"
        :toolbar-config="toolbarConfig"
        :row-config="{ isHover: true, height: 50 }"
        :column-config="{ resizable: true }"
        border
        round
        stripe
        show-overflow
        auto-resize
        :min-height="240"
        @toolbar-button-click="onProductToolbarClick"
      >
        <template #productAction="{ rowIndex }">
          <el-button
            type="danger"
            link
            size="small"
            :icon="Delete"
            @click="removeProductRow(rowIndex)"
          >
            删除
          </el-button>
        </template>
      </vxe-grid>
    </el-card>

    <!-- ============ 表格 2：原辅材料表（多级表头）============ -->
    <el-card class="grid-card" shadow="never">
      <template #header>
        <span class="card-title">
          <el-icon><Box /></el-icon>
          原辅材料表
          <el-tag size="small" effect="plain" type="info" round>
            共 {{ materialData.length }} 条
          </el-tag>
        </span>
      </template>

      <vxe-grid
        ref="materialGridRef"
        :columns="materialColumns"
        :data="materialData"
        :edit-config="editConfig"
        :toolbar-config="toolbarConfig"
        :row-config="{ isHover: true, height: 50 }"
        :column-config="{ resizable: true }"
        border
        round
        stripe
        show-overflow
        auto-resize
        :min-height="240"
        @toolbar-button-click="onMaterialToolbarClick"
      >
        <template #materialAction="{ rowIndex }">
          <el-button
            type="danger"
            link
            size="small"
            :icon="Delete"
            @click="removeMaterialRow(rowIndex)"
          >
            删除
          </el-button>
        </template>
      </vxe-grid>
    </el-card>

    <!-- ============ 全局保存提交 ============ -->
    <el-card class="phase-actions-card" shadow="never" body-style="padding: 14px 18px;">
      <div class="phase-actions">
        <el-button :icon="RefreshLeft" @click="resetMock">还原 Mock 数据</el-button>
        <el-button type="success" :icon="Check" @click="handleSaveSubmit">
          保存提交
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Calendar, InfoFilled, Goods, Box,
  Delete, Check, RefreshLeft,
} from '@element-plus/icons-vue'

defineOptions({ name: 'DynamicReport' })

defineProps({
  enterprise: { type: Object, default: () => ({}) },
})

// ====== 字典 ======
const PRODUCT_NAME_OPTIONS = [
  { value: 'design',     label: '基酒（设计产能）' },
  { value: 'actual',     label: '基酒（实际产能）' },
  { value: 'production', label: '基酒（实际生产）' },
]
const MATERIAL_NAME_OPTIONS = [
  { value: 'sorghum', label: '高粱' },
  { value: 'wheat',   label: '小麦' },
  { value: 'husk',    label: '谷壳' },
]

// ====== 顶部年份选择（默认 2020）======
const baseYear = ref('2020')

// 三个动态年份（前年 / 去年 / 当年）
const yearList = computed(() => {
  const y = parseInt(baseYear.value, 10) || 2020
  return [y - 2, y - 1, y]
})

// ====== 通用编辑配置（Excel 式丝滑编辑）======
const editConfig = {
  trigger: 'click',
  mode: 'cell',
  showIcon: false,
  icon: 'vxe-icon-edit',
}

// 通用工具栏（每张表都内置「新增一行」）
const toolbarConfig = {
  buttons: [
    { code: 'add', name: '新增一行', status: 'primary', icon: 'vxe-icon-add' },
  ],
  refresh: false,
  zoom: false,
  custom: false,
}

// 通用数字编辑渲染
const numberRender = (extra = {}) => ({
  name: 'VxeNumberInput',
  props: { min: 0, digits: 2, controls: false, placeholder: '请输入', ...extra },
})
const numberFormatter = ({ cellValue }) => {
  if (cellValue === null || cellValue === undefined || cellValue === '') return '-'
  const n = Number(cellValue)
  if (!Number.isFinite(n)) return '-'
  return n.toLocaleString('zh-CN', { maximumFractionDigits: 4 })
}

// ====== 表格 1：产品产能表（columns 配置驱动）======
const productData = ref([])
const productGridRef = ref(null)

const productColumns = computed(() => {
  const [y1, y2, y3] = yearList.value
  return [
    { type: 'seq', title: '序号', width: 64, align: 'center' },
    {
      field: 'name',
      title: '名称',
      minWidth: 180,
      align: 'left',
      titleHelp: { message: '可选项：基酒（设计产能）、基酒（实际产能）' },
      editRender: {
        name: 'VxeSelect',
        options: PRODUCT_NAME_OPTIONS,
        props: { placeholder: '请选择产能类型', transfer: true },
      },
      formatter: ({ cellValue }) =>
        PRODUCT_NAME_OPTIONS.find((o) => o.value === cellValue)?.label ?? cellValue ?? '-',
    },
    {
      field: 'unit',
      title: '单位',
      width: 90,
      align: 'center',
      titleHelp: { message: '产能单位（默认 t），不可编辑' },
    },
    {
      field: 'y1Capacity',
      title: `${y1}年产能`,
      width: 140,
      align: 'right',
      titleHelp: { message: `${y1} 年度产能填报（单位：t）` },
      editRender: numberRender(),
      formatter: numberFormatter,
    },
    {
      field: 'y2Capacity',
      title: `${y2}年产能`,
      width: 140,
      align: 'right',
      titleHelp: { message: `${y2} 年度产能填报（单位：t）` },
      editRender: numberRender(),
      formatter: numberFormatter,
    },
    {
      field: 'y3Capacity',
      title: `${y3}年产能`,
      width: 140,
      align: 'right',
      titleHelp: { message: `${y3} 年度产能填报（单位：t）` },
      editRender: numberRender(),
      formatter: numberFormatter,
    },
    {
      field: 'degree',
      title: '折算度数',
      width: 110,
      align: 'right',
      titleHelp: { message: '将基酒折算为商品酒度数（如 53°）' },
      editRender: numberRender({ min: 0, max: 100, digits: 1 }),
      formatter: ({ cellValue }) =>
        cellValue === '' || cellValue === null || cellValue === undefined ? '-' : `${cellValue} °`,
    },
    {
      field: 'y1Volume',
      title: `${y1}年产品体积(KL)`,
      width: 170,
      align: 'right',
      titleHelp: { message: `${y1} 年折算度数下的产品体积（KL）` },
      editRender: numberRender(),
      formatter: numberFormatter,
    },
    {
      field: 'y2Volume',
      title: `${y2}年产品体积(KL)`,
      width: 170,
      align: 'right',
      titleHelp: { message: `${y2} 年折算度数下的产品体积（KL）` },
      editRender: numberRender(),
      formatter: numberFormatter,
    },
    {
      field: 'y3Volume',
      title: `${y3}年产品体积(KL)`,
      width: 170,
      align: 'right',
      titleHelp: { message: `${y3} 年折算度数下的产品体积（KL）` },
      editRender: numberRender(),
      formatter: numberFormatter,
    },
    {
      field: 'action',
      title: '操作',
      width: 90,
      align: 'center',
      fixed: 'right',
      slots: { default: 'productAction' },
    },
  ]
})

// ====== 表格 2：原辅材料表（多级表头 columns 配置驱动）======
const materialData = ref([])
const materialGridRef = ref(null)

const materialColumns = computed(() => {
  const [y1, y2, y3] = yearList.value
  const yearGroup = (year) => ({
    title: `${year}年`,
    align: 'center',
    headerAlign: 'center',
    titleHelp: { message: `${year} 年原辅材料消耗量与单位产品消耗量` },
    children: [
      {
        field: `y${year}Consume`,
        title: '消耗量(t)',
        width: 140,
        align: 'right',
        editRender: numberRender(),
        formatter: numberFormatter,
      },
      {
        field: `y${year}UnitConsume`,
        title: '单位产品消耗量(t/kL)',
        width: 180,
        align: 'right',
        titleHelp: { message: '单位产品消耗量 = 当年消耗量 ÷ 当年产品体积' },
        editRender: numberRender({ digits: 4 }),
        formatter: numberFormatter,
      },
    ],
  })

  return [
    { type: 'seq', title: '序号', width: 64, align: 'center' },
    {
      field: 'name',
      title: '名称',
      minWidth: 140,
      align: 'left',
      titleHelp: { message: '可选项：高粱、小麦、谷壳' },
      editRender: {
        name: 'VxeSelect',
        options: MATERIAL_NAME_OPTIONS,
        props: { placeholder: '请选择原辅材料', transfer: true },
      },
      formatter: ({ cellValue }) =>
        MATERIAL_NAME_OPTIONS.find((o) => o.value === cellValue)?.label ?? cellValue ?? '-',
    },
    {
      field: 'unit',
      title: '单位',
      width: 90,
      align: 'center',
      titleHelp: { message: '默认单位为 t（吨）' },
    },
    yearGroup(y1),
    yearGroup(y2),
    yearGroup(y3),
    {
      field: 'action',
      title: '操作',
      width: 90,
      align: 'center',
      fixed: 'right',
      slots: { default: 'materialAction' },
    },
  ]
})

// ====== Mock 数据 ======
function buildMockProduct() {
  return [
    {
      name: 'design', unit: 't',
      y1Capacity: 5000, y2Capacity: 5200, y3Capacity: 5500,
      degree: 53,
      y1Volume:  4717, y2Volume:  4906, y3Volume:  5189,
    },
    {
      name: 'actual', unit: 't',
      y1Capacity: 4720, y2Capacity: 4980, y3Capacity: 5210,
      degree: 53,
      y1Volume:  4453, y2Volume:  4698, y3Volume:  4915,
    },
    {
      name: 'production', unit: 't',
      y1Capacity: 4500, y2Capacity: 4760, y3Capacity: 4980,
      degree: 53,
      y1Volume:  4245, y2Volume:  4491, y3Volume:  4698,
    },
  ]
}

// 注意：原辅材料数据按"年"维度命名字段，必须与 materialColumns 中 yearGroup() 的 field 同步
// 因此用动态年份生成 mock，保证基准年改变时数据能正确显示
function buildMockMaterial() {
  const [y1, y2, y3] = yearList.value
  return [
    {
      name: 'sorghum', unit: 't',
      [`y${y1}Consume`]: 12500, [`y${y1}UnitConsume`]: 2.65,
      [`y${y2}Consume`]: 13200, [`y${y2}UnitConsume`]: 2.69,
      [`y${y3}Consume`]: 13800, [`y${y3}UnitConsume`]: 2.66,
    },
    {
      name: 'wheat', unit: 't',
      [`y${y1}Consume`]:  5000, [`y${y1}UnitConsume`]: 1.06,
      [`y${y2}Consume`]:  5300, [`y${y2}UnitConsume`]: 1.08,
      [`y${y3}Consume`]:  5500, [`y${y3}UnitConsume`]: 1.06,
    },
    {
      name: 'husk', unit: 't',
      [`y${y1}Consume`]: 1500, [`y${y1}UnitConsume`]: 0.32,
      [`y${y2}Consume`]: 1600, [`y${y2}UnitConsume`]: 0.33,
      [`y${y3}Consume`]: 1680, [`y${y3}UnitConsume`]: 0.32,
    },
  ]
}

// 初始化 Mock
productData.value  = buildMockProduct()
materialData.value = buildMockMaterial()

function resetMock() {
  productData.value  = buildMockProduct()
  materialData.value = buildMockMaterial()
  ElMessage.info('已还原为 Mock 初始数据')
}

// ====== 工具栏：新增一行 ======
function onProductToolbarClick({ code }) {
  if (code === 'add') {
    productData.value.push({
      name: 'design', unit: 't',
      y1Capacity: 0, y2Capacity: 0, y3Capacity: 0,
      degree: 53,
      y1Volume: 0, y2Volume: 0, y3Volume: 0,
    })
  }
}

function onMaterialToolbarClick({ code }) {
  if (code === 'add') {
    const [y1, y2, y3] = yearList.value
    materialData.value.push({
      name: 'sorghum', unit: 't',
      [`y${y1}Consume`]: 0, [`y${y1}UnitConsume`]: 0,
      [`y${y2}Consume`]: 0, [`y${y2}UnitConsume`]: 0,
      [`y${y3}Consume`]: 0, [`y${y3}UnitConsume`]: 0,
    })
  }
}

// ====== 行删除 ======
function removeProductRow(idx) {
  productData.value.splice(idx, 1)
}
function removeMaterialRow(idx) {
  materialData.value.splice(idx, 1)
}

// ====== 全局保存提交 ======
function handleSaveSubmit() {
  const productFull  = productGridRef.value?.getTableData?.()?.fullData ?? []
  const materialFull = materialGridRef.value?.getTableData?.()?.fullData ?? []

  console.group('[近三年生产与原辅材料动态填报] 保存提交')
  console.log('基准年份：', baseYear.value, ' → 三年：', yearList.value)
  console.log('表格 1 — 产品产能表（fullData）：', productFull)
  console.log('表格 2 — 原辅材料表（fullData）：', materialFull)
  console.groupEnd()

  ElMessage.success(
    `已收集数据：产品产能 ${productFull.length} 条 / 原辅材料 ${materialFull.length} 条，详情见控制台`
  )
}
</script>

<style scoped lang="scss">
.dynamic-report {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* ====== 顶部年份控制 ====== */
.control-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);

  :deep(.el-card__body) { padding: 14px 18px; }
}
.control-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.control-left {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;

  .ctrl-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }
  .year-tag {
    font-family: 'Consolas', 'Monaco', monospace;
    letter-spacing: 0.4px;
  }
}
.hint-icon {
  font-size: 18px;
  color: var(--el-color-info);
  cursor: help;
}

/* ====== 表格卡片 ====== */
.grid-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);

  :deep(.el-card__header) { padding: 14px 18px; }
  :deep(.el-card__body)   { padding: 12px 14px 16px; }
}
.card-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

/* ====== vxe-grid 视觉调优 ====== */
.dynamic-report :deep(.vxe-table) {
  --vxe-ui-table-header-background-color: #f5f7fa;
  --vxe-ui-table-row-hover-background-color: #f0f7ff;
  --vxe-ui-table-cell-padding-left: 8px;
  --vxe-ui-table-cell-padding-right: 8px;

  .vxe-cell--title-help-icon {
    color: var(--el-color-primary);
    margin-left: 4px;
  }
}

/* ====== 底部操作 ====== */
.phase-actions-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);
}
.phase-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
