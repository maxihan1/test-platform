// 「바뀐 부분만」 vitest(--changed)가 못 고르는 검사가 항상 도는 목록(test:always)에 다 들어 있는지 본다
//
// --changed 는 import 관계만 따라간다. 저장소 파일을 readFileSync 로 직접 훑는 검사
// (예: 모든 route 에 인증이 붙었나 — gate.test.ts)는 그 파일이 바뀌어도 안 골라진다.
// 새 검사가 이 모양으로 생기면 여기서 Fail 이 나야 조용히 빠지지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const 루트 = fileURLToPath(new URL('../../', import.meta.url));
const 패키지 = JSON.parse(readFileSync(join(루트, 'package.json'), 'utf8'));

// 면제는 여기 한 곳에만 둔다. 사유 없이 이름만 더하지 않는다.
const 면제 = new Map([
  ['apps/admin/src/reporting/collect.test.ts', '읽는 collect.ts 를 import 도 한다 — --changed 가 고른다'],
  ['scripts/authoring-token.test.ts', '테스트가 만든 임시 파일만 읽는다'],
  ['scripts/authoring-app-state.test.ts', '테스트가 만든 임시 자료 폴더(app-state 기록)만 읽는다 (2026-12-03 도우미 목록)'],
  ['scripts/authoring-check-helpers.test.ts', '테스트가 만든 임시 자료 폴더(helper-list.log)만 읽는다 (2026-12-03 도우미 목록)'],
  ['scripts/authoring-check-app.test.ts', '테스트가 만든 임시 트리만 읽는다 — readFileSync 는 막을 대상(작성 자료를 읽는 도우미)을 글자로 흉내 낸 것이다 (2026-12-03 PR #1188)'],
  ['scripts/authoring-continue.test.ts', '테스트가 만든 임시 파일(원장 · 남은 번호 사본)만 읽는다'],
  ['scripts/authoring-continue-later.test.ts', '테스트가 만든 임시 파일(ledger.json · 남은 번호 사본)만 읽는다 (2026-12-18 PR #1487)'],
  ['scripts/authoring-main-merge.test.ts', '테스트가 만든 임시 git 저장소의 파일만 읽는다'],
  ['scripts/authoring-screens-keep-io.test.ts', '테스트가 만든 임시 작업 바탕(저장본 · 자료 폴더)만 읽는다'],
  ['scripts/authoring-ledger-io.test.ts', '테스트가 만든 임시 트리(요구사항 표 · 원장 사본 · 링크 자리)만 읽고 쓴다'],
  ['scripts/authoring-prd-io.test.ts', '테스트가 만든 임시 자료 폴더(현재 버전 · 결과 파일 · 링크 자리)만 읽고 쓴다 (2026-10-10 PR #198)'],
  ['scripts/authoring-apply.test.ts', '테스트가 만든 임시 자료 폴더(반영 계획 사본)만 읽는다 (2026-10-11 PR #207)'],
  ['scripts/authoring-missions.test.ts', '테스트가 만든 임시 트리 · 자료 폴더(케이스 목록)만 읽고 쓴다 (2026-11-18 PR #843)'],
  ['scripts/authoring-covered.test.ts', '테스트가 만든 임시 자료 폴더(covered.json)만 읽는다 (2026-10-11 PR #215)'],
  ['scripts/authoring-crawl-session.test.ts', '테스트가 만든 임시 로그인 스크립트가 쓴 상태 파일만 읽는다 (2026-10-12 PR #257)'],
  ['apps/runner/src/execute.test.ts', '가짜 자식이 임시 폴더에 쓴 환경값만 읽는다 — 저장소 파일이 아니다 (2026-10-07 PR #174)'],
  ['apps/runner/src/execute-cases.test.ts', '가짜 자식이 임시 폴더에 쓴 케이스 입력 값만 읽는다 — 저장소 파일이 아니다 (2026-11-24 PR #955 — PR #956 에서 더함)'],
  ['apps/admin/src/execution/traceContract.test.ts', '테스트가 돌린 Playwright 가 임시 산출 폴더에 남긴 trace.zip 만 읽는다 (2026-10-16 PR #273)'],
  ['packages/kit/src/runtime/reporter.test.ts', '리포터가 임시 산출 폴더로 옮긴 trace.zip 만 읽는다 (2026-10-16 PR #273)'],
  ['scripts/authoring-screen-right.test.ts', '테스트가 만든 임시 자료 폴더에 받은 trace.zip 만 읽는다 (2026-10-16 PR #275)'],
  ['apps/runner/src/scenario.test.ts', '테스트가 만든 임시 산출 폴더에 옮긴 trace.zip 만 읽는다 (2026-10-17 PR #296 — PR #300 에서 더함)'],
  ['scripts/authoring-guide.test.ts', '테스트가 만든 임시 자료 폴더에 받은 서비스 가이드만 읽는다 (2026-10-17 PR #300)'],
  ['scripts/funqa-sync/build-stages.test.ts', '측정 도구 자료(data/rules_code2_lumi.json)만 읽는다 — 그 자료는 build-stages.ts 를 고치는 PR 에서 같이 바뀌어 --changed 가 고른다 (2026-12-11 PR #1398 — PR #1409 에서 더함)'],
  ['scripts/authoring-run3-web-fail.test.ts','테스트가 만든 임시 트리와 가짜 Playwright 가 그 안에 남긴 runs.txt 만 읽는다 (2026-12-11 PR #1408)'],
  ['scripts/authoring-run3-web-once.test.ts', '테스트가 만든 임시 트리와 가짜 Playwright 가 그 안에 남긴 runs.txt 만 읽는다 (2026-12-19 PR #1497)'],
  ['scripts/authoring-fix-snapshot.test.ts', '테스트가 만든 임시 트리 · 기록 폴더(사본 자리)만 읽고 쓴다 (2026-12-18 PR #1473)'],
  ['scripts/authoring-gate3.test.ts', '테스트가 만든 임시 폴더에 옮겨 둔 돌려 본 기록 · 보조 보고만 읽는다 (2026-10-19 PR #304)'],
  ['scripts/authoring-app-screen.test.ts', '테스트가 만든 임시 자료 폴더에 받은 앱 첫 화면 글만 읽는다 (2026-10-19 PR #326)'],
  ['scripts/authoring-app-crawl.test.ts', '테스트가 만든 임시 자료 폴더(crawl 자리)만 읽고 쓴다 (2026-11-20 APP-F4-06 PR #880 — PR #879 에서 더함)'],
  ['scripts/authoring-app-crawl-route.test.ts', '테스트가 만든 임시 자료 폴더(화면 글 · 맵 줄)만 읽고 쓴다 (2026-11-20 APP-F4-06 PR #880 — PR #879 에서 더함)'],
  ['scripts/authoring-app-explore.test.ts', '테스트가 만든 임시 자료 폴더(목표표 · 결과 줄 · 맵 글)만 읽고 쓴다 (2026-11-20 APP-F4-06 PR #880 — PR #879 에서 더함)'],
  ['apps/runner/src/execute-app.test.ts', '가짜 자식이 임시 폴더에 쓴 앱 파일 값만 읽는다 — 저장소 파일이 아니다 (2026-10-19 PR #326 — PR #321 에서 빠졌다)'],
  ['scripts/authoring-api.test.ts', '테스트가 만든 임시 자료 폴더에 쓴 API 문서 버전 파일만 읽는다 (2026-10-21 PR #361)'],
  ['apps/admin/src/perf/dummy-db.test.ts', '테스트가 만든 임시 산출 폴더에 올린 더미 zip 만 읽는다 (2026-10-22 PR #378 — PR #382 에서 더함)'],
  ['apps/perf-agent/src/agent.test.ts', '가짜 k6 · 프로세스가 임시 폴더에 쓴 파일만 읽는다 (2026-10-22 PR #378 — PR #382 에서 더함)'],
  ['apps/perf-agent/src/dummy.test.ts', '가짜 더미 클라이언트가 임시 폴더에 쓴 파일만 읽는다 (2026-10-22 PR #378 — PR #382 에서 더함)'],
  ['scripts/authoring-xlsx.test.ts', '테스트가 만든 임시 폴더에 변환 명령이 쓴 글자본만 읽는다 (2026-10-22 PR #388)'],
  ['scripts/authoring-apk-strings.test.ts', '테스트가 만든 임시 자료 폴더에 꺼내기 명령이 쓴 앱 문구 파일만 읽는다 (2026-11-18 PR #850)'],
  ['apps/runner/src/farmLogcat.test.ts', '가짜 팜이 임시 산출 폴더에 쓴 logcat 만 읽는다 — 저장소 파일이 아니다 (2026-11-12 STAB PR 이 빠뜨린 것을 2026-11-14 PR #767 에서 더함)'],
  ['apps/runner/src/farmEvidence.test.ts', '테스트가 만든 임시 산출 폴더에 쓴 점검 파일만 읽는다 (2026-11-25 PR #990 — PR #993 에서 더함)'],
  ['scripts/authoring-learn.test.ts', '테스트가 만든 임시 자료 폴더에 쓴 학습 기록 · 다시 받은 지도 글만 읽는다 (2026-11-25 PR #996)'],
  ['scripts/authoring-learn-map.test.ts', '테스트가 만든 임시 자료 폴더에 적은 배운 줄 · 시험 답만 읽는다 (2026-11-25 PR #996)'],
  ['scripts/authoring-game-play.test.ts', '테스트가 만든 임시 자료 폴더에 남긴 조작 기록만 읽는다 (2026-11-25 PR #995)'],
  ['scripts/authoring-game.test.ts', '테스트가 만든 임시 자료 폴더에 받은 창 기록 저장본 · 게임 지도만 읽는다 (2026-10-23 PR #415)'],
  ['scripts/authoring-explore.test.ts', '테스트가 만든 임시 자료 폴더에 쓴 탐색 결과 표시 · 다시 받은 맵 글만 읽는다 (2026-11-20 PR #871)'],
  ['scripts/authoring-game-fix.test.ts', '테스트가 만든 임시 자료 폴더에 받은 게임 실패 자료 파일만 읽는다 (2026-11-20 PR #889)'],
  ['scripts/authoring-app-explore.test.ts', '테스트가 만든 임시 자료 폴더에 쓴 앱 탐색 결과 표시 · 다시 받은 맵 글만 읽는다 (2026-11-20 PR #880 — PR #881 에서 더함)'],
  ['scripts/authoring-app-crawl.test.ts', '테스트가 만든 임시 자료 폴더에 쓴 crawl 프로세스 번호만 읽는다 (2026-11-20 PR #880 — PR #881 에서 더함)'],
  ['scripts/authoring-app-crawl-route.test.ts', '테스트가 만든 임시 자료 폴더에 옮긴 화면 기록만 읽는다 (2026-11-20 PR #880 — PR #881 에서 더함)'],
  ['apps/admin/src/artifactFile.test.ts', '테스트가 만든 임시 볼륨 폴더에 러너에서 받아 남긴 파일만 읽는다 (2026-10-27 PR #476 — PR #478 에서 더함)'],
  ['packages/kit/src/runtime/scenario.test.ts', '테스트가 만든 임시 산출 폴더에 남긴 게임 실패 기록(game-errors.txt)만 읽는다 (2026-10-28 PR #500 — PR #512 에서 더함)'],
  ['apps/runner/src/realPhone.test.ts', '테스트가 만든 임시 폴더에 옮긴 폰 로그 · 영상만 읽는다 (2026-11-03 09919a76 — PR #605 에서 더함)'],
  ['apps/runner/scenario/real-phone.test.ts', '테스트가 만든 임시 산출 폴더의 팜 증적(logcat)만 읽는다 (2026-11-03 09919a76 — PR #605 에서 더함)'],
  ['packages/kit/src/runtime/live.test.ts', '테스트가 만든 임시 폴더에 쓴 실시간 화면 사진만 읽는다 (2026-11-03 — PR #605 에서 더함)'],
  ['scripts/authoring-run3-game.test.ts', '가짜 npx 가 임시 폴더에 쓴 앱 링크 값만 읽는다 (2026-11-12 PR #746)'],
  ['scripts/authoring-code-repos.test.ts', '가짜 git 이 임시 자료 폴더에 남긴 부른 기록만 읽는다 (2026-11-21 PR #898)'],
  ['scripts/authoring-draft-login.test.ts', '테스트가 만든 임시 폴더에 쓴 로그인 상태 파일만 읽는다 (2026-11-09 4ec24c3b — PR #697 에서 더함)'],
  ['scripts/authoring-held-merge.test.ts', '테스트가 만든 임시 사본의 케이스 목록 문서만 읽는다 (2026-11-25 PR #980 — PR #981 에서 더함)'],
  ['scripts/authoring-main-merge-proc.test.ts', '테스트가 만든 임시 git 저장소의 파일만 읽는다 (2026-11-25 PR #980 — PR #981 에서 더함)'],
  ['scripts/authoring-main-merge-json.test.ts', '테스트가 만든 임시 git 저장소의 파일만 읽는다 (2026-12-01 AFX-F2-01 PR #1143)'],
  ['scripts/authoring-proc-run.test.ts', '가짜 npx 가 임시 폴더에 남긴 부른 기록만 읽는다 (2026-11-24 TP-F5-26 — PR #981 에서 더함)'],
  ['scripts/authoring-proc-rerun.test.ts', '가짜 npx 가 임시 폴더에 남긴 부른 기록만 읽는다 (2026-12-01 AIM-F5-01 — PR #1109)'],
  ['scripts/authoring-learn-helpers.test.ts', '테스트가 만든 임시 작업 바탕(조작 도우미)만 읽고 쓴다 (2026-11-25 PR #1009)'],
  ['scripts/authoring-apply-proc.test.ts', '테스트가 만든 임시 자료 폴더(반영 계획 · 원장 사본)만 읽는다 (2026-11-25 PR #981)'],
  ['scripts/authoring-game-play-spawns.test.ts', '테스트가 만든 임시 자료 폴더의 판 기록 · 지도 파일만 읽는다 (2026-11-26 PR #1010)'],
  ['scripts/authoring-app-learn.test.ts', '테스트가 만든 임시 자료 폴더의 배우기 상태 · 배운 것 글만 읽는다 (2026-11-26 PR #1013 — PR #1015 에서 더함)'],
  ['scripts/authoring-app-learned.test.ts', '테스트가 만든 임시 자료 폴더의 배운 것 글 · 올릴 줄 파일만 읽는다 (2026-11-26 PR #1013 — PR #1015 에서 더함)'],
  ['scripts/authoring-game-carry.test.ts', '테스트가 만든 임시 작업 바탕 · 자료 폴더의 게임 파일만 읽고 쓴다 (2026-11-29 PR #1073)'],
  ['scripts/authoring-game-build-data.test.ts', '테스트가 만든 임시 폴더에 푼 가짜 빌드 파일만 읽고, 자체 검사로 돌리는 것은 바로 옆 scripts/authoring-game-build-data.py · authoring-game-scene-colliders.py · authoring-game-code.py(시험용 dll 은 scripts/fixtures/game-code) 라 그 파일이 바뀌면 같은 차선에서 돈다 (2026-11-27 PR #1021 · 장면 충돌체 자체 검사는 2026-11-29 지운 plant-map 검사에서 옮겼다)'],
  ['scripts/authoring-game-bundles.test.ts','테스트가 만든 임시 자료 폴더의 값 파일만 읽는다 (2026-11-27 PR #1021)'],
  ['scripts/authoring-game-info.test.ts', '테스트가 만든 임시 자료 폴더의 값 파일 · 정보 모으기 기록만 읽는다 (2026-11-27 PR #1021)'],
  ['scripts/authoring-game-call.test.ts', '테스트가 만든 임시 자료 폴더의 함수 부르기 기록 · 치트 표시만 읽는다 (2026-12-04 PR #1210)'],
  ['scripts/authoring-game-info-frozen.test.ts', '테스트가 만든 임시 자료 폴더의 값 파일만 읽는다 (2026-11-30 PR #1080)'],
  ['scripts/authoring-game-props.test.ts', '테스트가 만든 임시 자료 폴더의 값 파일만 읽는다 (2026-11-27 PR #1021)'],
  ['scripts/authoring-game-cheat-mark.test.ts', '테스트가 만든 임시 자료 폴더의 치트 표시 파일만 읽는다 (2026-11-27 PR #1021)'],
  ['scripts/authoring-game-play-expand.test.ts', '테스트가 만든 임시 자료 폴더의 값 파일만 읽는다 (2026-11-27 PR #1021)'],
  ['scripts/authoring-app-try.test.ts', '테스트가 만든 임시 자료 폴더의 해 본 기록만 읽는다 (2026-11-26 PR #1013 — PR #1015 에서 더함)'],
  ['scripts/authoring-game-play-stop.test.ts', '테스트가 만든 임시 자료 폴더의 판 기록 · 멈춤 사진만 읽는다 (2026-11-26 PR #1020)'],
  ['scripts/authoring-run3-bg.test.ts', '테스트가 만든 임시 기록 폴더의 pid 파일만 읽는다 (2026-11-30 PR #1103)'],
  ['scripts/authoring-design-ai.test.ts', '테스트가 만든 임시 폴더에 얼린 설계 파일만 읽는다 (2026-12-01 PR #1108)'],
  ['scripts/authoring-run3-plan.test.ts', '테스트가 만든 임시 작업 바탕의 계획 파일과 가짜 npx 가 남긴 실행 기록만 읽는다 (2026-12-01 PR #1128 — PR #1132 에서 더함)'],
  ['scripts/authoring-run3-order.test.ts', '테스트가 만든 임시 작업 바탕에 가짜 npx 가 남긴 실행 기록 · 같은 빨강 줄만 읽는다 (2026-12-01 AFX-F4-01 PR #1148)'],
  ['packages/kit/src/runtime/procedure-case-end.test.ts', '테스트가 만든 임시 산출 폴더에 남긴 오브젝트 목록 파일만 읽는다 (2026-12-01 AFX-F9-01 PR #1145 — PR #1148 에서 더함)'],
  ['scripts/authoring-game-plant-gate.test.ts', '테스트가 만든 임시 자료 폴더의 판 기록만 읽는다 (2026-12-02 PR #1163)'],
  ['scripts/authoring-child.test.ts', '테스트가 만든 임시 폴더에 쓴 자식 설정 파일만 읽는다 (2026-12-02 PR #1172)'],
  ['scripts/authoring-phone-split.test.ts', '테스트가 만든 임시 폴더에 쓴 번호표 파일만 읽는다 (2026-12-04 PR #1230 이 더함 · PR #1238 에서 면제)'],
  ['scripts/authoring-check-quality.test.ts', '테스트가 만든 임시 폴더에 쓴 기준 글 파일만 읽는다 (2026-12-03 PR #1198 이 더함 · PR #1200 에서 면제)'],
  ['scripts/authoring-phone-split.test.ts', '테스트가 만든 임시 폴더에 쓴 번호표 파일만 읽는다 (2026-12-04 PR #1230 이 더함 · PR #1237 에서 면제)'],
  ['scripts/authoring-run3-phone-base.test.ts', '가짜 Playwright 가 임시 폴더에 쓴 설치 링크 기록만 읽는다 (2026-12-05 PR #1267 이 더함 · PR #1268 에서 면제)'],
  ['scripts/authoring-game-hold.test.ts', '테스트가 만든 임시 폴더에 쓴 주 디바이스 기다림 기록 · 나누기 사건 파일만 읽는다 (2026-12-08 PR #1340)'],
  ['scripts/authoring-app-differs.test.ts', '테스트가 만든 임시 폴더에 실행 명령이 쓴 기획서와 다름 표시 파일만 읽는다 (2026-12-09 PR #1363)'],
  ['scripts/authoring-app-differs-reread.test.ts', '테스트가 만든 임시 폴더의 기획서와 다름 표시 파일만 읽는다. 첫 읽기 뒤에 줄을 덧붙여 쓰기 직전 다시 읽는지 본다 (2026-12-20 PR #1512)'],
  ['scripts/authoring-app-judge.test.ts', '테스트가 만든 임시 자료 폴더에 판정 명령이 고쳐 쓴 비교 표만 읽는다 (2026-12-09 PR #1370)'],
  ['apps/admin/src/compat/run21266.test.ts', '같은 폴더의 운영 실행 21266 자료 사본(run21266.fixture.json)만 읽는다. 바뀌는 저장소 파일이 아니다 (2026-12-10 PR #1374 에서 면제 누락을 채움)'],
  ['scripts/authoring-funqa-real.test.ts', '테스트가 만든 임시 폴더에 쓴 따라갈 입력 파일만 읽는다 (2026-12-10 PR #1374 에서 면제 누락을 채움)'],
  ['scripts/authoring-apply-rewrite.test.ts', '테스트가 만든 임시 자료 폴더에 원장 준비가 쓴 apply.json · ledger-base.json 만 읽는다 (2026-12-10 PR #1374)'],  ['scripts/authoring-funqa-learn.test.ts', '테스트가 만든 임시 자료 폴더에 쓴 규칙 목록 · 따라갈 입력 파일만 읽는다 (2026-12-12 PR #1423)'],
  ['scripts/authoring-funqa-mc.test.ts', '테스트가 만든 임시 자료 폴더의 시뮬 입력(game-calc/m.json)만 읽는다 (2026-12-14 PR #1437 이 더함 · PR #1454 에서 면제 누락을 채움)'],
  ['scripts/authoring-funqa-map.test.ts', '테스트가 만든 임시 자료 폴더의 시뮬 입력(game-calc/m.json)만 읽는다 (2026-12-18 PR #1469)'],
  ['scripts/authoring-funqa-map-put.test.ts', '테스트가 만든 임시 자료 폴더에 실제 플레이 비교가 쓴 결과 파일만 읽는다 (2026-12-18 PR #1469)'],
  ['scripts/authoring-fail-why.test.ts', '테스트가 만든 임시 트리에 실행 명령이 남긴 판정 줄(gate3-app-빨강.jsonl)만 읽는다 (2026-12-18 PR #1471)'],
  ['scripts/authoring-funqa.test.ts', '테스트가 만든 임시 자료 폴더의 시뮬 입력(game-calc/m.json)만 읽어 덧붙여 쓴다 (2026-12-18 PR #1472)'],
  ['scripts/authoring-funqa-generic.test.ts', '테스트가 만든 임시 자료 폴더의 시뮬 입력(game-calc/m.json)만 읽어 덧붙여 쓴다 (2026-12-18 PR #1484)'],
  ['scripts/authoring-diff-carry.test.ts', '테스트가 만든 임시 결과 폴더에 이어받기가 쓴 기획서와 다름 표시 파일(spec-differs-carried.txt)만 읽는다 (2026-12-18 PR #1485)'],
  ['scripts/authoring-held-carry.test.ts', '테스트가 만든 임시 자료 폴더에 이어받기가 쓴 기록 파일만 읽는다 (2026-12-18 PR #1486)'],
  ['scripts/authoring-same-fn.test.ts', '테스트가 만든 임시 트리 안의 도우미 파일(가짜 Playwright 가 읽음)과 가짜 Playwright 가 남긴 runs.txt 만 읽는다 (2026-12-19 PR #1495)'],
  ['scripts/authoring-run3-web-two.test.ts', '가짜 Playwright 가 테스트가 만든 임시 기록 폴더에 남긴 runs.txt 만 읽는다 (2026-12-19 PR #1498)'],
  ['scripts/authoring-held-add.test.ts', '테스트가 만든 임시 트리 · 결과 폴더(케이스 파일 · 목록 문서 · 등록 기록)만 읽는다 (2026-12-19 PR #1500)'],
  ['scripts/authoring-run3-web-account.test.ts', '가짜 Playwright 가 테스트가 만든 임시 기록 폴더에 남긴 runs.txt 만 읽는다 (2026-12-20 PR #1514)'],
]);

