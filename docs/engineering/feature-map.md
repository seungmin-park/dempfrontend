# 기능 지도

질문 조회수: 상세 진입은 `viewQuestion`으로 집계하며, 편집 입력 복원은 `getQuestionDetail`의 `recordView=false`로 순수 조회한다. 서버 응답의 hits만 표시한다. API 계약/상세 렌더링 테스트와 headless 브라우저/Spring의 진입·새로고침·편집·목록 재조회로 검증한다.

| 기능 | 사용자 경로 | UI 상태 소유자 | 검증 |
|---|---|---|---|
| 질문·답변 반응 | `/questions/-1` → 추천/비추천 → 새로고침 | `useContentReaction` (readonly 상태·선택 명령) | 타입 부정 계약/Vitest/개발·배포 Playwright + 실제 Spring/headless 브라우저 |
| 답변 페이지·단건 저장 | 질문 상세 → 첫 20건 → 더 보기·작성 → 저장 → 새로고침 | `useQuestionAnswers` (readonly 목록·커서·입력·요청 세대) | 공개 상태/컴포넌트 테스트 + 두 Playwright 프로젝트 + 실제 Spring 화면 |
| 태그 입력·선택 필터 | 질문 작성/편집 → 태그 추가·삭제, 상세 태그 → 목록 → 조건 해제 | `Hashtags` 입력 상태, 목록 필터의 원본은 route query | Vitest·CI 반응형 회귀 + headless 브라우저의 실제 클릭·간격 assertion |
| 본인 질문 편집 | `/questions/:questionId` → 편집 → `/questions/:questionId/edit` → 저장·재조회 | `QuestionWrite` 조회/입력/저장 및 요청 세대, 서버가 작성자 권한 소유 | Vitest·CI development/production fixture + 실제 Spring/H2 저장·반응 보존 |
| 관리자 footer | 비회원·일반회원 숨김 → 서버 `/api/admin/me` 성공 후 표시 → 로그아웃 숨김 | `useAdminAccess` readonly 판정, 서버가 최종 관리자 권한 소유 | `AppAdminAccess.spec.js` 지연 응답 포함 + headless 브라우저 세 역할 |
| 채용 고용 형태 | 관리자 등록/수정 → 미확인·정규직·계약직·두 인턴 선택 → 목록·상세 재조회 | `AdminAnnouncementEditor` 입력, 서버 Announcement 상태 규칙, `AnnouncementAudience` 공통 표현 | 단위·CI fixture + headless 브라우저 저장/조회; backend 실제 MySQL 25 assertions |
| 기술 스택·변경 이력 | 전체 선택 칩 클릭 → 저장/재조회, 이력 보기 → 날짜/작성자/상태·제목 | 기존 native checkbox와 관리자 editor; history는 서버 순서 그대로 표현 | 단위·CI 반응형 회귀 + headless 브라우저 320/390/1440px 치수/화면 |
| 공고 검색 필터 | `/` → 직무/기술 검색·선택 → 모집 상태/정확한 경력 → 조건 해제·뒤로 이동 | route query가 적용 조건의 원본, Header가 검색/연차 초안·단일 패널을 소유 | `AnnouncementFilters`/`AnnouncementFilterPanels` + development/production CI + headless 브라우저/Spring 결과·6개 폭 |
| 공고 카드 밀도·회사/직무 | 목록 → 회사/직무·제목·모집/고용·기술/마감 → click/Enter 상세 → 목록 복귀 | `AnnouncementList` 기존 조회/페이지/상세 이동, card scoped CSS 표현 | `AnnouncementPresentation` + 6개 폭 CI/headless 브라우저의 56px 이미지·글자 크기·간격·자연 줄바꿈; [기록](../announcement-card-density.md) |
| 목록 복귀·남은 시간·결과 없음 | 목록 스크롤 → 상세 → 뒤로/검색 결과로 돌아가기 → 같은 페이지·공고 포커스; 마감 '오늘 18:00'·'N일 남음'; 빈 결과의 '○○ 빼고 보기' | `router/listReturn`(history 항목별 기록), `AnnouncementList` 복원, `deadlineSummary`, `useRelaxedSearchSuggestions`(size 1 확인·요청 세대) | 단위 + `announcement-return`·`announcement-empty-relaxation` E2E; [기록](../plans/announcement-discovery-continuity-and-comparison.md) |
| 상세 지원 준비·최근 본 공고 | 상세 핵심 조건 `<dl>`·따라오는 지원 바·링크 복사·마감 `.ics`·기술 태그 면접 질문 → 목록 위 최근 본 공고 | `AnnouncementDetail` 표시(현재 모집 상태는 `recruitmentState`가 정하고 `AnnouncementAudience` 배지 줄 slot에 배지로 표시), `deadlineCalendar`, `RelatedQuestionLinks`, `useRecentAnnouncements`(계정별 localStorage) | 단위 + `announcement-detail-actions`·`announcement-return` E2E |
| 관심 공고 비교 | `/mypage?tab=saved` → 비교에 담기(최대 4) → `/compare?ids=` → 새로고침·열 빼기·돌아가기 | MyPage가 `?compare=` 소유, `SavedAnnouncements` props/event, `useAnnouncementComparison`(열별 조회·404/실패 구분), `comparisonRows` | 단위 + `announcement-compare` E2E |
| 반응형 간격·텍스트 표시 | 공고 목록·상세, 질문 목록·상세·작성, 인증, 관리자 목록·등록 | 공통 CSS + MarkdownEditor 내부 CSS | `responsive-layout.spec.js` + Codex 실제 로컬 화면 |

