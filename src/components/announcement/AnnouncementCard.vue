<template>
  <article class="job-card">
    <div class="job-card-content">
      <div class="job-card-heading">
        <div class="item-image-box"><CompanyImage :src="announcement.image" /></div>
        <div class="job-card-identity">
          <p v-if="announcement.company" class="job-company">{{ announcement.company }}</p>
          <span class="job-position">{{ formatPosition(announcement.position) }}</span>
        </div>
      </div>
      <slot name="bookmark" />
      <h2 class="notice-title"><RouterLink v-if="to" :to="to">{{ announcement.title }}</RouterLink><template v-else>{{ announcement.title }}</template></h2>
      <AnnouncementAudience :announcement="announcement" />
      <p class="job-stack" aria-label="기술 스택">{{ formatLanguages(announcement.language) }}</p>
      <div v-if="announcement.announcementType === 'EDU' && announcement.education" class="education-card-facts">
        <span v-if="announcement.education.deliveryMode">{{ educationLabel('deliveryMode', announcement.education.deliveryMode) }}</span>
        <span v-if="announcement.education.region">{{ educationLabel('region', announcement.education.region) }}</span>
        <span v-if="announcement.education.commitment">{{ educationLabel('commitment', announcement.education.commitment) }}</span>
        <span v-if="announcement.education.learningStartDate">{{ announcement.education.learningStartDate }} 개강</span>
      </div>
      <div class="job-card-facts">
        <span v-if="typeof announcement.hits === 'number'" class="job-view-count" aria-label="공고 조회수">조회 {{ announcement.hits.toLocaleString() }}</span>
        <span v-if="announcement.announcementType === 'EDU'">{{ formatTuition(announcement.payment) }}</span>
        <span aria-label="현재 모집 상태">{{ recruitmentLabels[recruitmentState(announcement, now)] }}</span>
        <span v-if="!announcement.recruitmentClosed" aria-label="모집 마감" class="job-deadline" :class="{ 'is-urgent': deadline.urgent }">{{ deadline.text }}</span>
      </div>
      <slot name="footer" />
    </div>
  </article>
</template>
<script setup lang="ts">
import { computed, type DeepReadonly } from 'vue';
import { RouterLink } from 'vue-router';
import type { AnnouncementSummary } from '@/types/api';
import { educationLabel } from '@/data/education';
import { formatLanguages } from '@/presentation/announcement';
import { formatTuition } from '@/presentation/compensation';
import { formatPosition } from '@/presentation/positions';
import { deadlineSummary, recruitmentLabels, recruitmentState } from '@/presentation/recruitment';
import CompanyImage from '@/components/common/CompanyImage.vue';
import AnnouncementAudience from './AnnouncementAudience.vue';
/** The one card for a posting in any list. With `to` the title is a link that covers the card. */
const props = defineProps<{ announcement: DeepReadonly<AnnouncementSummary>; now: number; to?: string }>();
const deadline = computed(() => deadlineSummary(props.announcement, props.now));
</script>
<style scoped>
.job-card { position: relative; min-width: 0; border-radius: var(--radius-card); background: var(--surface); box-shadow: var(--shadow-card); cursor: pointer; transition: transform .3s var(--ease), box-shadow .3s var(--ease); }
.job-card:active { transform: scale(.985); }
.job-card-content { display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 18px; }
.job-card-heading { display: flex; align-items: center; gap: 12px; min-width: 0; padding-right: 48px; }
.item-image-box { flex: 0 0 56px; width: 56px; height: 56px; overflow: hidden; border: 1px solid var(--line); border-radius: var(--radius-control); background: var(--logo-tile); }
.item-image-box :deep(.job-image-fallback) { font-size: var(--text-subhead); letter-spacing: -.5px; }
.job-card-identity { min-width: 0; overflow-wrap: anywhere; }
.job-company { font-size: var(--text-callout); font-weight: 600; line-height: 1.4; }
.job-position { display: block; margin-top: 1px; color: var(--muted); font-size: var(--text-footnote); line-height: 1.5; }
/* The save control sits in the corner; its error message, when present, stays in the reading order. */
.job-card :deep(.bookmark-control) { display: contents; }
.job-card :deep(.bookmark-button) { position: absolute; z-index: 1; top: 14px; right: 12px; width: 44px; padding: 0; background: transparent; }
.job-card :deep(.bookmark-label) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.notice-title { font-size: var(--text-body); font-weight: 700; line-height: 1.45; letter-spacing: -.015em; overflow-wrap: anywhere; }
.notice-title a { color: inherit; }
.notice-title a::after { content: ""; position: absolute; inset: 0; border-radius: var(--radius-card); }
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
