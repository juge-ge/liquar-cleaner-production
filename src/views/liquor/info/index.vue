<template>
  <div class="phase-page">
    <el-card class="phase-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="title"><el-icon><Document /></el-icon> 企业信息</span>
          <span class="hint">本阶段为审核基础数据，确认无误后进入「组织与宣贯」</span>
        </div>
      </template>

      <el-descriptions :column="2" border size="default" class="info-desc">
        <el-descriptions-item label="企业名称" :span="2">
          <span class="highlight">{{ enterprise.name }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="统一社会信用代码">
          <span class="code">{{ enterprise.creditCode || '-' }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="法人代表">{{ enterprise.legalPerson || '-' }}</el-descriptions-item>
        <el-descriptions-item label="所属地市">{{ enterprise.city || '-' }}</el-descriptions-item>
        <el-descriptions-item label="所属县">{{ enterprise.county || '-' }}</el-descriptions-item>
        <el-descriptions-item label="企业性质">
          <el-tag :type="natureTagType(enterprise.nature)" effect="light" size="small">
            {{ natureLabel(enterprise.nature) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="所属行业">
          <el-tag effect="plain" size="small">{{ industryLabel(enterprise.industry) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="主要产品" :span="2">{{ enterprise.mainProduct || '-' }}</el-descriptions-item>
        <el-descriptions-item label="通讯地址" :span="2">{{ enterprise.address || '-' }}</el-descriptions-item>
      </el-descriptions>

      <div class="phase-actions">
        <el-button type="primary" :icon="Edit" @click="goEdit">在企业列表中编辑</el-button>
        <el-button type="success" :icon="Right" @click="goNext">下一阶段：组织与宣贯</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { Document, Edit, Right } from '@element-plus/icons-vue'
import { natureLabel, natureTagType, industryLabel } from '@/store/modules/liquorEnterprise'

defineOptions({ name: 'LiquorPhaseInfo' })

const props = defineProps({
  enterprise: { type: Object, required: true },
})

const router = useRouter()

function goEdit() {
  router.push('/liquor/enterprises')
}

function goNext() {
  router.push(`/liquor/enterprise/${props.enterprise.id}/organization`)
}
</script>

<style scoped lang="scss">
.phase-page { display: flex; flex-direction: column; gap: 16px; }

.phase-card {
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

.info-desc {
  :deep(.el-descriptions__cell) { padding: 12px 14px; }
  .highlight { color: var(--el-color-primary); font-weight: 600; }
  .code { font-family: 'Consolas', 'Monaco', monospace; }
}

.phase-actions {
  margin-top: 18px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
