// fun QA 게임 규칙 배우기 — 규칙 목록 검사 · 측정 작전 · 측정 기록(싱크 측정 도구 real.ts 와 같은 형식) · 도우미 실력 · 엔진 싱크 · 리포트 learn (도메인/게임-플레이 "게임 규칙 배우기" 1~3 · 결정 48)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { type 따라간기록, type 행동 } from '@platform/kit/gameplay';

import type { 펀QA작전 } from '../apps/admin/src/authoring/funQaPlan.js';
import type { 시뮬배움 } from '../apps/admin/src/authoring/funQaSim.js';
import { 규칙확인값 } from './authoring-funqa-check.js';
import { 게임코드읽기, 코드근거형태, 코드메서드 } from './authoring-funqa-code.js';
import { type 손표본, 손파일, 측정폴더 } from './authoring-funqa-mc.js';
import { type 설계, type 선택, 선택파일, 설계파일, 설계폴더, 읽기 } from './authoring-funqa-design.js';
import { 맵이름, 묶음읽기, 작전만들기 } from './authoring-funqa-real.js';
import { type 싱크결과, 기록들싱크, 모자란글 } from './authoring-funqa-engine-sync.js';
import { type 팀결과, 점수, 탐색기, 탐색값, 틀만들기 } from './authoring-funqa-sim.js';

export { 손파일, 측정폴더 };
export const 규칙파일 = (자료: string): string => join(자료, 설계폴더, '규칙.json');
/** 측정 키 — 맵마다 측정을 규칙확인값.회수 번 한다. 첫 번째는 맵 키 그대로, 그 뒤는 `<맵 키>#<회>` 다(따라갈 · 기록 · 측정 파일 이름) */
export const 측정키 = (맵: string, 회: number): string => (회 === 1 ? 맵 : `${맵}#${회}`);
export const 측정파일 = (자료: string, 맵: string, 회 = 1): string => join(자료, 측정폴더, `${맵이름(측정키(맵, 회))}.json`);
/** 측정작전 · 싱크 검사(자식 계정)가 쓰는 파일 — 에이전트가 그 프로세스가 끝난 직후에 읽는다 */
export const 작전파일 = (자료: string): string => join(자료, 설계폴더, '확인', '작전.json');
export const 싱크파일 = (자료: string): string => join(자료, 설계폴더, '확인', '싱크.json');

export interface 규칙줄 { 맵: string | null; 내용: string; 근거: string; 상태: 'code' | 'measured' | 'assumed' }
const 글상한 = 300;
const 줄상한 = 300;
const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '' && v.length <= 글상한;

/** 상태 code 줄의 근거가 게임 코드 글에 실제로 있나 — 없는 함수를 지어내 code 로 적지 않게. 틀린 이유 글이나 null */
function 코드근거걸림(자료: string, 근거: string, 코드: ReturnType<typeof 게임코드읽기>): string | null {
  if (!코드근거형태.test(근거)) return '상태 code 의 근거는 "게임 코드:<dll>:<타입>::<메서드>" 다 — 빌드 데이터 · 지도만 근거면 assumed 로 쓴다';
  const r = 코드메서드(자료, 근거, 코드);
  return '왜' in r ? `${r.왜}. 게임 코드가 없는 빌드(IL2CPP)면 assumed 로 쓴다` : null;
}

/**
 * 규칙 목록 검사(검사 넷 ① 에 더한다) — 틀린 곳 글 목록. 고른 맵마다 그 맵 줄이 한 줄 이상 있어야 한다(한 맵에서 맞춘 규칙을 다른 맵에 그대로 쓰지 않게 · FQS-F4-04).
 * 상태는 code(근거가 게임 코드 글에 있는 메서드) · assumed 만 받는다 — measured 는 에이전트가 측정 뒤에 단다
 */
