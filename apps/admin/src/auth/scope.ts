// 이 요청이 어느 서비스를 건드리는가. 문(gate.ts)이 배정과 맞춰 보는 값을 낸다 (SPEC §7)
// 표 주인은 §6 이다 — 여기서는 「그 번호가 어느 서비스냐」만 읽고 아무것도 쓰지 않는다
//
// **판정은 주소 글자가 아니라 라우트가 실제로 받은 값으로 한다.**
// Fastify 의 `req.url` 은 퍼센트 디코딩 **전** 원문이고 `req.params` 는 **후**다.
// 글자로 판정하면 `/api/runs/%35%38%36%37` · `/api/runs/1e3` 처럼 **문과 라우트가
// 같은 주소를 다르게 읽는** 자리가 생기고, 그 틈으로 전부 빠져나간다 (2026-09-19 실측).
// 그래서 등록된 틀(`req.routeOptions.url`)로 종류를 고르고 값은 `req.params` 에서 읽는다.

import { type 고를배정, 프로젝트에서고르기 } from './noteScope.js';

// 서비스를 알아내는 길. 라우트 틀마다 하나씩 정해 둔다
export type 원천 =
  | { 종류: '안매임' } // 시스템 전체이거나 서비스에 매이지 않는다
  | { 종류: '질의' } // `?service=` 로 고른다
  | { 종류: '본문tcId' } // POST /api/runs — 본문 items[].tcId 에서 알아낸다
  | { 종류: '케이스'; 칸: string } // params[칸] 이 tcId 다. 접두사가 곧 서비스다 (§2)
  | { 종류: '실행'; 칸: string } // params[칸] 이 실행 번호다
  | { 종류: '증적'; 칸: string }
  | { 종류: '입력값묶음'; 칸: string }
  | { 종류: '작성요청'; 칸: string } // params[칸] 이 대기줄 행 번호다. 그 행의 service_id 가 서비스다 (§6)
  | { 종류: '시나리오'; 칸: string } // params[칸] 이 시나리오 번호다. 그 행의 service_id 가 서비스다
  | { 종류: '서비스'; 칸: string } // params[칸] 이 서비스(애플리케이션) 번호 자체다
  | { 종류: '질의번호'; 칸: string } // query[칸] 이 애플리케이션 번호다 (성능 통로의 ?serviceId=)
  | { 종류: '성능시나리오'; 칸: string } // params[칸] 이 perf_scenario 번호다
  | { 종류: '성능실행'; 칸: string } // params[칸] 이 perf_run 번호다
  | { 종류: '성능AI일'; 칸: string } // params[칸] 이 perf_ai_job 번호다
  | { 종류: '성능더미클라이언트'; 칸: string } // params[칸] 이 perf_dummy_client 번호다
  | { 종류: '호환성세트'; 칸: string } // params[칸] 이 compat_set 번호다. 치운 세트도 그 애플리케이션이다
  | { 종류: '안정화오류'; 칸: string } // params[칸] 이 stab_error 번호다. 그 오류의 애플리케이션으로 본다
  | { 종류: '탐색목표'; 칸: string } // params[칸] 이 explore_goal 번호다. 그 목표의 애플리케이션으로 본다
  | { 종류: '결함의심'; 칸: string } // params[칸] 이 explore_finding 번호다. 그 탐색의 애플리케이션으로 본다
  | { 종류: 'QA리포트'; 칸: string } // params[칸] 이 qa_report 번호다. 애플리케이션을 지워 칸이 빈 리포트는 admin 만 본다(gate.ts)
  | { 종류: '시험'; 칸: string }; // params[칸] 이 시험 실행 번호다. 메모리 보관소가 시작한 사람에게만 서비스를 알려 준다

/**
 * **등록된 모든 `/api` 라우트가 여기 있어야 한다.**
 * 표에 없으면 문이 막는다 — 새 라우트의 기본값이 「검사 안 함」이면 다음 사람이
 * 라우트를 더하는 순간 조용히 열린다. 이번 구멍이 정확히 그렇게 생겼다.
 * `scope.test.ts` 가 소스의 라우트를 훑어 여기 빠진 것이 있으면 실패시킨다.
 */
