// fun QA 이기기 학습 — 스테이지마다 학습이 닫혔나(클리어 · 점수 5번 무향상) · 측정 플레이 · 학습 플레이 전 검사(점수 자리 · 계산기 학습검사 · 진 뒤 가정 수정) (도메인/게임 §3.10 "fun QA 작성" 2026-12-05)
// #16176 은 지표마다 3번만 세서 같은 작전을 세 번 되풀이하고 끝났다(처치 18 · 18 · 18). 학습이 닫힌 뒤 가장 좋은 작전으로 한 플레이만 측정으로 센다(2026-12-05 사용자 "그전에 학습을 제대로 해야 의미가 있을텐데")
import { join } from 'node:path';

import type { 지도줄 } from './authoring-game-find.js';
import { type 판기록, 가장큰, 수로, 앞조각들, 이어진조각, 플레이조각, 회고머리 } from './authoring-learn-check.js';
import { 결과읽기, 계획곳, 곳줄들, 판결과 } from './authoring-learn-play.js';
import { 상태읽기 } from './authoring-learn-io.js';
import { 새로쓰기, 안전히읽기 } from './authoring-screens-keep-io.js';

type 줄 = Pick<지도줄, 'kind' | 'key' | 'learned'>;
const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 칸 = (x: 줄 | undefined): Record<string, unknown> => 객체(x?.learned?.data);
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const 목록 = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** 점수 최고 기록이 이만큼 이어 안 오르면 그 스테이지 학습을 미클리어로 닫는다(2026-12-05 사용자 "게임에 점수가 있잖아 그 조건으로 할까?") */
export const 무향상상한 = 5;
/** 계획 볼값에 기계가 더하는 스테이지 점수 이름 — STAGE data.점수 자리를 2초마다 읽는다 */
export const 점수이름 = '점수';
/** 한 플레이를 이만큼 조각으로 이어 불러도 결과가 안 나면 결과없음막기가 다시 막는다 — 420초 조각 다섯이면 35분이다(첫 값 · 보스 웨이브 플레이도 15분 안팎) */
export const 이어상한 = 5;
/** 학습이 닫힌 때를 남기는 파일(자료 폴더) — 게이트가 처음 본 닫힘을 놀이시작과 함께 적는다 */
export const 학습닫힘자리 = 'funqa-learn.json';

/** 놀이시작 — 닫힘을 남길 때의 학습 상태 놀이시작. 판 함수를 고쳐 놀이시작을 다시 적으면 앞 닫힘은 안 쓴다 */
export interface 학습닫힘 { 까닭: '클리어' | '점수 무향상'; 마지막판: string | null; 놀이시작?: string | null }
export interface 곳플레이 { 기록: 판기록; 결: '깸' | '짐'; 점수: number | null }

/** STAGE data.점수 — 판이 끝날 때 그 스테이지에서 얼마나 나아갔나 보여 주는 수의 자리(결과 창 총점 · 없으면 진척 숫자). 없으면 null, 틀리면 까닭 */
export function 점수자리읽기(data: unknown): { 주소: string; 칸?: string } | null | string {
  const v = 객체(data).점수;
  if (v === undefined) return null;
  const x = 객체(v);
  if (!글인가(x.주소) || (x.칸 !== undefined && !글인가(x.칸))) return 'data.점수 는 { 주소, 칸? } 이다 — 판이 끝날 때 그 스테이지 점수(결과 창 총점 · 없으면 진척 숫자)를 읽는 자리';
  return { 주소: x.주소, ...(x.칸 === undefined ? {} : { 칸: x.칸 as string }) };
}

/** 그 스테이지에서 결과(깸 · 짐)까지 간 치트 없는 플레이 — 판 중간 멈춤 조각 · 결과가 안 읽힌 기록은 뺀다(곳셈과 같은 기준). 이름순이 시간순이다.
 * 시간 한도로 끊겨 이어 부른 조각은 한 플레이다 — 결과는 마지막 조각, 점수는 조각 전체의 최고값(앞조각들) */
