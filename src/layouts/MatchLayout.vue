<!--
  @file MatchLayout.vue
  @brief 计时全屏布局
  @details 提供铺满视口、隐藏滚动的外壳，内部渲染计时页面。
-->
<template>
  <div class="present-shell">
    <RouterView />
  </div>
</template>
<style scoped>
.present-shell {
  width: 100vw;
  height: 100vh;
  margin: 0;
  padding: 0;
  overflow: hidden;
  background: var(--bg);
}
</style>
