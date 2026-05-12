<!--
  ChatHome.vue —— 首页 AI 对话面板（ChatGPT 风格自研版）
  - 不再使用 vue-advanced-chat（仍在 main.js 全局注册作为备用），改为完全自定义布局
  - 状态/接口仍以 src/store/modules/ai.js + src/api/ai/chat.js 为准
  - 详见 docs/AI对话模块技术方案.md
-->
<template>
  <div class="cgpt-page" :class="{ 'is-dark': isDark }">
    <!-- ========== 顶部欢迎条（用户简介 / 时间） ========== -->
    <div class="cgpt-greeting">
      <div class="cgpt-greeting__accent" aria-hidden="true"></div>
      <div class="cgpt-greeting__left">
        <div class="cgpt-greeting__avatar">{{ avatarChar }}</div>
        <div class="cgpt-greeting__text">
          <div class="cgpt-greeting__hello">
            {{ timeGreeting }}，{{ displayName }}
          </div>
          <div class="cgpt-greeting__sub">
            欢迎使用「清洁生产智慧审核管理平台」AI 助理
          </div>
        </div>
      </div>
      <div class="cgpt-greeting__right">
        <el-icon class="cgpt-greeting__date-icon"><Calendar /></el-icon>
        <span class="cgpt-greeting__date">{{ todayLabel }}</span>
      </div>
    </div>

    <!-- ========== 工作区（侧边栏 + 主区） ========== -->
    <div class="cgpt" :class="{ 'is-collapsed': sidebarCollapsed, 'is-dark': isDark }">
    <!-- ========== 左侧边栏 ========== -->
    <aside class="cgpt__sidebar">
      <div class="cgpt__sidebar-top">
        <button class="cgpt__icon-btn" :title="sidebarCollapsed ? '展开' : '折叠'" @click="toggleSidebar">
          <el-icon><Operation /></el-icon>
        </button>
        <button class="cgpt__icon-btn" title="新对话" @click="onNewChat">
          <el-icon><EditPen /></el-icon>
        </button>
        <button class="cgpt__icon-btn cgpt__icon-btn--search" title="搜索对话" @click="searchActive = !searchActive">
          <el-icon><Search /></el-icon>
        </button>
      </div>

      <div v-show="!sidebarCollapsed" class="cgpt__sidebar-body">
        <button class="cgpt__new-btn" @click="onNewChat">
          <el-icon><EditPen /></el-icon>
          <span>新对话</span>
        </button>

        <div v-if="searchActive" class="cgpt__search">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索对话标题"
            size="small"
            clearable
            :prefix-icon="Search"
          />
        </div>

        <div class="cgpt__nav-group">
          <div class="cgpt__nav-label">最近</div>
          <div v-if="filteredSessions.length === 0" class="cgpt__empty">
            暂无对话，点击「新对话」开始
          </div>
          <ul class="cgpt__nav-list">
            <li
              v-for="s in filteredSessions"
              :key="s.id"
              class="cgpt__nav-item"
              :class="{ 'is-active': s.id === aiStore.currentSessionId }"
              @click="onSelectSession(s.id)"
            >
              <span class="cgpt__nav-title">{{ s.title || '新对话' }}</span>
              <el-dropdown
                trigger="click"
                placement="bottom-end"
                @command="(cmd) => onSessionCommand(cmd, s)"
                @click.stop
              >
                <button class="cgpt__nav-more" @click.stop>
                  <el-icon><MoreFilled /></el-icon>
                </button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="rename">
                      <el-icon><EditPen /></el-icon> 重命名
                    </el-dropdown-item>
                    <el-dropdown-item command="delete" divided>
                      <el-icon><Delete /></el-icon> 删除
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </li>
          </ul>
        </div>
      </div>

    </aside>

    <!-- ========== 主区 ========== -->
    <main class="cgpt__main">
      <header class="cgpt__header">
        <div class="cgpt__header-left">
          <el-dropdown trigger="click" @command="onPickModel">
            <button class="cgpt__model-btn">
              <span class="cgpt__model-label">{{ currentModelLabel }}</span>
              <el-icon><CaretBottom /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="m in models"
                  :key="m.id"
                  :command="m.id"
                  :class="{ 'is-active': m.id === currentModel }"
                >
                  <div class="cgpt__model-item">
                    <span>{{ m.label }}</span>
                    <el-icon v-if="m.id === currentModel"><Check /></el-icon>
                  </div>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
        <div class="cgpt__header-center">
          <span class="cgpt__pill">清洁生产审核助理 · Beta</span>
        </div>
        <div class="cgpt__header-right">
          <button class="cgpt__icon-btn" title="系统提示" @click="settingsVisible = true">
            <el-icon><Setting /></el-icon>
          </button>
          <button
            class="cgpt__icon-btn"
            title="新对话"
            @click="onNewChat"
          >
            <el-icon><Refresh /></el-icon>
          </button>
        </div>
      </header>

      <!-- 欢迎态 / 对话态 二选一 -->
      <section ref="scrollerRef" class="cgpt__scroller">
        <div v-if="!hasMessages" class="cgpt__welcome">
          <div class="cgpt__welcome-title">有什么清洁生产审核需要帮忙的吗？</div>

          <div class="cgpt__composer cgpt__composer--center">
            <ComposerInput
              v-model="draft"
              :disabled="aiStore.generating"
              :placeholder="'询问任何清洁生产审核问题…（Shift+Enter 换行）'"
              @submit="onSubmit"
              @stop="stopGenerating"
              :is-generating="aiStore.generating"
            />
          </div>
        </div>

        <div v-else class="cgpt__thread">
          <div
            v-for="(m, idx) in visibleMessages"
            :key="idx"
            class="cgpt__msg"
            :class="m.role === 'user' ? 'is-user' : 'is-ai'"
          >
            <template v-if="m.role === 'user'">
              <div class="cgpt__bubble cgpt__bubble--user">
                <pre class="cgpt__plain">{{ m.content }}</pre>
              </div>
            </template>
            <template v-else>
              <div class="cgpt__avatar cgpt__avatar--ai" aria-hidden="true">
                <el-icon><Cpu /></el-icon>
              </div>
              <div class="cgpt__bubble cgpt__bubble--ai">
                <template v-if="!m.content && idx === visibleMessages.length - 1 && aiStore.generating">
                  <span class="cgpt__dots"><i></i><i></i><i></i></span>
                </template>
                <template v-else>
                  <template v-for="(part, pi) in renderMessage(m.content)" :key="pi">
                    <pre v-if="part.type === 'code'" class="cgpt__code"><code>{{ part.value }}</code></pre>
                    <div v-else class="cgpt__rich" v-html="renderInline(part.value)"></div>
                  </template>
                </template>
                <div class="cgpt__msg-actions" v-if="m.role !== 'user' && m.content">
                  <button class="cgpt__msg-act" title="复制" @click="copyText(m.content)">
                    <el-icon><DocumentCopy /></el-icon>
                  </button>
                </div>
              </div>
            </template>
          </div>
        </div>
      </section>

      <!-- 对话态下的固定底部输入 -->
      <footer v-if="hasMessages" class="cgpt__footer">
        <div class="cgpt__composer">
          <ComposerInput
            v-model="draft"
            :disabled="aiStore.generating"
            :placeholder="'继续提问…（Shift+Enter 换行）'"
            @submit="onSubmit"
            @stop="stopGenerating"
            :is-generating="aiStore.generating"
          />
          <div class="cgpt__hint">
            AI 仅供参考，关键结论请以法规条文与企业实测数据为准。
          </div>
        </div>
      </footer>
    </main>
    </div>
    <!-- /.cgpt -->

    <!-- ========== 系统提示词 / 模型设置弹窗 ========== -->
    <el-dialog
      v-model="settingsVisible"
      title="系统提示词 / 模型参数"
      width="640px"
      append-to-body
    >
      <el-form label-width="100px" size="small">
        <el-form-item label="System Prompt">
          <el-input
            v-model="systemPromptDraft"
            type="textarea"
            :rows="8"
            placeholder="输入用于约束 AI 助理的人设/规范"
          />
        </el-form-item>
        <el-form-item label="模型">
          <el-select v-model="settingsModel" style="width: 100%">
            <el-option
              v-for="m in models"
              :key="m.id"
              :label="m.label"
              :value="m.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="settingsVisible = false">取消</el-button>
        <el-button type="primary" @click="saveSettings">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  EditPen,
  Search,
  Operation,
  Setting,
  Refresh,
  MoreFilled,
  Delete,
  CaretBottom,
  Check,
  Cpu,
  DocumentCopy,
  Calendar
} from '@element-plus/icons-vue'

