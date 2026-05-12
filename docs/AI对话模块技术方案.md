# 清洁生产智慧审核管理平台 · AI 对话模块技术方案

> 版本：v1.1（2026-05）  
> 范围：首页 AI 对话工作台（自研 ChatGPT 风格 UI） + FastAPI（pcb/ai.py）流式接入 + 后续多模型/RAG/Agent 扩展点

> v1.1 变更摘要
>
> - 首页移除 Hero 横幅，整张首页（`src/views/index.vue`）由 `ChatHome.vue` 占满；
> - **对话 UI 不再依赖 `vue-advanced-chat`**：改为完全自研的 ChatGPT 风格布局（左侧会话栏 + 主区欢迎/对话页 + 底部胶囊输入框 + 建议词条）；
> - `vue-advanced-chat` 依赖与 `registerAdvancedChat()` 仍然保留，作为后续"群聊/多人协作"等场景的备用 UI；
> - 状态管理（`src/store/modules/ai.js`）、流式客户端（`src/api/ai/chat.js`）、vite 代理与 `.env` 变量保持不变。

---

## 1. 背景与目标

为「清洁生产智慧审核管理平台」首页提供常驻的 AI 助理，提供：

- 清洁生产审核流程问答与 Y_I/Y_II/Y_III 指数解释；
- 节能减排方案与改造建议；
- 后续扩展为「企业数据智能解读」「报告自动生成助理」「现场审核 Agent」等 Agent 能力的 UI 入口。

UI 借鉴 OpenAI ChatGPT 桌面端布局，由 Vue 3 + Element Plus 自研实现；后端复用 **`vue-fastapi-admin`** 中的 `pcb/ai.py`（OpenAI 兼容流式聊天网关），通过 vite 反向代理对接。

---

## 2. 总体架构

```mermaid
flowchart LR
  subgraph Browser
    Home["src/views/index.vue (full-bleed)"]
    Chat["src/views/ai/ChatHome.vue (ChatGPT 风格)"]
    Composer["components/ComposerInput.vue"]
    Api["src/api/ai/chat.js (fetch + ReadableStream)"]
    Store["src/store/modules/ai.js (sessions/context)"]
    Home --> Chat
    Chat --> Composer
    Chat --> Api
    Chat --> Store
  end

  subgraph Vite_Dev
    Proxy["/ai-api -> http://localhost:9999"]
  end

  subgraph FastAPI
    Route["POST /api/v1/ai/chat (ai.py)"]
    Stream["_stream_gitee_openai"]
    Provider["Gitee OpenAI-compat / 任意 OpenAI 兼容服务"]
    Route --> Stream --> Provider
  end

  Api -->|"fetch SSE"| Proxy --> Route
```

---

## 3. 目录结构

```
RuoYi-Vue3/
├─ vite.config.js                                   # /ai-api 代理
├─ .env.development | staging | production          # VITE_APP_AI_API
├─ src/
│  ├─ main.js                                       # 仍保留 registerAdvancedChat()（备用）
│  ├─ api/ai/chat.js                                # 流式聊天客户端
│  ├─ store/modules/ai.js                           # 多会话/上下文/RAG hook
│  └─ views/
│     ├─ index.vue                                  # 首页：仅一个 <ChatHome />
│     └─ ai/
│        ├─ ChatHome.vue                            # ChatGPT 风格自研对话面板
│        └─ components/ComposerInput.vue            # 胶囊输入框（auto-grow / Enter 发送 / Shift+Enter 换行）
└─ docs/AI对话模块技术方案.md                        # 本文件
```

---

## 4. 前端实现

### 4.1 vite 代理（`vite.config.js`）

```js
proxy: {
  '/dev-api': { target: 'http://localhost:8080', changeOrigin: true,
    rewrite: (p) => p.replace(/^\/dev-api/, '') },

  // AI 大模型代理：转发到 vue-fastapi-admin（pcb/ai.py 默认端口 9999）
  '/ai-api': {
    target: 'http://localhost:9999',
    changeOrigin: true,
    ws: false,
    rewrite: (p) => p.replace(/^\/ai-api/, '')
  }
}
```

`.env.development`：

