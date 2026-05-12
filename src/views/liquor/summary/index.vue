<template>
  <div class="phase-page">
    <el-card class="phase-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="title"><el-icon><Trophy /></el-icon> 成果总结</span>
          <span class="hint">汇总自评报告、审核报告、成果验收</span>
        </div>
      </template>

      <div class="placeholder">
        <el-empty description="本阶段功能开发中">
          <template #image>
            <el-icon :size="64" color="var(--el-color-success)"><Trophy /></el-icon>
          </template>
          <div class="placeholder-tip">
            <p>当前企业：<b>{{ enterprise.enterpriseName }}</b></p>
            <p>预计实现内容：自评报告生成、审核报告归档、成果验收单</p>
          </div>
        </el-empty>
      </div>

      <div class="phase-actions">
        <el-button :icon="ArrowLeft" @click="goPhase('solution')">上一步</el-button>
        <el-button type="success" :icon="Check" @click="onComplete">完成审核</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Trophy, ArrowLeft, Check } from '@element-plus/icons-vue'

defineOptions({ name: 'LiquorPhaseSummary' })

const props = defineProps({ enterprise: { type: Object, required: true } })
const router = useRouter()
function goPhase(key) { router.push(`/liquor/enterprise/${props.enterprise.enterpriseId}/${key}`) }
function onComplete() {
  ElMessage.success(`「${props.enterprise.enterpriseName}」清洁生产审核流程已完成（演示）`)
}
</script>

<style scoped lang="scss">
.phase-page { display: flex; flex-direction: column; gap: 16px; }
.phase-card { border-radius: 10px; border: 1px solid var(--el-border-color-lighter); :deep(.el-card__header) { padding: 14px 18px; } }
.card-header {
  display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
  .title { display: inline-flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 600; }
  .hint { color: var(--el-text-color-secondary); font-size: 12px; }
}
.placeholder { padding: 30px 0; }
.placeholder-tip { margin-top: 8px; text-align: center; color: var(--el-text-color-regular); p { margin: 4px 0; } }
.phase-actions { margin-top: 18px; display: flex; justify-content: flex-end; gap: 10px; }
</style>
