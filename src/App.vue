<script setup>
import { onMounted } from 'vue'
import { useThemeStore } from '@/stores/theme'
import AppNavbar from '@/components/AppNavbar.vue'

const theme = useThemeStore()
onMounted(() => theme.init())
</script>

<template>
  <AppNavbar />
  <div class="page">
    <RouterView v-slot="{ Component }">
      <Transition name="fade" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </div>
</template>