export const 라우트표: Record<string, 원천> = {
  // 사람에 매이지 서비스에 안 매인다
  '/api/auth/login': { 종류: '안매임' },
  '/api/auth/logout': { 종류: '안매임' },
  '/api/auth/me': { 종류: '안매임' },
  '/api/auth/password': { 종류: '안매임' },
  '/api/auth/signup': { 종류: '안매임' },
  '/api/auth/methods': { 종류: '안매임' },
  '/api/auth/sso/start': { 종류: '안매임' },
  '/api/auth/sso/callback': { 종류: '안매임' },
  '/api/auth/backchannel-logout': { 종류: '안매임' },

  // 설정은 시스템 전체다. admin 등급이면 열린다 (SPEC §3.5)
  '/api/settings/projects': { 종류: '안매임' },
  '/api/settings/projects/:id': { 종류: '안매임' },
  '/api/settings/projects/:id/api-servers': { 종류: '안매임' },
  '/api/settings/projects/:projectId/bts': { 종류: '안매임' },
  '/api/settings/projects/:projectId/bts/keys/:which': { 종류: '안매임' },
  '/api/settings/projects/:projectId/bts/choices': { 종류: '안매임' },
  '/api/settings/projects/:projectId/bts/setup': { 종류: '안매임' },
  '/api/settings/services': { 종류: '안매임' },
  '/api/settings/services/:id': { 종류: '안매임' },
  '/api/settings/services/:id/viewport': { 종류: '안매임' },
  '/api/settings/services/:id/tokens': { 종류: '안매임' },
  '/api/settings/services/:id/tokens/:tokenId': { 종류: '안매임' },
  '/api/settings/users': { 종류: '안매임' },
  '/api/settings/users/:username': { 종류: '안매임' },
  '/api/settings/users/:username/password': { 종류: '안매임' },
  '/api/settings/users/:username/approve': { 종류: '안매임' },
  '/api/settings/users/:username/agent-token': { 종류: '안매임' },

  // 스캔은 전 서비스를 한 번에 훑는다 (SPEC §3.1)
  '/api/catalog/scan': { 종류: '안매임' },
  // 마지막 결과 일괄 조회는 질의가 배정으로 거른다 (execution/history.ts)
  '/api/runs/last-by-case': { 종류: '안매임' },
  // 앱 대시보드도 같다. 실행 read 인 배정 서비스만 질의에 넘긴다 (reporting/routes.ts)
  '/api/dashboard': { 종류: '안매임' },
  // 진행 상황 · 알림도 같다. 실행 칸은 실행 read, 작성 요청은 작성 read 인 배정 서비스만 담는다 (notifications/routes.ts)
  '/api/notifications': { 종류: '안매임' },

  '/api/catalog/cases': { 종류: '질의' }, // ?service= 를 필수로 요구한다
  '/api/catalog/export': { 종류: '질의' },
  '/api/runs': { 종류: '질의' }, // GET 은 ?service=, POST 는 아래 본문 분기가 같이 본다
  '/api/runs/device-range': { 종류: '질의' }, // POST /api/runs 와 같은 본문 분기(items[].tcId)가 본다 (도메인/실행 §7)

  '/api/catalog/cases/:tcId': { 종류: '케이스', 칸: 'tcId' },
  '/api/cases/:tcId/source': { 종류: '케이스', 칸: 'tcId' },
  '/api/cases/:tcId/history': { 종류: '케이스', 칸: 'tcId' },
  '/api/cases/:tcId/rerun-target': { 종류: '케이스', 칸: 'tcId' },
  '/api/cases/:tcId/param-sets': { 종류: '케이스', 칸: 'tcId' },
  '/api/cases/:tcId/saved-input': { 종류: '케이스', 칸: 'tcId' },
  '/api/cases/:tcId/smoke': { 종류: '케이스', 칸: 'tcId' },
  '/api/cases/:tcId/test-run': { 종류: '케이스', 칸: 'tcId' },
  '/api/cases/:tcId/test-run/:trialId': { 종류: '케이스', 칸: 'tcId' },
  '/api/cases/:tcId/test-run/:trialId/live': { 종류: '케이스', 칸: 'tcId' },
  '/api/cases/:tcId/test-run/:trialId/pc-screen': { 종류: '케이스', 칸: 'tcId' },
  '/api/cases/:tcId/test-run/:trialId/abort': { 종류: '케이스', 칸: 'tcId' },

  '/api/runs/:runId': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/abort': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/evidence': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/bts/resend': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/insights': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/neighbors': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/failures': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/items/:historyId': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/progress': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/items/:historyId/farm/:name': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/items/:historyId/live': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/items/:historyId/pc-screen': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/items/:historyId/farm-video': { 종류: '실행', 칸: 'runId' },
  '/api/screenshots/:runId/:historyId/:seq.png': { 종류: '실행', 칸: 'runId' },

  '/api/evidence/:id': { 종류: '증적', 칸: 'id' },
  '/api/param-sets/:id': { 종류: '입력값묶음', 칸: 'id' },

  // 작성 대기줄 (SPEC 도메인/작성 §7). ?service= 로 고르는 것과 번호로 찾는 것이 갈린다
  '/api/authoring/requests': { 종류: '질의' },
  '/api/authoring/merges': { 종류: '질의' }, // sourceId 의 서비스는 라우트가 본다 — 본문이라 문이 못 읽는다
  '/api/authoring/edits': { 종류: '질의' }, // 본문 tcId 가 이 서비스 것인지는 라우트가 접두사로 본다
  '/api/authoring/rewrites': { 종류: '질의' }, // 위와 같다
  '/api/authoring/held-fail': { 종류: '질의' },
  '/api/authoring/decisions': { 종류: '질의' },
  '/api/authoring/funqa': { 종류: '질의' },
  '/api/authoring/funqa/runs': { 종류: '질의' },
  '/api/authoring/decisions/run': { 종류: '질의' },
  '/api/authoring/decisions/skip-screen': { 종류: '질의' },
  '/api/authoring/requests/claim': { 종류: '질의' },
  '/api/authoring/requests/:id': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/stage': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/screenshots': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/screenshots/:name': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/finish': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/assets': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/submit': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/assets/:assetId': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/outputs': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/usage': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/stop': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/discard': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/held/:tcId': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/conflicts/:tcId': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/prd': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/screens': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/screens/done': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/trace': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/apis': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/game-elements': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/game-map': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/game-route': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/app-route': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/app-learned': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/guide': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/guide/files/:fileId': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/app-screen': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/game-screen': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/app-link': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/funqa-replay': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/funqa-reference': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/funqa-video': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/explore': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/explore/goals/:seq': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/role-accounts': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/prep': { 종류: '작성요청', 칸: 'id' },
  '/api/authoring/requests/:id/prep/:hold': { 종류: '작성요청', 칸: 'id' },
  // 노트 고치기 결과 — 서비스 칸이 빈 줄이라 그 프로젝트 배정으로 본다 (projectNote/routes.ts)
  '/api/authoring/requests/:id/note': { 종류: '작성요청', 칸: 'id' },
  // PRD 초안 결과 — 애플리케이션 줄이라 그 애플리케이션 배정으로 본다 (bts/draftRoutes.ts)
  '/api/authoring/requests/:id/draft': { 종류: '작성요청', 칸: 'id' },
  // 수정 AI 결과 — 애플리케이션 줄이라 그 애플리케이션 배정으로 본다 (bts/bugfixRoutes.ts)
  '/api/authoring/requests/:id/bugfix': { 종류: '작성요청', 칸: 'id' },
  // 닫을 PR — 목록은 ?service= 로, 닫음 적기는 그 행의 애플리케이션 배정으로 본다 (bts/rollbackRoutes.ts)
  '/api/authoring/requests/closing': { 종류: '질의' },
  '/api/authoring/requests/:id/closed': { 종류: '작성요청', 칸: 'id' },
  // 수정 PR 상태 — 닫을 PR 과 같다 (bts/qualityRoutes.ts)
  '/api/authoring/requests/bugfix-prs': { 종류: '질의' },
  '/api/authoring/requests/:id/pr-state': { 종류: '작성요청', 칸: 'id' },

  // 표준 기획서 (도메인/작성 §7 「표준 기획서 통로」). 라우트가 ?service= 의 서비스 것만 읽고 쓴다
  '/api/prd': { 종류: '질의' },
  '/api/prd/versions': { 종류: '질의' },
  '/api/prd/versions/:version': { 종류: '질의' },
  '/api/prd/export': { 종류: '질의' },
  '/api/prd/apis': { 종류: '질의' },
  '/api/prd/revert': { 종류: '질의' },

  // API 문서 (도메인/API §7). 경로의 :id 가 애플리케이션 번호다
  '/api/services/:id/api-docs': { 종류: '서비스', 칸: 'id' },
  '/api/services/:id/api-docs/:version': { 종류: '서비스', 칸: 'id' },
  '/api/services/:id/api-docs/fetch': { 종류: '서비스', 칸: 'id' },
  '/api/services/:id/api-docs/compare': { 종류: '서비스', 칸: 'id' },
  '/api/services/:id/api-coverage': { 종류: '서비스', 칸: 'id' },

  // 서비스 가이드 (도메인/작성 §7 「서비스 가이드 통로」). 라우트가 ?service= 의 서비스 것만 읽고 쓴다
  '/api/guide': { 종류: '질의' },
  '/api/guide/versions': { 종류: '질의' },
  '/api/guide/versions/:version': { 종류: '질의' },
  '/api/guide/files': { 종류: '질의' },
  '/api/guide/files/:fileId': { 종류: '질의' },
  '/api/guide/files/:fileId/text': { 종류: '질의' },
  '/api/guide/files/:fileId/pdf': { 종류: '질의' },

  // E2E 시나리오 (도메인/시나리오 §7). POST 의 본문 service 는 gate.ts 의 본문 분기가 같이 본다
  '/api/scenarios': { 종류: '질의' },
  '/api/scenarios/:id': { 종류: '시나리오', 칸: 'id' },
  '/api/scenarios/:id/versions/:v': { 종류: '시나리오', 칸: 'id' },
  '/api/scenarios/:id/restore': { 종류: '시나리오', 칸: 'id' },
  '/api/scenarios/:id/archive': { 종류: '시나리오', 칸: 'id' },
  '/api/scenarios/:id/runs': { 종류: '시나리오', 칸: 'id' },
  // 결과·사진은 실행 번호의 서비스다 — 그 뒤에 시나리오가 치워져도 실행은 서비스에 매여 있다
  '/api/runs/:runId/scenario': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/scenario/screenshots/:seq': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/scenario/farm/:name': { 종류: '실행', 칸: 'runId' },
  '/api/runs/:runId/scenario/live': { 종류: '실행', 칸: 'runId' },
  '/api/scenarios/case-parts/:tcId': { 종류: '케이스', 칸: 'tcId' },
  // after 케이스가 그 서비스 것인지는 라우트가 접두사로 본다 — 질의 글자라 문이 params 로 못 읽는다
  '/api/scenarios/next-cases': { 종류: '질의' },
  // 값 연결 제안은 저장 안 한 초안이라 번호가 없다. 본문 service 를 gate.ts 의 본문 분기가 본다
  '/api/scenarios/link-suggestions': { 종류: '질의' },
  // AI 흐름 후보 맡기기는 본문 service 를 gate.ts 의 본문 분기가 본다. 결과는 일의 애플리케이션이다 — 흐름 일이 아닌 번호는 라우트가 404 를 낸다
  '/api/scenarios/flow-suggestions': { 종류: '질의' },
  '/api/scenarios/flow-suggestions/:jobId': { 종류: '성능AI일', 칸: 'jobId' },
  // 시험 실행은 DB 에 없다. 시작은 본문 service 를 gate.ts 의 본문 분기가 본다
  '/api/scenario-trials': { 종류: '질의' },
  '/api/scenario-trials/:trialId': { 종류: '시험', 칸: 'trialId' },
  '/api/scenario-trials/:trialId/screenshots/:seq': { 종류: '시험', 칸: 'trialId' },
  '/api/scenario-trials/:trialId/live': { 종류: '시험', 칸: 'trialId' },
  '/api/scenario-trials/:trialId/abort': { 종류: '시험', 칸: 'trialId' },

  // 성능 테스트 (도메인/성능 §7). POST 의 본문 serviceId · scenarioId 는 gate.ts 의 본문 분기가 같이 본다
  '/api/perf/scenarios': { 종류: '질의번호', 칸: 'serviceId' },
  '/api/perf/scenarios/:id': { 종류: '성능시나리오', 칸: 'id' },
  '/api/perf/scenarios/:id/schedule': { 종류: '성능시나리오', 칸: 'id' },
  '/api/perf/runs': { 종류: '질의번호', 칸: 'serviceId' },
  '/api/perf/runs/:id': { 종류: '성능실행', 칸: 'id' },
  '/api/perf/runs/:id/qa-report': { 종류: '성능실행', 칸: 'id' },
  '/api/runs/:runId/qa-report': { 종류: '실행', 칸: 'runId' },
  '/api/qa-reports': { 종류: '질의' },
  '/api/qa-reports/:id': { 종류: 'QA리포트', 칸: 'id' },
  '/api/qa-reports/:id/file': { 종류: 'QA리포트', 칸: 'id' },
  '/api/qa-reports/:id/approve': { 종류: 'QA리포트', 칸: 'id' },
  '/api/qa-reports/:id/ai': { 종류: 'QA리포트', 칸: 'id' },
  // 프로젝트 QA 리포트는 프로젝트에 속한다 — 그 프로젝트의 실행 칸은 라우트가 본다 (reporting/qaProjectReportRoutes.ts)
  '/api/qa-project-reports': { 종류: '안매임' },
  '/api/qa-project-reports/:id': { 종류: '안매임' },
  '/api/qa-project-reports/:id/file': { 종류: '안매임' },
  '/api/qa-project-reports/:id/ai': { 종류: '안매임' },
  '/api/perf/runs/:id/series': { 종류: '성능실행', 칸: 'id' },
  '/api/perf/runs/:id/hosts': { 종류: '성능실행', 칸: 'id' },
  '/api/perf/runs/:id/events': { 종류: '성능실행', 칸: 'id' },
  '/api/perf/runs/:id/pages': { 종류: '성능실행', 칸: 'id' },
  '/api/perf/runs/:id/devices': { 종류: '성능실행', 칸: 'id' },
  '/api/perf/runs/:id/videos/:serial/:name': { 종류: '성능실행', 칸: 'id' },
  '/api/perf/runs/:id/stop': { 종류: '성능실행', 칸: 'id' },
  '/api/perf/runs/:id/report.pdf': { 종류: '성능실행', 칸: 'id' },
  '/api/perf/runs/:id/analysis': { 종류: '성능실행', 칸: 'id' },
  // 초안 · 추천은 본문 serviceId 를 gate.ts 의 본문 분기가 보고, 파일 초안은 ?serviceId= 다 (PERF-F1-04)
  '/api/perf/scenarios/draft': { 종류: '질의번호', 칸: 'serviceId' },
  '/api/perf/suggest': { 종류: '질의번호', 칸: 'serviceId' },
  '/api/perf/pages/measure': { 종류: '질의번호', 칸: 'serviceId' },
  '/api/perf/devices': { 종류: '질의번호', 칸: 'serviceId' },
  // 호환성 세트 (도메인/호환성 §7). 만들기 · 미리 셈의 본문 serviceId 는 gate.ts 의 본문 분기가 같이 본다
  '/api/compat-sets': { 종류: '질의번호', 칸: 'serviceId' },
  '/api/compat-sets/preview': { 종류: '질의번호', 칸: 'serviceId' },
  '/api/compat-sets/:id': { 종류: '호환성세트', 칸: 'id' },
  '/api/compat-sets/:id/runs': { 종류: '호환성세트', 칸: 'id' },
  // 호환성 실행 번호도 test_run 이다 — 케이스 실행과 같은 분기로 그 실행의 애플리케이션을 찾는다
  '/api/compat-runs/:runId': { 종류: '실행', 칸: 'runId' },
  '/api/compat-runs/:runId/screens/:screenId/image': { 종류: '실행', 칸: 'runId' },
  '/api/compat-runs/:runId/verdicts': { 종류: '실행', 칸: 'runId' },
  // 팜 디바이스 목록은 애플리케이션에 안 매인다 — 실행 read 인 배정이 하나라도 있으면 본다
  '/api/compat-devices': { 종류: '안매임' },
  '/api/perf/devices/measure': { 종류: '질의번호', 칸: 'serviceId' },
  '/api/perf/ai-jobs/:id': { 종류: '성능AI일', 칸: 'id' },
  // 안정화 지표 — 메인은 ?service= 번호, 오류는 그 오류의 애플리케이션 (도메인/안정화 §7 · 인증 §7 안정화 두 줄)
  '/api/stability': { 종류: '질의번호', 칸: 'service' },
  '/api/stability/errors/:id': { 종류: '안정화오류', 칸: 'id' },
  '/api/stability/errors/:id/resolve': { 종류: '안정화오류', 칸: 'id' },
  '/api/stability/errors/:id/issue': { 종류: '안정화오류', 칸: 'id' },
  // 탐색적 테스트. 목록은 ?service= 접두사, 목표는 그 목표의 애플리케이션 (도메인/탐색적테스트 §7)
  '/api/explore': { 종류: '질의' },
  '/api/explore/suggest': { 종류: '질의' },
  '/api/explore/goals': { 종류: '질의' },
  '/api/explore/goals/:id': { 종류: '탐색목표', 칸: 'id' },
  // 탐색 번호는 작성 요청 번호다. 탐색이 아닌 번호는 라우트가 404 를 낸다
  '/api/explore/runs': { 종류: '질의' },
  '/api/explore/runs/:id': { 종류: '작성요청', 칸: 'id' },
  '/api/explore/runs/:id/stop': { 종류: '작성요청', 칸: 'id' },
  '/api/explore/runs/:id/pc-screen': { 종류: '작성요청', 칸: 'id' },
  '/api/explore/findings/:id/image': { 종류: '결함의심', 칸: 'id' },
  '/api/explore/findings/:id/video': { 종류: '결함의심', 칸: 'id' },
  '/api/explore/findings/:id/verdict': { 종류: '결함의심', 칸: 'id' },
  '/api/explore/findings/:id/issue': { 종류: '결함의심', 칸: 'id' },
  // 정기 실행 세트는 프로젝트에 속한다 — 그 프로젝트의 실행 칸은 라우트가 본다 (sched/routes.ts 프로젝트칸)
  '/api/sched/sets': { 종류: '안매임' },
  '/api/sched/sets/:id': { 종류: '안매임' },
  '/api/sched/calendar': { 종류: '안매임' },
  '/api/sched/candidates': { 종류: '안매임' },
  '/api/sched/device-busy': { 종류: '안매임' },
  '/api/perf/ai-jobs/:id/finish': { 종류: '성능AI일', 칸: 'id' },
  // 집기는 라우트가 그 계정이 배정된 애플리케이션의 일만 준다
  '/api/perf/ai-jobs/claim': { 종류: '안매임' },
  // Scout — 화면 통로는 라우트가 그 프로젝트 배정을 본다(문은 로그인만 · routeTable.ts 배정은라우트가). 작성 서버 통로는 프로젝트를 가리지 않는다 (도메인/챗봇 §7 · 결정 17)
  '/api/chat': { 종류: '안매임' },
  '/api/chat/questions': { 종류: '안매임' },
  '/api/chat/questions/:id/stream': { 종류: '안매임' },
  '/api/chat/questions/:id/stop': { 종류: '안매임' },
  '/api/chat/agent/claim': { 종류: '안매임' },
  '/api/chat/agent/questions/:id/chunks': { 종류: '안매임' },
  '/api/chat/agent/questions/:id/finish': { 종류: '안매임' },
  // 부하 발생 에이전트는 공용이다. 모니터링 에이전트 목록은 라우트가 프로젝트 권한으로 거른다 (§3.9 「서버 모니터링」)
  '/api/perf/agents': { 종류: '안매임' },
  '/api/perf/agents/:id': { 종류: '안매임' },
  '/api/perf/dummy-clients': { 종류: '질의번호', 칸: 'serviceId' },
  '/api/perf/dummy-clients/:id': { 종류: '성능더미클라이언트', 칸: 'id' },
  // 에이전트 통로는 사람 판정 밖이다 — 문이 pga_ 로만 본다
  '/api/perf/agent/hello': { 종류: '안매임' },
  '/api/perf/agent/claim': { 종류: '안매임' },
  '/api/perf/agent/runs/:runId/metrics': { 종류: '안매임' },
  '/api/perf/agent/runs/:runId/done': { 종류: '안매임' },
  '/api/perf/agent/dummy-clients/:id': { 종류: '안매임' },
  // 사람 판정 밖 — 올리기는 토큰의 애플리케이션으로, 내려받기는 서명으로 정한다
  '/api/builds': { 종류: '안매임' },
  '/api/builds/:buildId/apk': { 종류: '안매임' },
  '/api/bts/events/:projectId': { 종류: '안매임' },
  '/api/bts/rules': { 종류: '안매임' },
  // 배포 열쇠(pdk_)가 연 프로젝트로만 정한다 (bts/deploy.ts)
  '/api/projects/:projectId/deploys': { 종류: '안매임' },
};

