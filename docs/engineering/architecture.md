# UI의 책임 경계

## 질문 조회수

`QuestionDetail`은 진입 때 `viewQuestion`을 호출하고 서버 hits를 렌더링한다. `QuestionWrite`는 `getQuestionDetail`로 입력을 복원하며 API 모듈이 `recordView=false`를 전달한다. API 모듈의 이름은 집계 요청과 순수 조회를 구분한다. 집계·트랜잭션·동시성의 소유자는 서버이며 UI는 별도의 조회수 상태나 증가 계산을 만들지 않는다. 기존 경로·응답 JSON·요청 세대 처리는 유지한다.

## 공고 카드

`AnnouncementList`는 기존 route query→API→페이지 누적과 인증/상세 이동을 조정한다. 카드의 회사·직무/제목/모집·고용/기술·마감은 서버 summary의 표시이며 새 상태를 소유하지 않는다. `AnnouncementAudience`와 `CompanyImage`의 props 계약을 유지한다. 카드 전용 CSS는 List의 scoped 영역에서 56px 썸네일·글자 크기·padding/gap·자연 줄바꿈을 소유한다. 제목/회사/교육 정보를 고정 높이로 자르지 않고 상세/관련 공고의 공통 스타일은 바꾸지 않는다. [실행 기록](../announcement-card-density.md).

## 공고 검색 필터

```text
Header의 선택/적용 이벤트 → route query → AnnouncementList → announcements API → 서버 조회
                              ↓
                    Header의 선택값·요약 복원
Header 화면 상태: 검색어·직접 연차 초안, 항목 검색, 단일 열린 패널
```

`filtersFromQuery`/`filtersToQuery`는 기존 URL 계약을 유지한다. 검색어 draft는 제출할 때, 직접 연차는 유효한 정수를 적용할 때만 route를 변경한다. 다른 필터 선택은 적용된 title을 사용해 미제출 초안이 서버 요청에 섞이지 않게 한다. `openFilter` 하나가 패널 전환·바깥 클릭·Esc를 소유하고 닫을 때 연차 초안을 버린다. 직무/기술 label·checkbox는 검색으로 숨긴 선택을 유지한다. Header에 HTTP 호출을 추가하지 않았고 List의 페이지 초기화·응답 세대 처리도 유지한다.

경력 `0`은 조건 해제, 양의 연차 N은 서버의 지원 연차 포함 검사다. 기존 유효한 20년 URL과 서버 Integer 범위를 유지하며 신입/고용 형태 조건으로 해석하지 않는다. 기술은 그룹 내 OR, 직무도 그룹 내 OR, 서로 다른 조건 그룹은 AND다. EDU는 기존 교육비/상세 조건을 유지하고 경력을 제거한다. 컴포넌트별 필터 CSS가 간격/높이를 소유하며 전역 span 또는 공백 문자로 정렬하지 않는다.

## 질문·태그·관리자 표시

```text
QuestionDetail ── 본인 편집 링크 ──► QuestionWrite ──► questions API ──► QuestionService/DB
                                    입력·응답 경쟁      HTTP           작성자 검사·저장
route query ──► QuestionTagFilters / QuestionControl / QuestionList
                 표시·해제             checkbox            조회
Login store ──► useAdminAccess ──► admin API ──► 서버 /api/admin/me
                     │ readonly 판정
                     └──► App footer
```

질문 편집은 기존 작성 컴포넌트를 재사용한다. `QuestionWrite`가 입력 복원·Markdown 변환·저장 중 차단·지연 응답 폐기를 조정하며 `questions.ts`만 HTTP PATCH를 실행한다. 편집 요청은 작성자 이름을 바꾸지 않는다. 화면의 본인 비교는 안내용이며 서버의 작성자 검사가 최종 권한이다. 태그 입력은 `initialTags`와 `disabled`를 받아 기존 `addHashtags` 이벤트로 전달한다. 필터는 URL을 원본으로 삼아 표시·checkbox·조회가 같은 조건을 읽는다.

`useAdminAccess`는 서버 권한 확인 중과 실패 시 false이며, 토큰/사용자 변경 시 판정을 비운다. 요청 세대를 비교해 로그아웃·계정 전환·unmount 뒤의 응답을 버린다. `App`은 읽기 전용 판정만 소비한다. 관리자 route guard와 서버 권한 검사는 각각의 진입·API 접근을 계속 보호한다.

공통 client는 현재 로그인과 같은 토큰으로 보낸 요청의 Axios 401에만 인증 만료를 알린다. 계정 교체/로그아웃 전에 보낸 요청의 늦은 401은 새 인증 상태를 비우지 않으며 요청 자체의 실패는 호출부에 전달한다. 서식 converter는 기존 u/table뿐 아니라 del도 HTML로 보존해 관련 없는 제목/태그 수정으로 취소선 의미를 잃지 않게 한다.

