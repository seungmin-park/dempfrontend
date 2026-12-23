<template>
  <BackLink label="돌아가기" @back="$router.go(-1)" />
</template>
<script lang="ts">
import { defineComponent } from "vue";
import BackLink from '@/components/common/BackLink.vue';
export default defineComponent({ components: { BackLink } });
</script>