export function 규칙걸림(자료: string, 고른: 선택, 캐릭터들: readonly string[]): string[] {
  const v = 읽기<unknown>(규칙파일(자료));
  if (!Array.isArray(v)) return [`${규칙파일(자료)} 가 없거나 목록이 아니다 — 맵마다 게임 규칙 줄을 쓴다(funqa-author.md "규칙 목록")`];
  const 틀림: string[] = v.length > 줄상한 ? [`규칙 목록은 ${줄상한}줄까지다`] : [];
  const 코드 = 게임코드읽기(자료);
  for (const [i, r0] of v.entries()) {
    const r = 객체(r0);
    const 어디 = `규칙 ${i + 1}번`;
    if (!(r.맵 === null || (typeof r.맵 === 'string' && 고른.maps.includes(r.맵)))) 틀림.push(`${어디}: 맵 은 고른 맵 키(${고른.maps.join(' · ')})이거나 null(모든 맵에 같음)이다`);
    if (!글(r.내용) || !글(r.근거)) 틀림.push(`${어디}: 내용 · 근거(게임 코드 위치 · 빌드 데이터 경로 · 값 파일 · 지도 키)는 1~${글상한}자다`);
    else if (r.상태 === 'code') {
      const 왜 = 코드근거걸림(자료, r.근거, 코드);
      if (왜 !== null) 틀림.push(`${어디}: ${왜}`);
    } else if (r.상태 !== 'assumed') 틀림.push(`${어디}: 상태 는 code(게임 코드에서 읽음) · assumed 로 쓴다 — measured 는 에이전트가 규칙 확인 측정 뒤에 단다`);
  }
  for (const 맵 of 고른.maps) if (!v.some((r) => 객체(r).맵 === 맵)) 틀림.push(`맵 ${맵}: 그 맵 규칙이 한 줄도 없다 — 출현 · 웨이브 사이 · 피해 규칙을 맵마다 따로 읽는다`);
  // 캐릭터마다 다른 능력은 설계에서 빠지기 쉽다. #16831 은 보보의 특수 능력(공격 보너스)이 빠져 한 마리만 다른 팀끼리 클리어가 갈렸다
  if (캐릭터들.length > 1) for (const c of 캐릭터들) if (!v.some((r) => { const x = 객체(r).내용; return 글(x) && x.includes(c); })) 틀림.push(`캐릭터 ${c}: 그 캐릭터 규칙이 한 줄도 없다 — 캐릭터마다 다른 빌드 데이터 값 · 특수 능력을 게임 코드에서 읽어 내용에 캐릭터 이름과 함께 적는다(funqa-author.md "규칙 목록")`);
  return 틀림;
}

/**
 * 측정 작전 — 맵마다 첫 캐릭터(빌드 데이터 순서) 1P 무작위 작전 가운데 시뮬 점수가 가장 높은 것. 시뮬레이션 전이라 최선 작전이 없고,
 * 일찍 지는 작전이면 뒤 웨이브 규칙을 확인하지 못해서다(2026-12-12 FQS-F5-03 시작 질문). 세계 코드를 실행하니 자식 계정 프로세스가 부른다.
 * 맵마다 회수만큼 씨앗을 달리해 다른 작전을 만든다. 같은 작전이면 비슷한 기록이 나와 서로 가린 규칙이 드러나지 않는다. 차례는 모든 맵 첫 번째 → 모든 맵 두 번째다.
 * 측정 시간 상한에 걸려도 맵마다 기록 하나는 남게 하려는 것이다(2026-12-14 LEFT-F1-90 시작 질문)
 */