```bash
VITE_APP_BASE_API = '/dev-api'
VITE_APP_AI_API   = '/ai-api'
```

`VITE_APP_AI_API` 的作用是把"AI 服务地址"和"主业务地址"解耦：

- 开发期：`/ai-api` → vite 代理到 `http://localhost:9999`；
- 生产期：通常由 nginx 把 `/ai-api/` 反代到 FastAPI；
- 也可以临时改成 `/dev-api`，把 AI 走 RuoYi Java 透传方案（见 §6.2）。

### 4.2 流式聊天客户端 `src/api/ai/chat.js`

要点：

1. **必须用原生 `fetch`**：浏览器侧 axios 不能增量读取 body。
2. 携带 `Authorization: Bearer <token>`，便于以后切到 Java 透传时无缝衔接。
3. **双协议兼容**：
   - 默认：`pcb/ai.py` 把 OpenAI `data: {...}\n\n` 帧拆成 **纯增量文本**，前端直接 `decode + concat`；
   - 防御：当 chunk 中出现 `data:` 时，按 SSE 帧分割并解析 `delta.content / delta.reasoning_content`。

接口签名：

```js
chatStream({ messages, model, temperature, top_p, max_tokens, extraBody, signal }, onChunk)
  -> Promise<string>  // 完整答案
```

### 4.3 状态管理 `src/store/modules/ai.js`

- `sessions: [{ id, title, model, messages, createdAt, updatedAt }]` — 历史会话列表；
- `currentSessionId` — 当前激活会话；
- `appendMessage(sessionId, msg)` — 追加 user / assistant；
- `patchLastAssistant(sessionId, delta)` — 流式增量补到最后一条 assistant；
- `buildContext(sessionId)` — 拼装 `[system, ...history.slice(-N)]`；
- `defaultSystemPrompt` — 清洁生产审核助理人设；
- `defaultModels` — 模型下拉候选；
- `defaultSuggestions` — 底部建议提示词条；
- 持久化：`localStorage`（key：`cp-ai-sessions`、`cp-ai-current`）。

预留 hook（详见 §7）：

```js
// TODO(rag):    在 buildContext 中调用 retrieve(query) 注入参考资料
// TODO(summary): 在历史超长时调用 summarize(history) 压缩为一条 system 备忘
```

### 4.4 对话面板 `src/views/ai/ChatHome.vue`（v1.1：自研 ChatGPT 风格）

整体布局借鉴 OpenAI ChatGPT 桌面版：

```
┌─ Sidebar (260px / 60px 折叠) ─┬─ Main ─────────────────────────────┐
│ ⊟  ✎新对话  🔍 搜索对话      │ [模型 ChatGPT v]  [Beta徽章]  [⚙][⟳]│
│                              │                                    │
│ 最近                          │   欢迎态：居中标题 + 输入 + 建议词    │
│  • 会话1   ⋯(重命名/删除)     │   对话态：消息流 + 底部胶囊输入        │
│  • 会话2                      │                                    │
│  • 会话3                      │                                    │
├─────────────────────────────  │                                    │
│ [头像] 用户 / 清洁生产审核助理 │                                    │
└──────────────────────────────┴────────────────────────────────────┘
```

关键交互：

- **欢迎态 / 对话态自动切换**：`aiStore.currentSession.messages.length === 0` 时显示居中欢迎页，否则进入消息流；
- **会话管理**：左侧列表点击切换；hover 出 ⋯ 菜单（重命名 / 删除），动作走 Element Plus 的 `ElMessageBox`；点击 ✎ 新对话；当前会话还没消息时复用，避免堆出大量空会话；
- **流式输出**：发送即先追加占位 `assistant` 消息（`content: ''`），随后在 `chatStream` 的 `onChunk` 中走 `aiStore.patchLastAssistant`；store 内用 **数组替换 + 展开运算符** 触发 Vue 响应式（`this.sessions = [...this.sessions]`）；
- **取消生成**：`AbortController.abort()`，由输入框右侧"停止"按钮触发，同时把 `[已停止生成]` 追加到当前 assistant 消息尾部；
- **模型切换**：顶部 `ChatGPT v` 风格下拉，写回 `aiStore.currentSession.model` + `aiStore.defaultModel` 并 `persist()`；
- **System Prompt**：右上角 ⚙ 弹出对话框编辑（textarea），保存写入 `aiStore.systemPrompt`；
- **建议词条**：欢迎态下显示 `defaultSuggestions`，点击直接 `onSubmit(text)`；
- **复制消息**：assistant 消息块右下显示复制按钮，调用 `navigator.clipboard.writeText`；
- **暗黑模式**：监听 `useSettingsStore().isDark`，给 `.cgpt` 加 `is-dark` 类，由 `<style scoped>` 中的 SCSS 变量分支接管；
- **响应式**：宽度小于 900px 时侧边栏自动折叠为 60px 图标栏；移动端建议词条变为竖排。

