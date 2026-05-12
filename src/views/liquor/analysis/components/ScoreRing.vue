<template>
  <div class="ring-wrap" :class="passed ? 'is-pass' : 'is-warn'">
    <el-progress
      type="dashboard"
      :percentage="percent"
      :color="ringColor"
      :stroke-width="10"
      :width="138"
    >
      <template #default>
        <div class="ring-content">
          <div class="ring-num">{{ value.toFixed(1) }}</div>
          <div class="ring-tip">满分 100</div>
        </div>
      </template>
    </el-progress>

    <div class="ring-meta">
      <div class="ring-label">
        {{ label }}
        <el-tag
          :type="passed ? 'success' : 'warning'"
          size="small"
          effect="plain"
          round
        >
          {{ levelText }}
        </el-tag>
      </div>
      <div class="ring-desc">{{ desc }}</div>
      <div class="ring-bar">
        <span class="bar-label">阈值线 {{ threshold }}</span>
        <div class="bar-wrap">
          <div class="bar-track" />
          <div
            class="bar-fill"
            :style="{
              width: `${Math.min(value, 100)}%`,
              background: ringColor,
            }"
          />
          <div
            class="bar-mark"
            :style="{ left: `${threshold}%` }"
            :title="`阈值 ${threshold}`"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({ name: 'ScoreRing' })

const props = defineProps({
  label: { type: String, required: true },
  value: { type: Number, required: true },
  threshold: { type: Number, default: 85 },
  desc: { type: String, default: '' },
  levelText: { type: String, default: '' },
  ringColor: { type: String, default: '#409eff' },
})

const percent = computed(() => Math.min(Math.max(props.value, 0), 100))
const passed = computed(() => {
  if (props.threshold === 100) return props.value === 100
  return props.value >= props.threshold
})
</script>

<style scoped lang="scss">
.ring-wrap {
  display: flex;
  align-items: center;
  gap: 14px;
  height: 100%;
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--el-fill-color-lighter);
  border: 1px solid var(--el-border-color-lighter);
  transition: all 0.2s;

  &.is-pass {
    background: linear-gradient(
      135deg,
      rgba(103, 194, 58, 0.08) 0%,
      var(--el-fill-color-lighter) 100%
    );
    border-color: rgba(103, 194, 58, 0.3);
  }
  &.is-warn {
    background: linear-gradient(
      135deg,
      rgba(230, 162, 60, 0.06) 0%,
      var(--el-fill-color-lighter) 100%
    );
    border-color: rgba(230, 162, 60, 0.25);
  }
}

.ring-content {
  text-align: center;
  .ring-num {
    font-size: 28px;
    font-weight: 700;
    line-height: 1;
    font-family: 'Consolas', 'Monaco', monospace;
    color: var(--el-text-color-primary);
  }
  .ring-tip {
    font-size: 11px;
    color: var(--el-text-color-secondary);
    margin-top: 4px;
  }
}

.ring-meta {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.ring-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.ring-desc {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.5;
}

.ring-bar {
  margin-top: 4px;

  .bar-label {
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }

  .bar-wrap {
    position: relative;
    height: 6px;
    margin-top: 4px;
  }

  .bar-track {
    position: absolute;
    inset: 0;
    background: var(--el-border-color-lighter);
    border-radius: 3px;
  }

  .bar-fill {
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    border-radius: 3px;
    transition: width 0.3s;
  }

  .bar-mark {
    position: absolute;
    top: -3px;
    width: 2px;
    height: 12px;
    background: var(--el-color-danger);
    transform: translateX(-1px);
    border-radius: 1px;
  }
}
</style>