export function 측정작전만들기(자료: string, 설: 설계, 고른: 선택): 펀QA작전 {
  const 캐 = 설.캐릭터들[0]!.이름;
  const 틀들 = new Map(고른.maps.map((맵) => [맵, 틀만들기(자료, 설, 맵)]));
  const 회들 = Array.from({ length: 규칙확인값.회수 }, (_, i) => i + 1);
  type 측정칸 = Parameters<typeof 작전만들기>[2][number] & { 키: string };
  // 작전 키는 100자까지다(funQaPlan.ts 작전검사). 키가 넘는 맵은 두 번째 측정을 빼고 한 번만 잰다 — 키 하나 때문에 측정 전체가 빠지지 않게(끝 검사 지적)
  const 할것 = 회들.flatMap((회) => 고른.maps.filter((맵) => 측정키(맵, 회).length <= 100).map((맵) => [회, 맵] as const));
  return 작전만들기(자료, 설, 할것.map(([회, 맵]): 측정칸 => {
    const t = 틀들.get(맵)!;
    const s = 탐색기(t, 회 === 1 ? `측정:${맵}` : `측정${회}:${맵}`);
    let 가장 = { a: s.무작위작전(true), 점: -Infinity };
    for (let i = 0; i < 탐색값.무작위; i += 1) {
      const a = i === 0 ? 가장.a : s.무작위작전(true);
      const 점 = 점수(s.실행([캐], [a]));
      if (점 > 가장.점) 가장 = { a, 점 };
    }
    const 팀: 팀결과 = { 인원: 1, 팀: [캐], 이김: false, 견고: 0, 배수: null, 점: 가장.점, 무작위승률: 0, 무작위최고점: 가장.점, 최선웨이브: 0, 짐: null, 실행수: 탐색값.무작위, 역할: [{ 캐릭터: 캐, 역할: 가장.a.역할, 설치물: t.조합들[가장.a.조합]!.join('+'), 담당: '-' }], 작전: [가장.a] };
    return { 맵, 인원: 1, 팀, 웨이브수: t.m.웨이브.length, 키: 측정키(맵, 회) };
  }), (c) => (c as 측정칸).키);
}

/** 측정 작전을 확인 폴더에 쓴다 — 세계 코드를 실행하니 자식 프로세스(authoring-funqa.ts <자료> 측정작전)가 부른다. 에이전트가 작전검사로 읽는다 */
export function 측정작전쓰기(자료: string): string[] {
  const 고른 = 읽기<선택>(선택파일(자료));
  const 설 = 읽기<설계>(설계파일(자료));
  if (고른 === null || 설 === null) return ['선택 · 설계 파일이 없다'];
  mkdirSync(dirname(작전파일(자료)), { recursive: true });
  writeFileSync(작전파일(자료), JSON.stringify(측정작전만들기(자료, 설, 고른)));
  return [];
}

/** 싱크 측정 도구의 실제 기록(scripts/funqa-sync/real.ts 출력 · funqa_real_play.data)과 같은 형식 — 정답지 비교가 사람 기록에도 같은 재현 코드(엔진싱크)를 쓴다 */
export interface 측정기록 { 시작: number; 맵: { 이름: string }; 기록: 따라간기록; 알림들: string[]; 변화: { seq: number; prop: string; value: number; before: number | null; occurredAt: string }[] }
const 둥 = (v: number): number => Math.round(v * 1000) / 1000;