import useUserStore from '@/store/modules/user'
import useSettingsStore from '@/store/modules/settings'
import useAiStore, { defaultModels } from '@/store/modules/ai'
import { chatStream } from '@/api/ai/chat'
import ComposerInput from './components/ComposerInput.vue'

const userStore = useUserStore()
const settingsStore = useSettingsStore()
const aiStore = useAiStore()

const isDark = computed(() => !!settingsStore.isDark)

const sidebarCollapsed = ref(localStorage.getItem('cp-ai-sidebar-collapsed') === '1')
function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value
  localStorage.setItem('cp-ai-sidebar-collapsed', sidebarCollapsed.value ? '1' : '0')
}

const draft = ref('')
const scrollerRef = ref(null)

const searchActive = ref(false)
const searchKeyword = ref('')

const settingsVisible = ref(false)
const systemPromptDraft = ref(aiStore.systemPrompt)
const settingsModel = ref(aiStore.defaultModel)

const models = ref(defaultModels)
const currentModel = computed(() => aiStore.currentSession?.model || aiStore.defaultModel)
const currentModelLabel = computed(() => {
  const m = models.value.find((x) => x.id === currentModel.value)
  return m ? m.label : currentModel.value
})

const displayName = computed(() => userStore.nickName || userStore.name || '系统用户')
const avatarChar = computed(() => displayName.value.slice(0, 1).toUpperCase())

const timeGreeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '凌晨好'
  if (h < 11) return '早上好'
  if (h < 13) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})

const todayLabel = computed(() =>
  new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  })
)

const filteredSessions = computed(() => {
  const kw = searchKeyword.value.trim().toLowerCase()
  const list = aiStore.sortedSessions
  if (!kw) return list
  return list.filter((s) => (s.title || '').toLowerCase().includes(kw))
})

const visibleMessages = computed(() => aiStore.currentSession?.messages || [])
const hasMessages = computed(() => visibleMessages.value.length > 0)

let abortController = null

async function onSubmit(textOverride) {
  const text = (typeof textOverride === 'string' ? textOverride : draft.value || '').trim()
  if (!text) return
  if (aiStore.generating) return

  let session = aiStore.currentSession
  if (!session) session = aiStore.createSession()

  aiStore.appendMessage(session.id, { role: 'user', content: text })
  aiStore.appendMessage(session.id, { role: 'assistant', content: '' })
  draft.value = ''
  scrollToBottomSoon()

  abortController = new AbortController()
  aiStore.setGenerating(true)

  try {
    const messagesForApi = aiStore.buildContext(session.id)
    await chatStream(
      {
        messages: messagesForApi,
        model: currentModel.value || aiStore.defaultModel,
        userId: userStore.id || userStore.name || undefined,
        conversationId: session.cozeConversationId || '',
        onConversationCreated: (cid) => {
          aiStore.setSessionConversationId(session.id, cid)
        },
        signal: abortController.signal
      },
      (chunk) => {
        aiStore.patchLastAssistant(session.id, chunk)
        scrollToBottomSoon()
      }
    )
  } catch (err) {
    if (err && err.name === 'AbortError') {
      aiStore.patchLastAssistant(session.id, '\n\n[已停止生成]')
    } else {
      console.error('[ai-chat] 流式失败', err)
      const msg = (err && err.message) || 'AI 服务异常'
      aiStore.patchLastAssistant(session.id, `\n\n[生成失败] ${msg}`)
      ElMessage.error(msg)
    }
  } finally {
    aiStore.setGenerating(false)
    abortController = null
    scrollToBottomSoon()
  }
}

function stopGenerating() {
  if (abortController) abortController.abort()
}

function onNewChat() {
  if (aiStore.generating) {
    ElMessage.warning('正在生成中，请先停止当前对话')
    return
  }
  // 如果当前会话还没有消息，就直接复用，避免一堆空白会话
  const cur = aiStore.currentSession
  if (cur && cur.messages.length === 0) {
    return
  }
  aiStore.createSession()
  draft.value = ''
}

function onSelectSession(id) {
  if (aiStore.generating) {
    ElMessage.warning('正在生成中，切换会话会丢失上下文')
    return
  }
  aiStore.setCurrent(id)
  draft.value = ''
  scrollToBottomSoon()
}

