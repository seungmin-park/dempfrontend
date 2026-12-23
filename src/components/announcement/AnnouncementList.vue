<template>
  <BookmarkScope :ids="notices.map(notice => notice.id)" :token="$store.state.Login.token" :username="$store.state.Login.username" :intent-id="queryText($route?.query?.saveAnnouncement)" @login="loginToSave" @consume-intent="consumeSaveIntent" v-slot="bookmarks">
  <div class="results-heading">
    <h2>공고 목록 <span>{{ last ? '전체' : '지금까지' }} {{ notices.length.toLocaleString() }}개</span></h2>
    <label class="announcement-order">정렬
      <select aria-label="공고 정렬" :value="announcementSearchCondition.orderBy || 'DEADLINE'" @change="changeOrder">
        <option value="LATEST">최신 등록순</option><option value="DEADLINE">마감 임박순</option><option value="VIEWS">조회 많은 순</option>
      </select>
    </label>
  </div>
  <div ref="grid" class="job-grid" :aria-busy="loading">
    <article v-for="notice in notices" :key="notice.id" class="item job-card" :data-announcement-id="notice.id" tabindex="0" role="link" :aria-label="notice.title ?? '공고 상세'" @click="openAnnouncementDetail(notice.id)" @keydown.enter="openAnnouncementDetail(notice.id)">
      <div class="job-card-content">
        <div class="job-card-heading">
          <div class="item-image-box"><CompanyImage :src="notice.image" /></div>
          <div class="job-card-identity">
            <p v-if="notice.company" class="job-company">{{ notice.company }}</p>
            <span class="job-position">{{ formatPosition(notice.position) }}</span>
          </div>
        </div>
        <BookmarkButton :saved="bookmarks.saved(notice.id)" :busy="bookmarks.busy(notice.id)" :enabled="bookmarks.enabled(notice.id)" :error="bookmarks.error(notice.id)" @toggle="bookmarks.toggle(notice.id)" />
        <h2 class="notice-title">{{ notice.title }}</h2>
        <AnnouncementAudience :announcement="notice" />
        <p class="job-stack" aria-label="기술 스택">{{ formatLanguages(notice.language) }}</p>
        <div v-if="notice.announcementType === 'EDU' && notice.education" class="education-card-facts">
          <span v-if="notice.education.deliveryMode">{{ educationLabel('deliveryMode', notice.education.deliveryMode) }}</span>
          <span v-if="notice.education.region">{{ educationLabel('region', notice.education.region) }}</span>
          <span v-if="notice.education.commitment">{{ educationLabel('commitment', notice.education.commitment) }}</span>
          <span v-if="notice.education.learningStartDate">{{ notice.education.learningStartDate }} 개강</span>
        </div>
        <div class="job-card-facts">
          <span v-if="typeof notice.hits === 'number'" class="job-view-count" aria-label="공고 조회수">조회 {{ notice.hits.toLocaleString() }}</span>
          <span v-if="notice.announcementType === 'EDU'">{{ formatTuition(notice.payment) }}</span>
          <span aria-label="현재 모집 상태">{{ recruitmentLabels[recruitmentState(notice, recruitmentNow)] }}</span>
          <span v-if="!notice.recruitmentClosed" aria-label="모집 마감" class="job-deadline" :class="{ 'is-urgent': deadlineSummary(notice, recruitmentNow).urgent }">{{ deadlineSummary(notice, recruitmentNow).text }}</span>
        </div>
      </div>
    </article>
  </div>
  <div ref="listEnd" data-test="list-end" aria-hidden="true" class="list-end"></div>
  <div class="list-status">
    <p v-if="refreshError" role="status">{{ refreshError }} <button type="button" class="button button-secondary" @click="refreshRecruitment">다시 확인</button></p>
    <p v-if="loading" role="status" aria-live="polite" class="list-loading">{{ notices.length ? '다음 공고를 불러오고 있습니다…' : '공고를 불러오고 있습니다…' }}</p>
    <button v-if="!last && !error" :disabled="loading" data-test="load-more" @click="loadNextPage" class="button button-secondary">{{ loading ? '불러오는 중…' : '더보기' }}</button>
    <div v-if="error" role="alert" class="list-error">
      <AppIcon name="refresh" :size="30" /><h2>{{ error }}</h2>
      <p>{{ notices.length ? '지금까지 불러온 공고는 그대로 볼 수 있습니다.' : '일시적인 서버 오류이거나 네트워크 연결이 원활하지 않을 수 있습니다.' }}<br />잠시 후 다시 시도해 주세요.</p>
      <button class="button button-secondary" data-test="retry" @click="loadNextPage">재시도</button>
    </div>
    <p v-if="last && notices.length && !loading && !error" class="end-message" role="status">현재 조건의 공고를 모두 확인했습니다.</p>
    <div v-if="last && !notices.length && !loading && !error" class="empty-state" role="status" aria-live="polite">
      <AppIcon :name="emptyState.action === 'reset' ? 'search' : 'briefcase'" :size="32" />
      <h2>{{ emptyState.title }}</h2><p>{{ emptyState.description }}</p>
      <div v-if="emptyState.action === 'reset' && relaxedSuggestions.length" class="empty-relaxations">
        <p>조건을 하나만 빼면 볼 수 있는 공고가 있어요.</p>
        <button v-for="suggestion in relaxedSuggestions" :key="suggestion.key" type="button" class="button button-secondary" data-test="empty-relax" @click="applyRelaxation(suggestion.filters)">{{ suggestion.label }}</button>
      </div>
      <button v-if="emptyState.action === 'reset'" class="button button-secondary" data-test="empty-reset" @click="resetSearch">검색·필터 해제</button>
      <button v-else-if="emptyState.action === 'showAll'" class="button button-secondary" data-test="empty-show-all" @click="showAllRecruitment">마감 포함 전체 보기</button>
      <button v-else-if="emptyState.action === 'browse'" class="button button-secondary" data-test="empty-browse" @click="$router.push({ path: '/', query: {} })">전체 공고 보기</button>
    </div>
  </div>
  </BookmarkScope>
