<script setup lang="ts">
defineProps<{
  company: string
  dataAsOf: string
}>()
</script>

<template>
  <v-app-bar flat height="64" color="surface" class="app-header">
    <div class="app-header__inner d-flex align-center w-100">
      <v-icon icon="mdi-truck-fast-outline" color="primary" size="24" class="me-3" />
      <span class="ff-title">{{ company }}</span>
      <span class="app-header__dot mx-3" aria-hidden="true" />
      <span class="ff-label text-muted">Operations Overview</span>
      <v-spacer />
      <span class="ff-caption text-muted">Data as of {{ dataAsOf }}</span>
    </div>
  </v-app-bar>
</template>

<style scoped>
.app-header {
  border-bottom: 1px solid rgb(var(--v-theme-border));
}

.app-header__inner {
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 32px;
}

.app-header__dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: rgb(var(--v-theme-border));
}
</style>
