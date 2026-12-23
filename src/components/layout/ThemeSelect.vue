<template>
  <!-- A native select over the icon: familiar menu on every device, one control for screen readers. -->
  <label class="theme-select" title="화면 테마">
    <AppIcon :name="icons[theme]" />
    <select aria-label="화면 테마" :value="theme" @change="chooseTheme(($event.target as HTMLSelectElement).value as ThemePreference)">
      <option value="system">시스템 설정</option><option value="light">라이트</option><option value="dark">다크</option>
    </select>
  </label>
</template>
<script setup lang="ts">
import AppIcon from '@/components/common/AppIcon.vue';
import { useThemePreference, type ThemePreference } from '@/composables/useThemePreference';
const icons = { system: 'contrast', light: 'sun', dark: 'moon' } as const;
const { theme, chooseTheme } = useThemePreference();
</script>
<style scoped>
.theme-select { position: relative; display: grid; place-items: center; flex-shrink: 0; width: 44px; height: 44px; border-radius: 50%; color: var(--primary); }
.theme-select select { position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; opacity: 0; font-size: var(--text-callout); }
.theme-select select option { background: var(--elevated); color: var(--ink); }
.theme-select:has(:focus-visible) { outline: 3px solid var(--focus); outline-offset: -2px; }
@media (hover: hover) { .theme-select:hover { background: var(--primary-soft); } }
</style>