#### 子组件 `components/ComposerInput.vue`

- 圆形 `+` 按钮（附件入口，预留 disabled）；
- `<textarea>` 自动 grow（最大 8 行 / 192px）；
- Enter 发送、Shift+Enter 换行、IME 组词期间不触发发送（`compositionstart` / `compositionend`）；
- 右侧根据 `is-generating` 切换 ⏵发送 / ◼停止 按钮；
- 通过 `:global(.cgpt.is-dark) ...` 选择器在父级暗色态下覆盖样式，避免重复定义两套样式。

#### 极简 markdown 渲染

避免引入额外依赖，`ChatHome.vue` 自带极简渲染：

- 用正则切出 `\`\`\`lang ... \`\`\`` 代码块，渲染到 `<pre class="cgpt__code">`；
- 其余文本走 `renderInline()`：转义 HTML 后处理 `**粗体**` / `*斜体*` / `\`行内代码\`` / 链接 / `\n -> <br>`；
- 后续若需要表格 / 任务列表 / KaTeX 公式，可平滑替换为 `markdown-it`。

### 4.5 备用：Web Component `vue-advanced-chat`

为后续可能出现的"群聊审核协作"等场景，保留依赖与全局注册，**不在主对话面板中使用**：

```js
// vite/plugins/index.js
vue({
  template: { compilerOptions: { isCustomElement: (tag) =>
    ['vue-advanced-chat', 'emoji-picker'].includes(tag) } }
})

// src/main.js
import { register as registerAdvancedChat } from 'vue-advanced-chat'
registerAdvancedChat()
```

如果未来确定不再使用，可一并删除 `package.json` 依赖与上面这两段注册代码。

---

## 5. 后端接入：pcb/ai.py 协议

源码：`vue-fastapi-admin/web/src/views/cloud-audit/pcb/ai.py`  
注册：`web/src/views/cloud-audit/pcb/__init__.py`

```python
v1_router.include_router(ai_router, prefix="/ai")
```

注意：当前 **未** 添加 `dependencies=[DependPermission]`，开发期免登录方便联调；上线前需要至少加一层鉴权（最简单是按全局策略加上权限依赖；或在 RuoYi Java 侧透传，由 Java 层签发的 token 来鉴权）。

### 5.1 请求

```
POST {AI_API}/api/v1/ai/chat
Content-Type: application/json
Authorization: Bearer <RuoYi token>   # 可选，上线后建议必填
Accept: text/event-stream

{
  "messages": [
    { "role": "system",    "content": "..." },
    { "role": "user",      "content": "..." }
  ],
  "model": "gpt-oss-120b",
  "temperature": 0.7,
  "top_p": 0.7,
  "max_tokens": 1024,
  "stream": true,
  "extra_body": {}
}
```

### 5.2 响应

`Content-Type: text/event-stream; charset=utf-8`

> 关键点：`pcb/ai.py` 在服务端已经把 OpenAI 兼容协议的 `data: {json}\n\n` **拆成"纯增量文本"** 写回，每次 yield 的就是 assistant 实际新增的字符串。前端 **不要再做 SSE 帧解析**。

```
{增量1}{增量2}{增量3}...   # 浏览器 fetch().body.getReader() 读到的就是 UTF-8 文本流
```

兼容路径：

