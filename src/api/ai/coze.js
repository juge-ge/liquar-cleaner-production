/**
 * Coze 智能体流式聊天客户端（直连 https://api.coze.cn/v3/chat，stateful 多轮）
 *
 * 多轮设计（v2，对齐 Coze 官方推荐用法）：
 *   - 每个本地会话绑定一个 Coze conversation_id
 *   - 第一条消息：URL 不带 conversation_id，Coze 自动创建，从 conversation.chat.created 事件里捕获
 *   - 后续消息：URL 带 ?conversation_id=xxx，Coze 自行维护上下文
 *   - additional_messages 始终只发「最后一条 user 消息」，不再重灌历史，避免 bot 走 follow_up / verbose
 *   - auto_save_history=true 让 Coze 端持久化对话
 *
 * 协议要点（关心的事件）：
 *   - event: conversation.chat.created       data: { id, conversation_id, ... }    → 捕获 conversation_id
 *   - event: conversation.message.delta      data: { role, type, content, content_type } → 仅 type=answer/text 时累加
 *   - event: conversation.message.completed  → 用于校验最终文本完整性
 *   - event: conversation.chat.completed     → 整体完成（兜底，可能没有 done）
 *   - event: conversation.chat.failed/error  → 抛错
 *   - event: done                            → 终止
 *
 * 安全提醒：
 *   PAT 通过 VITE_APP_COZE_TOKEN 注入，会被打进前端产物。
 *   公网部署建议改为后端代理；token 一旦泄漏请到 Coze 控制台立刻轮换。
 */

export function getCozeConfig() {
  return {
    baseURL: (import.meta.env.VITE_APP_COZE_BASE_URL || 'https://api.coze.cn').replace(/\/+$/, ''),
    botId: import.meta.env.VITE_APP_COZE_BOT_ID || '',
    token: import.meta.env.VITE_APP_COZE_TOKEN || ''
  }
}

export function isCozeEnabled() {
  const cfg = getCozeConfig()
  return !!(cfg.botId && cfg.token)
}

/** 在 messages 列表里找到最后一条非空 user 消息（用作本轮提问） */
function findLastUserMessage(messages) {
  if (!Array.isArray(messages)) return ''
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]
    if (m && m.role === 'user' && typeof m.content === 'string' && m.content.trim()) {
      return m.content
    }
  }
  return ''
}

/** 用一个稳定的 user_id；优先用业务侧传入的（如 RuoYi 用户 id），否则浏览器本地匿名 id */
function resolveUserId(explicit) {
  if (explicit) return String(explicit)
  try {
    let id = localStorage.getItem('cp-ai-coze-uid')
    if (!id) {
      id = 'web-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
      localStorage.setItem('cp-ai-coze-uid', id)
    }
    return id
  } catch (_) {
    return 'web-anon'
  }
}

/**
 * 解析一个完整 SSE 帧（多行），返回 { event, data }
 */
function parseSseFrame(frame) {
  let event = ''
  let dataLines = []
  const lines = frame.split(/\r?\n/)
  for (const raw of lines) {
    if (!raw || raw.startsWith(':')) continue
    const colon = raw.indexOf(':')
    if (colon < 0) continue
    const field = raw.slice(0, colon).trim()
    let value = raw.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1)
    if (field === 'event') event = value.trim()
    else if (field === 'data') dataLines.push(value)
  }
  return { event, data: dataLines.join('\n') }
}

/**
 * 流式聊天
 *
 * @param {Object}      params
 * @param {Array}       params.messages                          OpenAI 风格 messages
 * @param {string}      [params.userId]                          业务用户 id
 * @param {string}      [params.conversationId]                  已有的 Coze 会话 id（多轮上下文）
 * @param {(cid:string) => void} [params.onConversationCreated]  首次创建时回调，用于持久化
 * @param {AbortSignal} [params.signal]
 * @param {(chunk:string, full:string) => void} [onChunk]
 * @returns {Promise<string>} 完整文本
 */