// SPEC §2 — 접두사는 자유 형식이고 플랫폼은 모양과 중복만 본다.
// 서버의 정본은 settings/routes.ts 의 접두사모양이다. 여기는 경계 판정용 사본이라
// §2 가 바뀌면 같이 고친다 (CLAUDE.md §2.7 ④ 「코드에 박힌 상수」)
export const 접두사모양 = /^[A-Z][A-Z0-9]{0,11}$/;

/** `tcId` 앞 토막이 서비스다. 모양이 아니면 **모른다** — 경계 판정은 모르면 막는 쪽이다 */
export function 케이스의서비스(tcId: unknown): string | null {
  if (typeof tcId !== 'string') return null;
  const 접두사 = tcId.split('-')[0] ?? '';
  return 접두사모양.test(접두사) ? 접두사 : null;
}

export type 찾을것 = { 종류: '실행' | '증적' | '입력값묶음' | '작성요청' | '시나리오' | '서비스' | '성능시나리오' | '성능실행' | '성능AI일' | '성능더미클라이언트' | '호환성세트' | '안정화오류' | '탐색목표' | '결함의심' | 'QA리포트'; 번호: number };

/** 번호 칸은 **라우트와 같은 엄격함**으로 읽는다. 느슨하면 문과 라우트가 다른 값을 본다 */
export function 번호로(값: unknown): number | null {
  if (typeof 값 !== 'string' || !/^\d+$/.test(값)) return null;
  const n = Number(값);
  return Number.isSafeInteger(n) ? n : null;
}