export function 곳플레이들(줄들: readonly 줄[], 기록들: readonly 판기록[], 곳: string): 곳플레이[] {
  const 곳칸 = 칸(곳줄들(줄들).find((x) => x.key === 곳));
  const 결 = 결과읽기(곳칸);
  if (결 === null || typeof 결 === 'string') return [];
  const 점 = 점수자리읽기(곳칸);
  // 결과 창이 마지막 2초 읽기 뒤에 뜨면 2초 기록에 점수가 없거나 중간 값만 있다. 그때는 판이 끝날 때 남긴 끝 화면 글에서 그 자리를 읽어 큰 쪽을 쓴다(#16185 두 번째).
  // 끝 글은 화면 글자라 칸이 없거나 글자 칸(…text)일 때만 읽는다. 객체 필드 칸이면 같은 주소의 다른 글자를 점수로 읽게 된다
  const 글자칸 = 점 !== null && typeof 점 !== 'string' && (점.칸 === undefined || /(^|\.)text$/i.test(점.칸));
  const 끝점수 = (r: 판기록): number | null => (글자칸 && 점 !== null && typeof 점 !== 'string' ? 수로(r.끝글?.find((e) => e.주소 === 점.주소 || e.경로 === 점.주소)?.글) : null);
  const 큰 = (a: number | null, b: number | null): number | null => (a === null ? b : b === null ? a : Math.max(a, b));
  const 앞 = 앞조각들(기록들);
  const 이어진 = new Set([...앞.values()].map((r) => r.이름));
  return 기록들.flatMap((r) => {
    if (r.값기록 === undefined || r.멈춤 !== undefined || r.치트 === true || 이어진.has(r.이름) || 계획곳(줄들, r.값기록.계획) !== 곳) return [];
    const 끝 = 판결과(r, 결);
    const 점수 = 플레이조각(앞, r).reduce<number | null>((m, x) => 큰(m, x.값기록 === undefined ? null : 가장큰(x.값기록, 점수이름)), 끝점수(r));
    return 끝 === null ? [] : [{ 기록: r, 결: 끝, 점수 }];
  });
}

/**
 * 상한이 없는 fun QA 에서 끝없이 돌지 않게 — 그 스테이지의 마지막 두 플레이가 결과(깸 · 짐) 없이 끝났으면 결과 자리부터 고치게 막는다. 맞추기 판만 세던 막기(시뮬막기)는 시뮬이 이긴 판 · 시뮬이 필요 없는 곳을 못 봤다.
 * 시간 한도로 끊겨 이어 부른 앞 조각은 플레이가 아니다. 이어판(끊긴 플레이를 같은 계획으로 이어 부르는 중)이면 마지막 조각도 아직 끝나지 않은 플레이라 안 보고, 그 플레이가 이어상한 조각을 넘었을 때만 막는다(끝나지 않는 플레이를 끝없이 이어 부르지 않게)
 */
export function 결과없음막기(줄들: readonly 줄[], 기록들: readonly 판기록[], 곳: string, 이어판 = false): string | null {
  const 결 = 결과읽기(칸(곳줄들(줄들).find((x) => x.key === 곳)));
  if (결 === null || typeof 결 === 'string') return null;
  if (이어판) {
    const 끝 = 기록들.at(-1);
    const 조각 = 끝 === undefined ? [] : 플레이조각(앞조각들(기록들), 끝);
    return 조각.length < 이어상한 ? null : `${곳} 의 플레이 하나를 ${조각.length}조각(${조각[0]!.이름} 부터)으로 이어 불러도 결과(깸 · 짐)가 안 났다. 게임이 끝나지 않는 상태(멈춘 판 · 안 나오는 적)인지 마지막 조각의 끝 글 · 화면으로 보고, 판 함수 · STAGE data.결과 를 고친 뒤 새 플레이로 시작한다`;
  }
  const 이어진 = 이어진조각(기록들);
  const 끝둘 = 기록들.filter((r) => r.값기록 !== undefined && r.멈춤 === undefined && r.치트 !== true && !이어진.has(r.이름) && 계획곳(줄들, r.값기록.계획) === 곳).slice(-2);
  if (끝둘.length < 2 || 끝둘.some((r) => 판결과(r, 결) !== null)) return null;
  return `${곳} 의 마지막 두 플레이(${끝둘.map((r) => r.이름).join(' · ')})가 결과(깸 · 짐) 없이 끝났다. 그 STAGE data.결과 { 주소, 칸?, 깸, 짐 } 가 판이 끝난 순간 읽히는 자리인지 두 기록의 끝 글로 확인해 고친다. 고치면 두 기록을 다시 읽어 풀린다`;
}

