<template>
  <div class="phase-steps">
    <div
      v-for="(phase, idx) in phases"
      :key="phase.key"
      class="phase-step"
      :class="{
        'is-active': phase.key === active,
        'is-done': statusOf(phase.key) === 'done',
        'is-progress': statusOf(phase.key) === 'in-progress',
        'is-locked': statusOf(phase.key) === 'locked',
      }"
      @click="onClick(phase)"
    >
      <div class="step-index">
        <el-icon v-if="statusOf(phase.key) === 'done'" class="check"><Select /></el-icon>
        <span v-else>{{ idx + 1 }}</span>
      </div>
      <div class="step-meta">
        <div class="step-title">{{ phase.title }}</div>
        <div class="step-desc">{{ phase.desc }}</div>
      </div>
      <div v-if="idx < phases.length - 1" class="step-connector" />
    </div>
  </div>
</template>

<script setup>
import { Select } from '@element-plus/icons-vue'

const props = defineProps({
  phases: { type: Array, required: true },
  active: { type: String, required: true },
  /** { info: 'done', organization: 'in-progress', ... } */
  statusMap: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['change'])

function statusOf(key) {
  return props.statusMap?.[key] || 'pending'
}

function onClick(phase) {
  if (statusOf(phase.key) === 'locked') return
  emit('change', phase.key)
}
</script>

<style scoped lang="scss">
.phase-steps {
  display: flex;
  align-items: stretch;
  background: #fff;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 14px 8px;
  overflow-x: auto;
  gap: 0;
}

.phase-step {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 18px;
  cursor: pointer;
  border-radius: 8px;
  transition: all 0.2s ease;
  flex: 1;
  min-width: 160px;

  &:hover:not(.is-locked) {
    background: var(--el-color-primary-light-9);
  }

  &.is-active {
    background: var(--el-color-primary-light-9);

    .step-index {
      background: var(--el-color-primary);
      color: #fff;
      box-shadow: 0 0 0 4px var(--el-color-primary-light-7);
    }
    .step-title {
      color: var(--el-color-primary);
      font-weight: 600;
    }
  }

  &.is-done .step-index {
    background: var(--el-color-success);
    color: #fff;
  }

  &.is-progress:not(.is-active) .step-index {
    background: var(--el-color-warning-light-7);
    color: var(--el-color-warning);
    border-color: var(--el-color-warning);
  }

  &.is-locked {
    cursor: not-allowed;
    opacity: 0.5;
  }
}

.step-index {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--el-fill-color);
  color: var(--el-text-color-regular);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
  flex-shrink: 0;
  transition: all 0.2s ease;

  .check {
    font-size: 18px;
  }
}

.step-meta {
  flex: 1;
  min-width: 0;

  .step-title {
    font-size: 14px;
    color: var(--el-text-color-primary);
    margin-bottom: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .step-desc {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.step-connector {
  position: absolute;
  right: -8px;
  top: 50%;
  width: 16px;
  height: 2px;
  background: var(--el-border-color);
  transform: translateY(-50%);
  z-index: 0;
}

.phase-step.is-active + .phase-step .step-connector,
.phase-step.is-done + .phase-step .step-connector {
  background: var(--el-color-primary);
}
</style>
