<template>
  <el-card class="resource-section" shadow="never">
    <template #header>
      <div class="section-header">
        <span class="title">
          <span class="bar" />
          <el-icon class="ico"><component :is="icon" /></el-icon>
          {{ title }}
          <el-tag type="info" effect="plain" size="small" round>
            {{ data.length }} 条
          </el-tag>
        </span>
        <div class="header-actions">
          <el-button type="primary" :icon="Plus" @click="emit('add-row')">
            添加行
          </el-button>
        </div>
      </div>
    </template>

    <vxe-grid
      class="section-grid"
      :columns="columns"
      :data="data"
      :edit-config="editConfig"
      :row-config="rowConfig"
      :column-config="columnConfig"
      :show-footer="true"
      :footer-method="footerMethod"
      :footer-cell-class-name="footerCellClassName"
      border
      round
      stripe
      show-overflow
      auto-resize
      :min-height="180"
    >
      <template #actionCell="{ rowIndex }">
        <el-button
          type="danger"
          link
          size="small"
          :icon="Delete"
          @click="emit('remove-row', rowIndex)"
        >
          删除
        </el-button>
      </template>
    </vxe-grid>

    <div class="section-actions">
      <el-button :icon="RefreshLeft" size="small" @click="emit('reset')">
        还原 Mock
      </el-button>
      <el-button type="primary" :icon="Check" @click="emit('submit')">
        提交
      </el-button>
    </div>
  </el-card>
</template>

<script setup>
import { Plus, Delete, Check, RefreshLeft } from '@element-plus/icons-vue'

defineOptions({ name: 'ResourceSection' })

defineProps({
  title: { type: String, required: true },
  icon: { type: [Object, Function], required: true },
  // 仅用于内部区分，不再驱动彩色样式
  theme: { type: String, default: '' },
  data: { type: Array, required: true },
  columns: { type: Array, required: true },
  footerMethod: { type: Function, required: true },
})

const emit = defineEmits(['add-row', 'remove-row', 'submit', 'reset'])

// vxe-grid 通用配置
const editConfig = { trigger: 'click', mode: 'cell', showIcon: false }
const rowConfig = { isHover: true, height: 50, keyField: 'id' }
const columnConfig = { resizable: true }

// 给所有 footer 单元格统一加 class，CSS 通过 :last-child 可加深"总用量"行底色
function footerCellClassName() {
  return 'is-summary-cell'
}
</script>

<style scoped lang="scss">
.resource-section {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);

  /* 移除主题色顶部横线，保持卡片风格统一 */
  & + & { margin-top: 16px; }

  :deep(.el-card__header) { padding: 12px 14px; }
  :deep(.el-card__body)   { padding: 10px 12px 12px; }
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;

  .title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 600;
    color: var(--el-text-color-primary);

    .bar {
      display: inline-block;
      width: 4px;
      height: 16px;
      border-radius: 2px;
      /* 改为统一的中性色 */
      background: var(--el-color-info-light-3);
    }
    .ico {
      font-size: 16px;
      color: var(--el-text-color-secondary);
    }
  }
}

.header-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.section-grid :deep(.vxe-table) {
  --vxe-ui-table-header-background-color: #f5f7fa;
  --vxe-ui-table-row-hover-background-color: #f0f7ff;
  --vxe-ui-table-cell-padding-left: 8px;
  --vxe-ui-table-cell-padding-right: 8px;

  /* 表尾汇总：统一黑色加粗，无彩色 */
  .vxe-table--footer-wrapper td.is-summary-cell {
    background: var(--el-fill-color-light);
    color: #000;
    font-weight: 600;
  }

  /* 总用量行（最后一行）：底色稍深 + 字体更重，依旧使用黑色 */
  .vxe-table--footer-wrapper tr:last-child td.is-summary-cell {
    background: var(--el-fill-color);
    color: #000;
    font-weight: 700;
  }
}

.section-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--el-border-color-lighter);
}
</style>
