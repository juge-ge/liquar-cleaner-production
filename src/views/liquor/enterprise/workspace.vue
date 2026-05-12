<template>
  <div class="liquor-workspace">
    <!-- 1. 面包屑 -->
    <el-breadcrumb class="ws-breadcrumb" separator="/">
      <el-breadcrumb-item :to="{ path: '/index' }">首页</el-breadcrumb-item>
      <el-breadcrumb-item :to="{ path: '/liquor/enterprises' }">白酒行业审核</el-breadcrumb-item>
      <el-breadcrumb-item :to="{ path: '/liquor/enterprises' }">企业管理</el-breadcrumb-item>
      <el-breadcrumb-item v-if="current">{{ current.enterpriseName }}</el-breadcrumb-item>
      <el-breadcrumb-item>{{ activePhase?.title || '工作台' }}</el-breadcrumb-item>
    </el-breadcrumb>

    <!-- 2. 企业头卡 -->
    <EnterpriseHeader
      :enterprise="current"
      @back="goBackList"
      @refresh="refreshCurrent"
    />

    <!-- 3. 阶段步骤栏 -->
    <PhaseSteps
      :phases="PHASES"
      :active="activePhaseKey"
      :status-map="current?.phaseStatus || {}"
      @change="onPhaseChange"
    />

    <!-- 4. 阶段内容区 -->
    <div class="ws-content">
      <el-card v-if="!current" class="empty-card" shadow="never">
        <el-empty description="未找到企业，请返回列表重新选择">
          <el-button type="primary" @click="goBackList">返回企业列表</el-button>
        </el-empty>
      </el-card>

      <router-view v-else v-slot="{ Component }">
        <transition name="phase-fade" mode="out-in">
          <keep-alive>
            <component
              :is="Component"
              :key="activePhaseKey + '-' + current.enterpriseId"
              :enterprise="current"
            />
          </keep-alive>
        </transition>
      </router-view>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EnterpriseHeader from '@/views/liquor/components/EnterpriseHeader.vue'
import PhaseSteps from '@/views/liquor/components/PhaseSteps.vue'
import useLiquorEnterpriseStore, { PHASES } from '@/store/modules/liquorEnterprise'

defineOptions({ name: 'LiquorEnterpriseWorkspace' })

const route = useRoute()
const router = useRouter()
const store = useLiquorEnterpriseStore()

const current = computed(() => store.current)
const activePhaseKey = computed(() => {
  const last = route.path.split('/').pop()
  return PHASES.find((p) => p.key === last)?.key || 'info'
})
const activePhase = computed(() => PHASES.find((p) => p.key === activePhaseKey.value))

async function loadCurrent() {
  const id = Number(route.params.id)
  if (!Number.isFinite(id)) {
    store.clearCurrent()
    return
  }
  if (!current.value || current.value.enterpriseId !== id) {
    await store.setCurrentById(id)
  }
}

async function refreshCurrent() {
  const id = Number(route.params.id)
  await store.fetchList()
  await store.setCurrentById(id)
}

function goBackList() {
  store.clearCurrent()
  router.push('/liquor/enterprises')
}

function onPhaseChange(key) {
  if (!current.value) return
  router.push(`/liquor/enterprise/${current.value.enterpriseId}/${key}`)
}

onMounted(loadCurrent)

watch(() => route.params.id, loadCurrent)

onBeforeUnmount(() => {
  if (!router.currentRoute.value.path.startsWith('/liquor/enterprise/')) {
    store.clearCurrent()
  }
})
</script>

<style scoped lang="scss">
.liquor-workspace {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  background: var(--el-bg-color-page, #f4f6f9);
  min-height: 100%;
}

.ws-breadcrumb {
  padding: 4px 4px 0;
  font-size: 13px;
}

.ws-content {
  background: transparent;
}

.empty-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);
  padding: 40px 0;
}

.phase-fade-enter-active,
.phase-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.phase-fade-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.phase-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
