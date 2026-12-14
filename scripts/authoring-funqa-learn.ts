// fun QA 게임 규칙 배우기 — 규칙 목록 검사 · 측정 작전 · 측정 기록(싱크 측정 도구 real.ts 와 같은 형식) · 도우미 실력 · 엔진 싱크 · 리포트 learn (도메인/게임-플레이 "게임 규칙 배우기" 1~3 · 결정 48)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { type 따라간기록, type 모델, type 행동, 돌리기, 예상간격초 } from '@platform/kit/gameplay';

import type { 펀QA작전 } from '../apps/admin/src/authoring/funQaPlan.js';
import type { 시뮬배움 } from '../apps/admin/src/authoring/funQaSim.js';
import { 규칙확인값 } from './authoring-funqa-check.js';
import { type 손표본, 손파일, 측정폴더 } from './authoring-funqa-mc.js';
import { type 설계, type 선택, 선택파일, 설계파일, 설계폴더, 읽기 } from './authoring-funqa-design.js';
import { 맵이름, 묶음읽기, 작전만들기 } from './authoring-funqa-real.js';
import { type 팀결과, 점수, 탐색기, 탐색값, 틀만들기 } from './authoring-funqa-sim.js';
import { 게임자리 } from './authoring-game.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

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

const 코드근거꼴 = /^게임 코드:([A-Za-z0-9_-][A-Za-z0-9._-]{0,120}):(.+)::([^:]+)$/;
/**
 * 상태 code 줄의 근거가 게임 코드 글(game-code/<dll>.txt · authoring-game-code.py)에 실제로 있나 — 없는 함수를 지어내 code 로 적지 않게. 틀린 이유 글이나 null.
 * 타입은 전체 이름이나 끝 이름(`.` · `/` 뒤)으로 맞춘다. 글은 한 번 읽어 둔다(300줄이 같은 dll 을 가리킨다). 읽기 상한은 꺼내기 상한 2천만 자를 UTF-8 4바이트로 센 것이다
 */
function 코드근거걸림(자료: string, 근거: string, 글들: Map<string, string | null>): string | null {
  const m = 코드근거꼴.exec(근거);
  if (m === null) return '상태 code 의 근거는 "게임 코드:<dll>:<타입>::<메서드>" 다 — 빌드 데이터 · 지도만 근거면 assumed 로 쓴다';
  const [, dll, 타입, 메서드] = m as unknown as [string, string, string, string];
  if (!글들.has(dll)) 글들.set(dll, 안전히읽기(join(자료, 게임자리.게임코드), `${dll}.txt`, 80_000_000));
  const 글 = 글들.get(dll);
  if (글 === null || 글 === undefined) return `게임 코드 ${dll}.txt 가 없다 — ${join(자료, 게임자리.게임코드)} 에 있는 dll 이름을 쓴다. 게임 코드가 없는 빌드(IL2CPP)면 assumed 로 쓴다`;
  const 있다 = 글.split('#### type ').slice(1).some((b) => {
    const 이름 = b.slice(0, b.indexOf(' extends'));
    return (이름 === 타입 || 이름.endsWith(`.${타입}`) || 이름.endsWith(`/${타입}`)) && b.split('\n').some((l) => l === `== method ${메서드}` || l === `== method ${메서드} (몸 없음)`);
  });
  return 있다 ? null : `게임 코드 ${dll}.txt 에 ${타입}::${메서드} 이 없다 — "#### type" · "== method" 줄의 이름을 그대로 쓴다`;
}

/**
 * 규칙 목록 검사(검사 넷 ① 에 더한다) — 틀린 곳 글 목록. 고른 맵마다 그 맵 줄이 한 줄 이상 있어야 한다(한 맵에서 맞춘 규칙을 다른 맵에 그대로 쓰지 않게 · FQS-F4-04).
 * 상태는 code(근거가 게임 코드 글에 있는 메서드) · assumed 만 받는다 — measured 는 에이전트가 측정 뒤에 단다
 */
