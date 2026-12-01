// 작성 에이전트의 껍데기 — 한 건 처리(사본 → 자식 → 올리기) · 켤 때 멈춘 줄 닫기.
// 여기는 I/O 뿐이다. 판단은 authoring-chain · authoring-copy · authoring-assets · authoring-model 의 순수 함수에 있고 검사도 거기 붙어 있다.
//
// **자식은 자기 사본 트리에만 쓴다** (2026-09-24 게이트 0). 서버 저장소(`원천`)에는 아무것도 안 쓴다 —
// main SHA 는 묻기만 하고, 받는 일은 사본이 한다. 컨테이너(root)에서는 자식이 자리 uid 로 돌아 에이전트의 토큰을 못 읽는다.

import { join } from 'node:path';

import { type 집은것, MCP붙이기, MCP설정글, 거절인가, 줄프롬프트, 클로드인자 } from './authoring-rules.js';
import { type 모델, 한도걸렸나 } from './authoring-model.js';
import { 결제환경, 크레딧먼저, 크레딧바닥났나, 크레딧키이름 } from './authoring-billing.js';
import { type 자료, 돌릴수있나, 못읽는자료, 입력만, 자료계획, 자료출처, 화면만인가 } from './authoring-assets.js';
import { 대상점검, 대상환경, 사유거르기 } from './authoring-reverse.js';
import { 계정환경, 등록역할들, 비밀번호들, 어드민키환경 } from './authoring-accounts.js';
import { 자식환경 } from './authoring-chain.js';
import { type 계정, 사본환경 } from './authoring-copy.js';
import { MCP설정쓰기, 사본치우기, 자식거두기, 자식빈환경 } from './authoring-child.js';
import { type 작업방, 도는번호, 보관하기, 작업방준비 } from './authoring-keeping.js';
import { type 보고손, type 돌린결과, type 칠때, type 판정기, 거절글, 닫으며, 돌린다, 멈춤, 보고손만들기, 부른다, 친다 } from './authoring-io.js';
import { 머지행처리 } from './authoring-merge-row.js';
import { 고치기실행인가, 편집처리 } from './authoring-edit.js';
import { 자료받기 } from './authoring-marking.js';
import { 올리기 } from './authoring-upload.js';
import { 게임쓸것없나 } from './authoring-upload-reverse.js';
import { 사용량보고, 세션번호, 흐름풀기 } from './authoring-usage.js';
import { 요약단어되받기 } from './authoring-words.js';
import { 거절로, 끝낼상태, 자식제한, 진척누적기, 진척재기, 케이스파일들, 새케이스들 } from './authoring-progress.js';
import { type 이어하기, 교대하며 } from './authoring-main-handoff.js';
import { 모니터잇기 } from './authoring-run-monitor.js';
import { 거두며스캔, 보류목록 } from './authoring-held.js';
import { type 박동, 박동손 } from './authoring-heartbeat.js';
import { type 서비스설정 } from './authoring-token.js';
import { 먼저가리기 } from './authoring-masking.js';
import { 크롤끄기 } from './authoring-app-crawl.js';
import { 뒤돌기끄기 } from './authoring-run3-bg.js';
import { 앱번호달기, 앱시작적기 } from './authoring-app-compare.js';
import { 앱탐색잇기 } from './authoring-app-explore.js';
import { 앱자료환경 } from './authoring-check-app-held.js';
import { 앱학습끝줄, 앱학습하기 } from './authoring-app-learn.js';
import { 앱학습프롬프트 } from './authoring-app-learn-prompt.js';
import { 배운것받기 } from './authoring-app-learned.js';
import { 학습환경남기기 } from './authoring-learn-env-io.js';
import { 저장본넣기 } from './authoring-screens-keep-io.js';
import { 잡기늘리기, 잡은기록들 } from './authoring-app-hold.js';
import { 고른폰들, 첫빈디바이스 } from './authoring-phone-farm.js';
import { 만든계정읽기 } from './authoring-phone-plan.js';
import { 등록할줄, 만든계정가리기, 만든계정등록, 작성디바이스글 } from './authoring-role-accounts.js';
import { PC게임못함, 게임화면받기, 받은빌드이름, 빌드이름기다리기, 받은팜토큰, 앱링크갈기, 앱맵받기, 앱화면받기, 잡은폰놓기, 잡은폰토큰, 탐색환경, 팜주소 } from './authoring-app-screen.js';
import { 코드자리비우기 } from './authoring-code-repos.js';
import { 앱문구받기 } from './authoring-apk-strings.js';
import { PC게임환경, 게임자료환경 } from './authoring-check-game.js';
import { 고칠케이스환경 } from './authoring-run3-env.js';
import { 게임올리기, 게임준비, 안다룬요소줄 } from './authoring-game.js';
import { 캐시자리만들기 } from './authoring-game-build-data.js';
import { 게임가린뒤받기 } from './authoring-run-game.js';
import { 미션줄 } from './authoring-missions.js';
import { type 띄운결과, type 탐색단계, 병합팝업행, 세션띄우기, 탐색끝줄, 탐색하나, 팝업싣는손 } from './authoring-explore.js';
import { 못뜬것은끊김, 학습값, 학습번호들, 학습하기 } from './authoring-learn.js';
import { 도우미가져오기, 도우미남기기 } from './authoring-learn-helpers.js';
import { 번호달기, 학습끝줄 } from './authoring-learn-io.js';
import { 지금빌드, 화면만못옮김 } from './authoring-learn-prd.js';
import { 게임파일가져오기, 게임파일남기기 } from './authoring-game-carry.js';
import { 리포트마감ms, 리포트프롬프트, 이번판수, 펀QA끝몸 } from './authoring-funqa.js';
import { 펀QA인가 } from '../apps/admin/src/authoring/funQa.js';
import { 학습프롬프트 } from './authoring-learn-prompt.js';
import { PC기다리는실행, 빈PC기다리기, 쥐었나 } from './authoring-learn-device.js';
import { type 바꾸기, 가이드받기, 가이드폴더 } from './authoring-guide.js';
import { 영역결과읽기, 영역싣나, 영역싣는손 } from './authoring-areas.js';
import { 새로쓰기, 원장과남은번호 } from './authoring-ledger-io.js';
import { 다시쓸읽기 } from './authoring-continue.js';
import { 기준목록이름 } from './authoring-base-list.js';
import { 고친테스트파일들, 고치기전후 } from './authoring-fix-measure.js';
import { API떼기, API반영줄, API원장항목, API점검, API환경, 판파일쓰기 } from './authoring-api.js';
import { 화면지도준비 } from './authoring-covered.js';
import { 앞결과, 옮기기올리기, 판받기 } from './authoring-prd-io.js';
import { 입구고르기 } from './authoring-kind.js';
import { 반영요청인가, 삭제요청읽기, 실패trace받기, 안옮김뒤, 요약되받기, 테스트고침싣는손, 테스트고침읽기, 화면이맞음읽기 } from './authoring-screen-right.js';

/** 켤 때 정해 두고 모든 건이 같이 쓰는 것 */
export interface 판 {
  판정: 판정기;
  모델: 모델;
  /** 사본을 만드는 자리 (`AUTHORING_WORK_DIR`, 비면 OS 임시 폴더) */
  바탕: string;
  /** 서버 저장소. 사본의 원천이고 병합 뒤 당기는 자리다 */
  원천: string;
  원격주소: string;
  /** root 가 아니면(맥) null — 한 계정으로 돈다 */
  계정: { 자식: 계정[]; 호스트: 계정 } | null;
  /** 원천에 쓰는 git 을 누구로 치나. root 면 호스트 uid 와 그 집 */
  호스트로: 칠때;
}