/** 서비스가 없는 자원이라는 표시. 통합 이전 실행(service_id IS NULL)이 여기 든다. */
export const 서비스없음 = Symbol('서비스없음');

const 질의: Record<찾을것['종류'], string> = {
  실행: 'SELECT s.prefix FROM test_run r LEFT JOIN service s ON s.id = r.service_id WHERE r.run_id = $1',
  증적: `SELECT s.prefix
           FROM evidence_document d
           JOIN test_run r ON r.run_id = d.run_id
           LEFT JOIN service s ON s.id = r.service_id
          WHERE d.id = $1`,
  // 입력값 묶음은 서비스 칸이 없다. tc_id 접두사가 곧 서비스다 (SPEC §2)
  입력값묶음: 'SELECT split_part(tc_id, $2, 1) AS prefix FROM param_set WHERE id = $1',
  // 작성 요청은 애플리케이션이 하나다. 노트 고치기 줄(service_id 가 빔)만 그 프로젝트의 애플리케이션 전부가 나온다 — 고르기는 아래 배정이 한다.
  // 새 표라 「통합 이전 행」이 없다 (§6). 애플리케이션이 하나도 없으면 prefix 가 NULL 이라 막힌다
  작성요청: `SELECT s.prefix FROM authoring_request a
               LEFT JOIN service s ON s.id = a.service_id OR (a.service_id IS NULL AND s.project_id = a.project_id)
              WHERE a.id = $1 ORDER BY s.id`,
  // 시나리오도 service_id 가 NOT NULL 이다
  시나리오: 'SELECT s.prefix FROM scenario sc JOIN service s ON s.id = sc.service_id WHERE sc.id = $1',
  서비스: 'SELECT prefix FROM service WHERE id = $1',
  성능시나리오: 'SELECT s.prefix FROM perf_scenario p JOIN service s ON s.id = p.service_id WHERE p.id = $1',
  성능실행: 'SELECT s.prefix FROM perf_run r JOIN service s ON s.id = r.service_id WHERE r.id = $1',
  성능AI일: 'SELECT s.prefix FROM perf_ai_job j JOIN service s ON s.id = j.service_id WHERE j.id = $1',
  성능더미클라이언트: 'SELECT s.prefix FROM perf_dummy_client d JOIN service s ON s.id = d.service_id WHERE d.id = $1',
  호환성세트: 'SELECT s.prefix FROM compat_set c JOIN service s ON s.id = c.service_id WHERE c.id = $1',
  안정화오류: 'SELECT s.prefix FROM stab_error e JOIN service s ON s.id = e.service_id WHERE e.id = $1',
  탐색목표: 'SELECT s.prefix FROM explore_goal g JOIN service s ON s.id = g.service_id WHERE g.id = $1',
  결함의심: 'SELECT s.prefix FROM explore_finding f JOIN explore_run_goal x ON x.id = f.run_goal_id JOIN authoring_request a ON a.id = x.request_id JOIN service s ON s.id = a.service_id WHERE f.id = $1',
  QA리포트: 'SELECT s.prefix FROM qa_report q LEFT JOIN service s ON s.id = q.service_id WHERE q.id = $1',
};

