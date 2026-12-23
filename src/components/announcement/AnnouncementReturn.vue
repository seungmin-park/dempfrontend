<template><BackLink label="검색 결과로 돌아가기" @back="returnToResults" /></template>
<script lang="ts">
import { defineComponent } from 'vue';
import BackLink from '@/components/common/BackLink.vue';
export default defineComponent({
  components: { BackLink },
  methods: {
    /** Going back to the same list entry keeps its loaded pages and position; other entries open the list anew. */
    returnToResults() {
      const results = { path: '/', query: this.$route?.query ?? {} };
      const previous: unknown = window.history.state?.back;
      if (previous === this.$router.resolve(results).fullPath) this.$router.back();
      else this.$router.push(results);
    },
  },
});
</script>