/** 한 건을 끝까지 처리한다. 단계는 사람이 화면에서 보는 그 줄이다. `자리번호` 가 자식 uid 를 고른다 */
export async function 한건처리(
  주소기지: string,
  토큰: string,
  서비스: string,
  것: 집은것,
  판: 판,
  자리번호: number,
  설정: 서비스설정,
): Promise<void> {
  const 박동 = 박동손(보고손만들기(주소기지, 토큰, 서비스, 것.id));
  // 거절로 끝내기 없이 나가도 신호를 멈춘다 — 그 밖의 길은 끝내기가 멈춘다. API 행은 target 을 api 로 옮긴다 — 아래는 target 을 역방향 표지로 읽는다 (도메인/API §3.8)
  await 닫으며(박동.손, (감싼손) => 한건(주소기지, 토큰, 서비스, API떼기(것), 판, 자리번호, 설정, 감싼손, 박동)).finally(박동.멈추기);
}

async function 한건(
  주소기지: string,
  토큰: string,
  서비스: string,
  것: 집은것,
  판: 판,
  자리번호: number,
  설정: 서비스설정,
  손: 보고손,
  박동: 박동,
): Promise<void> {
  if (것.kind === 'MERGE') return 머지행처리(주소기지, 토큰, 서비스, 것, 판, 판.계정?.자식[자리번호] ?? null, 설정, 손);

  // 테스트 폴더는 서비스 설정의 testsDir 다 (2026-09-25 계약 변경 승인). 아직 없는 폴더여도 된다 — 자식이 만든다.
  // 사본을 만들기 전에 거른다 — 설정이 틀린 건에 작업방을 만들 까닭이 없다
  if ('사유' in 설정.폴더) {
    await 손.끝내기({ status: 'FAILED', error: 설정.폴더.사유 });
    return;
  }
  // 케이스 고치기는 자식 없이 main 사본에서 고친다 (§3.6 「★ 케이스 고치기」)
  if (고치기실행인가(것)) return 편집처리(손, 것, 서비스, 판, 판.계정?.자식[자리번호] ?? null, 설정.폴더.폴더);
  // 역방향 — 집을 때 다시 대조한다. 만든 뒤 설정이 바뀌었을 수 있다 (도메인/작성 §7 집기 ★)
  const 대상사유 = 것.api === undefined ? 대상점검(것.target, 설정.종류 === 'APP' || 설정.게임 === true) : API점검(것.api);
  if (대상사유 !== null) {
    await 손.끝내기({ status: 'FAILED', error: 대상사유 });
    return;
  }

  // 재실행 행은 자기 자료가 없다. 원본 행을 읽어 자료와(옛 행이면) 본문을 가져온다
  const 출처 = 자료출처(것);
  // 사람이 넣은 입력만 읽는다 — 원본에 에이전트 산출물(표시 사본·역기획서)이 붙어 있을 수 있다
  let 자료들 = 입력만(것.assets ?? []);
  let 본문 = 것.specText ?? null;
  // 이어 작성의 원본 — 재실행 · 이어서 작성 행에는 칸이 없어 뿌리 상세에서 읽는다 (§3.6 「남은 요구로 이어 작성」)
  let 이어작성원본 = 것.continueFrom ?? null;
  if (출처 !== 것.id) {
    const 원본 = await 부른다(주소기지, 토큰, `/authoring/requests/${출처}?service=${encodeURIComponent(서비스)}`);
    if (원본.status !== 200) {
      await 손.끝내기({ status: 'FAILED', error: `원본 요청(${출처}번)을 못 읽었다 (${원본.status})` });
      return;
    }
    const 몸 = 원본.몸 as { assets?: 자료[]; specText?: string | null; continueFrom?: number | null };
    자료들 = 입력만(몸.assets ?? []);
    본문 = 본문 || (몸.specText ?? null);
    이어작성원본 ??= 몸.continueFrom ?? null;
  }

  const 막힘 = 반영요청인가(것) ? null : 돌릴수있나({ specText: 본문, figmaToken: 것.figmaToken, 화면만: 화면만인가(것, 자료들), api: 것.api !== undefined }, 자료들);
  if (막힘 !== null) return void (await 손.끝내기({ status: 'FAILED', error: 막힘 }));

  await 손.단계('작업방을 만드는 중');
  const 자식 = 판.계정?.자식[자리번호] ?? null;
  도는번호.add(것.id);
  // 어떻게 끝냈는지 본다 — 중단이면 폴더를 남겨 이어서 작성하게 한다 (작성 §7 「이어하기」)
  let 끝낸상태: unknown = null;
  const 기록손: 보고손 = { ...손, 끝내기: (몸) => ((끝낸상태 = 몸.status), 손.끝내기(몸)) };
  let 방: 작업방 | null = null;
  try {
    방 = await 작업방준비(주소기지, 토큰, 서비스, 것, 판, 자식, 설정.폴더.폴더, 기록손);
    if (방 !== null) await 사본에서(주소기지, 토큰, 서비스, 것, 판, 자식, 방, 출처, 자료들, 본문, 설정, 설정.폴더.폴더, 기록손, 박동, 이어작성원본);
  } finally {
    // 성공·실패는 받은 기획서와 자식이 만든 것을 남기지 않는다. 중단은 7일 남긴다 —
    // 단 자식을 못 거뒀으면 손대지 않는다. 살아 있는 자식이 지우는 도중에 폴더를 링크로 바꿔 트리 밖을 지우게 할 수 있다.
    // 에이전트가 거절로 빠지면 끝내기 없이 나간다 — 다시 켜질 때 AGENT_RESTART 중단으로 닫히므로 그때를 위해 남긴다
    const 남긴다 = 끝낸상태 === 'STOPPED' || (끝낸상태 === null && 멈춤.까닭 !== null);
    if (방 !== null && (await 자식거두기(자식))) (남긴다 ? 보관하기 : 사본치우기)(방.자리, 자식);
    도는번호.delete(것.id);
  }
}

