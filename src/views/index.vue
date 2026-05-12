<!--
  首页 = 完整 AI 对话工作台（ChatGPT 风格）
  - 移除原 Hero / 卡片区，工作区直接占满主内容区域
  - 实际界面 / 状态由 src/views/ai/ChatHome.vue 负责
-->
<template>
  <div class="cp-home">
    <ChatHome />
  </div>
</template>

<script setup>
import ChatHome from '@/views/ai/ChatHome.vue'
</script>

<style lang="scss" scoped>
/* AppMain 把高度限制在 calc(100vh - 84px)（含 TagsView）；
   .cp-home 提供整页柔和底色与外边距，让 ChatHome 内部的卡片悬浮起来 */
.cp-home {
  width: 100%;
  height: 100%;
  min-height: calc(100vh - 120px);
  padding: 12px 16px 4px;
  box-sizing: border-box;
  background: linear-gradient(180deg, #f4f7fb 0%, #eef2f7 100%);
}

:global(html.dark) .cp-home {
  background: linear-gradient(180deg, #1a1d24 0%, #15181f 100%);
}

@media (max-width: 600px) {
  .cp-home {
    padding: 8px 8px 4px;
  }
}
</style>