export async function cozeStream(
  { messages, userId, conversationId, onConversationCreated, signal } = {},
  onChunk
) {
  const cfg = getCozeConfig()
  if (!cfg.botId || !cfg.token) {
    throw new Error('Coze 配置缺失：请在 .env.* 设置 VITE_APP_COZE_BOT_ID / VITE_APP_COZE_TOKEN')
  }

  const lastUser = findLastUserMessage(messages)
  if (!lastUser) {
    throw new Error('未找到用户提问内容')
  }

  const url = conversationId
    ? `${cfg.baseURL}/v3/chat?conversation_id=${encodeURIComponent(conversationId)}`
    : `${cfg.baseURL}/v3/chat`

  const body = {
    bot_id: cfg.botId,
    user_id: resolveUserId(userId),
    stream: true,
    auto_save_history: true,
    additional_messages: [
      {
        role: 'user',
        type: 'question',
        content: lastUser,
        content_type: 'text'
      }
    ]
  }

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      Authorization: `Bearer ${cfg.token}`
    },
    body: JSON.stringify(body),
    signal
  })

  const respContentType = resp.headers.get('content-type') || ''
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.groupCollapsed(
      `%c[coze] response meta`,
      'color:#0f4c7a;font-weight:bold',
      resp.status,
      respContentType || '(no content-type)'
    )
    // eslint-disable-next-line no-console
    console.log('url', url)
    // eslint-disable-next-line no-console
    console.log('conversationId(in)', conversationId || '(none → new conversation)')
    // eslint-disable-next-line no-console
    console.log('x-tt-logid', resp.headers.get('x-tt-logid'))
    // eslint-disable-next-line no-console
    console.groupEnd()
  }

  if (!resp.ok) {
    let detail = ''
    try {
      detail = await resp.text()
    } catch (_) {
      /* ignore */
    }
    const err = new Error(`Coze 服务异常 (${resp.status}) ${detail || resp.statusText || ''}`.trim())
    err.status = resp.status
    throw err
  }
  if (!resp.body) {
    throw new Error('Coze 服务未返回响应体（可能未启用流式）')
  }

  // 兜底：HTTP 200 但 content-type 不是 SSE（极常见的 "code != 0" 错误体）
  if (respContentType && !/text\/event-stream/i.test(respContentType)) {
    let bodyText = ''
    try {
      bodyText = await resp.text()
    } catch (_) {
      /* ignore */
    }
    let bizMsg = bodyText
    try {
      const obj = JSON.parse(bodyText)
      const code = obj && (obj.code !== undefined ? obj.code : obj.error_code)
      const msg = (obj && (obj.msg || obj.message || obj.error)) || bodyText
      bizMsg = code !== undefined ? `code=${code} msg=${msg}` : msg
    } catch (_) {
      /* keep raw text */
    }
    throw new Error(`Coze 非流式响应（疑似业务错误）: ${bizMsg || '(empty body)'}`)
  }

  const reader = resp.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buf = ''
  let full = ''
  let chatCompleted = false
  let lastCompletedAnswer = ''
  let conversationIdCaptured = !!conversationId
  const seenEvents = new Map()

  const handleFrame = (event, data) => {
    if (!event) return

    seenEvents.set(event, (seenEvents.get(event) || 0) + 1)
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.debug(
        '[coze][frame]',
        event,
        typeof data === 'string' ? data.slice(0, 240) : data
      )
    }

    if (event === 'conversation.chat.created' && !conversationIdCaptured) {
      try {
        const obj = JSON.parse(data)
        const cid = obj && obj.conversation_id
        if (cid && typeof onConversationCreated === 'function') {
          onConversationCreated(cid)
        }
        conversationIdCaptured = true
      } catch (_) {
        /* ignore */
      }
      return
    }

    if (event === 'conversation.message.delta') {
      const piece = pickAnswerContent(data)
      if (piece) {
        full += piece
        onChunk && onChunk(piece, full)
      }
      return
    }

    if (event === 'conversation.message.completed') {
      const finalText = pickAnswerContent(data)
      if (finalText) {
        lastCompletedAnswer = finalText
        if (finalText.length > full.length && finalText.startsWith(full)) {
          const tail = finalText.slice(full.length)
          full = finalText
          onChunk && onChunk(tail, full)
        }
      }
      return
    }

    if (event === 'conversation.chat.completed') {
      chatCompleted = true
      // 极少数情况下 chat.completed 自己带有最终 answer（last_message / content）
      try {
        const obj = JSON.parse(data)
        const last = obj && (obj.last_message || obj.message)
        const fallbackText =
          (last && typeof last.content === 'string' && last.content) ||
          (typeof obj?.content === 'string' ? obj.content : '')
        if (fallbackText && fallbackText.length > lastCompletedAnswer.length) {
          lastCompletedAnswer = fallbackText
        }
      } catch (_) {
        /* ignore */
      }
      return
    }

    if (event === 'conversation.chat.failed' || event === 'error') {
      const msg = extractError(data) || data || event
      throw new Error(`Coze 智能体失败: ${msg}`)
    }

    // 其余事件（in_progress / audit / verbose / follow_up / etc.）忽略
  }

  try {
    outer: while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })

      while (true) {
        const sep = buf.search(/\r?\n\r?\n/)
        if (sep === -1) break
        const matched = buf.slice(sep).match(/^\r?\n\r?\n/)
        const sepLen = matched ? matched[0].length : 2
        const frame = buf.slice(0, sep)
        buf = buf.slice(sep + sepLen)
        if (!frame.trim()) continue

        const { event, data } = parseSseFrame(frame)
        if (event === 'done') {
          break outer
        }
        handleFrame(event, data)
      }
    }

    const tail = decoder.decode()
    if (tail) buf += tail
    if (buf.trim()) {
      const { event, data } = parseSseFrame(buf)
      if (event && event !== 'done') handleFrame(event, data)
    }
  } finally {
    try {
      reader.releaseLock()
    } catch (_) {
      /* ignore */
    }
  }

  // 兜底：如果 delta 一个都没来，但 completed 拿到了完整答案
  if (!full && lastCompletedAnswer) {
    full = lastCompletedAnswer
    onChunk && onChunk(lastCompletedAnswer, full)
  }

  if (!full) {
    const stats = Object.fromEntries(seenEvents)
    // eslint-disable-next-line no-console
    console.error(
      '[coze] 本轮未拿到 answer 类型回复，下面是诊断信息：',
      {
        chatCompleted,
        conversationIdIn: conversationId || null,
        conversationIdCaptured,
        contentType: respContentType,
        eventCounts: stats,
        totalFramesParsed: Array.from(seenEvents.values()).reduce((a, b) => a + b, 0)
      }
    )
    const hint = '[未收到回复] Coze 智能体本轮没有产生有效回答，请打开浏览器控制台查看 [coze] 诊断日志。'
    onChunk && onChunk(hint, hint)
    return hint
  }

  return full
}