- 当上游不是 SSE（content-type 不是 `text/event-stream`）时，`ai.py` 会一次性 `yield` 全文；
- 当跳过 ai.py 直接对接 OpenAI 兼容服务时，前端 `chat.js` 会自动识别 `data: {...}\n\n` 帧并抽取增量。

### 5.3 上游配置

`vue-fastapi-admin/app/settings/config.py`：

```python
AI_API_BASE: str = "https://ai.gitee.com/v1"
AI_API_KEY:  str = os.getenv("AI_API_KEY", "...")
```

如需切换：直接改 `AI_API_BASE` / `AI_API_KEY`，或在 `_stream_gitee_openai` 中按 `model` 参数路由不同上游（见 §7.1）。

---

## 6. 鉴权 / CORS / 部署

### 6.1 开发期

| 端口 | 服务 | 备注 |
| --- | --- | --- |
| 8081 | RuoYi-Vue3 前端 | `npm run dev` |
| 8080 | RuoYi Java 后端 | `/dev-api` 透传 |
| 9999 | vue-fastapi-admin (FastAPI) | `/ai-api` 透传，运行 `python run.py` |

启动顺序建议：FastAPI → RuoYi Java → 前端（仅前端启动也能正常加载，AI 请求会因为 502 弹友好错误）。

### 6.2 鉴权方案二选一

- **方案 A：直连 FastAPI**（当前默认）  
  在 `pcb/ai.py` 的 `router.include_router` 上加 `dependencies=[DependPermission]` 或自定义 token 校验；前端 `chatStream` 已带上 `Authorization: Bearer <RuoYi token>`，可直接复用。
- **方案 B：RuoYi Java 透传**  
  在 Java 侧新增 `/system/ai/chat` 控制器，用 `WebClient` 把请求**透传**到 FastAPI，并以 SSE 形式返回；前端把 `VITE_APP_AI_API` 改为 `/dev-api`，从此走 RuoYi 全链路鉴权与日志。

### 6.3 生产部署

nginx 示例：

```nginx
location /ai-api/ {
  proxy_pass http://127.0.0.1:9999/;
  proxy_buffering off;            # 关键：关闭缓冲，保证流式
  proxy_cache off;
  proxy_set_header X-Accel-Buffering no;
  proxy_read_timeout 600s;
}
```

> 一定要关闭 nginx 的 `proxy_buffering`，否则 SSE 会被攒到一起一次性返回，体感上像"全文一闪而出"。

---

## 7. 默认 system prompt 与建议提示

system prompt（`store/modules/ai.js` 中的 `defaultSystemPrompt`，可在弹窗中改）：

> 你是「清洁生产智慧审核管理平台」的清洁生产审核助理。  
> 1) 严格依据《清洁生产促进法》、《重点行业清洁生产评价指标体系编制通则》(GB/T) 与生态环境部相关行业指南；  
> 2) 业务范围覆盖：清洁生产审核流程、Y_I/Y_II/Y_III 三级清洁生产指数计算、限定性指标判定、典型行业（PCB/钢铁/焦化/玻璃/家具/白酒/汽修）案例与节能减排方案；  
> 3) 回答要点要清晰分点，关键数值/限值需要给依据，必要时给出计算示例；  
> 4) 不要捏造法规条文与数据；不确定时显式声明，并请用户上传材料或补充数据。  
> 5) 请使用简体中文回答。

默认建议词条：

- 解释 Y_I / Y_II / Y_III 三级清洁生产指数的含义与计算公式
- PCB 行业的限定性指标有哪些？怎么判定是否达标？
- 我企业 COD 排放强度 0.6 kg/万元，水耗 12 m³/万元，请帮我估算清洁生产水平等级
- 给我一份钢铁行业「方案研制与实施」阶段的工作清单与交付物

---

## 8. 后续扩展点（已预留，逐步开启即可）

### 8.1 多模型 / 多 Provider

- 前端：`store/modules/ai.js` 的 `defaultModels` 已经是 `[ {id, label} ]` 数组结构；ChatHome 里头部已有模型下拉选择器。
- 后端：建议在 `pcb/ai.py` 增加 provider map，按 model 路由不同上游：