function 테스트파일들(폴더) {
  const 결과 = [];
  const 돈다 = (상대) => {
    for (const 것 of readdirSync(join(루트, 상대), { withFileTypes: true })) {
      if (것.name === 'node_modules' || 것.name === 'dist') continue;
      const 길 = `${상대}/${것.name}`;
      if (것.isDirectory()) 돈다(길);
      else if (/\.test\.tsx?$/.test(것.name)) 결과.push(길);
    }
  };
  if (existsSync(join(루트, 폴더))) 돈다(폴더);
  return 결과;
}

const 목록 = () => (패키지.scripts['test:always'] ?? '').split(/\s+/).filter((t) => /\.test\.tsx?$/.test(t));

test('test:always 스크립트가 있고 vitest run 이다', () => {
  assert.match(패키지.scripts['test:always'] ?? '', /^vitest run /);
});

test('저장소 파일을 직접 읽는 vitest 검사는 전부 test:always 에 있다', () => {
  const 빠진것 = ['apps', 'packages', 'scripts']
    .flatMap(테스트파일들)
    .filter((f) => /readFileSync\((?!0\s*,)/.test(readFileSync(join(루트, f), 'utf8')))
    .filter((f) => !면제.has(f) && !목록().includes(f));
  assert.deepEqual(빠진것, [], `test:always 에 넣거나 면제에 사유와 함께 적어라: ${빠진것.join(' · ')}`);
});

// vitest 는 바뀐 파일의 **절대 경로**를 이 패턴에 댄다. `db/migrations/**` 처럼 상대로 적으면
// 어디서도 안 걸린다 — `**/` 로 시작해야 한다 (2026-09-25 picomatch 로 실측).
// 그리고 경로에 점 폴더(.claude/worktrees)가 끼면 `**/` 도 안 걸린다 — 그래서 pre-push 는 이것에 기대지 않는다
test('migration · DB 초기 스크립트가 바뀌면 vitest 가 전체를 다시 돈다 — import 되지 않는 파일이다', () => {
  const 설정 = readFileSync(join(루트, 'vitest.config.ts'), 'utf8');
  assert.match(설정, /forceRerunTriggers:[^\]]*'\*\*\/db\/migrations\/\*\*'/s);
  assert.match(설정, /forceRerunTriggers:[^\]]*'\*\*\/db\/init\/\*\*'/s);
  // lockfile · tsconfig 도 import 로 안 이어진다. vitest 기본 트리거는 package.json 과 자기 설정뿐이다 (PR #70 검토)
  assert.match(설정, /forceRerunTriggers:[^\]]*'\*\*\/package-lock\.json'/s);
  assert.match(설정, /forceRerunTriggers:[^\]]*'\*\*\/tsconfig\.json'/s);
  assert.match(설정, /\.\.\.configDefaults\.forceRerunTriggers/, '기본값(package.json · 설정 파일)을 덮어쓰지 않는다');
});

test('test:always 에 적힌 파일은 실재한다', () => {
  const 없는것 = 목록().filter((f) => !existsSync(join(루트, f)));
  assert.deepEqual(없는것, []);
});
