<script setup lang="ts">
defineProps<{
  company: string
  dataAsOf: string
}>()
</script>

<template>
  <v-app-bar flat height="64" color="primary">
    <div class="app-header__inner d-flex align-center w-100">
      <div class="app-header__mark" aria-hidden="true">
        <v-icon icon="mdi-chevron-double-right" color="accent" size="28" />
      </div>
      <span class="ff-title app-header__name">{{ company }}</span>
      <span class="app-header__dot mx-3" aria-hidden="true" />
      <span class="ff-label app-header__sub">Operations Overview</span>
      <v-spacer />
      <span class="ff-caption app-header__sub">Data as of {{ dataAsOf }}</span>
    </div>
  </v-app-bar>
</template>

<style scoped>
.app-header__inner {
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 32px;
}

.app-header__mark {
  display: grid;
  place-items: center;
  margin-right: 8px;
  margin-left: -6px;
}

.app-header__name {
  color: #fff;
  letter-spacing: 0.2px;
}

.app-header__sub {
  color: rgba(255, 255, 255, 0.78);
}

.app-header__dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.4);
}
</style>
