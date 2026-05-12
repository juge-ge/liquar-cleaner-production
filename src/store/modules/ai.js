/**
 * AI 对话状态：会话列表 / 上下文拼装 / 持久化 / 扩展点 hooks
 *
 * 设计要点（详见 docs/AI对话模块技术方案.md）
 * 1) sessions = 历史对话列表（视觉上对应 vue-advanced-chat 的 rooms）
 * 2) 每个 session.messages 是 OpenAI 格式 [{role, content}]
 *    与 vue-advanced-chat 的 messages（含 _id/senderId/...）解耦，
 *    后者由 ChatHome.vue 派生计算
 * 3) localStorage 持久化（key: cp-ai-sessions、cp-ai-current）
 * 4) 预留 retrieve(query) RAG hook 与 summarize(messages) 摘要 hook
 */

const STORAGE_KEY = 'cp-ai-sessions'
const STORAGE_CURRENT = 'cp-ai-current'

/** 默认 system prompt：清洁生产审核助理人设 */
export const defaultSystemPrompt = [
  '你是「清洁生产智慧审核管理平台」的清洁生产审核助理。',
  '回答时请遵循：',
  '1) 严格依据《清洁生产促进法》、《重点行业清洁生产评价指标体系编制通则》(GB/T) 与生态环境部相关行业指南；',
  '2) 业务范围覆盖：清洁生产审核流程、Y_I/Y_II/Y_III 三级清洁生产指数计算、限定性指标判定、典型行业（PCB/钢铁/焦化/玻璃/家具/白酒/汽修）案例与节能减排方案；',
  '3) 回答要点要清晰分点，关键数值/限值需要给依据，必要时给出计算示例；',
  '4) 不要捏造法规条文与数据；不确定时显式声明，并请用户上传材料或补充数据。',
  '5) 请使用简体中文回答。'
].join('\n')

/** 候选模型列表（后续扩展时在此追加，UI 自动出现下拉选项） */
export const defaultModels = [
  { id: 'gpt-oss-120b', label: 'GPT-OSS 120B (默认)' },
  { id: 'Qwen2.5-72B-Instruct', label: '通义千问 2.5 72B' },
  { id: 'DeepSeek-V3', label: 'DeepSeek V3' }
]

/** 底部建议提示词条 */
export const defaultSuggestions = [
  '解释 Y_I / Y_II / Y_III 三级清洁生产指数的含义与计算公式',
  'PCB 行业的限定性指标有哪些？怎么判定是否达标？',
  '我企业 COD 排放强度 0.6 kg/万元，水耗 12 m³/万元，请帮我估算清洁生产水平等级',
  '给我一份钢铁行业「方案研制与实施」阶段的工作清单与交付物'
]

function nowIso() {
  return new Date().toISOString()
}

function uid() {
  return 's_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

function loadSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch (e) {
    console.warn('[ai-store] sessions 反序列化失败，已重置', e)
    return []
  }
}

function loadCurrent() {
  try {
    return localStorage.getItem(STORAGE_CURRENT) || ''
  } catch (e) {
    return ''
  }
}