const 파일읽기 = (자료: string): Record<string, 학습닫힘> => {
  try {
    return 객체(JSON.parse(안전히읽기(자료, 학습닫힘자리, 1_000_000) ?? '{}')) as Record<string, 학습닫힘>;
  } catch {
    return {};
  }
};
/** 지금 놀이시작에 남긴 닫힘만 — 다시 시작한 게임플레이가 앞 닫힘으로 학습을 건너뛰지 않게 */
export const 저장읽기 = (자료: string): Record<string, 학습닫힘> => {
  const 지금 = 상태읽기(자료).놀이시작 ?? null;
  return Object.fromEntries(Object.entries(파일읽기(자료)).filter(([, v]) => (v.놀이시작 ?? null) === 지금));
};
export const 저장쓰기 = (자료: string, 곳: string, 닫힘: 학습닫힘): void =>
  새로쓰기(join(자료, 학습닫힘자리), JSON.stringify({ ...파일읽기(자료), [곳]: { ...닫힘, 놀이시작: 상태읽기(자료).놀이시작 ?? null } }, null, 2));

/**
 * 그 스테이지 학습이 닫혔나 — 남긴 것이 있으면 그것, 아니면 플레이로 센다. 클리어한 플레이 · 점수 최고 기록이 무향상상한 번 이어 안 오른 플레이에서 닫힌다.
 * 시뮬불가 · 못깸으로는 닫지 않는다. 시뮬불가는 시뮬로 이기는 안이 없다는 뜻일 뿐이라 가정을 고쳐 다음 플레이를 한다(2026-12-05 사용자 결정 · #16185 는 맞추기 2판 만에 시뮬불가로 닫혔다). 저장한 닫힘도 이 둘만 쓴다
 */
export function 학습닫힘셈(줄들: readonly 줄[], 기록들: readonly 판기록[], 곳: string, 저장: Readonly<Record<string, 학습닫힘>> = {}): 학습닫힘 | null {
  const 앞 = 저장[곳];
  if (앞 !== undefined && (앞.까닭 === '클리어' || 앞.까닭 === '점수 무향상')) return 앞;
  const 들 = 곳플레이들(줄들, 기록들, 곳);
  let 최고 = -Infinity;
  let 안오름 = 0;
  for (const p of 들) {
    if (p.결 === '깸') return { 까닭: '클리어', 마지막판: p.기록.이름 };
    // 점수를 못 읽은 플레이는 나아갔는지 모른다 — 안 센다(게이트가 점수 자리를 고치게 막는다)
    if (p.점수 === null) continue;
    if (p.점수 > 최고) [최고, 안오름] = [p.점수, 0];
    else if (++안오름 >= 무향상상한) return { 까닭: '점수 무향상', 마지막판: p.기록.이름 };
  }
  return null;
}

const 학습판인가 = (p: 곳플레이, 닫힘: 학습닫힘): boolean => 닫힘.마지막판 !== null && p.기록.이름 <= 닫힘.마지막판;
export const 측정플레이들 = (들: readonly 곳플레이[], 닫힘: 학습닫힘): 곳플레이[] => 들.filter((p) => !학습판인가(p, 닫힘));

