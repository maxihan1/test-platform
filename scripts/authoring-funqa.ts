// fun QA 작성 — 시작 검사 · 엔진 설계 세션 글 · 검사(입력 · 엔진 건강) · 시뮬(프로세스 4개) · 검사(결과 · 기준선) · 리포트 · 끝내기 본문 (도메인/게임-플레이 "fun QA 작성" · 결정 47)
import { chownSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { 리포트검사 } from '../apps/admin/src/authoring/funQa.js';
import { type 자식, 검사명들, 검사실행, 이파일, 자식실행 } from './authoring-funqa-child.js';
import type { 시뮬실제 } from '../apps/admin/src/authoring/funQaSim.js';
import { type 맵선택지, 펀QA선택지만들기 } from '../apps/admin/src/authoring/funQaOptions.js';
import { 결과걸림, 규칙확인값, 엔진걸림, 출현걸림 } from './authoring-funqa-check.js';
import { type 설계, type 선택, 규칙커버걸림, 선택파일, 설계파일, 설계폴더, 읽기, 입력걸림, 파일없는맵 } from './authoring-funqa-design.js';
import { type 펀QA작전, 원래측정 } from '../apps/admin/src/authoring/funQaPlan.js';
import { 따라갈쓰기, 못함, 실제마감ms, 실제읽기, 실제할칸들, 실제프롬프트, 저장할작전, 작전만들기, 작전칸들, 할칸키 } from './authoring-funqa-real.js';
import { 규칙확인, 확인표지 } from './authoring-funqa-learn-flow.js';
import { 규칙걸림, 배움만들기, 싱크재기, 측정작전쓰기 } from './authoring-funqa-learn.js';
import { 지도걸림 } from './authoring-funqa-map.js';
import { 실측비교, 지도업데이트 } from './authoring-funqa-map-put.js';
import { 정답지비교, 정답지싱크재기 } from './authoring-funqa-ref.js';
import { 다시플레이흐름 } from './authoring-funqa-replay.js';
import { 리포트만들기 } from './authoring-funqa-report.js';
import { 남은맵, 뒤결과지우기, 배움쓰기, 뺀맵알림, 시뮬할맵, 앞배움 } from './authoring-funqa-resume.js';
import { type 맵결과, 결과파일, 시간파일 } from './authoring-funqa-sim.js';
import { type 시간기록, 시간글 } from './authoring-funqa-sim-team.js';
import { 게임자리 } from './authoring-game.js';
import { 지도읽기 } from './authoring-game-find.js';
import { 부른다 } from './authoring-io.js';
import { type 화면통로, 안전히읽기 } from './authoring-screens-keep-io.js';

/** 엔진 설계 세션 한 번의 마감 */
export const 설계마감ms = 30 * 60_000;
/** 시뮬 프로세스 수 — 화면 예상 시간도 이 수로 나눈다 */
export const 동시 = 4;
export const 단계표지 = { 설계: 'fun QA 엔진 설계', 확인: 확인표지, 시뮬: 'fun QA 시뮬레이션', 실제: 'fun QA 실제 플레이', 리포트: 'fun QA 리포트' } as const;
/**
 * fun QA 표지는 진척 표와 서버 단계 글(stage)에 같이 적는다 — [측정] 카드는 stage 로 지금 단계를 켠다.
 * 진척 표에만 적으면 stage 가 "케이스를 만드는 중"에 머물러 카드가 아무 단계도 안 켠다(12-09 #16381). 못 올리면 박동이 같은 글을 다시 보낸다.
 * 다음 일(자식 · 시뮬)을 띄우기 전에 저장을 기다린다 — 진척 없는 단계 글이 자식 박동보다 늦게 닿으면 서버가 childRunning 을 내려 [측정 중단]이 안 먹힌다
 */
export const 표지잇기 = (진척표지: (이름: string) => void, 단계: (글: string) => Promise<unknown>) => async (이름: string): Promise<void> => {
  진척표지(이름);
  await 단계(이름).catch((e: unknown) => console.error(`[작성] fun QA 단계 글을 못 올렸다(${이름}): ${e instanceof Error ? e.message : String(e)}`));
};

/** 작성 요청 params 의 맵 · 인원 선택 — 결정 47 전 요청이면 null */
export function 선택읽기(params: unknown): 선택 | null {
  const p = (typeof params === 'object' && params !== null ? params : {}) as { maps?: unknown; players?: unknown };
  const maps = Array.isArray(p.maps) && p.maps.every((x) => typeof x === 'string') ? (p.maps as string[]) : [];
  const players = Array.isArray(p.players) && p.players.every((x) => Number.isInteger(x) && (x as number) > 0) ? (p.players as number[]) : [];
  return maps.length === 0 || players.length === 0 ? null : { maps, players };
}

export const 지도받기 = async (통로: 화면통로): Promise<{ 글: string } | { 까닭: string }> => {
  try {
    const 답 = await 부른다(통로.주소기지, 통로.토큰, `/authoring/requests/${통로.번호}/game-map`);
    const 글 = (답.몸 as { text?: unknown } | null)?.text;
    return 답.status === 200 && typeof 글 === 'string' ? { 글 } : { 까닭: `서버 ${답.status}` };
  } catch (e) {
    return { 까닭: e instanceof Error ? e.message : String(e) };
  }
};
const 선택지 = (글: string) => 펀QA선택지만들기(지도읽기(글).줄들);

/**
 * fun QA 시작 검사 — claude 를 부르기 전에 본다. 맵 · 인원 선택이 있고, 고른 맵이 지금 지도에서도 시뮬 입력이 있는 맵이어야 한다(서버 선택지와 같은 함수)
 */
export async function 펀QA시작막힘(통로: 화면통로, params: unknown): Promise<string | null> {
  const 고른 = 선택읽기(params);
  if (고른 === null) return '맵 · 인원 선택이 없는 fun QA 요청이다 — 새 작성 [맵 · 인원] 단계에서 선택해 다시 건다(결정 47)';
  const 지도 = await 지도받기(통로);
  if ('까닭' in 지도) return `학습 지도를 못 받았다(${지도.까닭}) — fun QA 는 게임 기능 작성이 배운 지도로 실행한다`;
  const 있는 = new Set(선택지(지도.글).maps.map((m) => m.key));
  const 없는 = 고른.maps.filter((m) => !있는.has(m));
  return 없는.length === 0 ? null : `고른 맵 ${없는.join(' · ')} 가 지도에 시뮬 입력(data.맵.적 · data.맵.지킬것 의 값)이 있는 STAGE 로 없다 — 게임 기능 작성으로 먼저 배운다`;
}

/** 엔진 설계 세션 글 — 정본 지침은 tpx-author references/funqa-author.md */
export function 설계프롬프트(서비스: string, 자료: string, 고른: 선택, 맵이름: readonly 맵선택지[]): string {
  const 맵글 = 고른.maps.map((m) => `${m}(${맵이름.find((x) => x.key === m)?.name ?? m})`).join(' · ');
  return [
    `\`[단계] ${단계표지.설계}\` 를 말하고 시작해라. ${서비스} 게임의 fun QA 시뮬 설계서와 세계 코드를 쓴다. 디바이스를 잡지 않고 플레이하지 않는다. PRD · 케이스 · PR 도 없다.`,
    `시뮬할 맵: ${맵글}. 인원: ${고른.players.map((n) => `${n}P`).join(' · ')}.`,
    `먼저 \`.claude/skills/tpx-author/references/funqa-author.md\` 를 읽는다. 지도는 ${join(자료, 게임자리.지도)}, 앞 작성이 남긴 시뮬 입력 · 세계 코드는 ${join(자료, 'game-calc')}, 값 파일은 ${join(자료, 게임자리.값파일)}, 심기 지도는 ${join(자료, 'game-nav')} 에 있다. 같은 빌드의 빌드 데이터는 ${join(자료, 게임자리.빌드데이터)} · ${join(자료, 게임자리.종류표)}, 게임 코드(dll 을 풀어 쓴 IL 글)는 ${join(자료, 게임자리.게임코드)}/ 에 있다. 규칙은 게임 코드에서 읽는다. 없으면 이 빌드는 게임 코드를 읽을 수 없어 규칙을 assumed 로 쓴다.`,
    `쓸 것: ${설계파일(자료)}(설계서) 와 세계 코드 파일(설계서 세계 칸이 가리킨다 · ${설계폴더}/ 아래), 규칙 목록 ${join(자료, 설계폴더, '규칙.json')}(맵마다 게임 규칙 · 근거 · 상태). 숫자 묶음마다 근거(지도 키 · 값 파일 · 빌드 데이터 경로)를 단다. 시뮬에 넣은 값은 지도 줄의 값과 같아야 한다. 지도가 틀렸으면 게임 코드로 확인해 지도수정 에 적는다(에이전트가 DB 지도를 업데이트한다). 확인할 방법이 없는 값만 가정 에 적는다. 지도의 규칙성 줄마다 규칙커버 에 시뮬 어디에 넣었나(또는 왜 뺐나)를, 맵마다 출현 에 게임이 웨이브마다 적을 내보내는 표(값 파일 · 게임 코드로 계산)를 적는다. 검사가 세계 코드를 실행해 이 표와 비교한다.`,
    `다 쓰면 \`npx tsx scripts/authoring-funqa.ts ${자료} 설계\` 가 "설계 맞음" 을 낼 때까지 고친 뒤 "설계 끝" 한 줄만 쓰고 끝낸다. 시뮬 실행 · 리포트는 에이전트가 한다.`,
  ].join('\n');
}

/** 설계 검사 ① · ② — AI 의 자기 검사 명령과 에이전트가 같은 함수를 쓴다. 앞이 걸리면 뒤는 보지 않는다(입력 · 규칙 · 규칙 줄 확인 → 지도 비교 → 출현 비교 · 엔진 건강). 지도도 false 면 게임과 맞나 보는 지도 비교 · 규칙 줄 확인 · 출현 비교를 뺀다(검사 명령 "앞설계" — 맵 결과가 다 있어 시뮬을 다시 안 하는 이어서 측정) */
export function 설계걸림(자료: string, 지도도 = true): string[] {
  const 고른 = 읽기<선택>(선택파일(자료));
  const 설 = 읽기<설계>(설계파일(자료));
  const 지도글 = 안전히읽기(자료, 게임자리.지도, 20_000_000);
  if (고른 === null) return [`${선택파일(자료)} 가 없다 — 에이전트가 쓴다`];
  if (설 === null) return [`${설계파일(자료)} 가 없거나 JSON 이 아니다`];
  if (지도글 === null) return [`${join(자료, 게임자리.지도)} 가 없다`];
  const { 줄들 } = 지도읽기(지도글);
  const 입력 = [...입력걸림(자료, 설, new Set(줄들.map((x) => x.key)), 고른, 지도도), ...규칙걸림(자료, 고른, 설.캐릭터들.map((c) => c.이름)), ...(지도도 ? 규칙커버걸림(설, 줄들, 고른) : [])];
  const 지도 = 입력.length > 0 || !지도도 ? 입력 : 지도걸림(자료, 설, 고른, 줄들);
  return 지도.length > 0 ? 지도 : [...(지도도 ? 출현걸림(자료, 설, 고른) : []), ...엔진걸림(자료, 설, 고른)];
}

/** 맵마다 시뮬 프로세스 하나 — 동시 개수만큼 나눠 실행한다 */
export async function 맵나눠실행(자료: string, 맵들: readonly string[], 자식: 자식, 임시: string, 신호: AbortSignal, 알린다: (글: string) => void): Promise<{ 결과들: 맵결과[] } | { 까닭: string }> {
  if (맵들.length === 0) return { 까닭: `시뮬레이션할 맵이 없다(선택한 맵 모두 엔진 싱크가 ${규칙확인값.문턱 * 100}% 미만이다 · 맵별 싱크는 작성 알림에 있다)` };
  const 남은 = 남은맵(자료, 맵들);
  if (남은.length < 맵들.length) 알린다(`fun QA 이어서 측정 — 완료된 맵 ${맵들.length - 남은.length}곳의 결과를 다시 쓴다`);
  const 틀림: string[] = [];
  const 일꾼 = async () => {
    for (let 맵 = 남은.shift(); 맵 !== undefined && !신호.aborted; 맵 = 남은.shift()) {
      const r = await 자식실행([이파일('authoring-funqa-sim.ts'), 자료, 맵], 자식, 임시, 신호);
      if (r.코드 !== 0) 틀림.push(`${맵}: 시뮬 프로세스가 ${String(r.코드)} 로 끝났다 — ${r.오류}`);
      else 알린다(`fun QA 시뮬 — ${맵} 완료${시간글(읽기<시간기록>(시간파일(자료, 맵)))}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(동시, 남은.length) }, 일꾼));
  if (신호.aborted) return { 까닭: '중단했다' };
  if (틀림.length > 0) return { 까닭: 틀림.join(' / ') };
  const 결과들 = 맵들.map((m) => 읽기<맵결과>(결과파일(자료, m)));
  return 결과들.every((x): x is 맵결과 => x !== null) ? { 결과들 } : { 까닭: '시뮬 결과 파일을 못 읽었다' };
}

/** 결과 · 기준선 검사(③ · ④) — 자식 프로세스가 부르는 쪽 */
export function 결과검사(자료: string): string[] {
  const 고른 = 읽기<선택>(선택파일(자료));
  const 설 = 읽기<설계>(설계파일(자료));
  if (고른 === null || 설 === null) return ['선택 · 설계 파일이 없다'];
  const 결과들 = 시뮬할맵(자료, 고른.maps).map((m) => 읽기<맵결과>(결과파일(자료, m)));
  return 결과들.every((x): x is 맵결과 => x !== null) ? 결과걸림(자료, 설, 결과들) : ['시뮬 결과 파일을 못 읽었다'];
}

export interface 흐름손<R> {
  통로: 화면통로; 자료: string; 임시: string; 접두사: string; params: unknown; 자식: { uid: number; gid: number } | null;
  /** 테스트 계정 비밀번호들 — 지도에 저장하는 글에 섞였으면 저장하지 않는다 */
  비밀: readonly string[];
  /** 남겨 둔 게임 파일을 만든 빌드 이름 — app-link 가 이 빌드로 준다. 모르면 서버가 최신 빌드를 준다 */
  빌드이름?: string;
  /** `tests/` 아래 케이스 폴더 — 실제 플레이 세션이 조작 도우미를 둔 곳 */
  폴더: string;
  /**
   * PC 에서 플레이하는 세션 — 규칙 확인 측정과 칸마다 실제 플레이가 같이 쓴다. 멈춤은 사람이 멈춘 것(흐름을 그친다) — 그 밖의 끝(마감 · 한도 · 오류)은 리포트를 그대로 올린다.
   * 플레이할 수 없으면(Windows 게임이 아님 · Device VISION 없음) 그 이유 글
   */
  실제세션: ((글: string, 마감ms: number) => Promise<{ 띄움: R; 멈춤: boolean }>) | string;
  /** 같은 빌드의 앞 작성 게임 파일(game-calc · game-nav · 값 파일)을 자료 폴더로 */
  파일가져오기: (빌드: string | undefined) => void;
  빌드데이터꺼내기: (링크: string, 신호: AbortSignal) => Promise<void>; // 같은 빌드의 빌드 데이터 · 게임 코드(game-code/)를 그 빌드 링크로 꺼낸다 — 설계 세션이 규칙을 게임 코드에서 읽는다(게임 규칙 배우기 1). 못 꺼내도 간다
  설계세션: (글: string, 이어서: boolean) => Promise<R>;
  /** 세션이 멈춤 · 한도 · 시간초과로 끝났나 — 그렇다면 흐름을 그치고 그 결과로 끝낸다 */
  그쳤나: (r: R) => boolean;
  거두기: () => Promise<boolean>;
  표지: (이름: string) => Promise<void>;
  /** 진척 · 멈춤 신호를 받으며 코드 단계를 실행한다(박동.자식동안) */
  동안: <T>(일: (신호: AbortSignal) => Promise<T>) => Promise<T>;
  알린다: (글: string) => void;
}
type 끝몸 = Record<string, unknown>;

/** 앞 작성의 게임 파일을 고를 빌드 — 디바이스를 잡지 않는 app-link 로 받는다. 서버가 이 fun QA 의 빌드도 적는다(QA 리포트 묶음 열쇠) */
export const 앱링크길 = (번호: number, 빌드이름?: string): string => `/authoring/requests/${번호}/app-link${빌드이름 === undefined ? '' : `?buildNo=${encodeURIComponent(빌드이름)}`}`;
async function 빌드받기(통로: 화면통로, 빌드이름?: string): Promise<{ 번호?: string; 링크?: string }> {
  const 답 = await 부른다(통로.주소기지, 통로.토큰, 앱링크길(통로.번호, 빌드이름)).catch(() => null);
  const 몸 = (답?.status === 200 ? (답.몸 ?? {}) : {}) as { buildNo?: unknown; app?: unknown };
  return { ...(typeof 몸.buildNo === 'string' && { 번호: 몸.buildNo }), ...(typeof 몸.app === 'string' && { 링크: 몸.app }) };
}

type 세션결과 = { 돌린것: { 코드: number | null; 시간초과: boolean; 멈춤으로죽음: boolean } };
/**
 * 실제 플레이 세션 — 플레이할 수 없으면 이유 글. 사람이 멈췄으면 멈춤으로 끝낸 결과(공통 끝내기가 STOPPED · USER 로 닫는다)이고,
 * 그 밖의 끝(마감 · 한도 · 세션 오류)은 리포트를 막지 않게 정상 끝으로 둔다. 세션 출력은 그대로라 사용량은 센다
 */
export function 실제세션만들기<R extends 세션결과>(o: { 윈도우: boolean; PC: { 탐색?: unknown; 못읽음?: string } | undefined; 도우미가져오기: () => void; 늘리기: () => () => void; 띄우기: (글: string, 마감ms: number) => Promise<R>; 멈췄나: () => boolean }): 흐름손<R>['실제세션'] {
  if (!o.윈도우) return 'Windows PC 게임만 실제로 플레이합니다';
  if (o.PC?.탐색 === undefined) return `PC 를 쓸 수 없어 플레이하지 못했습니다(${o.PC?.못읽음 ?? 'Device VISION 이 연결되어 있지 않습니다'})`;
  return async (글, 마감ms) => {
    o.도우미가져오기();
    // 세션이 할당한 PC 는 30분이면 VISION 이 푼다 — 안 늘리면 맵 도중 판 나감이 된다(#16931 Seashore2 규칙 확인)
    const 늘리기끄기 = o.늘리기();
    const r = await o.띄우기(글, 마감ms).finally(늘리기끄기);
    const 멈춤 = r.돌린것.멈춤으로죽음 || o.멈췄나();
    return { 띄움: { ...r, 돌린것: { ...r.돌린것, ...(멈춤 ? { 멈춤으로죽음: true } : { 코드: 0, 시간초과: false }) } }, 멈춤 };
  };
}

/** fun QA 한 번 — 세션 결과(사용량 보고용)와 끝내기 본문. 본문이 null 이면 세션이 그쳐 호출한 쪽이 세션 결과로 끝낸다 */
export async function 펀QA흐름<R>(o: 흐름손<R>): Promise<{ 띄움: R | null; 몸: 끝몸 | null }> {
  // 실제 플레이만 하는 측정 — 엔진 설계 · 시뮬 없이 원래 측정의 작전으로 플레이하고 그 리포트에 덧붙인다
  const 원래 = 원래측정(o.params);
  if (원래 !== null) return 다시플레이흐름(o, 원래);
  const 고른 = 선택읽기(o.params)!;
  const 빌드 = await 빌드받기(o.통로, o.빌드이름);
  o.파일가져오기(빌드.번호);
  // 새 빌드면 zip 받기 · 풀기가 수십 분이다 — 단계 표지를 먼저 달고 멈춤 신호를 받으며 꺼낸다(끝 검사 지적)
  await o.표지(단계표지.설계);
  const 링크 = 빌드.링크;
  if (링크 !== undefined && (await o.동안(async (신호) => (await o.빌드데이터꺼내기(링크, 신호), 신호.aborted)))) return { 띄움: null, 몸: { status: 'FAILED', error: '빌드 데이터를 꺼내다 중단했다' } };
  const 지도 = await 지도받기(o.통로);
  if ('까닭' in 지도) return { 띄움: null, 몸: { status: 'FAILED', error: `학습 지도를 못 받았다(${지도.까닭})` } };
  mkdirSync(join(o.자료, 설계폴더), { recursive: true });
  writeFileSync(join(o.자료, 게임자리.지도), 지도.글);
  writeFileSync(선택파일(o.자료), JSON.stringify(고른));
  // 설계 세션 · 시뮬 자식은 자식 계정이다 — 에이전트(root)가 만든 폴더면 설계서 · 결과를 못 쓴다
  if (o.자식 !== null) for (const f of [join(o.자료, 설계폴더), 선택파일(o.자료)]) chownSync(f, o.자식.uid, o.자식.gid);
  const 맵이름 = 선택지(지도.글).maps;
  // 앞 작성의 게임 파일이 없는 맵은 세션을 띄워도 설계를 못 쓴다 — claude 를 부르기 전에 닫는다
  const 없는 = 파일없는맵(o.자료, 고른.maps);
  if (없는.length > 0) return { 띄움: null, 몸: { status: 'FAILED', error: `${없는.join(' · ')} 의 시뮬 입력(game-calc) 이나 심기 지도(game-nav)가 없다 — 같은 빌드로 게임 기능 작성을 먼저 한다` } };
  // 이어서 측정 — 앞 측정이 쓴 설계가 검사를 통과하면 설계 세션을 다시 띄우지 않는다. 다시 띄우면 그 설계로 낸 배움 · 맵 결과를 지운다
  const 앞걸림 = existsSync(설계파일(o.자료)) ? await 검사실행(o.자료, '설계', o.자식, o.임시) : null;
  // 지도 값 · 규칙 줄 · 출현 검사에 걸린 설계로는 시뮬을 시작하지 않는다. 맵 결과가 다 있으면 시뮬할 것이 없으니, 몇 시간 걸린 결과를 지우지 않고 리포트까지 마친다
  const 지도만다름 = 앞걸림 !== null && 앞걸림.length > 0 && 남은맵(o.자료, 시뮬할맵(o.자료, 고른.maps)).length === 0 && (await 검사실행(o.자료, '앞설계', o.자식, o.임시)).length === 0;
  if (앞걸림 !== null && 앞걸림.length > 0) o.알린다(`fun QA 이어서 측정 — 앞 측정의 엔진 설계가 검사에 걸렸다(${지도만다름 ? '지도 값 · 규칙 줄 · 출현이 지금 검사와 다름 · 완료된 맵 결과는 그대로 쓴다' : '설계부터 다시 한다'}): ${앞걸림.join(' / ')}`);
  const 앞설계 = 앞걸림?.length === 0 || 지도만다름;
  let 띄움: R | null = null;
  if (앞설계) o.알린다('fun QA 이어서 측정 — 앞 측정의 엔진 설계를 다시 쓴다');
  else 뒤결과지우기(o.자료, true);
  let 걸림: string[] = [];
  if (!앞설계) {
    띄움 = await o.설계세션(설계프롬프트(o.접두사, o.자료, 고른, 맵이름), false);
    if (o.그쳤나(띄움) || !(await o.거두기())) return { 띄움, 몸: null };
    걸림 = await 검사실행(o.자료, '설계', o.자식, o.임시);
  }
  if (걸림.length > 0) {
    띄움 = await o.설계세션(`설계 검사가 틀렸다 — ${걸림.slice(0, 20).join(' / ')}. 고친 뒤 \`npx tsx scripts/authoring-funqa.ts ${o.자료} 설계\` 가 "설계 맞음" 을 낼 때까지 보고 "설계 끝" 한 줄만 쓰고 끝낸다.`, true);
    if (o.그쳤나(띄움) || !(await o.거두기())) return { 띄움, 몸: null };
    걸림 = await 검사실행(o.자료, '설계', o.자식, o.임시);
    if (걸림.length > 0) return { 띄움, 몸: { status: 'FAILED', error: `fun QA 시뮬 설계 검사를 두 번 통과하지 못했다 — ${걸림.slice(0, 5).join(' / ')}` } };
  }
  // 규칙 확인 측정 · 엔진 싱크(결정 48) — 측정하지 못하면 맵마다 이유를 남기고 시뮬레이션으로 간다
  // 배움 파일이 없는데 맵 결과가 있으면 배움 파일을 남기기 전 버전의 측정이다 — 규칙 확인을 다시 하면 맵 결과를 지워야 하니 측정 없이 맵 결과를 쓴다
  const 옛결과 = 앞설계 && 앞배움(o.자료) === null && 남은맵(o.자료, 고른.maps).length < 고른.maps.length;
  const 앞배운 = 옛결과 ? 배움만들기(o.자료, 고른, new Map(고른.maps.map((m) => [m, { 왜: '앞 측정이 규칙 확인 결과를 남기지 않아 측정 없이 완료된 맵 결과를 다시 썼습니다' }] as const)), []) : 앞설계 ? 앞배움(o.자료) : null;
  if (앞배운 !== null) o.알린다(`fun QA 이어서 측정 — 앞 측정의 규칙 확인 결과를 다시 쓴다${뺀맵알림(o.자료, 고른.maps)}`.slice(0, 2000));
  if (옛결과 && 앞배운 !== null) 배움쓰기(o.자료, 앞배운);
  const 확인 = 앞배운 !== null ? { 배움: 앞배운 } : await 규칙확인(o, 고른, 맵이름, (무엇) => 검사실행(o.자료, 무엇, o.자식, o.임시));
  if ('그침' in 확인) return { 띄움: 확인.그침, 몸: null };
  if ('실패' in 확인) return { 띄움: 확인.띄움, 몸: { status: 'FAILED', error: 확인.실패 } };
  if ('띄움' in 확인 && 확인.띄움 !== undefined) 띄움 = 확인.띄움;
  if (앞배운 === null) {
    // 규칙 확인을 새로 했으면 도우미 실력이 바뀌었다 — 앞 맵 결과는 못 쓴다
    뒤결과지우기(o.자료, false);
    배움쓰기(o.자료, 확인.배움);
  }
  // 확인한 값으로 DB 지도를 업데이트한다(결정 49) — 시뮬 전에 저장해 시뮬이 실패해도 다음 측정이 맞는 값으로 시작한다
  const 지도글 = 지도만다름 ? '앞 측정의 시뮬레이션 설계가 지금 설계 검사(게임 지도 값 · 규칙 줄 · 웨이브 출현)에 걸립니다. 완료된 결과를 그대로 리포트했으니, 지금 게임 지도 · 규칙으로 보려면 신규 측정을 시작해 주세요.' : await 지도업데이트({ ...o, 빌드: 빌드.번호, 지도받기: () => 지도받기(o.통로), 비교: () => 검사실행(o.자료, '지도수정', o.자식, o.임시) });
  await o.표지(단계표지.시뮬);
  const 실행 = await o.동안((신호) => 맵나눠실행(o.자료, 시뮬할맵(o.자료, 고른.maps), o.자식, o.임시, 신호, o.알린다));
  if ('까닭' in 실행) return { 띄움, 몸: { status: 'FAILED', error: `fun QA 시뮬레이션을 못 끝냈다 — ${실행.까닭}` } };
  const 설 = 읽기<설계>(설계파일(o.자료))!;
  // 결과 · 기준선 검사에 걸린 칸은 리포트 주의에 적고 리포트는 올린다 — 몇 시간 시뮬레이션한 맵 결과를 검사 하나로 버리지 않는다(#16824)
  const 결과줄 = await 검사실행(o.자료, '결과', o.자식, o.임시);
  // 검사 프로세스가 죽었으면 칸을 하나도 확인하지 못한 것이다 — 주의 한 줄로 넘기지 않고 실패로 닫는다(작업 폴더는 남아 이어서 측정할 수 있다)
  if (결과줄.some((x) => x.startsWith('결과 검사를 못 실행했다'))) return { 띄움, 몸: { status: 'FAILED', error: 결과줄[0]! } };
  // 검사 명령은 걸린 곳을 " / " 로 이어 한 줄로 찍는다 — 곳마다 나눠야 건수와 앞 세 곳이 맞다
  const 결과틀림 = 결과줄.flatMap((x) => x.split(' / '));
  if (결과틀림.length > 0) o.알린다(`fun QA 결과 · 기준선 검사에 걸린 곳 ${결과틀림.length}건 — 리포트 주의에 적는다: ${결과틀림.slice(0, 5).join(' / ')}`);
  // 칸(맵 × 인원)마다 최선 작전으로 한 번 실제 플레이한다. 클리어한 칸 먼저, 클리어하지 못한 칸은 그 뒤에 진 웨이브까지(2026-12-13 사용자 "1P~4P 모두" · 2026-12-14 LEFT-F1-75). 작전은 플레이를 안 해도 저장한다 — [리포트]에서 실제 플레이만 다시 한다
  const 할 = 실제할칸들(실행.결과들);
  let 작전: 펀QA작전 | null = null;
  try {
    if (할.length > 0) 작전 = 작전만들기(o.자료, 설, 할);
  } catch (e) {
    o.알린다(`최선 작전을 저장하지 못했다 — 리포트만 업로드한다: ${e instanceof Error ? e.message : String(e)}`);
  }
  const 실제들 = new Map<string, 시뮬실제>();
  // [측정]에서 "실제 플레이까지"를 끄면(params.play false) 플레이하지 않는다 — 리포트 칸은 미플레이로 남는다
  const 플레이할 = 할.length > 0 && (o.params as { play?: unknown }).play !== false;
  if (플레이할 && (typeof o.실제세션 === 'string' || 작전 === null)) for (const c of 할) 실제들.set(할칸키(c), 못함(typeof o.실제세션 === 'string' ? o.실제세션 : '최선 작전을 만들지 못해 플레이하지 못했습니다'));
  else if (플레이할 && 작전 !== null && typeof o.실제세션 !== 'string') {
    await o.표지(단계표지.실제);
    // 실제 플레이는 덧붙이는 확인이다 — 여기서 던져도 몇 시간 돈 시뮬 리포트는 올린다
    try {
      const 해시들 = 따라갈쓰기(o.자료, 작전, o.자식);
      const 플레이 = await o.실제세션(실제프롬프트(o.폴더, o.자료, 작전칸들(작전), 맵이름), 실제마감ms(할.length));
      if (플레이.멈춤) return { 띄움: 플레이.띄움, 몸: null };
      띄움 = 플레이.띄움;
      // 기록을 읽기 전에 자식을 거둔다 — 마감으로 끊긴 세션이 띄운 조작 도우미가 읽은 뒤에 기록을 쓰거나 PC 를 계속 조작하지 않게
      if (!(await o.거두기())) return { 띄움, 몸: null };
      for (const c of 할) 실제들.set(할칸키(c), 실제읽기(o.자료, 할칸키(c), c.웨이브수, 해시들.get(할칸키(c)), 설.설치물들.length === 0 ? '팀 HP' : '거점 HP'));
    } catch (e) {
      const 왜 = `실제 플레이를 준비하지 못했습니다: ${e instanceof Error ? e.message : String(e)}`;
      for (const c of 할) if (!실제들.has(할칸키(c))) 실제들.set(할칸키(c), 못함(왜));
    }
  }
  await o.표지(단계표지.리포트);
  const 리포트 = 리포트만들기(실행.결과들, 설, 맵이름, o.접두사, 실제들, await 정답지비교(o.통로, o.자료, 고른, 확인.배움, 지도.글, () => 검사실행(o.자료, '정답지', o.자식, o.임시), o.알린다), 결과틀림, 지도글);
  const 검 = 리포트검사(리포트, o.접두사);
  // 작전은 상한(`작전바이트상한`)을 넘으면 인원 많은 칸부터 뺀다. 끝내기 본문 상한(413) · 모양 거절이면 authoring-io-reject 가 이 필드만 빼고 다시 보낸다 — 리포트는 남는다
  const 저장 = 작전 === null ? null : 저장할작전(작전, undefined, new Set(할.filter((c) => !c.이김).map(할칸키)));
  return { 띄움, 몸: '까닭' in 검 ? { status: 'FAILED', error: `fun QA 리포트 형태가 틀렸다(코드 결함) — ${검.까닭}` } : { status: 'DONE', result: { funQa: 검.리포트, ...(저장 === null ? {} : { funQaPlans: 저장 }) } } };
}

// AI · 자식 프로세스의 검사 명령 — `npx tsx scripts/authoring-funqa.ts <자료 폴더> 설계|결과`. 마지막 줄이 "<무엇> 맞음" 이거나 "<무엇> 틀림 — …" 이다
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [자료, 무엇] = process.argv.slice(2);
  if (자료 === undefined || 무엇 === undefined || !검사명들.includes(무엇)) {
    console.log('쓰는 법: npx tsx scripts/authoring-funqa.ts <자료 폴더> 설계|앞설계|결과|측정작전|싱크|지도수정|정답지');
    process.exitCode = 2;
  } else {
    const 걸림 = 무엇 === '설계' || 무엇 === '앞설계' ? 설계걸림(자료, 무엇 === '설계') : 무엇 === '결과' ? 결과검사(자료) : 무엇 === '싱크' ? 싱크재기(자료) : 무엇 === '지도수정' ? 실측비교(자료) : 무엇 === '정답지' ? 정답지싱크재기(자료) : 측정작전쓰기(자료);
    console.log(걸림.length === 0 ? `${무엇} 맞음` : `${무엇} 틀림 — ${걸림.join(' / ').replace(/\n/g, ' ')}`);
    if (걸림.length > 0) process.exitCode = 2;
  }
}
