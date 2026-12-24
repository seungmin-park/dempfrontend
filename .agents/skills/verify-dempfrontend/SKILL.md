---
name: verify-dempfrontend
description: Verify DEMP Vue reaction flow, official documentation versions, and headless E2E.
---

# Verify DEMP frontend

**Browser visibility:** run every browser step below headless and inspect it with assertions and screenshots. Show a window, cmux pane or Chrome only when the user asks to see it in the current task.

## Restored announcement registration and time transitions

Use the existing admin editor, public detail and filtered list paths. Draft save/reload must preserve null position/dates and empty technologies; attempting PUBLISHED/REVIEW must identify missing required information without losing inputs. Verify `16:59:59` remains after calendar reselection. Check YEAR/MONTH in both admin and legacy write paths, role required/preferred/used conditions, work period, conversion notes and separate reference links. Secondary roles must survive multipart binding and a fresh backend read, not just local component state.

`recruitmentState` owns display rules and `useRecruitmentTime` owns its one-second clock/listener lifecycle. The list owns 30-second/visibility refresh with unchanged filters and loaded range; a failed refresh keeps previous results, and stale responses must not overwrite a new filter. Exact start and deadline are included in OPEN; manual close overrides time. Existing unit tests exercise these boundaries and error/race paths. The verifier covers development and production with API fixtures; it does not prove real DB behavior.

In a headless browser against real Spring, create a separate synthetic public record with a future start and near deadline. Leave detail and OPEN-filtered list open and assert state, action button and `.job-grid` card entry/exit using real elapsed time. Requery dates and manual flag before explicit manual close/unclose tests. Preserve screenshots and command assertions. At 320/390/1440px check added role selects >=44px and no horizontal overflow in admin/public views; Chromium passing alone does not cover WebKit. Follow the backend announcement HTTP contract verifier for schema/auth/header/persistence evidence, and distinguish external employer schedule updates from registered-date transitions.

Read [feature map](../../../docs/engineering/feature-map.md), [architecture](../../../docs/engineering/architecture.md), [official docs](../../../docs/engineering/official-docs.md), and this repository's `AGENTS.md`. The backend is a separate Git repository with its own verification skill.

## Doctor and automated checks

```sh
git status --short
git rev-parse HEAD
asdf exec node --version
npm ci
npx playwright install chromium
npm run verify
```

Read [CI and delivery](../../../docs/engineering/ci-and-delivery.md). The common verifier runs AST boundaries/probe, vue-tsc, all Vitest tests, lint, build and development/production Playwright in order. Read `.verification/summary.json`, step logs, unit/e2e JSON and failure traces. Missing required files/assertions/flows, zero tests, skip, retries, failed assertions or changing source/build fail verification. The manifest is a reviewable minimum contract, not a fixed test count or proof of complete requirements. Demonstrate a real temporary forbidden import is rejected; do not just report the probe implementation as evidence.

Playwright uses API fixtures and owns fresh preview and development processes on distinct isolated loopback ports. It never reuses an existing server. Local and CI runs both use headless `npm run verify`; `playwright.config.js` rejects options that open a window. While implementing, run only the related spec, and run the full verifier once before the PR. Record actual exit code and assertions. Fixture E2E does not prove backend persistence. Both projects must execute every required flow and attach an empty vue-warnings JSON array; missing evidence or any unexpected Vue warning fails. Unit warnings also fail, including console reactivity warnings. Build always runs vue-tsc first; temporary readonly state writes and wrong Vue props must fail before Vite builds. Negative type fixtures detect weakened compiler contracts.

## Real Spring/H2 flow

Follow the backend `.agents/skills/verify-demp/SKILL.md` for isolated Spring/H2 startup. Record the exact backend version and current source/build identity. Set preview's `DEV_API_TARGET` to that server and Spring's allowed CORS origins to the actual browser origin. After `npm run build`, start `npm run preview -- --host 127.0.0.1 --port <free-port> --strictPort`; Vite preview inherits server.proxy. Use real headless browser clicks and reload at `/questions/-1` to check question/answer recommendation, dislike, switch and cancellation; use a fresh HTTP query to confirm final state. Do not call this manual real-server route Playwright. Record actual DOM assertions, and stop only owned processes.

Implementation requests continue through the delivery flow in `AGENTS.md`: run `/common-review` and the security check before the PR, then verify main protection and the GitHub Actions `DEMP frontend verify` source, apply native auto-merge to the exact PR head without bypass, and confirm the merged SHA, its main CI and its `DEMP frontend CD` result.

