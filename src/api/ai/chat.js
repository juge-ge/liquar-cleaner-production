/**
 * AI 大模型流式聊天客户端（前端统一入口）
 *
 * 当前支持两种 provider，由 VITE_APP_AI_PROVIDER 决定：
 *   1) 'coze' （默认）—— 直连 Coze 智能体，详见 ./coze.js
 *   2) 'local'        —— 走自家 FastAPI(ai.py)：POST {AI_API}/api/v1/ai/chat
 *
 * 对调用方（ChatHome.vue 等）暴露的签名保持不变：
 *   chatStream({ messages, model?, temperature?, top_p?, max_tokens?, extraBody?, signal }, onChunk)
 *
 * 'local' 协议说明：
 *   - 服务端已经把 OpenAI "data: {json}\n\n" 拆成纯文本增量，前端无需再解析 SSE 帧
 *   - 当上游不是 SSE 时，会一次性 yield 全文
 *   - 防御式兼容：若直接对接 OpenAI 兼容服务，能识别 "data: {...}\n\n" 帧并抽取 delta.content
 */

import { getToken } from '@/utils/auth'
import { cozeStream, isCozeEnabled } from './coze'

/** AI 服务前缀（由 vite proxy 或 nginx 反代） */
export function getAiBase() {
  return import.meta.env.VITE_APP_AI_API || '/ai-api'
}

/** 当前 provider：env 显式优先，未配置时若 Coze 凭证齐全则默认 'coze'，否则 'local' */
export function getAiProvider() {
  const explicit = (import.meta.env.VITE_APP_AI_PROVIDER || '').toString().trim().toLowerCase()
  if (explicit === 'coze' || explicit === 'local') return explicit
  return isCozeEnabled() ? 'coze' : 'local'
}

/**
 * 流式聊天
 *
 * @param {Object}      params
 * @param {Array}       params.messages       OpenAI 格式 messages
 * @param {string}      [params.model]        模型 id（默认 gpt-oss-120b，与 ai.py 一致）
 * @param {number}      [params.temperature]
 * @param {number}      [params.top_p]
 * @param {number}      [params.max_tokens]
 * @param {Object}      [params.extraBody]    透传给上游模型的扩展字段（function-calling、工具等）
 * @param {AbortSignal} [params.signal]       取消生成
 * @param {(chunk:string, full:string) => void} [onChunk] 每收到一段文本时回调
 * @returns {Promise<string>} 完整回答文本
 */
export async function chatStream(
  {
    messages,
    model = 'gpt-oss-120b',
    temperature = 0.7,
    top_p = 0.7,
    max_tokens = 1024,
    extraBody = null,
    userId,
    conversationId,
    onConversationCreated,
    signal
  } = {},
  onChunk
) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error('messages 不能为空')
  }

  if (getAiProvider() === 'coze') {
    return cozeStream(
      { messages, userId, conversationId, onConversationCreated, signal },
      onChunk
    )
  }

  const url = `${getAiBase()}/api/v1/ai/chat`
  const token = getToken && getToken()

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream, application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({
      messages,
      model,
      temperature,
      top_p,
      max_tokens,
      stream: true,
      extra_body: extraBody || {}
    }),
    signal
  })

  if (!resp.ok) {
    let detail = ''
    try {
      detail = await resp.text()
    } catch (_) {
      /* ignore */
    }
    const err = new Error(`AI 服务异常 (${resp.status}) ${detail || resp.statusText || ''}`.trim())
    err.status = resp.status
    throw err
  }
  if (!resp.body) {
    throw new Error('AI 服务未返回响应体（可能后端未启用流式）')
  }

  const reader = resp.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let full = ''
  let pending = ''

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      const text = decoder.decode(value, { stream: true })
      if (!text) continue

      // 分支 A：来自 ai.py 的纯文本增量（最常见）
      // 分支 B：直接对接 OpenAI 兼容服务时，可能拿到 "data: {...}\n\n" 帧
      if (text.includes('data:')) {
        pending += text
        // 标准 SSE 以 \n\n 分帧
        const parts = pending.split(/\n\n/)
        pending = parts.pop() || ''
        for (const part of parts) {
          const piece = extractSseChunk(part)
          if (piece) {
            full += piece
            onChunk && onChunk(piece, full)
          }
        }
      } else {
        full += text
        onChunk && onChunk(text, full)
      }
    }

    // flush 剩余
    const tail = decoder.decode()
    if (tail) {
      full += tail
      onChunk && onChunk(tail, full)
    }
    if (pending) {
      const piece = extractSseChunk(pending)
      if (piece) {
        full += piece
        onChunk && onChunk(piece, full)
      }
    }
  } finally {
    try {
      reader.releaseLock()
    } catch (_) {
      /* ignore */
    }
  }

  return full
}

/**
 * 解析一帧 SSE 数据（兼容直接对接 OpenAI 协议的情况）
 * 形如：
 *   data: {"choices":[{"delta":{"content":"你好"}}]}
 *   data: [DONE]
 */
function extractSseChunk(frame) {
  const lines = frame.split(/\n/)
  let collected = ''
  for (const raw of lines) {
    const line = raw.trim()
    if (!line || line.startsWith(':')) continue
    let payload = line
    if (line.startsWith('data:')) {
      payload = line.slice(5).trim()
    }
    if (!payload || payload === '[DONE]') continue
    // 试着按 JSON 解析
    try {
      const obj = JSON.parse(payload)
      const choice0 = obj && obj.choices && obj.choices[0]
      if (choice0) {
        const delta = choice0.delta || {}
        const piece =
          delta.reasoning_content ||
          delta.content ||
          (choice0.message && choice0.message.content) ||
          choice0.text ||
          ''
        if (piece) collected += piece
      }
    } catch (_) {
      // 不是 JSON，直接当文本
      collected += payload
    }
  }
  return collected
}

export default {
  getAiBase,
  getAiProvider,
  chatStream
}