/** 조작 도우미가 쓴 그 맵 회번째 측정 기록(조각들)을 한 플레이로 잇는다. 기록이 없거나 작전 파일이 바뀌었으면 이유 */
export function 측정기록읽기(자료: string, 맵: string, 따라갈해시: string | undefined, 회 = 1): 측정기록 | { 왜: string } {
  const 묶음 = 묶음읽기(자료, 측정키(맵, 회), '확인');
  const 조각들 = 묶음?.조각들 ?? [];
  const 끝 = 조각들.at(-1);
  if (묶음 === null || 끝 === undefined) return { 왜: '측정 기록이 없습니다(시간 상한 안에 이 맵을 측정하지 못했습니다)' };
  if (따라갈해시 === undefined || 묶음.따라갈해시 !== 따라갈해시) return { 왜: '측정에 쓴 작전 파일이 에이전트가 쓴 것과 달라 쓰지 않았습니다' };
  const 시작 = 조각들[0]!.시작때 ?? 0;
  // 자식 계정이 쓴 파일이다 — 재현 · 손 집계가 읽는 칸이 숫자 · 글인 줄만 쓴다
  const 수 = (v: unknown): boolean => v === undefined || (typeof v === 'number' && Number.isFinite(v));
  const 맞는줄 = (x: 행동): boolean => typeof x === 'object' && x !== null && typeof x.행동 === 'string' && typeof x.초 === 'number' && Number.isFinite(x.초) && 수(x.시작초) && 수(x.도착초) && 수(x.끝초);
  // 행동 초는 조각마다 앞 조각들이 쓴 초(시작초)에서 이어진다 — 그대로 붙인다
  const 기록: 따라간기록 = {
    행동기록: 조각들.flatMap((x) => x.행동기록.filter(맞는줄)), 다시계산: 조각들.flatMap((x) => (Array.isArray(x.다시계산) ? x.다시계산 : [])),
    ...(끝.끝 === undefined ? {} : { 끝: 끝.끝 }), 시작때: 시작, 걸린초: 둥((끝.시작초 ?? 0) + (끝.걸린초 ?? 0)),
  };
  // 판 상태를 읽은 값이 바뀐 때만 변화 한 줄 — real.ts 의 watch 변화와 같은 모양(prop 이 거점 HP · 남은 적)
  const 줄: { 초: number; prop: string; value: number; before: number | null }[] = [];
  for (const [prop, i] of [['지킬것', 1], ['남은적', 2]] as const) {
    let 앞: number | null = null;
    for (const s of [...(묶음.상태들 ?? [])].sort((a, b) => a[0] - b[0])) {
      const v = s[i];
      if (v === null || v === 앞) continue;
      줄.push({ 초: s[0], prop, value: v, before: 앞 });
      앞 = v;
    }
  }
  const 변화 = 줄.sort((a, b) => a.초 - b.초).map((x, k) => ({ seq: k + 1, prop: x.prop, value: x.value, before: x.before, occurredAt: new Date(시작 + x.초 * 1000).toISOString() }));
  return { 시작, 맵: { 이름: 맵 }, 기록, 알림들: [], 변화 };
}

/** 맵 하나의 엔진 싱크 — 그 맵 측정 기록들을 그 설계의 엔진으로 같이 재현한다. 측정 기록이 없으면 null */
export function 맵싱크(자료: string, 설: 설계, 맵: string): 싱크결과 | { 왜: string } | null {
  const 실들 = Array.from({ length: 규칙확인값.회수 }, (_, i) => 읽기<측정기록>(측정파일(자료, 맵, i + 1))).filter((x): x is 측정기록 => x !== null);
  if (실들.length === 0) return null;
  try {
    const t = 틀만들기(자료, 설, 맵);
    return 기록들싱크(t.m, 실들, t.걷기);
  } catch (e) {
    return { 왜: `엔진 싱크를 계산하지 못했습니다: ${e instanceof Error ? e.message : String(e)}`.slice(0, 글상한) };
  }
}

/** 싱크 검사(자식 계정) — 측정 기록이 있는 맵마다 엔진 싱크를 싱크파일에 쓰고, 문턱 미만인 맵 글 목록을 돌려준다 */
export function 싱크재기(자료: string): string[] {
  const 고른 = 읽기<선택>(선택파일(자료));
  const 설 = 읽기<설계>(설계파일(자료));
  if (고른 === null || 설 === null) return ['선택 · 설계 파일이 없다'];
  const 결과 = Object.fromEntries(고른.maps.flatMap((맵) => { const r = 맵싱크(자료, 설, 맵); return r === null ? [] : [[맵, r] as const]; }));
  mkdirSync(join(자료, 설계폴더, '확인'), { recursive: true });
  writeFileSync(싱크파일(자료), JSON.stringify(결과));
  return Object.entries(결과).flatMap(([맵, x]) => 모자란글(맵, x));
}

const 가운데 = (들: readonly number[]): number => Math.round([...들].sort((a, b) => a - b)[Math.floor(들.length / 2)]! * 100) / 100;