```python
# vue-fastapi-admin/.../ai.py（建议骨架）
PROVIDERS = {
  "gpt-oss-120b": {"base": settings.AI_API_BASE, "key": settings.AI_API_KEY},
  "DeepSeek-V3":  {"base": "https://api.deepseek.com/v1", "key": os.getenv("DEEPSEEK_KEY")},
  "Qwen2.5-72B-Instruct": {"base": "https://dashscope.aliyuncs.com/compatible-mode/v1",
                           "key": os.getenv("QWEN_KEY")},
}

def _resolve_provider(model: str) -> tuple[str, str]:
    cfg = PROVIDERS.get(model) or PROVIDERS["gpt-oss-120b"]
    return cfg["base"], cfg["key"]
```

### 8.2 上下文管理

- 当前实现：`buildContext` 取最近 `maxContextMessages` 条历史 + system；
- TODO：当历史超长时调用 `summarize(messages[0..n-2])`（可由后端 `/api/v1/ai/summarize` 提供）压缩为一条 system 备忘；
- TODO：消息打 token 计数，结合模型 `context_window` 做精细滑窗（可用 `tiktoken` 或简化字符长度估算）。

### 8.3 RAG（检索增强）

```js
// src/store/modules/ai.js -- buildContext()
// const refs = await retrieve(latestUserQuery)
// system += '\n\n参考资料：\n' + refs.map((r, i) => `[${i+1}] ${r.title}\n${r.snippet}\n来源：${r.source}`).join('\n\n')
```

后端建议：

```
POST /api/v1/ai/retrieve  { query, top_k }  -> [{title, snippet, source, score}]
```

数据来源：政策法规库、典型案例库、行业指南库（已在系统中存在的资源）。

### 8.4 function-calling / Agent 工具

- 前端 `chatStream` 已透传 `extra_body.tools`；
- 后端 `pcb/ai.py` 已支持把 `extra_body` 透传给上游；
- ChatHome 可以在 message 自定义 slot 内拦截 `<tool_call>` 块并以卡片渲染（vue-advanced-chat 支持具名 slot）。

候选清洁生产 Agent 工具（建议）：

| 工具名 | 描述 |
| --- | --- |
| `query_indicator` | 按行业/年份查询限定性指标限值 |
| `compute_y_index` | 入参企业指标值，输出 Y_I/Y_II/Y_III 与等级 |
| `lookup_scheme` | 按问题描述检索方案库，给出推荐方案 |
| `generate_audit_report` | 基于会话与库内方案生成 docx 审核报告 |

### 8.5 附件解析（OCR / PDF）

- 当前 `ComposerInput.vue` 已经放出 `+` 圆形按钮（`disabled`，hover 提示「敬请期待」）；
- 开启路径：
  1. 解除 `+` 按钮 `disabled`，弹出文件选择 / 拖拽区域；
  2. `POST /api/v1/ai/upload`（多文件）→ 服务端用 `pdfplumber` / OCR 抽出文本，返回 `{file_id, text}`；
  3. 把抽取文本以 `[附件 X] ...` 形式拼到 `user.content` 末尾，再走 `chatStream`；
  4. 在 `aiStore.sessions[*].messages[*]` 中加 `attachments: [{name, file_id}]`，渲染时在 user 气泡上方展示文件芯片。

### 8.6 流式取消 & 限流

- 前端：`AbortController` 已接入；
- 后端：在 `_stream_gitee_openai` 顶层 `try/except CancelledError`，捕获后主动 `await client.aclose()`；
- 限流：按 `(user_id, minute)` 维度做滑窗计数（可走 RuoYi Java Redis 实现，FastAPI 单纯接收转发即可）。

### 8.7 审计与日志

建议在 RuoYi Java 侧加表（DDL 草稿）：

```sql
CREATE TABLE sys_chat_session (
  id        VARCHAR(64) PRIMARY KEY,
  user_id   BIGINT,
  title     VARCHAR(255),
  model     VARCHAR(64),
  created_at DATETIME,
  updated_at DATETIME
);
CREATE TABLE sys_chat_message (
  id        BIGINT AUTO_INCREMENT PRIMARY KEY,
  session_id VARCHAR(64),
  role      VARCHAR(16),
  content   MEDIUMTEXT,
  tokens    INT,
  created_at DATETIME,
  INDEX idx_session (session_id, created_at)
);
```