async function 사본에서(
  주소기지: string,
  토큰: string,
  서비스: string,
  것: 집은것,
  판: 판,
  자식: 계정 | null,
  방: 작업방,
  출처: number,
  자료들: 자료[],
  본문: string | null,
  설정: 서비스설정,
  케이스자리: string,
  손: 보고손,
  박동: 박동,
  이어작성원본: number | null,
): Promise<void> {
  const { 자리, 기준 } = 방;
  const 계획 = 자료계획(자료들, 자리.자료);
  // 미션 승인이 없어지기 전에 선 요청(params.missions) — 그대로 돌리면 미션만 쓰던 요청이 기획서 옮기기 · 탐색 플레이까지 하는 첫 작성이 된다 (도메인/게임 §3.10 결정 33)
  const 옛미션 = (것.params as { missions?: unknown } | undefined)?.missions !== undefined ? '미션 승인은 없어졌다 — 이 요청은 폐기하고 새 작성을 세운다(같은 작성이 게임 시나리오까지 쓴다)' : null;
  const 못읽음 = 옛미션 ?? 못읽는자료(계획) ?? (것.api !== undefined && !판파일쓰기(것.api, 자리.자료) ? 'API 문서 버전을 자료 폴더에 못 썼다' : null); // API 판은 자식이 읽고 kit 이 모양을 견준다
  if (못읽음 !== null) {
    await 손.끝내기({ status: 'FAILED', error: 못읽음 });
    return;
  }
  // 믿을 수 없는 파일을 여는 것이라 root 가 아니라 자리 uid 로, 토큰 없는 환경으로 연다 — 작성 자료와 서비스 가이드 첨부가 같이 쓴다
  const 바꾸기: 바꾸기 = (변환, 폴더) =>
    친다(변환.명령, 변환.인자, 폴더, undefined, 120_000, 자식 === null ? {} : { ...자식, env: 자식빈환경({ HOME: 자리.집, TMPDIR: 자리.임시 }) });
  if (계획.some((c) => c.kind === 'FILE')) await 손.단계('자료를 받는 중');
  for (const c of 계획) {
    if (c.kind !== 'FILE') continue;
    // 바이트로 받아야 해서 `부른다`(json) 를 못 쓴다 — 표시가 원본을 다시 받을 때와 같은 손을 쓴다
    const 답 = await 자료받기({ 주소기지, 토큰 }, 서비스, 출처, c.id);
    if ('코드' in 답 && 거절인가(답.코드)) {
      throw new Error(`(${답.코드}) ${거절글}`);
    }
    if ('코드' in 답) {
      await 손.끝내기({ status: 'FAILED', error: `자료 「${c.name}」 을 못 받았다 (${답.코드})` });
      return;
    }
    // 바이트 그대로 쓴다. 글자로 읽으면 PDF·워드가 깨진다. 자식이 읽도록 0644 — 폴더가 자식 것이라 남은 못 본다.
    // 이어받은 폴더면 앞 자식이 이 이름에 링크를 심어 뒀을 수 있다 — 지우고 새로 만든다(리뷰 H6)
    if (!새로쓰기(c.받을자리, 답.몸)) {
      await 손.끝내기({ status: 'FAILED', error: `자료 「${c.name}」 을 자료 폴더에 못 썼다` });
      return;
    }
    if (c.변환 === null) continue;
    const 바꾼것 = 바꾸기(c.변환, 자리.자료);
    if (!바꾼것.ok) {
      await 손.끝내기({ status: 'FAILED', error: `자료 "${c.name}" 을 글자로 변환하지 못했다: ${바꾼것.까닭}` });
      return;
    }
  }
  // 이어 작성 · 반영은 옮기지 않는다 — 뿌리가 같은 자료를 이미 옮겼거나 옮길 자료가 없다. 화면만도 옮긴다(항목이 전부 확인 필요)
  const 펀QA = 펀QA인가(것.params); // 게임플레이만 돌고 리포트를 올린다 — PRD · 케이스 · PR 이 없다 (도메인/게임 §3.10 「fun QA 작성」 결정 42)
  const 옮긴다 = 이어작성원본 === null && !반영요청인가(것) && !(것.api !== undefined && 계획.length === 0); // API 판만 넣었으면 옮길 것이 없다
  // 앱 문구는 옮길 때만 — 기획서 화면 문구를 앱 문구와 맞댄다. 첫 화면을 받은 뒤 그 링크로 받고, 먼저가리기 앞이라 같이 가려진다 (§3.6 「종류별 기준」 화면 문구 · AUT-F4-09)
  // 서비스 가이드는 먼저가리기 앞에 받는다 — 자료 폴더째 가려 guide/ 의 계정 비밀번호도 가려진다. 못 받아도 간다 (§3.6 「★ 서비스 가이드」). 앱 첫 화면(앱이 있는 서비스만 — 폰이 앱을 켜는 데 오래 걸려 나란히 받는다)도 같다 (§3.6 「앱 화면」)
  // 게임(me 의 종류)은 앱 화면 대신 게임 첫 화면 — 창 기록 저장본 · 게임 지도도 받는다 (도메인/게임 §3.10 「작성 — 한 바퀴」)
  const [가이드판, [앱만, 앱문구], 게임화면] = await Promise.all([가이드받기({ 주소기지, 토큰 }, 서비스, 것.id, 자리.자료, 바꾸기, 자식), 설정.게임 === true ? [undefined, undefined] as const : 앱화면받기({ 주소기지, 토큰 }, 것.id, 자리.자료).then(async (앱) => [앱, 옮긴다 && 설정.종류 === 'APP' && 앱 !== undefined ? await 앱문구받기(앱.탐색?.app, 자리.자료, 바꾸기, (글) => console.error(`[작성] ${것.id}번 — ${글}`)) : undefined] as const), 설정.게임 === true ? 게임화면받기({ 주소기지, 토큰 }, 것.id, 자리.자료) : undefined]);
  // PC 게임은 폰 대신 PC 한 대에서 읽는다 — 팜 주소 · zip 링크가 없으면 AI 가 읽을 것이 없어 띄우기 전에 멈춘다 (도메인/게임 §3.10 「윈도우 PC」 「작성」)
  // 패드 값은 거르지 않고 넘긴다 — 서버가 넷 가운데 겹치지 않게 받았고, 틀린 값은 빠른 검사 · 스캐너가 짚는다
  const PC = 게임화면 !== undefined && 것.gamePlatform === 'windows' ? { 패드: 것.gamePads ?? [] } : undefined;
  const 앱화면 = 게임화면 === undefined ? 앱만 : { ...게임화면, ...(PC !== undefined && { PC }) };
  const PC못함 = PC게임못함(앱화면);
  if (PC못함 !== null) return void (await 손.끝내기({ status: 'FAILED', error: PC못함 }));
  if (게임화면 !== undefined) await 게임준비({ 주소기지, 토큰, 번호: 것.id }, 자리.자료);
  // 앞 작성이 남긴 판 기록 · 시뮬 입력 · 값 파일 · 맵은 학습을 시작해 빌드를 안 뒤에 받는다 — 지도 줄만 남고 그 줄이 가리키는 파일은 작성 폴더와 같이 사라졌다(16117) (도메인/게임 §3.10 「게임 파일 이어 받기」)
  const 이어받기 = { 바탕: 판.바탕, 접두사: 서비스, 자료: 자리.자료 };
  const 파일잇기 = (일: () => string[], 말: string): string[] => {
    try {
      const 들 = 일();
      if (들.length > 0) console.error(`[작성] ${것.id}번 — ${말} ${들.join(' · ')}`);
      return 들;
    } catch (e) {
      console.error(`[작성] ${것.id}번 — 게임 파일을 못 이었다(작성은 간다): ${e instanceof Error ? e.message : String(e)}`);
      return [];
    }
  };
  if (설정.종류 === 'APP') await 앱맵받기({ 주소기지, 토큰 }, 것.id, 자리.자료);
  // 앱 배운 것 — 배우지 않는 작성(테스트 수정 · 화면이 맞음 · 삭제)도 읽기만 한다. 못 받아도 간다 (§3.6 「★ 앱 배우기」 · §7 「앱 배운 것 통로」)
  const 배운것못받음 = 설정.종류 === 'APP' && 게임화면 === undefined ? await 배운것받기({ 주소기지, 토큰, 번호: 것.id }, 자리.자료) : null;
  if (배운것못받음 !== null) console.error(`[작성] ${것.id}번 — 앱 배운 것을 못 받았다(작성은 간다): ${배운것못받음}`);
  // 앱 crawl 이 저장본과 견주게 대조 요청이 아니어도 받는다(대조는 작업방준비가 받았다) — 이어받은 폴더면 앞 것을 둔다 (§3.6 「★ 앱 탐색」 · APP-F4-06)
  if (설정.종류 === 'APP' && 것.target === undefined) await 저장본넣기({ 주소기지, 토큰, 번호: 것.id }, 자리.자료, true);
  // 대조 · 반영 — 자식을 띄우기 전에 기획서·앞 실행이 남긴 파일·본문에서 비밀번호(역할 계정까지)를 먼저 가린다 (§3.6 「★ 역방향」 · 「★ 역할별 계정」)
  if (게임화면 !== undefined) 코드자리비우기(자리.자료); // 이어받은 폴더의 앞 사본을 가리기가 훑지 않게 (§3.6 「가이드와 게임 코드 맞춰 보기」)
  const 가림 = 먼저가리기(것.id, 계획, 자리, 본문, 비밀번호들(것));
  if ('사유' in 가림) return void (await 손.끝내기({ status: 'FAILED', error: 가림.사유 }));
  // 게임 코드 저장소는 가린 뒤 받는다 — 가리기가 자료 폴더를 다 훑어 큰 저장소에 시간을 쓰지 않게. 못 받아도 간다 · 저장소 사이에 멈춤을 본다 (§3.6 「가이드와 게임 코드 맞춰 보기」)
  const 빌드캐시 = 캐시자리만들기(판.바탕, 서비스); // 작성마다 새 자료 폴더라 같은 빌드를 매번 받던 것을 서비스 접두사 · 빌드 번호별로 작업 바탕에 둔다
  const 코드 = 게임화면 === undefined ? undefined : await 게임가린뒤받기({ 코드저장소: 것.codeRepos, 멈추라했다: () => 박동.멈추라했다(), 빌드데이터: { 자료: 자리.자료, 임시: 자리.임시, 집: 자리.집, 관리주소: 주소기지, 자식, 알린다: (글) => console.error(`[작성] ${것.id}번 — ${글}`), ...(빌드캐시 === undefined ? {} : { 캐시자리: 빌드캐시 }) } });
  // 작성은 표준 기획서만 읽는다 — 현재 버전으로 원장을 만든다. 못 받으면 원장이 없어 작성하지 않는다 (§3.6 「작성은 표준 기획서만 읽는다」). 화면이 맞음 건의 실패 trace 도 같이 받는다(못 받아도 간다)
  const [기획서] = await Promise.all([판받기({ 주소기지, 토큰 }, 서비스, 것.id, 자리.자료, 비밀번호들(것)), 실패trace받기({ 주소기지, 토큰 }, 것, 자리.자료)]);
  if ('까닭' in 기획서) return void (await 손.끝내기({ status: 'FAILED', error: 기획서.까닭 }));
  // 가린 뒤 뽑는다 — 사본에 계정 원문이 안 남게. 판정은 메모리의 것으로. 기준 표는 트리가 아니라 기준 SHA 에서. 이어받은 폴더면 앞 결과 파일의 임시 번호를 잇는다
  const 깃 = (인자: string[]) => 친다('git', 인자, 자리.트리, undefined, 120_000, { env: 사본환경(자리) });
  // 삭제 작성은 마지막으로 반영한 판으로 돈다 — 아직 반영 안 된 요구까지 원장에 들면 자식이 그 케이스를 새로 쓴다 (§3.6 「★ 테스트 프로시저 작성」 「삭제 작성 행」)
  const 삭제 = 삭제요청읽기(것);
  const 요구판 = 삭제 === undefined ? 기획서.앞판 : (기획서.기준판 ?? 기획서.앞판);
  const 원장 = 원장과남은번호({ 계획, 자료폴더: 자리.자료, 깃, 기준, 서비스, 폴더: 케이스자리, 이어작성원본, 다시쓸: 다시쓸읽기(것), 지금: 요구판.items, 옮긴다, 옮긴몸: 옮긴다 ? 앞결과(자리, 기획서.앞판.items, 서비스) : undefined, 반영: 반영요청인가(것) ? { 지금판: 요구판.version, 기준판: 삭제 === undefined ? 기획서.기준판 : { version: 요구판.version, items: 요구판.items }, 화면이맞음: 화면이맞음읽기(것), 테스트고침: 테스트고침읽기(것), 삭제 } : undefined, 등록역할: 등록역할들(것), api: 것.api === undefined ? [] : API원장항목(것.api.문서, 것.api.반영?.operations), 게임: 설정.게임 === true, 영역목록: 것.caseAreas });
  if ('막힘' in 원장) return void (await 손.끝내기({ status: 'FAILED', error: 원장.막힘 }));
  // 자식은 bare git 을 못 읽는다 — 돌려 보기 · 빠른 검사 명령이 기준과의 차이를 셀 수 있게 기준 SHA 의 tests 목록을 둔다 (§3.6 「돌려 보기 명령」)
  const 기준목록 = 깃(['ls-tree', '-r', '-z', 기준, '--', 'tests']);
  if (!기준목록.ok || !새로쓰기(join(자리.자료, 기준목록이름), 기준목록.낸것)) return void (await 손.끝내기({ status: 'FAILED', error: `기준 tests 목록을 자료 폴더에 못 썼다${기준목록.ok ? '' : ` — ${기준목록.까닭}`}` }));
  // 역방향은 기준 SHA 의 파일로 화면 ↔ 케이스 지도(바뀐 화면 케이스 — PRD-F6-04)를, 화면만은 테스트가 이미 확인한 화면도 센다. 화면만이 못 세면 테스트가 있는 화면을 또 쓰므로 실패, 대조는 바뀐 화면 케이스를 못 볼 뿐이다 (§3.6)
  const 화면지도 = 것.target === undefined ? null : 화면지도준비({ 깃, 기준, 서비스, 폴더: 케이스자리, 자료폴더: 자리.자료, 화면만: 화면만인가(것, 자료들), 건너뛸: 것.target.skipScreens });
  if (화면지도 !== null && '막힘' in 화면지도) return void (await 손.끝내기({ status: 'FAILED', error: `테스트가 이미 확인한 화면을 못 셌다 — ${화면지도.막힘}` }));
  if (화면지도?.경고) console.error(`[작성] ${것.id}번 — 바뀐 화면 케이스 지도: ${화면지도.경고}`);
  await 손.단계('케이스를 만드는 중');
  if (박동.멈추라했다()) return void (await 손.끝내기({ status: 'STOPPED', stopReason: 'USER' }));
  // 환경은 **통째로** 준다. 피그마 토큰은 자식에게만, GitHub 자격증명과 에이전트 토큰은 뺀다.
  // 임시 자리는 작업마다 따로 — 공용 /tmp 면 같은 자리 uid 를 받은 다음 건이 앞 건이 심은 캐시를 돌린다.
  // 집을 바꾸는 것은 자리 uid 로 돌 때만 — 맥에서 바꾸면 Playwright 가 ~/Library/Caches 의 브라우저를 못 찾는다 (2026-09-24 코드 검토)
  // 작성에 쓸 디바이스를 골랐으면 돌려 보기는 그 가운데서만 나누고, AI 가 한 대로 쥘 디바이스는 그 가운데 빈 첫 대다(appium-cli · control-cli 의 hold 가 PLATFORM_DEVICE_UDID 를 읽는다).
  // 이어받은 폴더에 잡은 기록이 있으면 그 디바이스를 그대로 쓴다 (§3.6 "★ 멀티 디바이스" "디바이스 고르기")
  const 디바이스글 = 작성디바이스글(것.params);
  const 쥔기록 = 잡은기록들(join(자리.트리, 앱화면?.게임 === true ? '.control-cli' : '.appium-cli'))?.includes('held') === true;
  const 쥘디바이스 = 앱화면?.탐색 === undefined || PC !== undefined || 쥔기록 ? null : await 첫빈디바이스({ 부르기: fetch, 주소: 팜주소(앱화면.탐색), 토큰: 잡은폰토큰(앱화면, 자리.자료) }, 고른폰들(디바이스글), 앱화면.탐색.app);
  const 환경 = {
    ...자식환경(process.env, 자리.gh, 것.figmaToken),
    ...어드민키환경(것.adminKey), // 게임 · API 행만 · 앞에 둔다 — 그 줄 주소(PLATFORM_BASE_URL)보다 아래 대조 · API 대상 서버가 이긴다 (도메인/게임 §3.10 「작성 — 한 바퀴」 6 · 도메인/API §3.8)
    // 맥은 둘 다 그대로 — 긴 임시 경로는 유닉스 소켓 104자 한도에 닿을 수 있다
    // 돌려 본 기록 자리는 에이전트가 정한다 — 맥은 TMPDIR 이 시스템 것이라 거기 쓰면 못 찾는다. 임시는 실행마다 새것이다(이어하기만 앞 기록을 옮긴다)
    // 기준 SHA 의 tests 목록 — 돌려 보기 명령이 에이전트 끝 검사와 같은 기준(기준과의 차이)으로 닿은 케이스를 고른다 (§3.6 「돌려 보기 명령」)
    ...(자식 === null ? {} : { HOME: 자리.집, TMPDIR: 자리.임시 }), AUTHORING_GATE3_DIR: 자리.임시, AUTHORING_BASE_LIST: join(자리.자료, 기준목록이름),
    // 역방향 — 대상 서버·테스트 계정은 환경 변수로만. 프롬프트·인자에는 값을 안 싣는다 (§7 ★)
    ...(것.target === undefined ? {} : 대상환경(것.target)), ...계정환경(것.accounts, (글) => console.log(`[작성] ${것.id}번 ${글}`)), ...탐색환경(앱화면, 자리.자료),
    ...(것.api === undefined ? {} : API환경(것.api, 자리.자료)), // API 대상 서버 · 인증 · 판 파일도 환경 변수로만 (도메인/API §3.8 「API 인증」)
    ...(설정.종류 === 'APP' && 설정.게임 !== true ? { [앱자료환경]: 자리.자료 } : {}), // 빠른 검사가 앱 보류의 해 본 기록(app-try)을 본다 — 장치 ② (§3.6 「★ 앱 배우기」)
    ...(설정.게임 === true ? { [게임자료환경]: 자리.자료 } : {}), // 빠른 검사가 게임 지도(game-map.txt · game-elements.json)로 케이스 요소를 본다 (도메인/게임 §3.10 「작성 — 한 바퀴」 4)
    ...(테스트고침읽기(것) == null || 설정.게임 !== true ? {} : { [고칠케이스환경]: 테스트고침읽기(것)!.cases.map((x) => x.tcId).join(',') }), // 폰 돌려 보기가 고치기 전 케이스도 「그대로 한 번」 돌게 (도메인/게임 §3.10 「실패 자동 수정」 3 의 1)
    ...(설정.프로시저 === true ? { AUTHORING_PROCEDURE: '1' } : {}), // 빠른 검사의 절 검사가 집을 때의 스위치를 본다 — 돌려 보기는 파일 꼴로 가른다 (§3.6 「프로시저 절 · 프로시저 번호」)
    ...(PC !== undefined ? { [PC게임환경]: 'windows' } : {}), // 빠른 검사의 platforms 기준 · 돌려 보기 명령의 PC 갈래 (도메인/게임 §3.10 「작성 — PC 게임은 PC 에서 읽고 돌려 본다」)
    ...(디바이스글 === '' ? {} : { AUTHORING_DEVICES: 디바이스글 }), ...(쥘디바이스 === null ? {} : { PLATFORM_DEVICE_UDID: 쥘디바이스 }), AUTHORING_REQUEST: String(것.id), // 계획 틀림 줄에 요청 번호를 적는다 (§3.6 "검증" 2)
  };
  const 역방향 = 것.target === undefined ? undefined : { 화면만: 화면만인가(것, 자료들), 산출물폴더: join(자리.자료, 'out'), 제외: 설정.제외, 앱: 설정.종류 === 'APP', 게임: 설정.게임 === true };
  const 입구 = 입구고르기(자리.트리, 설정.종류, (글) => console.error(`[작성] ${것.id}번 ${글}`)); // 띄우기 전에 한 번 — 이어 띄워도 같은 입구다 (§3.6 「종류별 작성 AI」)
  const 인자 = MCP붙이기(클로드인자(자리.자료, 판.모델, 자리.임시), MCP설정쓰기(자리.임시, MCP설정글(주소기지, 것.mcpKey), 자식));
  // 진척 — 케이스는 자식 시작 뒤 새로 생긴 것만, 화면은 역방향만 센다. limitSec 0 — 전체 상한이 없어 화면이 시간 막대를 안 그린다 (작성 §7)
  const 비밀 = { 비밀번호들: 비밀번호들(것), figmaToken: 것.figmaToken, 팜토큰: 앱화면?.탐색?.token ?? process.env.PLATFORM_APPIUM_TOKEN, 팜토큰들: 받은팜토큰 };
  const 누적 = 진척누적기(0, 비밀);
  const 처음케이스 = 방.옛케이스 ?? 케이스파일들(join(자리.트리, 'tests', 케이스자리));
  const 맡은요구 = 학습번호들({ 반영: 원장.반영?.계획, 이어작성: 원장.이어작성 });
  // 작성 모니터링 — 세션 · 컨텍스트 · 마지막 말 · 대기 · AI 작업 기록과 요구사항 · 실행 확인 집계를 진척과 신호에 싣는다 (작성 §7 「작성 모니터링」)
  const { 모니터손, 재기 } = 모니터잇기({ 박동, 기본재기: 진척재기(누적, 자리.트리, 케이스자리, 역방향 === undefined ? undefined : join(자리.자료, 'screens'), 처음케이스), 단계초들: 누적.단계초들, 비밀, 트리: 자리.트리, 임시: 자리.임시, 서비스, 폴더: 케이스자리, 원장: 펀QA || 테스트고침읽기(것) != null ? { 없음: '요구사항을 맡지 않는 작성' } : 원장.원장, 기준: 원장.기준, ...(맡은요구 === undefined ? {} : { 맡은: 맡은요구 }), 이어서: 방.이어하기 !== undefined });
  // 되묻기(요약되받기)는 같은 자리 · 환경으로 인자 · 프롬프트만 바꿔 띄운다
  const 띄운다 = (키: string | undefined, 이어하기: 이어하기 | undefined = 방.이어하기, 되묻기?: { 인자: string[]; 글: string }, 탐색?: 탐색단계, 학습?: { 끊기: AbortSignal; 먹기: (줄: string) => void }) => 박동.자식동안(재기, (신호) =>
    돌린다(자식 === null ? 'claude' : 'sh', 자식 === null ? (되묻기?.인자 ?? 인자) : ['-c', 'umask 077 && exec claude "$@"', 'sh', ...(되묻기?.인자 ?? 인자)], {
      cwd: 자리.트리,
      input: 되묻기?.글 ?? 줄프롬프트({ ...것, specText: 가림.본문 }, 서비스, 계획, { 폴더: 케이스자리, 서버들: 설정.서버들, 입구, 프로시저: 설정.프로시저 === true }, 역방향, 이어하기, 원장.입력, 원장.이어작성, join(자리.자료, 'resume-memo.md'), 옮긴다 ? { ...기획서.입력, 원본: 원장.원본입력, 자료폴더: 자리.자료 } : undefined, 원장.반영, { 판: 가이드판, 글: join(가이드폴더(자리.자료), 'guide.md') }, 앱화면 && { ...앱화면, ...(앱문구 !== undefined && { 문구: 앱문구 }), ...(코드 !== undefined && { 코드 }) }, 자리.자료, 탐색),
      env: 결제환경(환경, 키),
      uid: 자식?.uid,
      gid: 자식?.gid,
      조용한제한: 자식제한,
      신호,
      끊기: 학습?.끊기,
      흘림: true,
      // 이벤트 줄을 그대로 흘리면 훑은 화면 글·계정 원문이 로그에 남는다 — 도구 이름과 글 첫 줄(한글일 때)만
      흘림줄: (줄) => {
        const 글 = 누적.먹기(줄);
        모니터손.먹기(줄);
        학습?.먹기(줄);
        return 글 === null ? null : `[작성] ${것.id}번 ${글}`;
      },
    }),
  );
  // 크레딧 키가 있으면 크레딧으로 먼저 — 일하다 떨어지면 같은 작업 폴더에서 구독으로 이어 띄운다 (authoring-billing).
  // 이어받은 실행이면 앞 까닭(올리기 거절 글 등)을 그대로 넘긴다 — 자식이 그것부터 고쳐야 한다
  const 링크끄기 = 앱링크갈기({ 주소기지, 토큰 }, 것.id, 자리.자료, 앱화면); // 서명 링크는 2시간이다 — 자식이 도는 동안 갈아 끼운다 (§3.6 「앱 화면」)
  // Android 앱은 폰을 작성이 끝날 때까지 쥔다 — 늘리고, 세션 사이 · 크레딧→구독 이어 띄울 때는 안 놓는다 (§3.6 「★ 앱 탐색」 결정 7)
  const 쥔다 = 설정.종류 === 'APP' && 앱화면?.탐색 !== undefined && 앱화면.게임 !== true;
  const 늘리기끄기 = 쥔다 ? 잡기늘리기(자리.트리, 팜주소(앱화면.탐색!), () => 잡은폰토큰(앱화면, 자리.자료), 것.id, 자리.자료) : () => undefined;
  const 알린다 = (글: string) => (모니터손.알림(글), console.log(`[작성] ${것.id}번 ${사유거르기(글, 비밀번호들(것))}`));
  const 거두기 = async () => (await 자식거두기(자식)) && (쥔다 || (await 잡은폰놓기(자리.트리, 앱화면, 것.id, fetch, Date.now(), 자리.자료), true));
  // 기획서 맞대기 · 케이스 세션을 띄우기 직전에 시작 표시를 쓴다 — 그 뒤에 바뀐 해 본 기록만 장치 ② ③ 의 근거다. 한 세션뿐인 작성은 둘 다 그 앞에 쓴다 (§3.6 「★ 앱 배우기」 「시작 표시」)
  const 앱시작 = (탐색?: 탐색단계): void => void (설정.종류 === 'APP' && 게임화면 === undefined && 앱시작적기(자리.자료, 탐색, { ...(맡은요구 === undefined ? {} : { 맡은요구 }), ...(역방향?.화면만 === true ? { 화면만: true } : {}) }));
  // 메인 AI 는 컨텍스트 60% 에서 같은 폴더의 새 세션으로 바꾼다 — 시작 표시는 첫 세션 앞에만 (작성 §7 「메인 AI 교대」)
  const 한번 = (이어하기: 이어하기 | undefined, 탐색?: 탐색단계) => (앱시작(탐색), 교대하며({
    번호: 것.id, 임시: 자리.임시, 처음: 이어하기, 값: 학습값, 거두기, 멈추라했다: 박동.멈추라했다, 알린다, 가리기: (글) => 사유거르기(글, 비밀번호들(것)),
    재료: async () => {
      const 스캔 = await 거두며스캔(자리, 자식, 케이스자리);
      return { 단계들: 누적.단계이름들(), 새케이스: 새케이스들(join(자리.트리, 'tests', 케이스자리), 처음케이스), 보류: Array.isArray(스캔) ? 보류목록(스캔) : 스캔 };
    },
    // 크레딧 → 구독 이어 띄우기는 새 대화라 감시도 새로. 교대로 뜬 세션이 크레딧을 다 쓰면 인수인계는 낡았다 — 진행 메모로 잇는다
    띄우기: async (이어, 새감시) => {
      const r = await 크레딧먼저(process.env[크레딧키이름] || undefined, (키) => 띄운다(키, 이어, undefined, 탐색, 새감시()), 알린다, {
        멈추라했다: 박동.멈추라했다, 거두기, 띄운다: () => 띄운다(undefined, 이어 === undefined || 이어.이유 === 'EXPLORED' || 이어.이유 === 'CONTEXT' ? { 번호: 것.id, 이유: 'CREDIT', 까닭: null } : 이어, undefined, 탐색, 새감시()),
      });
      return { ...r, 앞낸것: r.앞낸것 === null ? [] : [r.앞낸것] };
    },
  }));
  // 게임은 탐색 플레이 세션 → 체크포인트 → 케이스 작성 세션으로 나눠 띄운다. 케이스를 새로 쓰지 않는 작성은 빼고 (도메인/게임 §3.10 「탐색 플레이 · 조작 맵」)
  // Android 앱도 케이스를 새로 쓰면 탐색 · 기획서 맞대기 세션 → 체크포인트 → 케이스 세션이다. 대조 · 화면만도 기획서 맞대기를 거친다 (§3.6 「★ 앱 탐색」 · 「★ 앱 배우기」 · APP-F5-04)
  const 앱탐색 = 탐색하나(것, 쥔다);
  const 앱 = 앱탐색잇기({ 주소기지, 토큰, 번호: 것.id }, 자리.자료, 비밀번호들(것), () => 받은빌드이름(자리.자료), 앱탐색, 역방향 !== undefined, 서비스);
  const 통로 = { 주소기지, 토큰, 번호: 것.id };
  // 배우기 자식 하나 — 크레딧 키가 있으면 크레딧으로 먼저, 떨어지면 구독으로 이어 띄운다. 글은 띄울 때마다 짓는다
  // 이어서 — AI 가 스스로 끝낸 게임 배우기 세션을 같은 대화로 이어 돌린다(같은 트리에서 방금 끝난 대화가 가장 새것이다 · 도메인/게임 §3.10 「끝내는 때」)
  const 학습한번 = (글짓기: () => string, 끊기: AbortSignal, 먹기: (줄: string) => void, 이어서 = false) => {
    const 띄울 = (키: string | undefined) => 띄운다(키, undefined, { 인자: 이어서 ? [...인자, '--continue'] : 인자, 글: 글짓기() }, undefined, { 끊기, 먹기 });
    return 크레딧먼저(process.env[크레딧키이름] || undefined, 띄울, 알린다, { 멈추라했다: 박동.멈추라했다, 거두기: () => 자식거두기(자식), 띄운다: () => 띄울(undefined) });
  };
  // fun QA — 게임플레이가 끝나면 디바이스 없이 리포트 세션 하나. 이어서 — 리포트가 틀려 같은 대화를 되묻는다
  // 판을 다시 하지 않는 세션이라 마감을 둔다 — 「리포트 틀림」만 되풀이하면 자식 전체 상한까지 토큰을 쓴다
  const 리포트세션 = async (글: string, 이어서 = false): Promise<띄운결과> => {
    const 끊기 = new AbortController();
    const 마감 = setTimeout(() => 끊기.abort(), 리포트마감ms);
    const r = await 학습한번(() => 글, 끊기.signal, () => undefined, 이어서).finally(() => clearTimeout(마감));
    return { ...r, 앞낸것: r.앞낸것 === null ? [] : [r.앞낸것] };
  };
  // 게임은 탐색 앞에 배운다 — 세션마다 디바이스를 쥔 채 잇고 다 배우면 놓는다 (도메인/게임 §3.10 「게임 배우기」 · GAME-F6-03)
  // Android 앱도 기획서를 보기 전에 배운다 — 케이스를 새로 쓰는 작성 · 대조 · 화면만은 전부, 이어 작성 · 반영은 맡은 요구에 닿는 줄만. 폰은 작성 끝까지 쥔 채다 (§3.6 「★ 앱 배우기」 · APP-F5-03)
  const 환경남김 = (갈래: '게임' | '앱', 화면: typeof 앱화면) => 학습환경남기기(자리.자료, 자리.트리, 갈래, 화면, 것.target?.env, 알린다);
  const 배우기 = async () => {
    if (!탐색하나(것, true)) return { 앞낸것: [] };
    const 번호들 = 맡은요구;
    if (게임화면 === undefined) {
      if (설정.종류 !== 'APP') return { 앞낸것: [] };
      return 앱학습하기({
        통로, 자료: 자리.자료, 비밀: 비밀번호들(것), 번호들, 못함: 쥔다 ? null : '디바이스 팜이 연결되지 않아 폰을 잡을 수 없다',
        빌드: () => 빌드이름기다리기(자리.자료, 앱화면), 프롬프트: (거리) => 앱학습프롬프트({ 서비스, 폴더: 케이스자리, 자료: 자리.자료 }, 거리),
        한번: 학습한번, 거두기: async () => (await 자식거두기(자식)) && (await 환경남김('앱', 앱화면), true), 멈추라했다: () => 박동.멈추라했다() || 멈춤.까닭 !== null, 알린다,
      });
    }
    const 화면 = 앱화면!;
    // 에이전트가 거절로 멈추는 중이면 새 자식을 안 띄운다 — 자식이 없는 사이(비켜 준 PC 를 기다릴 때)에는 죽일 자식이 없어 여기서 본다
    const 그만두나 = () => 박동.멈추라했다() || 멈춤.까닭 !== null;
    const 놓기 = () => 잡은폰놓기(자리.트리, 화면, 것.id, fetch, Date.now(), 자리.자료);
    // 앞 작성이 배운 판 함수를 잇는다 — 다시 작성은 새 트리라 처음부터 다시 썼다 (2026-11-25 사용자). 못 이어도 배운다
    const 도우미 = { 바탕: 판.바탕, 접두사: 서비스, 트리: 자리.트리, 폴더: 케이스자리 };
    const 이어쓰기 = (일: () => string[], 말: string) => {
      try {
        const 들 = 일();
        if (들.length > 0) 알린다(`${말} ${들.join(' · ')}`);
      } catch (e) {
        알린다(`조작 도우미를 못 이었다 — ${e instanceof Error ? e.message : String(e)}`);
      }
    };
    return 학습하기({
      도우미가져오기: () => 이어쓰기(() => 도우미가져오기(도우미, 자식), '앞 작성이 배운 조작 도우미를 가져왔다 —'),
      파일가져오기: (빌드) => 파일잇기(() => 게임파일가져오기(이어받기, 빌드, 자식), '앞 작성이 남긴 게임 파일을 가져왔다 —'),
      통로, 자료: 자리.자료, 비밀: 비밀번호들(것), 번호들, 펀QA, 못함: 화면.탐색 === undefined ? '디바이스 팜이 연결되지 않아 게임을 켤 수 없다' : null,
      빌드: () => 빌드이름기다리기(자리.자료, 화면),
      프롬프트: (거리) => 학습프롬프트({ 서비스, 폴더: 케이스자리, 자료: 자리.자료, 화면, 계획, 지금판: 기획서.입력.지금판, 항목수: 기획서.입력.항목수, 가이드: 가이드판 === 0 ? null : join(가이드폴더(자리.자료), 'guide.md'), 번호들 }, 거리),
      한번: 학습한번,
      거두기: async () => {
        const 거뒀다 = await 자식거두기(자식);
        if (거뒀다) await 환경남김('게임', 화면);
        if (거뒀다) 이어쓰기(() => 도우미남기기(도우미, 비밀번호들(것)), '다음 작성이 이어 쓸 조작 도우미를 남겼다 —');
        if (거뒀다) 파일잇기(() => 게임파일남기기(이어받기, 비밀번호들(것), 지금빌드(자리.자료)), '다음 작성이 이어 받을 게임 파일을 남겼다 —');
        return 거뒀다;
      },
      늘리기: () => 잡기늘리기(자리.트리, 팜주소(화면.탐색!), () => 잡은폰토큰(화면, 자리.자료), 것.id, 자리.자료, '.control-cli'),
      쥐었나: () => 쥐었나(자리.트리),
      놓기, 양보: () => PC기다리는실행({ 주소기지, 토큰 }, 것.id, 화면), 빈것기다리기: () => 빈PC기다리기(() => ({ 부르기: fetch, 주소: 팜주소(화면.탐색!), 토큰: 잡은폰토큰(화면, 자리.자료) }), 그만두나), 멈추라했다: 그만두나, 알린다,
    });
  };
  const { 배움, 띄움, 판없음 } = await (async () => {
    const 배움 = await 배우기();
    // fun QA 가 판을 하나도 못 했으면(디바이스 없음 · 지도 못 받음) 빈 리포트를 올리지 않는다 — 앞 리포트를 덮지 않게 실패로 닫는다
    const 판없음 = 펀QA && 배움.끝 === undefined && 이번판수(자리.자료) === 0;
    const 빈띄움: 띄운결과 = { 돌린것: { 코드: 배움.앞낸것.length === 0 ? null : 0, 낸것: '', 오류: '', 시간초과: false, 멈춤으로죽음: false }, 크레딧으로: false, 앞낸것: [] };
    if (판없음) return { 배움, 판없음, 띄움: 빈띄움 };
    return { 배움, 판없음, 띄움: 배움.끝 ?? (펀QA ? await 리포트세션(리포트프롬프트(서비스, 자리.자료)) : await 세션띄우기({ 탐색: 탐색하나(것, 게임화면 !== undefined) || 앱탐색, 갈래: 앱.갈래, ...(역방향?.화면만 === true && 게임화면 !== undefined ? { 더볼것: () => 화면만못옮김(자리.자료, 서비스), 쓸것없나: () => 게임쓸것없나(자리.자료) } : {}), ...(역방향?.화면만 === true && 앱.갈래 !== undefined ? { 쓸것없나: 앱.쓸것없나 } : {}), 통로, 자료: 자리.자료, 비밀: 비밀번호들(것), 이어하기: 방.이어하기, 한번, 거두기, 멈추라했다: 박동.멈추라했다, 알린다 })) };
  })().finally(() => (링크끄기(), 늘리기끄기()));
  const { 크레딧으로, 거절: 탐색거절 } = 띄움;
  const 돌린것 = 못뜬것은끊김(띄움.돌린것, 배움.앞낸것);
  const 앞낸것 = [...배움.앞낸것, ...띄움.앞낸것];
  const 단계 = 누적.단계표(); // 거절 · 시간초과 · 멈춤 · 끊김에도 남게 어떤 return · 사용량보고보다 먼저 (AUT-F3-21)
  console.log(`[작성] ${것.id}번 단계 시각\n${단계 || '단계 표지 없음'}`);
  // 에이전트가 거절로 멈추는 중이면 자식을 죽인 것이다 — 서버도 받아 주지 않으니 보고하지 않는다
  if (멈춤.까닭 !== null) return;
  // ★ 어떤 끝내기보다 먼저 — 끝난 행에는 서버가 409 라 시간초과 건의 토큰이 버려진다 (작성 §7 「토큰 사용량」).
  // claude 가 아예 안 떴으면 쓴 토큰이 없다 — 0 을 보내면 「돌렸는데 0」으로 읽혀 대시보드 중간값을 끌어내린다
  const 안떴다 = 돌린것.코드 === null && !돌린것.시간초과 && !돌린것.멈춤으로죽음;
  const 풀린 = 안떴다 ? 흐름풀기(돌린것.낸것) : await 사용량보고({ 주소기지, 토큰 }, 서비스, 것.id, 돌린것.낸것, 앞낸것);
  // 검사 전에 자식이 남긴 것을 전부 죽인다 — 살아 있으면 검사한 뒤에 파일을 바꿔치기한다
  if (!(await 자식거두기(자식))) return void (await 손.끝내기({ status: 'FAILED', error: '자식이 남긴 프로세스를 거두지 못했다 — 푸시하지 않는다' }));
  if (자식 === null && 쥔다) 크롤끄기(자리.자료); // 맥은 자식 uid 가 없어 거두기가 뒤에 띄운 crawl 을 못 끈다 — 폰을 놓은 뒤에도 누르지 않게 (APP-F4-06)
  if (자식 === null) 뒤돌기끄기(자리.임시); // 뒤에 띄운 폰 · PC 돌려 보기도 같다 (authoring-run3-bg)
  await 잡은폰놓기(자리.트리, 앱화면, 것.id, fetch, Date.now(), 자리.자료); // AI 가 release 를 잊었으면 — 거둔 뒤라야 살아남은 자식이 다시 잡지 못한다 (§3.6 「앱 화면」)
  if (판없음) return void (await 손.끝내기({ status: 'FAILED', error: 'fun QA 플레이를 하나도 하지 못했다 — 디바이스 · 게임 지도를 확인하고 다시 건다' }));
  if (안떴다) {
    // 자식 stderr 에 계정 원문이 섞일 수 있다 — 사유는 화면과 서버 기록에 남는다
    const 끝줄 = 돌린것.오류.trim().split('\n').pop() ?? '';
    await 손.끝내기({ status: 'FAILED', error: 사유거르기(`claude 를 못 띄웠다: ${끝줄}`, 비밀번호들(것)) });
    return;
  }
  // 멈춤·시간초과·한도는 STOPPED — 다시 하면 이어질 수 있다. 한도는 stream 이 아니라 결과 글과 표준 오류로만 본다. 크레딧이 도중에 떨어졌는데 구독으로 못 이어 띄운 것도 한도다(이어하기가 바로 구독으로 넘어간다)
  const 끝낼것 = 끝낼상태(돌린것, 한도걸렸나(풀린.글, 돌린것.오류) || (크레딧으로 && 크레딧바닥났나(풀린.글, 돌린것.오류)));
  if (끝낼것 !== null) return void (await 손.끝내기(끝낼것));
  if (탐색거절 !== undefined) return void (await 손.끝내기(거절로(사유거르기(탐색거절, 비밀번호들(것))))); // 이어서 작성이 그 목표부터 고친다
  // fun QA 는 리포트만 올린다 — 틀리면 한 번 되묻는다. ponytail: 되물은 몫 토큰은 안 센다(아래 되물음과 같다)
  if (펀QA) {
    const 몸 = await 펀QA끝몸(자리.자료, 서비스, 비밀번호들(것), async (글) => {
      const r = await 리포트세션(글, true);
      if (!(await 자식거두기(자식))) return { status: 'FAILED', error: '자식이 남긴 프로세스를 거두지 못했다 — 푸시하지 않는다' };
      return 끝낼상태(r.돌린것, 한도걸렸나(흐름풀기(r.돌린것.낸것).글, r.돌린것.오류));
    });
    if (멈춤.까닭 === null) await 손.끝내기(몸);
    return;
  }
  // 옮긴 표준 기획서는 PR 을 만들기 전에 올리고 표의 임시 번호를 받은 번호로 바꾼다 — 판 · 대조 줄이 PR 본문 머리에 실리고 원장은 올린 버전이다.
  // 못 올리면 올리기 거절 — 표가 판에 없는 번호를 가리킨다. 멈춤 · 한도로 끝났으면 위에서 나가 이어하기가 이어 쓴다. 화면이 맞음은 고친 번호만 올린다
  const 옮김 = !옮긴다 ? await 안옮김뒤({ 주소기지, 토큰 }, 서비스, 것.id, 자리, 기획서.앞판, 원장, { 피그마: 것.figmaToken, 계정: 비밀번호들(것) }, 케이스자리, 원장.api, 원장.게임, 풀린.글)
    : await 옮기기올리기({ 주소기지, 토큰 }, 서비스, 것.id, 자리, 기획서.앞판, 원장.원본원장, { 피그마: 것.figmaToken, 계정: 비밀번호들(것) }, 원장.기준표, 케이스자리, 원장.api, 원장.게임);
  if ('거절' in 옮김) {
    console.log(`[작성] ${것.id}번 표준 기획서를 못 올려 거절한다\n${옮김.줄.join('\n')}`);
    return void (await 손.끝내기(거절로(사유거르기(옮김.거절, 비밀번호들(것)))));
  }
  if (게임화면 !== undefined) 파일잇기(() => 게임파일남기기(이어받기, 비밀번호들(것), 지금빌드(자리.자료)), '다음 작성이 이어 받을 게임 파일을 남겼다 —');
  const 게임줄 = 게임화면 === undefined ? [] : [...(await 게임올리기({ 주소기지, 토큰, 번호: 것.id }, 자리.자료, 비밀번호들(것))), ...(await 탐색끝줄({ 주소기지, 토큰, 번호: 것.id }, 자리.자료, 비밀번호들(것), 테스트고침읽기(것) == null ? undefined : 받은빌드이름(자리.자료), 탐색하나(것, true))), ...(await 학습끝줄({ 주소기지, 토큰, 번호: 것.id }, 자리.자료, 비밀번호들(것))), ...(await 번호달기({ 주소기지, 토큰, 번호: 것.id }, 자리.자료, 서비스, 역방향?.화면만 === true)), ...안다룬요소줄(자리.자료, join(자리.트리, 'tests', 케이스자리), 비밀번호들(것)), ...미션줄({ 트리: 자리.트리, 서비스, 케이스폴더: join(자리.트리, 'tests', 케이스자리), 원장값: 옮김.원장, 기준: 옮김.기준, 비밀: 비밀번호들(것), 자료: 자리.자료, 기준표글: 원장.기준표?.표글, 바뀐: 고친테스트파일들(자리.트리, join(자리.자료, 기준목록이름)) })]; // 훑은 창 · 게임 지도 · 탐색 플레이 · 조작 맵 · 배우기 · 안 다룬 요소 · 미션 절 — 못 올려도 PR 은 간다
  const 앱줄 = 설정.종류 === 'APP' ? [...(await 앱.끝줄()), ...(게임화면 === undefined ? await 앱학습끝줄({ 주소기지, 토큰, 번호: 것.id }, 자리.자료, 비밀번호들(것)) : []), ...(게임화면 === undefined ? await 앱번호달기({ 주소기지, 토큰, 번호: 것.id }, 자리.자료, 비밀번호들(것)) : [])] : []; // crawl 결과 → 앱 조작 맵 · 화면 기록 · 탐색 줄 · 앱 배우기 (§3.6 「★ 앱 탐색」 · 「★ 앱 배우기」) — 못 올려도 PR 은 간다
  // 테스트 고침 자식이 요약을 빠뜨렸으면 같은 세션을 한 번 되묻는다 — 고장 내 보기 단계에 들어간 자식만(안 했으면 숫자를 지어 적는다). 멈춤 · 거절 · 거두기 실패는 위처럼 끝낸다.
  // ponytail: 되물은 몫 토큰은 안 센다(서버가 사용량을 한 번만 받는다) — 세려면 사용량보고 앞으로 옮긴다
  let 되물음: 돌린결과 | undefined;
  const 되묻는다 = async (고치기: (인자: readonly string[]) => string[], 글: string) => (되물음 = await 띄운다(undefined, undefined, { 인자: 고치기(인자), 글 })).낸것;
  // 결과 요약에 WORDS.md §1 쓰지 않는 말이 있으면 한 번 다시 받는다(authoring-words.ts) — 테스트 고침 되묻기가 이미 새 요약을 받았으면 건너뛴다
  const 고침되물은 = await 요약되받기(것, 풀린.글, 세션번호(돌린것.낸것), 단계.includes('일부러 고장 내 보기'), 되묻는다);
  // 테스트 고침 되묻기를 이미 했으면(빈 답이어도) 또 묻지 않는다 — 두 번 물으면 앞 호출의 결과 · 실패 처리를 덮어쓴다
  const 되물은 = 되물음 === undefined ? await 요약단어되받기(풀린.글, 세션번호(돌린것.낸것), 되묻는다) : 고침되물은;
  if (멈춤.까닭 !== null) return;
  if (되물음 !== undefined && !(await 자식거두기(자식))) return void (await 손.끝내기({ status: 'FAILED', error: '자식이 남긴 프로세스를 거두지 못했다 — 푸시하지 않는다' }));
  if (되물음?.멈춤으로죽음 === true) return void (await 손.끝내기(끝낼상태(되물음, false) ?? {}));
  if (되물음?.코드 === 0 && !되물음.시간초과 && 되물은 !== '' && !한도걸렸나(되물은, 되물음.오류)) 풀린.글 = 되물은; // 요약을 처음부터 다시 적게 했다 — 붙이면 두 벌이 된다
  // 보류 케이스와 원장 셈은 자식의 말이 아니라 코드에서 계산해 끝내기에 싣는다 — 싣는 손은 올리기가 건다 (작성 §3.6)
  // AI 가 만든 계정은 끝내기 전에 나눠 돈 줄의 "일반 회원 N" 으로 등록해 다음 작성 · 정식 실행이 쓴다. 비밀번호는 올리는 글에서 가린다 (§3.6 "AI 가 계정을 만들고 등록한다")
  const 계정등록줄 = await 만든계정등록({ 주소기지, 토큰 }, 것.id, 등록할줄(것, 설정.게임 === true), 자리.자료);
  await 올리기(
    자리, 만든계정가리기(것, 만든계정읽기(자리.자료)), 서비스, 판.판정, 기준, 풀린.글, 영역싣는손(팝업싣는손(테스트고침싣는손(손, 것, () => ({ 자식출력: 풀린.글, 결과폴더: 자리.임시, 트리: 자리.트리, 비밀: 비밀번호들(것), 파일: (tcId) => 고치기전후(기준목록.낸것, 자리.트리, 깃, tcId, 원장.기준표?.프로시저파일), 바뀐: () => 고친테스트파일들(자리.트리, join(자리.자료, 기준목록이름)) })), () => (게임화면 === undefined || !탐색하나(것, true) ? [] : 병합팝업행(자리.자료, 비밀번호들(것)).행들)), () => (영역싣나(것) ? 영역결과읽기(자리.트리, 서비스, 자리.자료, 것.caseAreas ?? [], 옮김.기준.칸재료?.영역번호 === true).새 : [])), // 탐색한 게임 작성이 적은 돌발 팝업 행 — PR 병합 뒤 서버가 맵에 올린다(테스트 고침 · 화면이 맞음은 못 싣는다 · GAME-F5-15)
    역방향 === undefined ? undefined : { 주소기지, 토큰, 자식, 입력자료: 자료들 },
    { 값: 옮김.원장, 폴더: 케이스자리, 자식, 기준: 옮김.기준, 게임: 설정.게임 === true, 팜토큰: 앱화면?.탐색?.token, 팜토큰들: 받은팜토큰 }, 단계, [...API반영줄(것.api), ...옮김.줄, ...게임줄, ...앱줄, ...계정등록줄],
  );
}
