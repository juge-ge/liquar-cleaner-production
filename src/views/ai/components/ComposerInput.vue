<!--
  ComposerInput.vue —— ChatGPT 风格胶囊输入框
  - 支持 Enter 发送 / Shift+Enter 换行
  - textarea 自动生长，最多 8 行
  - 右侧根据 `is-generating` 切换 发送 / 停止 按钮
  - 不依赖 Element Plus 的 input，避免被全局尺寸/样式带跑
-->
<template>
  <div class="composer" :class="{ 'is-disabled': disabled && !isGenerating, 'is-generating': isGenerating }">
    <button class="composer__plus" type="button" title="附件（敬请期待）" disabled>
      <el-icon><Plus /></el-icon>
    </button>

    <textarea
      ref="taRef"
      class="composer__ta"
      :value="modelValue"
      :placeholder="placeholder"
      :rows="1"
      :disabled="disabled && !isGenerating"
      @input="onInput"
      @keydown="onKeyDown"
      @compositionstart="composing = true"
      @compositionend="composing = false"
    />

    <div class="composer__right">
      <button
        v-if="!isGenerating"
        class="composer__send"
        type="button"
        :class="{ 'is-active': canSend }"
        :disabled="!canSend"
        title="发送"
        @click="handleSend"
      >
        <el-icon><Promotion /></el-icon>
      </button>
      <button
        v-else
        class="composer__stop"
        type="button"
        title="停止生成"
        @click="$emit('stop')"
      >
        <span class="composer__stop-square"></span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, watch, onMounted } from 'vue'
import { Plus, Promotion } from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '询问任何问题…' },
  disabled: { type: Boolean, default: false },
  isGenerating: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue', 'submit', 'stop'])

const taRef = ref(null)
const composing = ref(false)

const canSend = computed(() => !!(props.modelValue && props.modelValue.trim()) && !props.isGenerating)

function onInput(e) {
  emit('update:modelValue', e.target.value)
  resize()
}

function onKeyDown(e) {
  if (e.key === 'Enter' && !e.shiftKey && !composing.value) {
    e.preventDefault()
    handleSend()
  }
}

function handleSend() {
  if (!canSend.value) return
  emit('submit', props.modelValue)
}

function resize() {
  const ta = taRef.value
  if (!ta) return
  ta.style.height = 'auto'
  const lineHeight = 22
  const max = lineHeight * 8 + 16
  ta.style.height = Math.min(ta.scrollHeight, max) + 'px'
}

watch(
  () => props.modelValue,
  () => nextTick(resize)
)

onMounted(() => {
  nextTick(resize)
})
</script>

<style lang="scss" scoped>
.composer {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  padding: 10px 12px;
  background: #ffffff;
  border: 1px solid #ececf1;
  border-radius: 24px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;

  &:focus-within {
    border-color: rgba(15, 76, 122, 0.45);
    box-shadow: 0 4px 18px rgba(15, 76, 122, 0.12);
  }

  &.is-disabled {
    background: #f7f7f8;
    cursor: not-allowed;

    .composer__ta {
      cursor: not-allowed;
    }
  }
}

.composer__plus {
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: #6b7280;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 0.15s ease;

  &:hover:not(:disabled) {
    background: #f0f0f5;
    color: #1f2933;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.composer__ta {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  resize: none;
  background: transparent;
  font-family: inherit;
  font-size: 14.5px;
  line-height: 22px;
  color: #1f2933;
  padding: 6px 4px;
  max-height: 192px;

  &::placeholder {
    color: #a1a7af;
  }
}

.composer__right {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  flex-shrink: 0;
}

.composer__send {
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 50%;
  background: #d4d4d8;
  color: #ffffff;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  transition: all 0.15s ease;

  &.is-active {
    background: #0f4c7a;
  }

  &:disabled {
    cursor: not-allowed;
  }

  &:not(:disabled):hover {
    transform: scale(1.05);
  }
}

.composer__stop {
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 50%;
  background: #1f2933;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background: #374151;
  }
}

.composer__stop-square {
  width: 12px;
  height: 12px;
  background: #ffffff;
  border-radius: 2px;
}

/* 在父级 .cgpt.is-dark 下覆盖深色样式（>>> deep） */
:global(.cgpt.is-dark) .composer {
  background: #23262b;
  border-color: #2c2f36;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.4);

  &:focus-within {
    border-color: rgba(155, 209, 255, 0.45);
    box-shadow: 0 4px 18px rgba(155, 209, 255, 0.12);
  }
}
:global(.cgpt.is-dark) .composer__ta {
  color: #e5e7eb;

  &::placeholder {
    color: #6b7280;
  }
}
:global(.cgpt.is-dark) .composer__plus {
  color: #9ca3af;

  &:hover:not(:disabled) {
    background: #2a2d33;
    color: #e5e7eb;
  }
}
:global(.cgpt.is-dark) .composer__send {
  background: #3b3f47;

  &.is-active {
    background: #1b6fa8;
  }
}
</style>