/** 학습 플레이 가운데 가장 좋은 것 — 클리어가 먼저, 그다음 점수. 같으면 먼저 한 것 */
export function 최고플레이(들: readonly 곳플레이[], 닫힘: 학습닫힘): 곳플레이 | null {
  const 값 = (p: 곳플레이): [number, number] => [p.결 === '깸' ? 1 : 0, p.점수 ?? -Infinity];
  return 들.filter((p) => 학습판인가(p, 닫힘)).reduce<곳플레이 | null>((a, p) => (a === null || 값(p)[0] > 값(a)[0] || (값(p)[0] === 값(a)[0] && 값(p)[1] > 값(a)[1]) ? p : a), null);
}

/**
 * 계산 줄 data JSON 의 작전 — 시뮬 모델 해시 · 입력 파일 해시 · 세계 코드 해시. 같은 작전인지 같은작전으로 본다(손 시간만 다시 잰 계산은 같은 작전이다).
 * 입력 파일 글만 다른 계산(출발 물음만 변경)을 다른 작전으로 받았다(#16192). 그래서 둘 다 모델 해시가 있으면 그것으로 보고, 한쪽이 옛 줄이면 입력 파일 해시로 본다
 */
interface 작전 { 모델: string | null; 파일: string; 세계: string }
const 작전읽기 = (data: unknown): 작전 | null => {
  const 입 = 객체(객체(data).입력);
  return 글인가(입.해시) ? { 모델: 글인가(입.모델해시) ? 입.모델해시 : null, 파일: 입.해시, 세계: 글인가(객체(입.세계).해시) ? (객체(입.세계).해시 as string) : '' } : null;
};
const 같은작전 = (a: 작전 | null, b: 작전 | null): boolean =>
  a !== null && b !== null && a.세계 === b.세계 && (a.모델 !== null && b.모델 !== null ? a.모델 === b.모델 : a.파일 === b.파일);
const 기록작전 = (r: 판기록, k: string): 작전 | null => {
  const 글 = r.값기록?.계산?.[k];
  if (글 === undefined) return null;
  try { return 작전읽기(JSON.parse(글)); } catch { return null; }
};
/** 계획이 쓴 시뮬 계산 줄 — 자리 계산 줄은 작전이 아니라 학습검사 · 작전 비교에서 뺀다 */
const 계산들 = (쓸것: readonly string[], 줄들: readonly 줄[]): { 열쇠: string; 줄: 줄 }[] =>
  쓸것.flatMap((k) => { const x = 줄들.find((y) => y.key === k && y.learned !== null && y.kind === 'CALC' && 객체(칸(y).결과).계산 === '시뮬'); return x === undefined ? [] : [{ 열쇠: k, 줄: x }]; });

/** 진 플레이의 웨이브마다 시뮬 예측과 실제 — 회고에 틀린 가정 하나를 적을 재료. 볼값연결 이름으로 2초 기록을 읽는다 */
export function 웨이브비교글(r: 판기록): string[] {
  return Object.entries(r.값기록?.계산 ?? {}).flatMap(([k, 글]) => {
    let d: Record<string, unknown>;
    try { d = 객체(JSON.parse(글)); } catch { return []; }
    const 연결 = 객체(객체(d.입력).볼값연결);
    const 이름 = (x: string): string | undefined => (글인가(연결[x]) ? (연결[x] as string) : undefined);
    const 웨 = 이름('웨이브');
    if (웨 === undefined) return [];
    const 때 = r.값기록?.때 ?? [];
    let 누적 = 0;
    return [`${k} 예측 vs 실제(웨이브 끝)`, ...목록(객체(d.결과).웨이브).map((w, i) => {
      const 예 = 객체(w);
      누적 += typeof 예.처치 === 'number' ? 예.처치 : 0;
      const 끝 = [...때].reverse().find((t) => t.값[웨] === i + 1)?.값;
      const 실 = (x: string): string => { const n = 이름(x); const v = n === undefined || 끝 === undefined ? null : (끝[n] ?? null); return v === null ? '못 읽음' : String(v); };
      return `  ${String(예.이름 ?? `${i + 1}웨이브`)} 지킬것 예측 ${String(예.끝지킬것)} · 실제 ${끝 === undefined ? '못 감' : 실('지킬것')} / 재화 예측 ${String(예.끝재화)} · 실제 ${끝 === undefined ? '-' : 실('재화')} / 누적 처치 예측 ${누적} · 실제 ${끝 === undefined ? '-' : 실('처치')}`;
    })];
  });
}