</template>
<script lang="ts">
import BookmarkScope from './BookmarkScope.vue';
import BookmarkButton from './BookmarkButton.vue';
import { bookmarkReturnPath } from '@/router/authReturn';
import { queryText } from '@/router/query';
import { rememberListReturn, takeListReturn, type ListReturnPoint } from '@/router/listReturn';
import { useRecruitmentTime } from '@/composables/useRecruitmentTime';
import { recruitmentState, recruitmentLabels, deadlineSummary } from '@/presentation/recruitment';
import { educationLabel } from '@/data/education';
import { formatTuition } from '@/presentation/compensation';
import type { AnnouncementSummary, AnnouncementFilters, JobPosition } from '@/types/api';
import { defineComponent } from "vue";
import type { DeepReadonly } from "vue";
import { markRaw } from "vue";
import { getAnnouncements } from "@/api/announcements";
import { announcementEmptyState } from '@/presentation/announcementStates';
import { useRelaxedSearchSuggestions } from '@/composables/useRelaxedSearchSuggestions';
import AppIcon from '@/components/common/AppIcon.vue';
import { filtersFromQuery, filtersToQuery } from '@/router/announcementFilters';
import { formatPosition } from '@/presentation/positions';
import { formatRecruitDate } from '@/presentation/announcement';
import { formatLanguages } from '@/presentation/announcement';
import AnnouncementAudience from './AnnouncementAudience.vue';
import CompanyImage from '@/components/common/CompanyImage.vue';
export default defineComponent({
  name: "demp-announcement",
  setup() { return { ...useRecruitmentTime(), ...useRelaxedSearchSuggestions(), recruitmentLabels }; },
  components: { BookmarkScope, BookmarkButton, AppIcon, AnnouncementAudience, CompanyImage },
  mounted() {
    this.announcementSearchCondition = { ...filtersFromQuery(this.$route?.query), page: 0 };
    this.emitter.on("announcementSearchCondition", this.onSearchCondition);
    if (typeof IntersectionObserver !== "undefined") {
      this.pageObserver = markRaw(new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting) && !this.error && !this.restoringPosition) this.loadNextPage();
      }, { rootMargin: "200px" }));
      this.pageObserver.observe(this.$refs.listEnd as Element);
    }
    const returnPoint = takeListReturn(this.$route?.fullPath ?? '/');
    if (returnPoint) this.restoreReturnPoint(returnPoint); else this.loadNextPage();
    this.refreshTimer = setInterval(this.refreshRecruitment, 30000);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
  },
  unmounted() {
    this.requestGeneration++;
    clearInterval(this.refreshTimer);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.pageObserver?.disconnect();
    this.emitter.off("announcementSearchCondition", this.onSearchCondition);
  },
  data() {
    return {
      notices: [] as AnnouncementSummary[],
      refreshTimer: undefined as ReturnType<typeof setInterval> | undefined,
      refreshing: false, refreshError: '',
      announcementSearchCondition: {
        announcementType: "" as AnnouncementFilters["announcementType"],
        positions: [] as JobPosition[],
        // languages: [],
        career: 0,
        payment: 0,
        title: "",
        page:0,
      } as AnnouncementFilters & { page: number },
      last:false,
      loading:false,
      error:null as string | null,
      requestGeneration:0,
      pageObserver:null as IntersectionObserver | null,
      restoringPosition:false,
    };
  },

  computed: { emptyState() { return announcementEmptyState(this.announcementSearchCondition); } },
  methods: {
    queryText,
    showAllRecruitment() { this.$router.push({ path: '/', query: filtersToQuery({ ...this.announcementSearchCondition, recruitmentStatus: '' }) }); },
    loginToSave(id: number) { this.$router.push({ path: '/login', query: { redirect: bookmarkReturnPath(this.$route?.fullPath || '/', id) } }); },
    consumeSaveIntent() { const query = { ...this.$route.query }; delete query.saveAnnouncement; this.$router.replace({ path: this.$route.path, query }); },
    educationLabel, formatTuition, recruitmentState, deadlineSummary,
    onVisibilityChange() { if (document.visibilityState === 'visible') this.refreshRecruitment(); },
    async refreshRecruitment() {
      if (this.loading || this.refreshing) return;
      const generation = this.requestGeneration;
      const condition = { ...this.announcementSearchCondition };
      this.refreshing = true;
      try {
        const refreshed: AnnouncementSummary[] = [];
        let last = false, pages = 0;
        for (let page = 0; page < Math.max(1, condition.page); page++) {
          const result = await getAnnouncements({ ...condition, page });
          if (generation !== this.requestGeneration) return;
          const ids = new Set(refreshed.map(item => item.id));
          refreshed.push(...result.data.content.filter(item => !ids.has(item.id)));
          pages = page + 1;
          last = result.data.last || !result.data.content.length;
          if (last) break;
        }
        this.notices = refreshed;
        this.last = last;
        this.announcementSearchCondition.page = pages;
        this.refreshError = '';
      } catch {
        if (generation === this.requestGeneration) this.refreshError = '최신 모집 상태를 확인하지 못했습니다. 기존 목록을 유지합니다.';
      } finally { this.refreshing = false; }
    },
    changeOrder(event: Event) {
      const orderBy = (event.target as HTMLSelectElement).value;
      if (orderBy !== 'LATEST' && orderBy !== 'DEADLINE' && orderBy !== 'VIEWS') return;
      this.$router.push({ path: '/', query: filtersToQuery({ ...this.announcementSearchCondition, orderBy }) });
    },
    applyRelaxation(filters: DeepReadonly<AnnouncementFilters>) { this.$router.push({ path: '/', query: filtersToQuery(filters) }); },
    resetSearch() {
      const type = this.announcementSearchCondition.announcementType;
      this.$router.push({ path: '/', query: type ? { type } : {} });
    },
    formatLanguages, formatPosition, formatRecruitDate,
    onSearchCondition(condition: AnnouncementFilters) {
      this.announcementSearchCondition = { ...condition, page: 0 };
      this.notices = [];
      this.last = false;
      this.error = null;
      this.refreshError = '';
      this.requestGeneration++;
      this.loading = false;
      this.clearRelaxedSearches();
      this.loadNextPage();
    },
    async loadNextPage(){
      if (this.last || this.loading) return;
      const generation = ++this.requestGeneration;
      this.loading = true;
      this.error = null;
      try {
        const result = await getAnnouncements({ ...this.announcementSearchCondition });
        if (generation !== this.requestGeneration) return;
        if (result.data.content.length) {
          const visibleIds = new Set(this.notices.map(notice => notice.id));
          this.notices.push(...result.data.content.filter(notice => {
            if (visibleIds.has(notice.id)) return false;
            visibleIds.add(notice.id);
            return true;
          }));
          this.announcementSearchCondition.page ++;
        }
        this.last = result.data.last || result.data.content.length === 0;
        if (this.last && !this.notices.length && this.emptyState.action === 'reset') {
          this.checkRelaxedSearches(this.announcementSearchCondition);
        }
      }
      catch {
        if (generation === this.requestGeneration) this.error = this.notices.length ? "다음 공고를 불러오지 못했습니다." : "공고를 불러오지 못했습니다.";
      } finally {
        if (generation === this.requestGeneration) {
          this.loading = false;
          await this.$nextTick();
          if (generation === this.requestGeneration && !this.last && !this.error && this.pageObserver) {
            this.pageObserver.unobserve(this.$refs.listEnd as Element);
            this.pageObserver.observe(this.$refs.listEnd as Element);
          }
        }
      }
    },
    async restoreReturnPoint(point: ListReturnPoint) {
      const condition = this.announcementSearchCondition;
      this.restoringPosition = true;
      try {
        while (this.announcementSearchCondition === condition && condition.page < point.pages && !this.last && !this.error) {
          const before = condition.page;
          await this.loadNextPage();
          if (condition.page === before) break;
        }
        if (this.announcementSearchCondition !== condition) return;
        await this.$nextTick();
        const card = (this.$refs.grid as HTMLElement | undefined)?.querySelector<HTMLElement>(`[data-announcement-id="${point.id}"]`);
        card?.scrollIntoView?.({ block: 'center' });
        card?.focus({ preventScroll: true });
      } finally {
        this.restoringPosition = false;
        // Observe again so automatic loading reflects the restored scroll position, not the one before it.
        if (this.pageObserver && !this.last && !this.error) {
          this.pageObserver.unobserve(this.$refs.listEnd as Element);
          this.pageObserver.observe(this.$refs.listEnd as Element);
        }
      }
    },
    openAnnouncementDetail(id: number){
      rememberListReturn(this.$route?.fullPath ?? '/', { pages: this.announcementSearchCondition.page, id });
      const query = this.$route?.query;
      this.$router.push(query && Object.keys(query).length ? { path: `/detail/${id}`, query } : `/detail/${id}`);
    },
  },
  watch: {
    '$route.query': { handler(query, previous) { if (JSON.stringify(filtersFromQuery(query)) !== JSON.stringify(filtersFromQuery(previous))) this.onSearchCondition(filtersFromQuery(query)); } },
  },
});
</script>
<style scoped>
.results-heading { flex-wrap: wrap; gap: 8px 12px; }
.announcement-order { display: flex; align-items: center; gap: 8px; color: var(--meta); font-size: var(--text-footnote); }
.announcement-order select { width: 150px; background-color: transparent; color: var(--primary); font-size: var(--text-subhead); font-weight: 500; }
.job-card { position: relative; min-width: 0; border-radius: var(--radius-card); background: var(--surface); box-shadow: var(--shadow-card); cursor: pointer; transition: transform .3s var(--ease), box-shadow .3s var(--ease); }
.job-card:active { transform: scale(.985); }
.job-card-content { display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 18px; }
.job-card-heading { display: flex; align-items: center; gap: 12px; min-width: 0; padding-right: 48px; }
/* Logos are drawn for white, so the tile stays white in both appearances. */
.item-image-box { flex: 0 0 56px; width: 56px; height: 56px; overflow: hidden; border: 1px solid var(--line); border-radius: 13px; background: #fff; }
.item-image-box :deep(.job-image-fallback) { font-size: 15px; letter-spacing: -.5px; }
.job-card-identity { min-width: 0; overflow-wrap: anywhere; }
.job-company { font-size: var(--text-callout); font-weight: 600; line-height: 1.4; }
.job-position { display: block; margin-top: 1px; color: var(--muted); font-size: var(--text-footnote); line-height: 1.5; }
/* The save control sits in the corner; its error message, when present, stays in the reading order. */
.bookmark-control { display: contents; }
.bookmark-control :deep(.bookmark-button) { position: absolute; top: 14px; right: 12px; width: 44px; padding: 0; background: transparent; }
.bookmark-control :deep(.bookmark-label) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.notice-title { font-size: var(--text-body); font-weight: 700; line-height: 1.45; letter-spacing: -.015em; overflow-wrap: anywhere; }
.announcement-audience { margin: 0; }
.job-stack { color: var(--muted); font-size: var(--text-subhead); line-height: 1.5; overflow-wrap: anywhere; }
.education-card-facts { overflow-wrap: anywhere; }
.job-card-facts { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 12px; margin-top: auto; color: var(--meta); font-size: var(--text-footnote); line-height: 1.5; }
/* The deadline is the one fact people act on, so it alone gets a filled shape and its own line. */
.job-card-facts::before { content: ""; order: -1; flex-basis: 100%; }
.job-deadline { order: -2; padding: 4px 11px; border-radius: var(--radius-pill); background: var(--neutral-soft); color: var(--ink); font-weight: 600; font-variant-numeric: tabular-nums; }
.job-deadline.is-urgent { background: var(--danger-soft); color: var(--danger); }
@media (hover: hover) { .job-card:hover { box-shadow: var(--shadow-float); } }
@media (max-width: 640px) { .job-card-content { gap: 10px; padding: 16px; } }
@media (prefers-reduced-motion: reduce) { .job-card:active { transform: none; } }
</style>