/**
 * 그 번호가 어느 서비스 것인가.
 * - 접두사 문자열 — 그 서비스 것이다
 * - `null` — 그런 번호가 없다. 문은 지나보내고 라우트가 404 를 낸다 (SPEC §7)
 * - `서비스없음` — 있긴 한데 서비스에 안 매였다. 어느 배정에도 안 드므로 막는다
 * `배정` 은 노트 고치기 줄(작성 요청 중 프로젝트를 가리키는 줄)에서만 쓴다 (noteScope.ts)
 */
export async function 자원의서비스(찾을것: 찾을것, 배정: 고를배정 = []): Promise<string | null | typeof 서비스없음> {
  // 여기서 불러온다. 맨 위에서 부르면 DATABASE_URL 이 없는 자리(CI)에서 이 파일을
  // import 하는 것만으로 터지고, 위의 순수 함수들까지 같이 못 돌게 된다
  const { pool } = await import('../db/index.js');
  const 인자 = 찾을것.종류 === '입력값묶음' ? [찾을것.번호, '-'] : [찾을것.번호];
  const rows = await pool.query<{ prefix: string | null }>(질의[찾을것.종류], 인자);

  const 줄 = rows.rows[0];
  if (줄 === undefined) return null;

  const prefix = rows.rows.length > 1 ? 프로젝트에서고르기(rows.rows.map((r) => r.prefix ?? ''), 배정) ?? null : 줄.prefix;
  if (prefix === null || prefix === '') return 서비스없음;
  return prefix;
}
