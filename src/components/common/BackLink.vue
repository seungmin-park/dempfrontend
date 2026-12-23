<template>
  <RouterLink v-if="to" class="back-link" :to="to"><AppIcon name="arrowLeft" :size="18" />{{ label }}</RouterLink>
  <button v-else type="button" class="back-link" @click="$emit('back')"><AppIcon name="arrowLeft" :size="18" />{{ label }}</button>
</template>
<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router';
import AppIcon from './AppIcon.vue';
/** One look for every way back: a link when the destination is known, otherwise the owner decides on `back`. */
defineProps<{ label: string; to?: RouteLocationRaw }>();
defineEmits<{ back: [] }>();
</script>