async function onSessionCommand(cmd, session) {
  if (cmd === 'rename') {
    try {
      const { value } = await ElMessageBox.prompt('请输入新的对话标题', '重命名对话', {
        inputValue: session.title || '新对话',
        confirmButtonText: '保存',
        cancelButtonText: '取消',
        inputValidator: (v) => (v && v.trim() ? true : '名称不能为空')
      })
      aiStore.renameSession(session.id, value.trim())
    } catch (_) {
      /* user cancelled */
    }
  } else if (cmd === 'delete') {
    try {
      await ElMessageBox.confirm(`确定删除对话 "${session.title || '新对话'}" 吗？`, '提示', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消'
      })
      aiStore.removeSession(session.id)
      if (!aiStore.currentSession) aiStore.createSession()
    } catch (_) {
      /* user cancelled */
    }
  }
}

function onPickModel(id) {
  const s = aiStore.currentSession
  if (s) s.model = id
  aiStore.defaultModel = id
  aiStore.persist()
}

function saveSettings() {
  aiStore.setSystemPrompt(systemPromptDraft.value)
  aiStore.defaultModel = settingsModel.value
  const s = aiStore.currentSession
  if (s) s.model = settingsModel.value
  aiStore.persist()
  settingsVisible.value = false
  ElMessage.success('已保存')
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(
      () => ElMessage.success('已复制'),
      () => fallbackCopy(text)
    )
  } else {
    fallbackCopy(text)
  }
}
function fallbackCopy(text) {
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    ElMessage.success('已复制')
  } catch (e) {
    ElMessage.warning('复制失败，请手动选择复制')
  }
}

