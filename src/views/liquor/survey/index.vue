<template>
  <div class="phase-page">
    <!-- 近三年生产与原辅材料动态填报（配置驱动 + 动态年份表头） -->
    <DynamicReport :enterprise="enterprise" />

    <!-- 能源与水资源消耗统计（行合并 + 条件禁用单元格） -->
    <EnergyConsumption :enterprise="enterprise" />

    <!-- 全厂主要设备一览表（vxe-grid 内联编辑 + 车间行分组） -->
    <MainEquipmentList :enterprise="enterprise" />

    <!-- 废水设施出口监测台账（el-tabs 多设施 + vxe-grid 内联编辑） -->
    <WastewaterMonitoring :enterprise="enterprise" />

    <!-- 噪声监测台账（多级表头 + 厂区行分组 + 智能达标判定 + 表尾参考值） -->
    <NoiseMonitoring :enterprise="enterprise" />

    <!-- 阶段导航 -->
    <el-card class="phase-actions-card" shadow="never" body-style="padding: 14px 18px;">
      <div class="phase-actions">
        <el-button :icon="ArrowLeft" @click="goPhase('organization')">上一步</el-button>
        <el-button type="primary" :icon="ArrowRight" @click="goPhase('analysis')">
          下一步：问题分析
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import DynamicReport from './components/DynamicReport.vue'
import EnergyConsumption from './components/EnergyConsumption.vue'
import MainEquipmentList from './components/MainEquipmentList.vue'
import WastewaterMonitoring from './components/WastewaterMonitoring.vue'
import NoiseMonitoring from './components/NoiseMonitoring.vue'

defineOptions({ name: 'LiquorPhaseSurvey' })

const props = defineProps({ enterprise: { type: Object, required: true } })
const router = useRouter()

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
