<template>
  <div class="halo-dock">
    <header class="halo-header">
      <h3>Follow Halo 🚀</h3>
      <button @click="close" class="close">✕</button>
    </header>
    <main class="halo-content">
      <p>
        Dock active on <b>{{ host }}</b>
      </p>
    </main>
  </div>
</template>

<script setup>
const host = window.location.hostname;
function close() {
  chrome.runtime.sendMessage({ type: "CLOSE_OVERLAY" });
}
</script>

<style scoped>
.halo-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #eee;
}

.close {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
}

.halo-content {
  padding: 16px;
  overflow: auto;
  height: calc(100vh - 56px);
}
</style>