/**
 * 학습 플레이 전에 본다 — 막을 까닭 글이나 null.
 * ① STAGE data.점수 자리 ② 계획이 쓴 계산 줄의 학습검사(값연결 · 규칙커버 · 작전표) ③ 그 스테이지 마지막 학습 플레이가 졌으면 회고 data.가정 과 다른 작전
 */
export function 학습계획막기(계획: { 곳: string; 쓸것?: readonly string[] }, 줄들: readonly 줄[], 기록들: readonly 판기록[], 이어판: boolean): string | null {
  const 곳줄 = 곳줄들(줄들).find((x) => x.key === 계획.곳);
  const 점 = 점수자리읽기(칸(곳줄));
  if (점 === null) return `${계획.곳} STAGE 에 data.점수 { 주소, 칸? } 를 먼저 적는다 — 판이 끝날 때 그 스테이지 점수(결과 창 총점 · 없으면 웨이브 · 진척 숫자)를 읽는 자리다. 학습은 클리어하거나 이 점수 최고 기록이 ${무향상상한}번 이어 안 오르면 닫힌다`;
  if (typeof 점 === 'string') return 점;
  for (const { 열쇠, 줄: x } of 계산들(계획.쓸것 ?? [], 줄들)) {
    const 검 = 객체(객체(칸(x).결과).학습검사);
    if (Object.keys(검).length === 0) return `${열쇠} 는 학습검사(값연결 · 규칙커버 · 작전표)가 없는 옛 계산이다 — \`npx tsx scripts/authoring-game-calc.ts <입력>\` 로 다시 계산해 찍힌 줄로 고친다`;
    const 들 = (k: string): string[] => 목록(검[k]).filter(글인가);
    if (들('연결안함').length > 0) return `${열쇠} 의 숫자 ${들('연결안함').length}칸(${들('연결안함').slice(0, 5).join(' · ')})을 AI 가 손으로 적었다 — 입력 값연결 에 출처("값파일:<종류>#<칸>" · "빌드 데이터:<타입>#<필드>")를 적어 계산기가 데이터에서 채우게 하고 다시 계산한다`;
    if (들('규칙빠짐').length > 0) return `${열쇠} 의 입력 규칙커버 에 지도 규칙 ${들('규칙빠짐').length}줄(${들('규칙빠짐').slice(0, 5).join(' · ')})이 없다 — 규칙마다 시뮬 어디에 넣었는지(세계 코드 · 아이템 · 회복 · 캐릭터 값), 안 넣었으면 왜 이 작전에 필요 없는지 한 줄씩 적고 다시 계산한다`;
    if (검.작전표어긋남 === null) return `${열쇠} 의 입력에 작전표가 없다 — 웨이브마다 끝 지킬것 · 처치 · 끝 재화를 숫자로 예측하고 근거(누가 어디서 잡나 · 무엇을 어디에 몇 레벨 · 걷는 시간)를 한 줄 적은 뒤 다시 계산한다`;
    if (들('작전표어긋남').length > 0) return `${열쇠} 의 작전표가 시뮬과 다르다(${들('작전표어긋남').slice(0, 4).join(' · ')}) — 플레이 전에 어느 쪽이 틀렸나 찾는다. 작전표 계산이 틀렸으면 작전표를, 시뮬 입력 · 세계 코드에 빠진 규칙이면 그것을 고쳐 다시 계산한다`;
  }
  if (이어판) return null;
  const 끝 = 곳플레이들(줄들, 기록들, 계획.곳).at(-1);
  if (끝 === undefined) return null;
  if (끝.점수 === null) return `${끝.기록.이름} 에서 스테이지 점수를 못 읽었다 — ${계획.곳} STAGE data.점수 { 주소, 칸? } 가 판이 끝날 때 숫자로 읽히는 자리인지 그 기록의 끝 글로 확인해 고친다. 결과 창 글자는 칸 없이(또는 …text 칸) 적어야 끝 글에서도 읽힌다(점수로 학습이 닫힌다)`;
  if (끝.결 !== '짐') return null;
  const 회고 = 칸(줄들.find((x) => x.key === `${회고머리}${끝.기록.이름}` && x.learned !== null));
  const 가정 = 객체(회고.가정);
  // 끊겨 이어 부른 플레이는 앞 조각의 2초 기록부터 잇는다 — 마지막 조각만 보면 앞 웨이브가 못 감으로 나온다
  const 조각들 = 플레이조각(앞조각들(기록들), 끝.기록);
  const 표 = 웨이브비교글({ ...끝.기록, 값기록: { ...끝.기록.값기록!, 때: 조각들.flatMap((x) => x.값기록?.때 ?? []) } });
  if (!글인가(가정.틀린것) || !글인가(가정.고침)) return [`${끝.기록.이름} 에서 졌다 — 회고(${회고머리}${끝.기록.이름}) data.가정 { 틀린것, 고침 } 에 웨이브마다 예측과 실제를 비교해 틀린 가정 하나와 그래서 고친 곳(입력 경로 · 세계 코드 · 작전표)을 적어야 다음 플레이가 열린다`, ...표].join('\n');
  const 쓸 = 계산들(계획.쓸것 ?? [], 줄들);
  // 진 플레이에도 있던 시뮬 계산 줄이 하나도 안 바뀌었으면 같은 작전이다 — 다른 계산 줄을 덧붙여도 같은 작전이다
  const 견줄 = 쓸.filter(({ 열쇠 }) => 기록작전(끝.기록, 열쇠) !== null);
  const 같은 = 견줄.filter(({ 열쇠, 줄: x }) => 같은작전(기록작전(끝.기록, 열쇠), 작전읽기(칸(x))));
  if (견줄.length > 0 && 같은.length === 견줄.length) return `${같은.map((x) => x.열쇠).join(' · ')} 의 입력이 진 플레이 ${끝.기록.이름} 와 같다 — 같은 작전을 다시 하지 않는다. 회고의 가정(${String(가정.틀린것).slice(0, 60)})대로 입력 · 세계 코드를 고쳐 다시 계산한다(작전마다 입력 파일을 새 이름으로 두면 가장 좋은 작전을 측정 때 다시 쓸 수 있다)`;
  return null;
}