/**
 * 从一帧 data JSON 中提取助手文本：
 *   - role 必须是 assistant
 *   - type 若存在必须是 'answer'；缺失视为 answer（兼容某些事件不带 type）
 *   - content_type 若存在必须是 'text'；缺失视为 text
 *   - 否则返回 ''
 */
function pickAnswerContent(dataStr) {
  if (!dataStr) return ''
  let obj
  try {
    obj = JSON.parse(dataStr)
  } catch (_) {
    return ''
  }
  if (!obj || obj.role !== 'assistant') return ''
  if (obj.type !== undefined && obj.type !== '' && obj.type !== 'answer') return ''
  if (obj.content_type !== undefined && obj.content_type !== '' && obj.content_type !== 'text') return ''
  return typeof obj.content === 'string' ? obj.content : ''
}

/** 从错误事件 data 中尽量挖出可读信息 */
function extractError(dataStr) {
  if (!dataStr) return ''
  try {
    const obj = JSON.parse(dataStr)
    return (
      obj.msg ||
      obj.message ||
      (obj.last_error && (obj.last_error.msg || obj.last_error.message)) ||
      JSON.stringify(obj)
    )
  } catch (_) {
    return dataStr
  }
}

export default {
  getCozeConfig,
  isCozeEnabled,
  cozeStream
}
