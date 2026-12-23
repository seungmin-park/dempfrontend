<template>
  <div class="discovery-guide">
    <section class="discovery-how" aria-labelledby="discovery-how-title">
      <h2 id="discovery-how-title">다음 기회까지, 세 단계면 돼요.</h2>
      <ol><li><h3>찾고 싶은 분야 선택</h3><p>새로운 일을 찾는다면 채용, 배움이 필요하다면 부트캠프를 선택하세요.</p></li><li><h3>내 조건으로 비교</h3><p>직무와 기술, 경력을 골라 좁히고 마음에 드는 공고는 저장해 두세요.</p></li><li><h3>원문에서 확인하고 지원</h3><p>로그인 후 상세 조건을 확인하고, 연결된 원본 모집 페이지에서 지원하세요.</p></li></ol>
      <router-link to="/question">면접 질문 둘러보기 <AppIcon name="arrowRight" :size="16" /></router-link>
    </section>
    <section class="discovery-faq" aria-labelledby="discovery-faq-title">
      <h2 id="discovery-faq-title">자주 묻는 질문</h2>
      <div class="discovery-faq-list">
        <details><summary>회원가입 없이 공고를 볼 수 있나요?<AppIcon name="chevron" :size="18" /></summary><p>목록은 가입 없이 둘러볼 수 있습니다. 상세 조회와 관심 공고 저장에는 로그인이 필요합니다. 로그인 후 원래 공고와 검색 조건으로 돌아옵니다.</p></details>
        <details><summary>DEMP에서 바로 지원하나요?<AppIcon name="chevron" :size="18" /></summary><p>지원은 공고에 연결된 원본 모집 페이지에서 진행합니다. 최종 조건과 제출 서류를 원문에서 확인하세요.</p></details>
        <details><summary>공고는 어떻게 확인하나요?<AppIcon name="chevron" :size="18" /></summary><p>운영자가 출처를 확인하고 핵심 조건을 정리합니다. 확인 이후 내용이 변경될 수 있으므로 지원 전 원문을 확인해 주세요.</p></details>
        <details><summary>관심 공고는 어디서 볼 수 있나요?<AppIcon name="chevron" :size="18" /></summary><p>공고의 관심 공고 버튼을 누르면 저장할 수 있습니다. 로그인한 뒤 마이페이지의 관심 공고에서 모아볼 수 있어요.</p></details>
        <details><summary>교육 과정은 모두 무료인가요?<AppIcon name="chevron" :size="18" /></summary><p>과정마다 비용과 지원 대상이 다릅니다. 교육비 필터와 상세 조건을 비교하고, 지원금과 자부담은 원문에서 확인하세요.</p></details>
        <details><summary>저장한 공고가 마감되면 어떻게 되나요?<AppIcon name="chevron" :size="18" /></summary><p>마감된 공고도 관심 목록에 남습니다. 비공개 또는 삭제된 공고는 이용 불가 상태로 안내합니다.</p></details>
      </div>
    </section>
  </div>
</template>
<script setup lang="ts">
import AppIcon from '@/components/common/AppIcon.vue';
</script>