## 공고 입력과 공통 표시

```text
AdminAnnouncementEditor → announcements API → 서버 Announcement/DB
  고용 형태·날짜·checkbox 입력                 EMP/EDU 상태 규칙
서버 상세·목록·스크롤 → AnnouncementAudience → 경력/고용 형태 배지
서버 이력 배열 → editor의 이력 목록 → 날짜·작성자·상태 / 제목
```

고용 형태는 모집 대상과 별개이고 기존 null은 미확인이다. HTTP serializer는 EMP에만 값을 전달하며 서버도 EDU 값을 비운다. 공통 표현 컴포넌트가 목록/상세/관련 공고의 문구를 통일한다. 분 단위 날짜의 표시 값과 수정하지 않은 서버 정밀도는 editor가 조정한다. 기술 스택은 기존 native label/input과 저장 배열을 유지하고, 이력은 서버 순서/값을 표시만 하므로 새로운 상태 객체를 추가하지 않는다. CSS gap·padding·줄바꿈은 각각 해당 입력/목록 영역이 소유하며 공백 문자열이나 전역 span 규칙으로 정렬하지 않는다.

답변 페이지의 협력은 아래와 같다. 목록·커서의 변경 이유와 HTTP의 변경 이유를 분리하되 단순 위임 객체는 추가하지 않는다.

```text
QuestionDetail view → QuestionAnswer → useQuestionAnswers → answers API → AnswerService/DB
 route·인증 props       렌더링·이벤트       목록·입력·응답 경쟁      HTTP           영속 상태
```

`useQuestionAnswers`는 읽기 전용 상태와 입력/조회/저장 명령을 노출한다. 현재 목록을 기준으로 단건 prepend·페이지 append를 수행하고 이미 있는 ID를 우선한다. 실제 반응 확정 상태는 기존 keyed `ContentReactionControl`/`useContentReaction`에 남는다. props의 질문이 바뀌거나 unmount되면 요청 세대를 무효화한다. `getAnswers`의 before는 문자열이며 페이지 경계를 바이트 손실 없이 서버에 전달한다.

```text
QuestionDetail/Answer → ContentReactionControl → useContentReaction → reactions API → Spring
        props                     화면 상태·응답 경쟁       HTTP          영속 상태
```

`ContentReactions`는 표시·클릭 이벤트만 소유한다. 클릭 계약 `ReactionChoice`는 `RECOMMEND`/`DISLIKE`이며 현재 선택과 비교해 `NONE` 취소를 결정하는 객체는 `useContentReaction`이다. 깊은 읽기 전용 state/saving/error를 반환하므로 호출자가 서버 확정값을 덮어쓰는 코드는 컴파일이 거절한다. 서버 응답의 `ReactionType`은 여전히 `NONE`을 포함하며 HTTP 계약은 유지한다. `useContentReaction`은 진행·실패·라우트 전환과 늦은 응답을 정리한다. 서버 응답이 확정된 수치이며 Vuex 인증 store가 로그인 상태를 소유한다. `scripts/check-agent-contracts.mjs`는 SFC/TS AST로 다른 반응 API 실행 import, 화면의 직접 transport 접근, composable/API의 화면 역참조를 거절한다. 타입 import는 허용하며 계산된 동적 경로·간접 우회는 코드 리뷰 대상이다. [검증과 전달](ci-and-delivery.md)에 검사 범위·한계와 객체 책임을 기록했다. 단위·개발/배포 headless E2E와 실제 Spring 흐름을 함께 확인한다.

`validationComponents.ts`는 VeeValidate의 기존 컴포넌트에 타입이 있는 네이티브 HTML 속성을 보완하는 외부 라이브러리 경계다. runtime wrapper·추가 상태·새 검증 규칙을 만들지 않는다. 원래 props/event 타입을 유지하며 잘못된 속성 이름과 필드 이름 타입도 검사한다. 이를 모든 Vue 컴포넌트의 무제한 속성 허용으로 확대하지 않는다.


## 관심 공고 소유권

```text
BookmarkButton → useAnnouncementBookmarks → api/bookmarks → AnnouncementBookmarkController
SavedAnnouncements → useSavedAnnouncements ────────────────┘          ↓
AnnouncementBookmarkService → AnnouncementBookmarkRepository / MemberRepository / AnnouncementRepository
```

회원 ID는 principal만 사용한다. 동일 회원 저장은 회원 행 잠금과 UNIQUE로 직렬화한다. 공고 삭제 후 이용 불가 항목을 보존하므로 공고 ID에는 FK를 두지 않으며 내용은 공개 조회 시점에만 조립한다. 회원 FK는 회원 삭제 시 cascade한다. RecruitPeriod는 마감 방식과 일시의 모순을 거절하고 공개 검증은 확인된 마감 방식을 요구한다. 모집 상태 조회와 화면은 시작 전·수동 종료 우선 규칙을 공유한다.
