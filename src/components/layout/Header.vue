<template>
  <header class="site-header"><div class="header-inner">
    <router-link class="brand" to="/" aria-label="DEMP 홈"><span class="brand-mark" aria-hidden="true">D<span></span></span>DEMP</router-link>
    <nav class="primary-nav" aria-label="주요 메뉴">
      <router-link v-for="item in sections" :key="item.name" :to="item.to" :aria-current="currentSection === item.name ? 'page' : undefined"><AppIcon :name="item.icon" :size="22" /><span>{{ item.name }}</span></router-link>
    </nav>
    <div class="header-account"><ThemeSelect /><template v-if="$store.state.Login.token"><router-link v-if="isAdmin" class="admin-entry button button-quiet" to="/admin">관리자</router-link><router-link to="/mypage" class="account-link" aria-label="마이페이지"><MemberBadge :username="$store.state.Login.username" /></router-link><button id="logout" class="button button-quiet" @click="logout">로그아웃</button></template><button v-else id="login" class="button button-primary" @click="redirectLogin">로그인</button></div>
  </div></header>
</template>
<script lang="ts">
import { computed, defineComponent, inject } from "vue";
import { routeLocationKey } from 'vue-router';
import AppIcon from '@/components/common/AppIcon.vue';
import ThemeSelect from './ThemeSelect.vue';
import MemberBadge from '@/components/common/MemberBadge.vue';
import { getGithubLoginUrl } from '@/api/auth';
const sections = [
  { name: '공고', icon: 'briefcase', to: '/' },
  { name: '면접 질문', icon: 'message', to: { path: '/question', query: { orderBy: 'createdDate' } } },
  { name: '관심 공고', icon: 'heart', to: { path: '/mypage', query: { tab: 'saved' } } },
] as const;
export default defineComponent({
  name: "demp-header",
  components: { AppIcon, MemberBadge, ThemeSelect },
  props: { isAdmin: { type: Boolean, default: false } },
  setup() {
    const route = inject(routeLocationKey, null);
    /** Detail, editing and comparison pages keep the section they were opened from highlighted. */
    const currentSection = computed(() => {
      const path = route?.path ?? '';
      if (path === '/' || path.startsWith('/detail/')) return '공고';
      if (path.startsWith('/question')) return '면접 질문';
      if (path === '/compare' || (path === '/mypage' && route?.query.tab === 'saved')) return '관심 공고';
      return '';
    });
    return { sections, currentSection };
  },
  methods: {
    redirectGithubLogin() {
      getGithubLoginUrl().then((res) => {
        window.location.href = res.data;
      });
    },
    redirectLogin() {
      this.$router.push({path:"/login",
        query: { redirect: this.$router.currentRoute.value.fullPath}});
    },
    logout(){
      this.$store.commit("Login/logout");
      this.$router.push("/");
    },
  },
});
</script>

<style scoped>
.site-header { position: sticky; top: 0; z-index: 30; }
/* The glass lives on a pseudo-element: a filter on the header itself would capture the fixed tab bar. */
.site-header::before { content: ""; position: absolute; inset: 0; z-index: -1; border-bottom: 1px solid var(--glass-line); background: var(--glass); backdrop-filter: blur(24px) saturate(1.8); }
.header-inner { display: flex; align-items: center; gap: 28px; max-width: calc(var(--page-wide) + 64px); min-height: var(--bar-height); margin: 0 auto; padding: 4px 32px; }
.brand { display: inline-flex; align-items: center; gap: 9px; min-height: 44px; color: var(--ink); font-size: var(--text-title-3); font-weight: 700; letter-spacing: -.03em; }
.brand-mark { position: relative; display: grid; place-items: center; width: 30px; height: 30px; border-radius: var(--radius-tiny); background: var(--primary-fill); color: var(--on-fill); font-size: var(--text-body); line-height: 1; }
.brand-mark span { position: absolute; right: 4px; bottom: 4px; width: 5px; height: 5px; border-radius: 50%; background: currentColor; opacity: .6; }
.primary-nav { display: flex; gap: 4px; }
.primary-nav a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border-radius: var(--radius-pill); color: var(--muted); font-size: var(--text-subhead); font-weight: 600; white-space: nowrap; }
.primary-nav a svg { display: none; }
.primary-nav a[aria-current="page"] { color: var(--primary); }
.header-account { display: flex; align-items: center; gap: 4px; margin-left: auto; }
.header-account .button { min-height: 40px; padding: 6px 14px; font-size: var(--text-subhead); }
.account-link { display: inline-flex; align-items: center; min-height: 44px; padding: 0 8px; border-radius: var(--radius-pill); }
.account-link .member-badge { max-width: 180px; }
@media (hover: hover) { .primary-nav a:hover, .account-link:hover { background: var(--primary-soft); } }
@media (max-width: 760px) {
  .header-inner { gap: 8px; padding: 4px 16px; }
  .primary-nav { position: fixed; left: 50%; bottom: calc(10px + env(safe-area-inset-bottom, 0px)); width: min(380px, calc(100% - 32px)); padding: 4px; border: 1px solid var(--glass-line); border-radius: var(--radius-pill); background: var(--glass); backdrop-filter: blur(24px) saturate(1.8); box-shadow: var(--shadow-float); transform: translateX(-50%); }
  .primary-nav a { flex: 1; flex-direction: column; justify-content: center; gap: 2px; min-width: 0; height: 48px; padding: 0 4px; border-radius: var(--radius-pill); font-size: var(--text-caption); line-height: 1.2; }
  .primary-nav a svg { display: block; }
  .primary-nav a[aria-current="page"] { background: var(--primary-soft); }
  .account-link { justify-content: center; min-width: 44px; padding: 0; }
  .account-link .member-badge > :deep(span:last-child) { display: none; }
}
@media (max-width: 360px) { .header-inner { padding-inline: 12px; } .brand-mark { display: none; } .header-account { gap: 0; } .header-account .button { padding-inline: 8px; } }
</style>
