<template>
  <div class="phase-page">
    <!-- 清洁生产水平 综合评价指数（移植自 PCB 行业评分计算器，5-1/5-2/5-3 公式） -->
    <CleanProductionScoreCalculator />

    <!-- 清洁生产评价指标填报台账（vxe-grid 多级表头 + 冻结列 + 行/列合并 + 智能联动） -->
    <CleanProductionAssessment :enterprise="enterprise" />

    <!-- 阶段导航 -->
    <el-card class="phase-actions-card" shadow="never" body-style="padding: 14px 18px;">
      <div class="phase-actions">
        <el-button :icon="ArrowLeft" @click="goPhase('survey')">上一步</el-button>
        <el-button type="primary" :icon="ArrowRight" @click="goPhase('solution')">
          下一步：方案研制
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import CleanProductionAssessment from './components/CleanProductionAssessment.vue'
import CleanProductionScoreCalculator from './components/CleanProductionScoreCalculator.vue'
import { provideAssessment } from './composables/useCleanProductionAssessment'

defineOptions({ name: 'LiquorPhaseAnalysis' })

const props = defineProps({ enterprise: { type: Object, required: true } })
const router = useRouter()

// 在父组件中 provide 共享状态：评估表与计算器读取同一份 tableData
provideAssessment()

function goPhase(key) {
  router.push(`/liquor/enterprise/${props.enterprise.enterpriseId}/${key}`)
}
</script>

<style scoped lang="scss">
.phase-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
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
</style>