export function 규칙걸림(자료: string, 고른: 선택, 캐릭터들: readonly string[]): string[] {
  const v = 읽기<unknown>(규칙파일(자료));
  if (!Array.isArray(v)) return [`${규칙파일(자료)} 가 없거나 목록이 아니다 — 맵마다 게임 규칙 줄을 쓴다(funqa-author.md "규칙 목록")`];
  const 틀림: string[] = v.length > 줄상한 ? [`규칙 목록은 ${줄상한}줄까지다`] : [];
  const 글들 = new Map<string, string | null>();
  for (const [i, r0] of v.entries()) {
    const r = 객체(r0);
    const 어디 = `규칙 ${i + 1}번`;
    if (!(r.맵 === null || (typeof r.맵 === 'string' && 고른.maps.includes(r.맵)))) 틀림.push(`${어디}: 맵 은 고른 맵 키(${고른.maps.join(' · ')})이거나 null(모든 맵에 같음)이다`);
    if (!글(r.내용) || !글(r.근거)) 틀림.push(`${어디}: 내용 · 근거(게임 코드 위치 · 빌드 데이터 경로 · 값 파일 · 지도 키)는 1~${글상한}자다`);
    else if (r.상태 === 'code') {
      const 왜 = 코드근거걸림(자료, r.근거, 글들);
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

export interface 싱크결과 { 싱크: number; 어긋남: string }
/** 기록 하나를 재현해 비교한 점 수와 어긋난 시각들 — 기록 여럿의 엔진 싱크는 이 점을 모아 낸다 */
interface 재현비교결과 { 점: number; 틀린초: number[] }
/** 어긋난 시각들을 이어진 구간 글로 — "45~60초 · 95초" */
const 구간글 = (들: readonly number[]): string => {
  const 구간: [number, number][] = [];
  for (const t of 들) {
    const 앞 = 구간.at(-1);
    if (앞 !== undefined && t - 앞[1] <= 규칙확인값.간격초 + 1e-6) 앞[1] = t;
    else 구간.push([t, t]);
  }
  return 구간.slice(0, 5).map(([a, b]) => (a === b ? `${Math.round(a)}초` : `${Math.round(a)}~${Math.round(b)}초`)).join(' · ');
};

/**
 * 그 행동 직전에 실제로 쥔 재화 — 행동 동안 재화가 처음 준 변화의 앞 값. 안 줄었으면 도착 전 마지막 값, 기록이 없으면 undefined.
 * 도착초보다 먼저 재화가 빠지기 시작하는 일이 있어(도우미가 닿은 뒤 도착을 남긴다) 행동 시작부터 본다
 */
export function 쥔재화(변화: 측정기록['변화'], 시작때: number, 이름: string, x: 행동): number | undefined {
  const 초 = (iso: string): number => (Date.parse(iso) - 시작때) / 1000;
  const 첫내림 = 재화첫내림(변화, 시작때, 이름, x);
  if (첫내림 !== undefined) return 첫내림.before!;
  return 변화.filter((c) => c.prop.includes(이름) && 초(c.occurredAt) <= (x.도착초 ?? x.초)).at(-1)?.value;
}

/**
 * 재현에 실을 재화 — 재화를 쓰는 행동이면 그 직전에 실제로 쥔 재화(재현 지갑이 줍기 어림으로 모자라지 않게 · kit 재현할일)와, 안 된 키우기가 식물에 닿았나.
 * 안 된 키우기는 재화가 실제로 줄었을 때만 닿은 것으로 본다. F4-02 메리 크리스마스 011154 342초: 도우미가 도착했을 때 식물은 굶어 사라졌고
 * "이미 레벨 5" 로 C 를 안 눌렀는데, 재현은 닿은 키우기로 보고 그 식물을 키워 살려 냈다
 */
export function 재현재화(변화: 측정기록['변화'], 시작때: number, 이름: string, x: 행동): { 재화?: number; 닿음?: false } {
  if (!['놓기', '키우기', '먹이'].includes(x.행동)) return {};
  const v = 쥔재화(변화, 시작때, 이름, x);
  // 재화를 아예 안 읽은 기록은 줄었는지 알 수 없어 닿은 것으로 둔다
  const 안냄 = x.행동 === '키우기' && x.됨 === false && 변화.some((c) => c.prop.includes(이름)) && 재화첫내림(변화, 시작때, 이름, x) === undefined;
  return { ...(v === undefined ? {} : { 재화: v }), ...(안냄 ? { 닿음: false as const } : {}) };
}

/** 행동 동안(시작부터 끝 + 1초) 재화가 처음 준 변화 — 없으면 undefined */
function 재화첫내림(변화: 측정기록['변화'], 시작때: number, 이름: string, x: 행동): 측정기록['변화'][number] | undefined {
  const 초 = (iso: string): number => (Date.parse(iso) - 시작때) / 1000;
  return 변화.find((c) => c.prop.includes(이름) && c.before !== null && c.value < c.before && 초(c.occurredAt) >= x.초 && 초(c.occurredAt) <= (x.끝초 ?? x.초) + 1);
}

/** 엔진 싱크 — 기록 하나를 재현해 맞은 점의 비율과 어긋난 구간 */
export function 엔진싱크(m: 모델, 실: 측정기록, 키: { hp: string; 적?: string; 재화?: string } = { hp: '지킬것', 적: '남은적' }): 싱크결과 | { 왜: string } {
  const r = 재현비교(m, 실, 키);
  return '왜' in r ? r : { 싱크: 둥((r.점 - r.틀린초.length) / r.점), 어긋남: 구간글(r.틀린초) };
}

/**
 * 같은 맵 측정 기록 여럿의 엔진 싱크 — 기록마다 재현해 비교한 점을 모아 맞은 비율을 낸다. 한 기록에서만 맞는 규칙이 다른 기록의 어긋난 점으로 드러나게 하려는 것이다
 * (명세 "게임 규칙 배우기" 2 "규칙 후보는 기록 여러 개를 같이 재현해 선택한다" · LEFT-F1-90). 어긋난 구간은 기록마다 "N번 기록" 으로 나눠 적는다. 기록이 하나면 엔진싱크와 같다
 */
export function 기록들싱크(m: 모델, 실들: readonly 측정기록[]): 싱크결과 | { 왜: string } {
  const 들 = 실들.map((x) => 재현비교(m, x));
  const 잰 = 들.filter((x): x is 재현비교결과 => !('왜' in x));
  if (잰.length === 0) return { 왜: (들[0] as { 왜: string } | undefined)?.왜 ?? '측정 기록이 없습니다' };
  const 점 = 잰.reduce((a, x) => a + x.점, 0);
  const 틀린 = 잰.reduce((a, x) => a + x.틀린초.length, 0);
  const 어긋남 = 들.length === 1 ? 구간글(잰[0]!.틀린초) : 들.map((x, i) => `${i + 1}번 기록 ${'왜' in x ? `비교 못 함(${x.왜})` : x.틀린초.length === 0 ? '없음' : 구간글(x.틀린초)}`).join(' / ');
  return { 싱크: 둥((점 - 틀린) / 점), 어긋남 };
}

/**
 * 재현 비교 — 측정 기록의 실제 행동을 세계 코드로 그대로 재현해 거점 HP 를 간격초마다 비교한다. 그 시각 앞뒤 여유초 안의 실제 값이 최대 체력의 허용 비율 안이면 맞은 점이다(HP싱크).
 * 시계는 첫 적이 나온 때로 맞춘다(남은 적이 처음 늘어난 때 = 시뮬 첫 웨이브 첫 출현). 키는 변화 prop 에서 찾을 글이다 — 사람 기록(real.ts)은 게임 watch 이름이라 정답지 비교가 다른 키를 준다.
 * 적 키가 없으면(사람 기록 · 지도에 남은 적 값 이름이 없다) 시계를 맞추지 않고 판 시작부터 비교한다
 */
function 재현비교(m: 모델, 실: 측정기록, 키: { hp: string; 적?: string; 재화?: string } = { hp: '지킬것', 적: '남은적' }): 재현비교결과 | { 왜: string } {
  const 웨1 = m.웨이브[0];
  if (웨1 === undefined) return { 왜: '시뮬 모델에 웨이브가 없습니다' };
  const 시작때 = 실.기록.시작때 ?? 실.시작;
  const 초 = (iso: string): number => (Date.parse(iso) - 시작때) / 1000;
  const 시뮬첫출현 = (웨1.시작초 ?? 웨1.쉬는초) + Math.min(...웨1.출현.map((x) => x.처음초));
  const 적 = 키.적;
  const 첫출현 = 적 === undefined ? undefined : 실.변화.find((c) => c.prop.includes(적) && c.value > (c.before ?? 0));
  const 당김 = 첫출현 === undefined ? 0 : 초(첫출현.occurredAt) - 시뮬첫출현;
  const 처음HP = m.지킬것.체력;
  const 실HP = 실.변화.filter((c) => c.prop.includes(키.hp)).map((c) => [초(c.occurredAt) - 당김, c.value] as const);
  const s = (v: number | undefined): number | undefined => (v === undefined ? undefined : Math.max(0, v - 당김));
  // 재화 키가 있으면 재화를 쓰는 행동에 실제 쥔 재화와 키우기가 닿았나를 싣는다(재현재화)
  const 쥔 = (x: 행동): { 재화?: number; 닿음?: false } => (키.재화 === undefined ? {} : 재현재화(실.변화, 시작때, 키.재화, x));
  const 재현: 행동[] = 실.기록.행동기록.map((x) => ({ ...x, ...쥔(x), 초: s(x.초)!, ...(x.시작초 === undefined ? {} : { 시작초: s(x.시작초) }), ...(x.도착초 === undefined ? {} : { 도착초: s(x.도착초) }), ...(x.끝초 === undefined ? {} : { 끝초: s(x.끝초) }) }));
  // 예상 값에 거점 HP 를 싣게 볼값 이름을 하나 준다 — 지도가 연결을 안 적은 게임도 비교한다
  const 볼 = m.볼값연결.지킬것 ?? '지킬것';
  const r = 돌리기({ ...m, 손: { 행동초: 0 }, 볼값연결: { ...m.볼값연결, 지킬것: 볼 } }, m.정책들[0] ?? [], undefined, 재현);
  const 시HP = [...r.예상.flatMap((x) => (typeof x.값[볼] === 'number' ? [[x.초, x.값[볼]!] as const] : [])), ...(r.짐 === undefined ? [] : [[r.짐.초, 0] as const])];
  // 실제 측정 길이까지 비교한다 — 재현이 먼저 지면 그 뒤는 재현의 마지막 HP(0)로 본다. 재현 길이에서 자르면 일찍 진 엔진이 앞 구간만 맞아 100% 가 된다
  const 비교 = HP싱크(실HP, 시HP, 처음HP, 시뮬첫출현, (실.기록.걸린초 ?? 0) - 당김);
  if (비교 === null) return { 왜: '비교할 구간이 없습니다(측정이 첫 적이 나오기 전에 끝났습니다)' };
  return { 점: 비교.점, 틀린초: 비교.틀린초 };
}

/**
 * 실제 · 시뮬 HP 줄을 첫출현초부터 끝초 앞까지 간격초마다 비교한다. 실제는 앞뒤 여유초 안의 값을 본다. 끝 시각은 넣지 않는다(첫 적이 나온 순간 끝난 측정이 한 점으로 100% 가 되지 않게).
 * 시뮬 값은 예상간격초마다만 있어서 비교 시각을 그 격자로 내린다. 안 내리면 묵은 시뮬 값을 그 순간의 실제 값과 비교해
 * HP 가 빨리 줄 때 엔진이 맞아도 어긋난다(FQS-F4-01 · 1.5초 묵은 값과 비교해 4 차이). 비교할 점이 없으면 null
 */
export function HP싱크(실HP: readonly (readonly [number, number])[], 시HP: readonly (readonly [number, number])[], 처음HP: number, 첫출현초: number, 끝초: number): { 싱크: number; 틀린초: number[]; 점: number } | null {
  const 값에 = (줄: readonly (readonly [number, number])[], t: number): number => {
    let v = 처음HP;
    for (const [s, x] of 줄) {
      if (s > t) break;
      v = x;
    }
    return Math.max(0, v);
  };
  const 표본: number[] = [];
  for (let t = Math.max(0, 첫출현초); t < 끝초; t += 규칙확인값.간격초) 표본.push(t);
  if (표본.length === 0) return null;
  const 격자 = (t: number): number => Math.floor(t / 예상간격초 + 1e-9) * 예상간격초;
  // 실제 값은 그 시각 앞뒤 여유초 안의 값 가운데 시뮬과 가장 가까운 것으로 본다(계단이라 창 시작 값과 창 안에서 바뀐 값만 보면 된다)
  const 맞나 = (t: number): boolean => {
    const [g, 여] = [격자(t), 규칙확인값.여유초];
    const 시 = 값에(시HP, g);
    const 실들 = [값에(실HP, g - 여), ...실HP.filter(([s]) => s > g - 여 && s <= g + 여).map(([, x]) => Math.max(0, x))];
    return 실들.some((x) => Math.abs(x - 시) <= 처음HP * 규칙확인값.허용);
  };
  const 틀린초 = 표본.filter((t) => !맞나(t));
  return { 싱크: 둥((표본.length - 틀린초.length) / 표본.length), 틀린초, 점: 표본.length };
}

/** 싱크 검사(자식 계정) — 측정 기록이 있는 맵마다 그 맵 기록들을 같이 재현한 엔진 싱크를 싱크파일에 쓰고, 문턱 미만인 맵 글 목록을 돌려준다 */
export function 싱크재기(자료: string): string[] {
  const 고른 = 읽기<선택>(선택파일(자료));
  const 설 = 읽기<설계>(설계파일(자료));
  if (고른 === null || 설 === null) return ['선택 · 설계 파일이 없다'];
  const 결과: Record<string, 싱크결과 | { 왜: string }> = {};
  for (const 맵 of 고른.maps) {
    const 실들 = Array.from({ length: 규칙확인값.회수 }, (_, i) => 읽기<측정기록>(측정파일(자료, 맵, i + 1))).filter((x): x is 측정기록 => x !== null);
    if (실들.length === 0) continue;
    try {
      결과[맵] = 기록들싱크(틀만들기(자료, 설, 맵).m, 실들);
    } catch (e) {
      결과[맵] = { 왜: `엔진 싱크를 계산하지 못했습니다: ${e instanceof Error ? e.message : String(e)}`.slice(0, 글상한) };
    }
  }
  mkdirSync(join(자료, 설계폴더, '확인'), { recursive: true });
  writeFileSync(싱크파일(자료), JSON.stringify(결과));
  return Object.entries(결과).flatMap(([맵, x]) => ('싱크' in x && x.싱크 < 규칙확인값.문턱 ? [`${맵} ${Math.round(x.싱크 * 100)}%(어긋난 구간 ${x.어긋남})`] : []));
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