/** 측정 플레이 전에 본다 — 가장 좋은 학습 플레이가 쓴 작전(시뮬 계산 줄 입력 모두)과 같은 작전이어야 한다. 막을 까닭 글이나 null */
export function 측정계획막기(계획: { 쓸것?: readonly string[] }, 줄들: readonly 줄[], 최고: 곳플레이 | null): string | null {
  const 앞계산 = Object.fromEntries(Object.entries(최고?.기록.값기록?.계산 ?? {}).filter(([, 글]) => { try { return 객체(객체(JSON.parse(글)).결과).계산 === '시뮬'; } catch { return false; } }));
  if (최고 === null || Object.keys(앞계산).length === 0) return null;
  const 쓸 = 계산들(계획.쓸것 ?? [], 줄들);
  const 맞음 = Object.keys(앞계산).every((k) => { const 앞 = 기록작전(최고.기록, k); const x = 쓸.find((c) => c.열쇠 === k); return x !== undefined && 같은작전(앞, 작전읽기(칸(x.줄))); });
  if (맞음) return null;
  const 파일들 = Object.values(앞계산).map((글) => { try { return String(객체(객체(JSON.parse(글)).입력).파일 ?? ''); } catch { return ''; } }).filter(글인가);
  return `측정은 학습에서 가장 좋았던 작전으로 한다 — ${최고.기록.이름}(${최고.결 === '깸' ? '클리어' : `점수 ${최고.점수 ?? '못 읽음'}`})가 쓴 계산 줄(${Object.keys(앞계산).join(' · ')} · 입력 ${파일들.join(' · ') || '?'})을 그 입력 그대로 다시 계산해 계획 data.쓸것 에 넣는다`;
}