/** 도우미 실력 — 행동 종류마다 시도 · 된 수 · 손 시간(도착부터 끝까지) 가운데값. 맵을 가리지 않는다(도우미 실력은 맵이 아니라 손이다 · 2P~4P 도 이 값을 쓴다) */
export function 손줄들(기록들: readonly 측정기록[]): 시뮬배움['hand'] {
  const 모든 = 기록들.flatMap((x) => x.기록.행동기록).filter((x) => x.행동 !== '이동' && x.행동.trim() !== '');
  return [...new Set(모든.map((x) => x.행동))].slice(0, 30).map((k) => {
    const 것 = 모든.filter((x) => x.행동 === k);
    const 된 = 것.filter((x) => x.됨 !== false);
    const 초들 = 된.flatMap((x) => (x.끝초 !== undefined && x.도착초 !== undefined && x.끝초 >= x.도착초 ? [x.끝초 - x.도착초] : []));
    return { action: k.slice(0, 50), tries: 것.length, ok: 된.length, sec: 초들.length === 0 ? 0 : 가운데(초들) };
  });
}

/** 몬테카를로가 쓸 도우미 실력 표본 — 측정한 맵마다 행동기록과 첫 행동부터 첫 적까지 여유(초). 시뮬 프로세스가 회차마다 여기서 뽑는다(authoring-funqa-mc.ts) */
export function 손파일쓰기(자료: string, 기록들: readonly 측정기록[]): void {
  const 판들: 손표본['판들'] = 기록들.map((x) => {
    const 첫행동 = x.기록.행동기록[0];
    const 첫적 = x.변화.find((c) => c.prop === '남은적' && c.value > (c.before ?? 0));
    const 여유 = 첫행동 === undefined || 첫적 === undefined ? undefined : 둥((Date.parse(첫적.occurredAt) - x.시작) / 1000 - (첫행동.시작초 ?? 첫행동.초));
    return { 맵: x.맵.이름, 행동들: x.기록.행동기록, ...(여유 === undefined ? {} : { 첫여유초: 여유 }) };
  });
  mkdirSync(join(자료, 측정폴더), { recursive: true });
  writeFileSync(손파일(자료), JSON.stringify({ 판들 } satisfies 손표본));
}

/**
 * 리포트 sim.learn — 규칙 목록 · 도우미 실력 · 맵별 엔진 싱크. 엔진 싱크가 문턱 이상인 맵은 그 맵 규칙을 measured 로 단다.
 * 모든 맵 공통 규칙은 측정한 맵이 하나 이상이고 모두 문턱 이상일 때만이다(2026-12-12 FQS-F5-03 시작 질문). 정답지 비교(refSync · reference)는 FQS-F5-04
 */
export function 배움만들기(자료: string, 고른: 선택, 싱크들: ReadonlyMap<string, 싱크결과 | { 왜: string }>, hand: 시뮬배움['hand']): 시뮬배움 {
  const 잰 = 고른.maps.flatMap((맵) => { const x = 싱크들.get(맵); return x !== undefined && '싱크' in x ? [[맵, x.싱크] as const] : []; });
  const 맞은 = new Set(잰.filter(([, v]) => v >= 규칙확인값.문턱).map(([맵]) => 맵));
  const 모두맞음 = 잰.length > 0 && 맞은.size === 잰.length;
  const 줄들 = (읽기<unknown[]>(규칙파일(자료)) ?? []).map(객체).filter((r): r is Record<string, unknown> & 규칙줄 => (r.맵 === null || (typeof r.맵 === 'string' && 고른.maps.includes(r.맵))) && 글(r.내용) && 글(r.근거) && ['code', 'measured', 'assumed'].includes(r.상태 as string));
  return {
    rules: 줄들.slice(0, 줄상한).map((r) => ({ map: r.맵, text: r.내용, source: r.근거, status: (r.맵 === null ? 모두맞음 : 맞은.has(r.맵)) ? 'measured' : r.상태 })),
    hand,
    maps: 고른.maps.map((맵) => {
      const x = 싱크들.get(맵);
      return x !== undefined && '싱크' in x ? { map: 맵, sync: x.싱크, why: null, refSync: null } : { map: 맵, sync: null, why: (x?.왜 ?? '측정하지 않았습니다').slice(0, 글상한), refSync: null };
    }),
    reference: [],
  };
}