## 답변 페이지·저장

부모 `views/question/QuestionDetail.vue`는 route의 질문 ID와 인증 store의 username을 props로 전달한다. `QuestionAnswer.vue`는 렌더링과 입력/클릭을 맡고, `useQuestionAnswers`가 초기 조회·더 보기·저장·오류·질문 이동을 조정한다. `answers.ts`는 페이지 GET과 객체 1건 POST를 담당한다.

더 보기와 저장은 각각 연타를 막으면서 동시에 실행할 수 있다. 응답 도착 시 현재 목록에 ID 기준으로 병합해 저장한 답변·이미 표시한 반응을 보존한다. 저장 성공에만 해당 입력을 비우며, 더 보기 실패에는 목록·입력·커서를 유지해 같은 커서로 재시도한다. 질문 이동/unmount는 이전 세대의 응답을 버린다. 화면 개수는 전체 건수가 아닌 ‘표시된 답변’이다. `data-test="answer-load-more"`와 `answer-more-error`가 더 보기의 안정적인 selector다.

## 질문·답변 반응

`QuestionDetail.vue`/`QuestionAnswer.vue`는 대상과 현재 수치를 `ContentReactionControl`에 건넨다. `ContentReactions.vue`는 버튼과 이벤트만 담당한다. `useContentReaction.ts`가 저장 중 차단·확정된 값·실패 안내·화면 이동 후 지연 응답 폐기를 맡고, `src/api/reactions.ts`가 PUT을 수행한다. 최종 회원별 값과 집계의 소유자는 서버 `ContentReactionService`/DB다.

전제: local Spring/H2 + Vite 개발 서버 + 일반 회원 로그인. 안정적인 selector는 `button[aria-label^="추천"]`, `button[aria-label^="비추천"]`, `aria-pressed`다. 같은 버튼을 다시 눌러 취소하고 새로고침 후 유지되는지 확인한다. 저장 실패에는 오류 안내와 재시도가 필요하다.

