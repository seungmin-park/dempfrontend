<template>
  <div ref="root" class="theme-select" @focusout="onFocusOut" @keydown.esc="onEscape">
    <button ref="trigger" type="button" class="theme-trigger" title="화면 테마" :aria-label="`화면 테마: ${current.label}`" aria-haspopup="menu" :aria-expanded="open" @click="open ? close() : show()" @keydown.down.prevent="show"><AppIcon :name="current.icon" /></button>
    <div v-if="open" ref="menu" class="popover theme-menu" role="menu" aria-label="화면 테마" @keydown="onMenuKey">
      <button v-for="option in options" :key="option.value" type="button" class="popover-option" role="menuitemradio" tabindex="-1" :aria-checked="option.value === theme" @click="choose(option.value)"><AppIcon :name="option.icon" :size="18" /><span>{{ option.label }}</span><AppIcon v-if="option.value === theme" name="check" :size="16" /></button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import { useThemePreference, type ThemePreference } from '@/composables/useThemePreference';
const options = [
  { value: 'system', label: '시스템 설정', icon: 'contrast' }, { value: 'light', label: '라이트', icon: 'sun' }, { value: 'dark', label: '다크', icon: 'moon' },
] as const;
const { theme, chooseTheme } = useThemePreference();
const current = computed(() => options.find(option => option.value === theme.value) ?? options[0]);
const root = ref<HTMLElement>(), trigger = ref<HTMLButtonElement>(), menu = ref<HTMLElement>(), open = ref(false);

async function show() {
  open.value = true;
  await nextTick();
  menu.value?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
}
/** Focus returns to the button only when the person is still using this menu. */
function close(restoreFocus = true) {
  open.value = false;
  if (restoreFocus) trigger.value?.focus();
}
function choose(next: ThemePreference) { chooseTheme(next); close(); }
function onEscape(event: KeyboardEvent) { if (open.value) { event.preventDefault(); close(); } }
function onMenuKey(event: KeyboardEvent) {
  const items = [...(menu.value?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
  const index = items.findIndex(item => item === document.activeElement);
  const target = { ArrowDown: (index + 1) % items.length, ArrowUp: (index - 1 + items.length) % items.length, Home: 0, End: items.length - 1 }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  items[target]?.focus();
}
function onFocusOut(event: FocusEvent) { if (open.value && event.relatedTarget instanceof Node && !root.value?.contains(event.relatedTarget)) close(false); }
function onOutsidePointer(event: Event) { if (open.value && event.target instanceof Node && !root.value?.contains(event.target)) close(false); }
onMounted(() => document.addEventListener('pointerdown', onOutsidePointer));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutsidePointer));
</script>
<style scoped>
.theme-select { position: relative; flex-shrink: 0; }
.theme-trigger { display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--primary); }
.theme-trigger[aria-expanded=true] { background: var(--primary-soft); }
.theme-trigger:focus-visible { outline-offset: -2px; }
.theme-menu { position: absolute; top: calc(100% + 8px); right: 0; display: grid; gap: 4px; width: 200px; }
.theme-menu span { flex: 1; }
@media (hover: hover) { .theme-trigger:hover { background: var(--primary-soft); } }
/* The button can sit mid-bar on narrow screens, so the menu lines up with the bar's edge instead. */
@media (max-width: 760px) { .theme-select { position: static; } .theme-menu { right: 16px; } }
</style>