## Question editing, tags, and admin footer

For view counts, distinguish `viewQuestion` (detail GET) from editing `getQuestionDetail` (`recordView=false`). In a headless browser against real Spring, enter detail, reload, return to list, then open editing without saving: successful detail requests add one, editing/list do not. Confirm committed hits through a fresh pure API query. Browser fixture counts do not prove storage.

Use actual clicks at `/questions/-1`: add/remove tags, observe duplicate error spacing, click a detail hashtag and clear the visible list condition without losing other query parameters. Check checkbox state after navigation. As the author, edit title/Markdown/tags, save, reload, and confirm question/answer reactions remain. A different author or server 403 must not expose the form; failed saves preserve inputs. Check guest/member footer absence, verified admin presence, logout reset, and delayed old-admin responses in the unit suite. Local fixture coverage, actual server persistence, and pending CI execution must be recorded separately.

## Announcement card density

Use a headless browser against real Spring at `/`: company/position precede title, recruitment/employment follow title; preserve technology/date/education. At 320/390/640/768/1024/1440px verify 56×56px thumbnail, company >=16px, position >=13px, >=8px heading/title/audience gaps, natural text wrapping and no horizontal overflow. Click or Enter into detail and return with the query preserved; reload preserves server values. Existing CompanyImage fallback/error and education contracts remain in unit/CI fixtures. Record comparable card heights using the same data/width. [Phase evidence](../../../docs/announcement-card-density.md).

## Announcement search filters

At `/`, open positions then languages: only one `.filter-popover` remains. Search items, select another value and clear item search: hidden previous selections must remain checked and appear in URL/chips. Search title stays a draft until submit; selecting another filter must use the previously applied title. Check status radio, direct career 20 restoration, invalid integer input keeping URL/value, exact quick years, clear career, reload/back and EDU tuition. Career 0 means no condition; it is not new graduate. Groups retain existing OR-within/AND-between server semantics.

Use a headless browser against real Spring. At 320/390/640/768/1024/1440px assert four 44px left aligned triggers, one panel, viewport containment, mobile static panel and no horizontal overflow. Esc closes and returns trigger focus; outside clicks close. Keep `announcement-filters.spec.js` and strengthened responsive assertions in both CI browser projects. See [execution record](../../../docs/announcement-filter-interactions.md) for source/runtime identity and failure/coverage boundaries.

## Announcement employment type and spacing

Employment type is separate from recruitment audience: unknown/null, regular, contract, conversion internship, experiential internship. Check admin save/reload and public list/detail badges together with backend storage/legacy SQL rehearsal. Do not infer regular employment for old rows. Education changes clear employment type. Use full native checkbox labels to select technology, save/reload, and verify retained values. At 320/390/1440px check 40px chip height, 8px gaps, natural wrapping and no horizontal overflow. Load history with several long titles: preserve server order/values and verify date/actor/status above the title, left alignment and at least 8px vertical gap. See [the phase evidence](../../../docs/question-tag-and-account-ui-verification.md) for actual results and runtime identity.

## Member account

At `/mypage`, use a headless browser against real Spring to save nickname, reload, reject wrong current password, correct and change it, then sign in with the new password. Login ID remains fixed. Check old token 401 with the backend contract and that password inputs are cleared only after success or leaving the account session. Nickname failure/re-auth draft stays per user; passwords must never enter session/local storage. The fixture suite covers retry, persisted requery presentation, mobile layout and login return, separately from real DB evidence.


## Saved announcements and deadline modes

Run the existing full verifier. In a headless browser, save from a filtered list while anonymous, follow registration/login and confirm the original query returns and the selected announcement is saved once. Reload, enter `/saved`, open detail, remove and reload. Confirm failed lookup/save/remove can retry without losing confirmed state; old account/page responses cannot overwrite the new context. A target beyond the first loaded page must still resume saving.

Check an owned synthetic UNTIL_FILLED and ALWAYS_OPEN posting: null deadline, explicit label, OPEN after confirmed start; manual close overrides. FIXED requires exact date/time; UNKNOWN is not interpreted as ongoing and cannot be newly published. Verify migration SQL on an isolated schema; do not modify production. Backend and frontend fixture tests are separate from actual Spring persistence/browser evidence.