`npm run verify`는 화면·상태 단위 테스트, 타입·경계·lint·build와 API fixture를 이용한 development/production 브라우저 흐름을 실행한다. 예상하지 않은 Vue 경고는 단위·브라우저 검사 모두 실패이며, 각 브라우저 흐름의 빈 경고 수집 증거를 확인한다. 실제 Spring 저장은 headless 브라우저에서 별도로 검증한다. 구체적인 시작·종료·근거: `.agents/skills/verify-dempfrontend/SKILL.md`, [CI 운영](ci-and-delivery.md), 백엔드 지도: [DEMP 기능 지도](https://github.com/seungmin-park/demp/blob/main/docs/engineering/feature-map.md).

## 반응형 간격 검증

320·390·640·768·1024·1440px에서 가로 넘침, 입력 폭, 버튼 간격, 긴 텍스트의 줄바꿈, 짧은 본문의 높이를 확인한다. `npm run verify`로 build와 전체 화면 검사를 실행한다. API fixture에 기반한 화면 검증이며 서버 저장 검증이 아니다. 실행 근거와 실제 화면 확인은 [화면 간격 작업 기록](../responsive-spacing-verification.md)에 있다.

## 계정별 로그인 제한

`/login` → 기존 계정의 15분 내 실패 5회 → 429·Retry-After → 입력 보존·대기 안내. 최종 제한 상태는 Member DB, 인증/commit은 MemberService, 표시 상태는 LoginForm이 소유한다. 정상 로그인·시간 경계·DB 재조회·동시 요청·두 독립 컨텍스트·HTTP/CORS·단위/개발·배포 브라우저와 실제 Spring 화면을 함께 검증한다.

모집 상태: `recruitmentState`가 한국 시각의 기간 경계를 판단하고 `useRecruitmentTime`이 1초마다 표시를 갱신한다. 목록은 30초/탭 복귀 재조회, 실패 시 이전 목록 보존. 관리자 초안은 분야·기술·일정 null을 허용하며 공개·검토 요청에 필수 검증을 적용한다. `RecruitmentFactsFields`는 직무별 조건, `CompensationFields`는 YEAR/MONTH 단위를 표현한다.

## 마이페이지

`/mypage` → `MyPage` → `useMemberAccount` → `members` API. 로그인 아이디/회원 구분 조회, 닉네임 수정 및 현재 비밀번호 확인 후 변경. 실패 입력 유지, 사용자별 닉네임 초안 복귀, 이전 응답 폐기, 비밀번호 성공 시 비밀 입력/세션 삭제. `MyPage.spec.js`, `member-account.spec.js`를 공용 verify에서 실행한다. 실제 Spring/H2 저장 검증은 별도 headless 브라우저 흐름으로 확인한다.

관리자 진입은 App의 기존 useAdminAccess 검증 결과를 Header props로 전달한다. 헤더는 권한을 판단하거나 별도 API를 호출하지 않는다. 일반 회원은 마이페이지, 서버 확인된 관리자는 별도 `/admin` 링크와 기존 운영 화면을 사용한다. AppAdminAccess와 admin E2E에서 일반 회원/위조 localStorage/로그아웃/지연 응답을 확인한다.

- 2026-10-15: [잘리지 않는 공고 로고](../plans/uncropped-announcement-thumbnails.md). CompanyImage가 원본 비율·전체 표시·중앙 정렬·흰 배경·6px 여백을 소유하고 부모는 영역 크기를 소유한다. 목록 cover 설정을 제거한다. 390/1440px 실제 브라우저에서 목록·상세·추천의 가로 로고 로딩과 표시를 검증한다.

- 2026-10-15: [날짜·시간 분리 입력](../plans/recruitment-date-and-time-entry.md). 날짜와 시각은 별도 입력으로 받고 완성된 값만 부모에 전달한다. 날짜 변경은 기존 초를 보존하고 마감 버튼은 명시적으로 23:59:00을 선택한다. 일부 입력은 유지하면서 남은 칸을 required로 안내한다. 기존 JSON/DB 시간 필드는 유지한다.

- 2026-10-15: [운영 목록의 게시 상태 필터](../plans/admin-announcement-status.md). 화면의 상태 선택은 URL과 API로 전달하고 저장소에서 페이지 분할 전에 필터링한다. 공개 조회의 PUBLISHED 경계는 유지한다. 검색은 첫 페이지로 돌아가며 새로고침 조건을 복원한다.

- 2026-10-15: [기술 미기재 공고 저장](../plans/optional-announcement-technologies.md). 공고에 기술이 없으면 빈 선택을 유지한다. 프런트 검증·DTO·도메인의 기술 필수 조건만 제거한다. 분야·본문·출처·모집 일정 조건과 권한 검증은 유지한다. 공채 분류나 추정 기술을 추가하지 않는다.

- [마감 임박순 기본 정렬](../plans/deadline-first-announcements.md): 기본 DEADLINE을 URL·선택 표시·API에 일치시키고 명시적 LATEST를 보존한다.

- [운영 필터 즉시 적용](../plans/admin-filter-auto-apply.md): 공고 종류·게시 상태 change가 기존 search → URL → API 조회로 연결된다. 첫 페이지 복귀·다른 조건 유지·늦은 응답 무시는 AdminFilterAutoApply에서, 선택·새로고침·전체 해제는 admin E2E에서 확인한다.


## 관심 공고와 마감 방식

목록/상세 저장 → 미로그인 시 원래 검색·선택과 함께 로그인/가입 복귀 → 회원별 저장 API → 내 관심 공고 `/saved` → 재조회·해제. 모집 종료 공고는 유지하고 비공개/삭제는 내용 없는 이용 불가 항목으로 표시한다. 일시 지정 마감은 정확한 시각, 채용 시 마감/상시 모집은 명시적 방식과 수동 종료, 미확인은 별도 상태다. 가상 마감 시각을 만들지 않는다.

소유자: AnnouncementBookmarkService의 인증 ID·트랜잭션, AnnouncementBookmark/UNIQUE의 회원별 저장, RecruitPeriod/DeadlineMode의 마감 규칙. 프런트 useAnnouncementBookmarks는 저장 상태·연타·응답 경쟁·인증 복귀, useSavedAnnouncements는 내 목록·페이지·해제 복구, API 모듈은 HTTP, Vue는 표현을 맡는다.

검증: BookmarkHttpFlowTest의 실제 Spring/H2 HTTP·commit 재조회·동시성·회원 격리·비공개/삭제; RecruitmentDeadlineServiceTest의 validation·저장·모집 필터; AnnouncementBookmarkRestDocsTest의 MVC·인증·문서. 프런트 SavedAnnouncementsFeature/SavedAnnouncementList/useAnnouncementBookmarks/RecruitmentDeadlineMode 단위 및 saved-announcements.spec.js 개발/배포 fixture 브라우저. headless 브라우저 경로는 별도로 기록하며 테스트 파일 존재만으로 통과를 주장하지 않는다.

## 공고 탐색 홈과 공통 테마

`/` → 제목 → 기존 검색·필터 → 공고 목록 → 이용 안내(`DiscoveryGuide`) 순서다. 검색창과 첫 공고 제목은 390×844와 1440×900의 첫 화면 안에 있어야 한다. `DiscoveryIntro`/`DiscoveryGuide`는 안내 표현만, URL 조건과 서버 조회·관심 저장은 기존 컴포넌트/composable/API가 소유한다. 가상 공고나 임의 집계를 사용하지 않는다.

`components/layout/Header.vue`의 `주요 메뉴` 하나가 데스크톱에서는 상단 바, 760px 이하에서는 하단 탭 바로 표시된다. 화면 아래에 고정하는 요소는 `--dock-space`만큼 띄워 탭 바에 가려지지 않게 한다. 색·글자 크기·모서리는 `assets/styles/tokens.css`가 라이트/다크 값을 소유하고 컴포넌트는 토큰 이름만 쓴다. 반투명 효과는 상단 바와 탭 바에만 쓴다.

테마는 기본으로 시스템 설정을 따른다. 상단 바의 `ThemeSelect`에서 시스템 설정·라이트·다크를 고르면 `useThemePreference`가 이 기기의 `demp:theme`에 저장하고 `data-theme`을 바꾼다. 색 값은 `light-dark()` 한 줄에 두 모드를 함께 두므로 선택은 `color-scheme`만 바꾼다. `index.html`의 짧은 스크립트는 첫 화면이 다른 테마로 깜빡이지 않게 저장 값을 먼저 적용한다. 검증: `ThemeSelect.spec.js`, `theme-preference.spec.js`. `tokens.css` 밖에 색을 직접 적으면 `ThemeContrast.spec.js`가 파일과 값을 알려 주며 실패한다. 새 색이 필요하면 토큰을 추가한다.

같은 역할은 모든 화면에서 같은 요소를 쓴다. 새 화면을 만들 때도 아래 요소를 먼저 쓰고 화면별 모양을 다시 만들지 않는다.

| 역할 | 공용 요소 |
| --- | --- |
| 화면 안의 선택 탭 | `main.css`의 `.segmented` |
| 검색창과 옆의 선택 상자·버튼 | `main.css`의 `.search-bar`, `.search-field` |
| 이전 화면으로 가기 | `components/common/BackLink.vue`. 본문 왼쪽 위, `~로 돌아가기` |
| 목록 속 공고 | `components/announcement/AnnouncementCard.vue`. 홈과 관심 공고가 함께 쓴다 |
| 버튼으로 펼치는 목록(필터·해시태그·테마) | `main.css`의 `.popover`, `.popover-option`. 화면은 위치와 폭만 정한다. 640px 이하의 필터는 그림자 없이 본문 안에 펼친다 |
| 화면 폭 | `.page`(목록·표), `.page.page-reading`(읽기·쓰기·계정) |
| 모서리·글자 크기 | `tokens.css`의 `--radius-*`, `--text-*`. 페이지 배경 위 조작 요소는 알약, 카드 안 입력은 `--radius-control` |

`VisualConsistency.spec.js`가 토큰 밖의 값과 중복된 탭 스타일을 거절하고, `visual-consistency.spec.js`가 두 테마에서 실제로 그려진 모양을 화면끼리 비교한다.

검증: `ThemeContrast.spec.js`(두 모드의 글자 대비 4.5:1·포커스 3:1), `app-shell.spec.js`(첫 화면·탭 바·지원 버튼·현재 위치·로그인 복귀·다크 모드), `DiscoveryLanding.spec.js`, `discovery-landing.spec.js`, 기존 responsive suite. [작업 기록](../plans/apple-style-interface.md).

