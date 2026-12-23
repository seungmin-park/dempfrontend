<template>
  <section class="saved-page" :class="{ page: !embedded, 'saved-page-embedded': embedded }">
    <div class="page-heading"><h2>관심 공고</h2><p>저장한 공고를 다시 확인하세요. 모집이 끝난 공고도 보관됩니다.</p></div>
    <ul v-if="entries.length" class="saved-list">
      <li v-for="entry in entries" :key="entry.announcementId" class="saved-card">
        <AnnouncementCard v-if="entry.available && entry.announcement" :announcement="entry.announcement" :now="recruitmentNow" :to="`/detail/${entry.announcementId}`">
          <template #bookmark><BookmarkButton :saved="true" :busy="!!pending[entry.announcementId]" :enabled="!loading" :error="errors[entry.announcementId] || ''" @toggle="remove(entry.announcementId)" /></template>
          <template #footer><label class="compare-select"><input type="checkbox" data-test="compare-select" :checked="selected.includes(entry.announcementId)" :disabled="!selected.includes(entry.announcementId) && selected.length >= MAX_COMPARE" @change="emit('update:compareIds', toggleCompareId(selected, entry.announcementId))" />비교에 담기</label></template>
        </AnnouncementCard>
        <div v-else class="saved-unavailable"><h2>이용할 수 없는 공고</h2><p>공고가 비공개로 전환되었거나 삭제되었습니다.</p><BookmarkButton :saved="true" :busy="!!pending[entry.announcementId]" :enabled="!loading" :error="errors[entry.announcementId] || ''" @toggle="remove(entry.announcementId)" /></div>
      </li>
    </ul>
    <div v-if="selected.length" class="compare-bar" role="region" aria-label="비교할 공고">
      <span>{{ selected.length }}개 선택<template v-if="selected.length >= MAX_COMPARE"> · 최대 4개까지 비교할 수 있어요</template></span>
      <RouterLink v-if="selected.length >= 2" data-test="open-compare" class="button button-primary" :to="{ path: '/compare', query: { ids: selected.join(',') } }">비교하기</RouterLink>
      <span v-else>하나 더 고르면 비교할 수 있어요</span>
      <button type="button" class="compare-clear" @click="emit('update:compareIds', [])">선택 해제</button>
    </div>
    <p v-if="loading" class="state-panel" role="status">관심 공고를 불러오는 중입니다.</p>
    <div v-if="error" class="list-error" role="alert"><p>{{ error }}</p><button data-test="retry-saved" class="button button-secondary" :disabled="loading" @click="loadMore">다시 시도</button></div>
    <div v-else-if="!loading && !entries.length" class="empty-state" role="status"><AppIcon name="heart" :size="32" /><h2>저장한 공고가 없습니다</h2><router-link to="/" class="button button-primary">공고 둘러보기</router-link></div>
    <button v-if="hasNext && !error" class="button button-secondary saved-more" :disabled="loading" @click="loadMore">더보기</button>
  </section>
</template>
<script setup lang="ts">
const props = defineProps<{ embedded?: boolean; compareIds?: readonly number[] }>();
const emit = defineEmits<{ 'update:compareIds': [ids: number[]] }>();
const selected = computed(() => props.compareIds ?? []);
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useStore } from 'vuex';
import { MAX_COMPARE, toggleCompareId } from '@/presentation/announcementComparison';
import type { RootState } from '@/store/types';
import { useSavedAnnouncements } from '@/composables/useSavedAnnouncements';
import { useRecruitmentTime } from '@/composables/useRecruitmentTime';
import AppIcon from '@/components/common/AppIcon.vue';
import AnnouncementCard from '@/components/announcement/AnnouncementCard.vue';
import BookmarkButton from '@/components/announcement/BookmarkButton.vue';
const store = useStore<RootState>();
const { entries, loading, error, hasNext, pending, errors, loadMore, remove } = useSavedAnnouncements(() => store.state.Login.token, () => store.state.Login.username);
const { recruitmentNow } = useRecruitmentTime();
</script>
<style scoped>
.saved-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
.saved-card { min-width: 0; }
.saved-card > * { height: 100%; }
.saved-unavailable { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 18px; border-radius: var(--radius-card); background: var(--surface); box-shadow: var(--shadow-card); }
.saved-unavailable h2 { font-size: var(--text-body); }
.saved-unavailable p { color: var(--muted); font-size: var(--text-subhead); }
.saved-more { display: flex; margin: 24px auto 0; }
.saved-page .page-heading { margin-bottom: 16px; }
.saved-page .page-heading p { font-size: var(--text-callout); }
.compare-select { position: relative; z-index: 1; display: inline-flex; align-self: flex-start; align-items: center; gap: 8px; min-height: 44px; font-size: var(--text-subhead); cursor: pointer; }
.compare-select:has(input:disabled) { cursor: not-allowed; opacity: .6; }
.compare-bar { position: sticky; bottom: calc(var(--dock-space) + 8px); z-index: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin-top: 16px; padding: 12px 16px 12px 20px; border: 1px solid var(--line); border-radius: var(--radius-card); background: var(--elevated); box-shadow: var(--shadow-float); font-size: var(--text-subhead); }
.compare-bar > span:first-child { font-weight: 600; }
.compare-clear { min-height: 44px; margin-left: auto; border: 0; background: transparent; color: var(--primary); font-size: var(--text-subhead); }
@media (max-width: 640px) { .saved-list { grid-template-columns: minmax(0, 1fr); gap: 12px; } }
</style>
