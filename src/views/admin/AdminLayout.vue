<template>
  <section class="page admin-page">
    <div class="page-heading"><h1>운영 관리</h1><p>공고와 커뮤니티 콘텐츠를 한곳에서 관리하세요.</p></div>
    <AsyncState :loading="loading" :error="error" @retry="verifyAccess" />
    <template v-if="identity">
      <nav class="segmented admin-nav" aria-label="관리자 메뉴"><router-link v-for="item in menu" :key="item.to" :to="item.to" :aria-current="isCurrent(item.to, $route.path) ? 'page' : undefined">{{ item.label }}</router-link></nav>
      <p class="admin-account-note">개인 정보와 비밀번호는 <router-link to="/mypage">내 계정 관리</router-link>에서 변경할 수 있습니다.</p>
      <router-view />
    </template>
  </section>
</template>
<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { fetchAdminIdentity } from '@/api/admin';
import type { Member } from '@/types/api';
import AsyncState from '@/components/common/AsyncState.vue';
import { requestErrorMessage } from '@/presentation/requestError';
const loading = ref(true), error = ref(''), identity = ref<Member | null>(null);
const menu = [
  { to: '/admin', label: '운영 현황' }, { to: '/admin/announcements', label: '공고·부트캠프' }, { to: '/admin/announcement-reports', label: '오류 제보' },
  { to: '/admin/questions', label: '질문' }, { to: '/admin/answers', label: '답변' },
];
/** A posting being written or edited still belongs to its list; the overview matches only itself. */
const isCurrent = (to: string, path: string) => path === to || (to !== '/admin' && path.startsWith(`${to}/`));
let generation = 0;
async function verifyAccess() {
  const current = ++generation;
  loading.value = true; error.value = ''; identity.value = null;
  try {
    const admin = await fetchAdminIdentity();
    if (current === generation) identity.value = admin;
  } catch (reason) {
    if (current === generation) error.value = requestErrorMessage(reason).includes('권한') ? '관리자 권한이 필요합니다.' : requestErrorMessage(reason);
  } finally { if (current === generation) loading.value = false; }
}
onMounted(verifyAccess);
onBeforeUnmount(() => { generation++; });
</script>