/** 极简 markdown：拆出 ``` 代码块；其余转换 **粗体** / `行内代码` / 链接 / 换行 */
function renderMessage(content) {
  if (!content) return []
  const out = []
  const re = /```(\w+)?\n([\s\S]*?)```/g
  let last = 0
  let m
  while ((m = re.exec(content))) {
    if (m.index > last) {
      out.push({ type: 'text', value: content.slice(last, m.index) })
    }
    out.push({ type: 'code', lang: m[1] || '', value: m[2] })
    last = re.lastIndex
  }
  if (last < content.length) {
    out.push({ type: 'text', value: content.slice(last) })
  }
  return out
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}
function renderInline(text) {
  let html = escapeHtml(text || '')
  // 行内代码
  html = html.replace(/`([^`\n]+)`/g, '<code class="cgpt__code-inline">$1</code>')
  // 粗体
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  // 斜体
  html = html.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
  // 链接
  html = html.replace(
    /(https?:\/\/[^\s<>]+)/g,
    '<a href="$1" target="_blank" rel="noreferrer">$1</a>'
  )
  // 段落换行
  return html.replace(/\n/g, '<br>')
}

let scrollPending = false
function scrollToBottomSoon() {
  if (scrollPending) return
  scrollPending = true
  nextTick(() => {
    scrollPending = false
    const el = scrollerRef.value
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  })
}

watch(
  () => aiStore.currentSessionId,
  () => {
    nextTick(() => {
      const el = scrollerRef.value
      if (el) el.scrollTop = el.scrollHeight
    })
  }
)

onMounted(() => {
  if (!aiStore.sessions.length) {
    aiStore.createSession({ title: '新对话' })
  } else if (!aiStore.currentSession) {
    aiStore.setCurrent(aiStore.sortedSessions[0].id)
  }
  systemPromptDraft.value = aiStore.systemPrompt
  settingsModel.value = aiStore.defaultModel
  scrollToBottomSoon()
})

onBeforeUnmount(() => {
  if (abortController) abortController.abort()
})
</script>

<style lang="scss" scoped>
$brand: #0f4c7a;
$brand-2: #2b7a3d;
$bg: #ffffff;
$bg-side: #f7f7f8;
$text: #1f2933;
$muted: #6b7280;
$border: #ececf1;
$bubble-user: #ececf1;
$hover: #f0f0f5;
$active: #e5e7eb;

/* ========== 外层：顶部欢迎条 + 工作区 纵向排列 ========== */
.cgpt-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  height: 100%;
  min-height: 520px;
  background: transparent;
  color: $text;
  font-family: -apple-system, "Segoe UI", "Helvetica Neue", "PingFang SC",
    "Hiragino Sans GB", "Microsoft YaHei", Arial, sans-serif;

  > .cgpt {
    flex: 1;
    min-height: 0;
  }
}

/* ========== 顶部欢迎条（卡片化） ========== */
.cgpt-greeting {
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 22px 14px 26px;
  background: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 14px -8px rgba(15, 76, 122, 0.18),
    0 1px 2px rgba(15, 76, 122, 0.04);
  overflow: hidden;

  /* 左侧品牌色装饰条 */
  &__accent {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 4px;
    background: linear-gradient(180deg, $brand 0%, $brand-2 100%);
  }

  &__left {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
  }

  &__avatar {
    width: 42px;
    height: 42px;
    flex-shrink: 0;
    border-radius: 50%;
    background: linear-gradient(135deg, $brand 0%, $brand-2 100%);
    color: #ffffff;
    font-weight: 700;
    font-size: 16px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 6px -2px rgba(15, 76, 122, 0.45);
  }

  &__text {
    min-width: 0;
  }

  &__hello {
    font-size: 16px;
    font-weight: 600;
    color: $text;
    line-height: 1.35;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    letter-spacing: 0.2px;
  }

  &__sub {
    font-size: 12.5px;
    color: $muted;
    line-height: 1.4;
    margin-top: 3px;
    letter-spacing: 0.1px;
  }

  &__right {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: 999px;
    background: rgba(15, 76, 122, 0.06);
    color: $brand;
    flex-shrink: 0;
  }

  &__date-icon {
    font-size: 14px;
  }

  &__date {
    font-size: 12.5px;
    font-weight: 500;
    white-space: nowrap;
    letter-spacing: 0.2px;
  }
}

@media (max-width: 720px) {
  .cgpt-greeting {
    padding: 10px 14px 10px 18px;

    &__avatar {
      width: 36px;
      height: 36px;
      font-size: 14px;
    }
    &__hello {
      font-size: 14.5px;
    }
    &__sub,
    &__right {
      display: none;
    }
  }
}

.cgpt {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 480px;
  background: $bg;
  color: $text;
  font-family: -apple-system, "Segoe UI", "Helvetica Neue", "PingFang SC",
    "Hiragino Sans GB", "Microsoft YaHei", Arial, sans-serif;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 6px 22px -14px rgba(15, 76, 122, 0.22),
    0 1px 2px rgba(15, 76, 122, 0.04);
  border: 1px solid rgba(15, 76, 122, 0.06);

  /* ========== 侧边栏 ========== */
  &__sidebar {
    width: 248px;
    flex-shrink: 0;
    background: $bg-side;
    border-right: 1px solid $border;
    display: flex;
    flex-direction: column;
    transition: width 0.18s ease;
  }

  &.is-collapsed &__sidebar {
    width: 60px;
  }
  &.is-collapsed &__nav-list,
  &.is-collapsed &__nav-label,
  &.is-collapsed &__new-btn,
  &.is-collapsed &__search,
  &.is-collapsed &__empty {
    display: none !important;
  }

  &__sidebar-top {
    display: flex;
    align-items: center;
    padding: 8px 10px;
    gap: 4px;
    border-bottom: 1px solid transparent;
  }
  &.is-collapsed &__sidebar-top {
    flex-direction: column;
    padding: 10px 6px;
    gap: 6px;
  }
  &.is-collapsed &__icon-btn--search {
    display: none;
  }

  &__icon-btn {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    border: none;
    background: transparent;
    color: $text;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    transition: background 0.15s ease;

    .el-icon {
      font-size: 18px;
    }

    &:hover {
      background: $hover;
    }
  }

  &__sidebar-body {
    flex: 1;
    overflow-y: auto;
    padding: 10px 8px 12px;
  }

  &__new-btn {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid $border;
    background: #ffffff;
    color: $text;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    transition: background 0.15s ease, border-color 0.15s ease;

    .el-icon {
      font-size: 16px;
      color: $brand;
    }

    &:hover {
      background: $hover;
      border-color: #dcdce4;
    }
  }

  &__search {
    margin: 10px 4px 6px;
  }

  &__nav-group {
    margin-top: 14px;
  }

  &__nav-label {
    padding: 6px 10px;
    font-size: 11px;
    color: $muted;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  &__empty {
    padding: 12px 12px;
    color: $muted;
    font-size: 12.5px;
  }

  &__nav-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  &__nav-item {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 10px;
    border-radius: 8px;
    cursor: pointer;
    color: $text;
    font-size: 13.5px;
    line-height: 1.4;
    transition: background 0.15s ease;

    &:hover {
      background: $hover;

      .cgpt__nav-more {
        opacity: 1;
      }
    }

    &.is-active {
      background: $active;
      font-weight: 500;
    }
  }

  &__nav-title {
    flex: 1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    margin-right: 8px;
  }

  &__nav-more {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    border: none;
    background: transparent;
    color: $muted;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.15s ease, background 0.15s ease;

    &:hover {
      background: rgba(0, 0, 0, 0.06);
      color: $text;
    }
  }

  &__avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: linear-gradient(135deg, $brand 0%, $brand-2 100%);
    color: #fff;
    font-weight: 700;
    font-size: 13px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    &--ai {
      background: linear-gradient(135deg, #1f2937 0%, #374151 100%);
    }
  }

  /* ========== 主区 ========== */
  &__main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    background: $bg;
  }

  &__header {
    height: 52px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 18px;
    border-bottom: 1px solid $border;
    background: linear-gradient(180deg, #fcfcfd 0%, #fafafb 100%);
  }

  &__header-left,
  &__header-right {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  &__header-center {
    flex: 1;
    text-align: center;
  }

  &__pill {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 999px;
    background: rgba(15, 76, 122, 0.08);
    color: $brand;
    font-size: 12px;
    font-weight: 500;
  }

  &__model-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 8px;
    border: none;
    background: transparent;
    color: $text;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;

    &:hover {
      background: $hover;
    }
  }

  &__model-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    min-width: 200px;
  }

  /* ========== 滚动区 ========== */
  &__scroller {
    flex: 1;
    overflow-y: auto;
    scroll-behavior: smooth;
    position: relative;
  }

  /* ========== 欢迎态 ========== */
  &__welcome {
    min-height: 100%;
    padding: 48px 24px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }

  &__welcome-title {
    font-size: 24px;
    font-weight: 600;
    color: $text;
    text-align: center;
    margin-bottom: 22px;
    letter-spacing: 0.4px;
    background: linear-gradient(135deg, #1f2933 0%, $brand 90%);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  &__composer {
    width: 100%;
    max-width: 720px;
    margin: 0 auto;

    &--center {
      max-width: 680px;
    }
  }

  /* ========== 对话态 ========== */
  &__thread {
    max-width: 780px;
    width: 100%;
    margin: 0 auto;
    padding: 20px 16px 80px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  &__msg {
    display: flex;
    gap: 12px;
    width: 100%;

    &.is-user {
      justify-content: flex-end;
    }

    &.is-ai {
      align-items: flex-start;
    }
  }

  &__bubble {
    max-width: 100%;
    line-height: 1.7;
    font-size: 14.5px;

    &--user {
      max-width: 76%;
      padding: 10px 14px;
      background: $bubble-user;
      color: $text;
      border-radius: 18px;
      border-top-right-radius: 6px;
    }

    &--ai {
      flex: 1;
      min-width: 0;
      padding: 4px 0 6px;
      color: $text;
      position: relative;
    }
  }

  &__plain {
    margin: 0;
    font-family: inherit;
    white-space: pre-wrap;
    word-break: break-word;
    font-size: 14.5px;
  }

  &__rich {
    word-break: break-word;
    line-height: 1.75;
    :deep(strong) { font-weight: 600; }
    :deep(em) { font-style: italic; }
    :deep(a) { color: $brand; text-decoration: underline; }
    :deep(.cgpt__code-inline) {
      background: #f3f4f6;
      border-radius: 4px;
      padding: 1px 6px;
      font-size: 13px;
      font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      color: #c7254e;
    }
  }

  &__code {
    margin: 8px 0;
    padding: 12px 14px;
    background: #1f2937;
    color: #e5e7eb;
    border-radius: 8px;
    overflow-x: auto;
    font-size: 13px;
    line-height: 1.6;
    font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;

    code {
      font: inherit;
      background: transparent;
      color: inherit;
    }
  }

  &__msg-actions {
    margin-top: 6px;
    display: flex;
    gap: 4px;
  }
  &__msg-act {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    border: none;
    background: transparent;
    color: $muted;
    cursor: pointer;

    &:hover {
      background: $hover;
      color: $text;
    }
  }

  &__dots {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 18px;

    i {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: $muted;
      animation: cgpt-dots 1.2s infinite ease-in-out;

      &:nth-child(2) { animation-delay: 0.15s; }
      &:nth-child(3) { animation-delay: 0.3s; }
    }
  }

  /* ========== 底部固定输入 ========== */
  &__footer {
    padding: 8px 16px 18px;
    background: linear-gradient(180deg, transparent 0%, $bg 30%);
  }

  &__hint {
    margin-top: 6px;
    text-align: center;
    color: $muted;
    font-size: 11.5px;
  }

  /* ========== 暗黑 ========== */
  &.is-dark {
    --cgpt-bg: #1d1f23;
    --cgpt-bg-side: #181a1d;
    --cgpt-text: #e5e7eb;
    --cgpt-muted: #9ca3af;
    --cgpt-border: #2c2f36;
    --cgpt-bubble-user: #2c2f36;
    --cgpt-hover: #2a2d33;
    --cgpt-active: #353941;

    background: var(--cgpt-bg);
    color: var(--cgpt-text);
    border-color: rgba(155, 209, 255, 0.08);
    box-shadow: 0 6px 22px -14px rgba(0, 0, 0, 0.7),
      0 1px 2px rgba(0, 0, 0, 0.4);

    .cgpt__sidebar {
      background: var(--cgpt-bg-side);
      border-right-color: var(--cgpt-border);
    }
    .cgpt__icon-btn { color: var(--cgpt-text); }
    .cgpt__icon-btn:hover { background: var(--cgpt-hover); }
    .cgpt__new-btn {
      background: #23262b;
      border-color: var(--cgpt-border);
      color: var(--cgpt-text);
    }
    .cgpt__new-btn:hover { background: var(--cgpt-hover); }
    .cgpt__nav-item { color: var(--cgpt-text); }
    .cgpt__nav-item:hover { background: var(--cgpt-hover); }
    .cgpt__nav-item.is-active { background: var(--cgpt-active); }
    .cgpt__nav-label,
    .cgpt__hint,
    .cgpt__empty { color: var(--cgpt-muted); }
    .cgpt__main { background: var(--cgpt-bg); }
    .cgpt__header {
      border-bottom-color: var(--cgpt-border);
      background: linear-gradient(180deg, #1f2126 0%, #1a1c20 100%);
    }
    .cgpt__model-btn { color: var(--cgpt-text); }
    .cgpt__model-btn:hover { background: var(--cgpt-hover); }
    .cgpt__pill {
      background: rgba(155, 209, 255, 0.12);
      color: #9bd1ff;
    }
    .cgpt__bubble--user {
      background: var(--cgpt-bubble-user);
      color: var(--cgpt-text);
    }
    .cgpt__bubble--ai { color: var(--cgpt-text); }
    .cgpt__rich :deep(.cgpt__code-inline) {
      background: #2c2f36;
      color: #f0c60a;
    }
    .cgpt__code {
      background: #0f1116;
      color: #e5e7eb;
    }
    .cgpt__footer {
      background: linear-gradient(180deg, transparent 0%, var(--cgpt-bg) 30%);
    }
  }
}

/* 顶部欢迎条暗色态：由外层 .cgpt-page.is-dark 接管 */
.cgpt-page.is-dark {
  color: #e5e7eb;

  .cgpt-greeting {
    background: #1f2126;
    box-shadow: 0 4px 14px -8px rgba(0, 0, 0, 0.55),
      0 1px 2px rgba(0, 0, 0, 0.35);

    &__hello { color: #e5e7eb; }
    &__sub { color: #9ca3af; }

    &__right {
      background: rgba(155, 209, 255, 0.1);
      color: #9bd1ff;
    }
  }
}

@keyframes cgpt-dots {
  0%, 80%, 100% { transform: scale(0.7); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}

/* ========== 响应式 ========== */
@media (max-width: 900px) {
  .cgpt__sidebar { width: 60px; }
  .cgpt__sidebar-top { flex-direction: column; padding: 10px 6px; gap: 6px; }
  .cgpt__nav-list,
  .cgpt__nav-label,
  .cgpt__new-btn,
  .cgpt__search,
  .cgpt__empty { display: none !important; }
}
@media (max-width: 600px) {
  .cgpt__welcome-title { font-size: 22px; }
}
</style>