调用链：前端 → Java 透传 → FastAPI → 上游模型；Java 在透传前后落库。

### 8.8 暗黑模式

- 已实现。`ChatHome.vue` 监听 `useSettingsStore().isDark`，给根元素加 `is-dark` 类；SCSS 通过 `&.is-dark` 分支提供整套深色配色（侧边栏 / 输入框 / 气泡 / 代码块）。

---

## 9. 防错清单（实现/二开请遵守）

1. `aiStore` 内修改 `sessions` 必须用 **整体替换 + 展开运算符**（`this.sessions = [...this.sessions]`），保证 Pinia 在持久化与组件层都触发响应式刷新。
2. 流式请求 **禁止用 axios**，必须 `fetch + ReadableStream`。
3. `<textarea>` 的 Enter 监听需要排除 IME 组词期（`compositionstart` / `compositionend`），否则中文输入回车会误触发发送（已在 `ComposerInput.vue` 中处理）。
4. 切换会话 / 关闭页面前，记得 `abortController.abort()`，不要把上一会话的 SSE 写到下一会话的最后一条 assistant 上。
5. 代理路径前缀 `/ai-api` 不能与 `/dev-api` 冲突，rewrite 必须显式去前缀。
6. nginx 必须 `proxy_buffering off`，否则 SSE 会变成"一次性返回"。
7. FastAPI 服务必须先 `python run.py` 起来（端口 9999），否则前端会拿到 502；前端会弹 Element-Plus 错误提示，不至于白屏。
8. `pcb/ai.py` 的 SSE body 已经被服务端拆成 **纯文本**，前端不要再尝试 `data: ...` 解析（除非你跳过 ai.py 直连上游）。
9. 当增加新模型时，后端 `_resolve_provider(model)` 与前端 `defaultModels` 必须同步维护。
10. `vue-advanced-chat` 已经从主面板下线，但仍保留全局 register；如果不再需要 ChatHome 之外的群聊场景，可以一并删除依赖与 `main.js` 中的注册行。

---

## 10. 验收 Checklist

- [x] 首页 Hero / 旧卡片区已下线，整页由 `ChatHome` 占满。
- [x] 侧边栏可折叠 / 展开，新对话 / 切换会话 / 重命名 / 删除均可正常工作；当前会话还没消息时点击「新对话」会复用而不是堆出空会话。
- [x] FastAPI(9999) + 前端(8081) 启动后，输入"什么是 Y_I 指数"，能看到 assistant 消息逐字增量出现；生成期间右下按钮变成停止键，点击可立即中断并打上 `[已停止生成]`。
- [x] Enter 发送、Shift+Enter 换行、IME 组词期间不会误发送。
- [x] 顶部模型下拉切换后，下次发送即用新模型；System Prompt 弹窗保存后立即生效。
- [x] 关闭 FastAPI 时前端能弹出友好错误（Element-Plus message），不白屏不报红框堆栈。
- [x] 暗黑模式切换时聊天面板配色随之变化（侧边栏 / 输入框 / 气泡 / 代码块全套覆盖）。
- [x] 刷新页面后历史会话仍在（localStorage 持久化）。
- [x] `npm run build:prod` 通过；ESLint 无报错。

---

## 11. 后续 TODO（按优先级）

| 优先级 | 任务 | 说明 |
| --- | --- | --- |
| P0 | 上线前给 `/api/v1/ai/chat` 加鉴权 | DependPermission 或 Java 透传二选一 |
| P0 | nginx 关 `proxy_buffering` | 否则上线后体验骤降 |
| P1 | RAG：政策法规 / 典型案例库 检索 | 为审核问答提供"可引用资料" |
| P1 | function-calling：`compute_y_index` 等工具 | 直接帮用户算指数与等级 |
| P2 | 多模型路由 + 模型成本面板 | 业务方按场景挑模型 |
| P2 | 会话落库 + 审计日志 | 合规与训练数据回流 |
| P3 | 附件解析（OCR / PDF） | 用户上传材料即可问答 |
| P3 | Agent 任务化 | 报告生成 / 现场审核流转 |