const useAiStore = defineStore('ai', {
  state: () => ({
    /** @type {{id:string,title:string,model:string,messages:Array,createdAt:string,updatedAt:string}[]} */
    sessions: loadSessions(),
    currentSessionId: loadCurrent(),
    /** 当前正在生成（assistant 正在打字） */
    generating: false,
    /** 默认模型，可被会话内 model 覆盖 */
    defaultModel: 'gpt-oss-120b',
    /** 上下文窗口最大消息条数（不含 system），超出后做滑窗/摘要 */
    maxContextMessages: 20,
    /** 系统提示词（可被设置页修改） */
    systemPrompt: defaultSystemPrompt
  }),

  getters: {
    currentSession(state) {
      if (!state.currentSessionId) return null
      return state.sessions.find((s) => s.id === state.currentSessionId) || null
    },
    sortedSessions(state) {
      return [...state.sessions].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
    }
  },

  actions: {
    persist() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.sessions))
        localStorage.setItem(STORAGE_CURRENT, this.currentSessionId || '')
      } catch (e) {
        console.warn('[ai-store] 持久化失败', e)
      }
    },

    /** 创建一个新会话并切换为当前 */
    createSession({ title = '新对话', model } = {}) {
      const session = {
        id: uid(),
        title,
        model: model || this.defaultModel,
        messages: [],
        cozeConversationId: '',
        createdAt: nowIso(),
        updatedAt: nowIso()
      }
      this.sessions = [session, ...this.sessions]
      this.currentSessionId = session.id
      this.persist()
      return session
    },

    /**
     * 绑定本地会话对应的 Coze conversation_id（首条消息后从 conversation.chat.created 拿到）
     * 已绑定则忽略，保证一个本地会话始终对应同一个 Coze 上下文。
     */
    setSessionConversationId(id, cid) {
      const s = this.sessions.find((x) => x.id === id)
      if (!s || !cid) return
      if (s.cozeConversationId) return
      s.cozeConversationId = cid
      s.updatedAt = nowIso()
      this.sessions = [...this.sessions]
      this.persist()
    },

    setCurrent(id) {
      if (this.sessions.some((s) => s.id === id)) {
        this.currentSessionId = id
        this.persist()
      }
    },

    renameSession(id, title) {
      const s = this.sessions.find((x) => x.id === id)
      if (!s) return
      s.title = title
      s.updatedAt = nowIso()
      this.sessions = [...this.sessions]
      this.persist()
    },

    removeSession(id) {
      this.sessions = this.sessions.filter((s) => s.id !== id)
      if (this.currentSessionId === id) {
        this.currentSessionId = this.sessions[0] ? this.sessions[0].id : ''
      }
      this.persist()
    },

    clearAll() {
      this.sessions = []
      this.currentSessionId = ''
      this.persist()
    },

    /**
     * 追加一条消息到指定会话
     * @returns {{role:string,content:string,createdAt:string}} 新消息引用
     */
    appendMessage(sessionId, msg) {
      const s = this.sessions.find((x) => x.id === sessionId)
      if (!s) return null
      const message = { role: msg.role, content: msg.content || '', createdAt: nowIso() }
      s.messages = [...s.messages, message]
      s.updatedAt = nowIso()
      // 如果是用户的首条消息，自动用前 14 字作为标题
      if (s.title === '新对话' && msg.role === 'user') {
        s.title = (msg.content || '').trim().slice(0, 14) || '新对话'
      }
      this.sessions = [...this.sessions]
      this.persist()
      return message
    },

    /**
     * 把流式增量补到最后一条 assistant 消息上
     * 不存在时自动创建
     */
    patchLastAssistant(sessionId, delta) {
      const s = this.sessions.find((x) => x.id === sessionId)
      if (!s) return
      const last = s.messages[s.messages.length - 1]
      if (last && last.role === 'assistant') {
        last.content = (last.content || '') + delta
      } else {
        s.messages = [...s.messages, { role: 'assistant', content: delta, createdAt: nowIso() }]
      }
      s.updatedAt = nowIso()
      this.sessions = [...this.sessions]
      this.persist()
    },

    /**
     * 拼装发给模型的 messages（含 system + RAG + 滑窗历史）
     *
     * TODO(rag): 在此处调用 retrieve(userQuery) 获取 [{title,snippet,source}]，
     * 然后以「参考资料」段拼到 system 末尾。
     * TODO(summary): 当 history.length > maxContextMessages*2 时，
     * 对前段历史调用 summarize() 压缩为一条 system 备忘。
     */
    buildContext(sessionId) {
      const s = this.sessions.find((x) => x.id === sessionId)
      if (!s) return [{ role: 'system', content: this.systemPrompt }]

      const history = s.messages.slice(-this.maxContextMessages)
      // RAG / summary hook 占位：
      // const refs = await retrieve(history[history.length-1]?.content)
      // const sys = this.systemPrompt + (refs?.length ? `\n\n参考资料:\n${formatRefs(refs)}` : '')

      return [
        { role: 'system', content: this.systemPrompt },
        ...history.map((m) => ({ role: m.role, content: m.content }))
      ]
    },

    setSystemPrompt(text) {
      this.systemPrompt = text || defaultSystemPrompt
    },

    setGenerating(v) {
      this.generating = !!v
    }
  }
})

export default useAiStore
