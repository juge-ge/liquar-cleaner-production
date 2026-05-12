<template>
  <div v-if="enterprise" class="enterprise-header" :class="{ 'is-main': enterprise.isMain }">
    <div class="header-left">
      <div class="avatar">
        <el-icon :size="28"><OfficeBuilding /></el-icon>
      </div>
      <div class="meta">
        <div class="name-row">
          <span class="name">{{ enterprise.enterpriseName }}</span>
          <el-tag v-if="enterprise.isMain" type="warning" effect="light" size="small" round>主企业</el-tag>
          <el-tag :type="natureTagType(enterprise.enterpriseNature)" effect="light" size="small">
            {{ natureLabel(enterprise.enterpriseNature) }}
          </el-tag>
          <el-tag effect="plain" size="small">{{ industryLabel(enterprise.industry) }}</el-tag>
        </div>
        <div class="info-row">
          <span class="info-item">
            <el-icon><Tickets /></el-icon>
            <span class="label">信用代码</span>
            <span class="value code">{{ enterprise.creditCode || '-' }}</span>
          </span>
          <span class="info-item">
            <el-icon><User /></el-icon>
            <span class="label">法人</span>
            <span class="value">{{ enterprise.legalPerson || '-' }}</span>
          </span>
          <span class="info-item">
            <el-icon><Location /></el-icon>
            <span class="label">所在地</span>
            <span class="value">{{ (enterprise.city || '') + (enterprise.county || '') || '-' }}</span>
          </span>
        </div>
      </div>
    </div>

    <div class="header-right">
      <el-button :icon="Refresh" plain @click="$emit('refresh')">刷新</el-button>
      <el-button type="primary" :icon="Back" @click="$emit('back')">返回列表</el-button>
    </div>
  </div>
</template>

<script setup>
import {
  OfficeBuilding, User, Location, Tickets, Refresh, Back,
} from '@element-plus/icons-vue'
import { natureLabel, natureTagType, industryLabel } from '@/store/modules/liquorEnterprise'

defineProps({
  enterprise: { type: Object, default: null },
})
defineEmits(['refresh', 'back'])
</script>

<style scoped lang="scss">
.enterprise-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(135deg, #ffffff 0%, #f4f9ff 100%);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 16px 20px;
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 4px;
    background: linear-gradient(180deg, var(--el-color-primary) 0%, #2b7a3d 100%);
  }

  &.is-main::before {
    background: linear-gradient(180deg, #d4a017 0%, #c8181f 100%);
  }
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
  flex: 1;
  min-width: 0;
}

.avatar {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.meta {
  flex: 1;
  min-width: 0;
}

.name-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;

  .name {
    font-size: 18px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    margin-right: 4px;
  }
}

.info-row {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;

  .info-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--el-text-color-regular);
    font-size: 13px;

    .label {
      color: var(--el-text-color-secondary);
    }
    .value {
      color: var(--el-text-color-primary);
      font-weight: 500;
    }
    .code {
      font-family: 'Consolas', 'Monaco', monospace;
      letter-spacing: 0.5px;
    }
  }
}

.header-right {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}
</style>
