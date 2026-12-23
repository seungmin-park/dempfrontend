<template>
  <div class="page discovery-page">
    <DiscoveryIntro />
    <section id="announcement-discovery" class="discovery-catalog" aria-label="공고 탐색">
      <AnnouncementHeader />
      <RecentAnnouncements :username="$store.state.Login.username" />
      <section class="announcement-list" aria-label="공고 목록"><AnnouncementList /></section>
    </section>
    <DiscoveryGuide />
  </div>
</template>
<script setup lang="ts">
import AnnouncementList from '@/components/announcement/AnnouncementList.vue';
import AnnouncementHeader from '@/components/announcement/AnnouncementHeader.vue';
import DiscoveryIntro from '@/components/announcement/DiscoveryIntro.vue';
import DiscoveryGuide from '@/components/announcement/DiscoveryGuide.vue';
import RecentAnnouncements from '@/components/announcement/RecentAnnouncements.vue';
</script>
