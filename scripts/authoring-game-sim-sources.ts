// 시뮬 입력 수치의 근거 — 설치물 레벨 · 적 · 웨이브 값마다 값 파일 · 판 기록 · 측정 지도 줄 · 빌드 데이터 가운데 하나를 요구하고, 빌드 값만 쓴 칸을 가린다 (도메인/게임 §3.10 「게임 정보 먼저 쌓기」 ④)
// 16119 첫 맵은 입력의 공격 간격이 빌드 데이터 4초(판 8초) · 카운트다운이 다른 맵 28초(실제 15초)라 시뮬은 이긴다는데 판은 1웨이브에 졌다(2026-11-29 사용자 「빌드 데이터가 아니라 cli 로 확인한 데이터」 · 「첫 판만 막기」)
// 계산기(authoring-game-sim-run) · 판 여는 검사(authoring-learn-sim)가 같이 쓴다. 엔진 모델 칸 이름만 보고 게임 이름은 모른다
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { type 모델, 빌드머리 } from '@platform/kit/gameplay';
import { 지금지도 } from './authoring-game-find.js';
import { 게임자리 } from './authoring-game.js';
import { 값파일기록들 } from './authoring-learn-check.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

/** 측정 값을 담지 않는 줄 종류 — 근거로 받지 않는다(곳 · 계획 · 회고 · 물음 · 목표 · 계산 줄을 적어 근거를 채우지 못하게) */
export const 근거아닌종류 = new Set(['STAGE', 'TRIAL', 'PLAY', 'ASK', 'GOAL', 'CALC', 'KIND']);
export const 빌드글 = (자료: string): string | null => 안전히읽기(자료, 게임자리.빌드데이터, 200_000_000);
export const 빌드읽기 = (글: string | null): unknown => {
  if (글 === null) return undefined;
  try { return JSON.parse(글) as unknown; } catch { return undefined; }
};
/** 빌드 데이터에서 키가 그 이름과 꼭 같은 첫 값(묶음 안까지) — 글자 일부만 맞는 이름(「Speed」)을 받지 않는다 */
export function 빌드타입(o: unknown, 이름: string): unknown {
  if (이름 === '' || o === null || typeof o !== 'object') return undefined;
  if (!Array.isArray(o) && Object.hasOwn(o, 이름)) return (o as Record<string, unknown>)[이름];
  for (const v of Object.values(o)) {
    const 찾음 = 빌드타입(v, 이름);
    if (찾음 !== undefined) return 찾음;
  }
  return undefined;
}

export const 값파일머리 = '값파일:';
export const 판머리 = '판:';

/** 근거 하나가 맞나 — 값 파일 · 빌드 타입은 그 칸의 숫자가 그 안에 있어야 한다(없는 값 파일 · 남의 값 파일을 대고 빌드 값을 넣지 못하게), 판 기록은 있어야 하고, 지도 열쇠면 측정 줄이어야 한다. 지도없음 — 지도를 못 읽었다 */
export interface 근거판단 { 값파일값: (종류: string) => unknown; 판있나: (이름: string) => boolean; 빌드값: (타입: string) => unknown; 줄있나: (열쇠: string) => boolean; 지도없음?: true }

export function 자료근거판단(자료: string): 근거판단 {
  let 빌드: unknown;
  let 빌드읽음 = false;
  const 지도 = 지금지도(자료);
  const 값파일 = 값파일기록들(자료);
  return {
    값파일값: (종류) => 값파일.find((r) => r.값파일?.종류 === 종류)?.값파일?.칸,
    판있나: (이름) => /^[^/\\]+$/.test(이름) && existsSync(join(자료, 게임자리.조작기록, `${이름}.json`)),
    빌드값: (타입) => {
      if (!빌드읽음) [빌드, 빌드읽음] = [빌드읽기(빌드글(자료)), true];
      return 빌드타입(빌드, 타입);
    },
    줄있나: (열쇠) => (지도?.줄들 ?? []).some((x) => x.key === 열쇠 && x.learned !== null && !근거아닌종류.has(x.kind)),
    ...(지도 === null ? { 지도없음: true as const } : {}),
  };
}

/**
 * 근거가 있어야 하는 칸과 그 값 — 엔진 모델 칸 이름 기준(게임마다 같다). ponytail: 출현 수 · 간격 · 키우기 값 · 시작 재화는 아직 안 본다 — 판이 그 칸으로 어긋나면 넓힌다
 */
export function 근거칸값들(m: 모델): [string, number][] {
  return [
    ...Object.entries(m.설치물종류).flatMap(([이름, t]) => t.레벨.flatMap((l, i) => (['간격', '공격력', '사거리'] as const).map((k): [string, number] => [`설치물종류.${이름}.레벨.${i}.${k}`, l[k]]))),
    ...Object.entries(m.적종류).flatMap(([이름, e]) => (['체력', '속도', '닿으면피해', ...(e.끝초당피해 === undefined ? [] : ['끝초당피해' as const])] as const).map((k): [string, number] => [`적종류.${이름}.${k}`, e[k] as number])),
    ...m.웨이브.flatMap((w, i) => (['쉬는초', ...(w.시작초 === undefined ? [] : ['시작초' as const])] as const).map((k): [string, number] => [`웨이브.${i}.${k}`, w[k] as number])),
  ];
}
export const 근거칸들 = (m: 모델): string[] => 근거칸값들(m).map(([p]) => p);

/** 경로가 열쇠에 걸리나 — 열쇠는 그 칸이나 앞부분(「적종류.유령」)이고 조각 하나에 * 를 쓴다 */
const 걸리나 = (경로: string, 열쇠: string): boolean => {
  const 경 = 경로.split('.');
  const 열 = 열쇠.split('.');
  return 열.length <= 경.length && 열.every((x, i) => x === '*' || x === 경[i]);
};
const 별수 = (k: string): number => k.split('.').filter((x) => x === '*').length;
/** 가장 자세한 열쇠의 값 — 조각이 많은 쪽, 같으면 * 가 적은 쪽 */
const 찾기 = (경로: string, 표: Record<string, unknown>): unknown =>
  Object.keys(표).filter((k) => 걸리나(경로, k)).sort((a, b) => b.split('.').length - a.split('.').length || 별수(a) - 별수(b)).map((k) => 표[k])[0];
/** 값연결이 연결 안 한 칸을 가릴 때 같은 근거 찾기 규칙을 쓰게 내보낸다 */
export { 찾기 as 근거찾기 };

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const 처음 = (들: readonly string[]): string => `${들.slice(0, 10).join(' · ')}${들.length > 10 ? ` 외 ${들.length - 10}개` : ''}`;

const 숫자있음 = (o: unknown, 수: number): boolean => (typeof o === 'number' ? Math.abs(o - 수) < 1e-6 : o !== null && typeof o === 'object' && Object.values(o).some((v) => 숫자있음(v, 수)));

/** 칸 하나의 근거가 틀린 까닭 — 맞으면 null */
function 근거틀린까닭(근거: string, 값: number, 판단: 근거판단): string | null {
  if (근거.startsWith(값파일머리)) {
    const 칸 = 판단.값파일값(근거.slice(값파일머리.length).trim());
    return 칸 === undefined ? '그 값 파일이 없다' : 숫자있음(칸, 값) ? null : `그 값 파일에 ${값} 이 없다`;
  }
  if (근거.startsWith(판머리)) return 판단.판있나(근거.slice(판머리.length).trim()) ? null : '그 판 기록이 없다';
  if (근거.startsWith(빌드머리)) {
    const 타입 = 판단.빌드값(근거.slice(빌드머리.length).trim());
    return 타입 === undefined ? '빌드 데이터에 그 타입이 없다' : 숫자있음(타입, 값) ? null : `그 타입에 ${값} 이 없다`;
  }
  if (판단.줄있나(근거)) return null;
  return 판단.지도없음 === true ? '지도를 못 읽어 못 봤다 — 자료 폴더의 game-calc 안에서 다시 계산한다' : '측정 지도 줄이 아니다';
}

/**
 * 입력 `근거들 { "<경로>": "<근거>" }` 로 값마다 근거를 본다. 맞추기에 적은 칸은 판으로 맞춘 값이라 근거로 친다.
 * 빌드값칸 — 빌드 데이터 근거인 칸 · 막을칸 — 그 가운데 `판전못읽음 { "<경로>": "<사유>" }` 에 없는 칸(그 곳 첫 판 전에 읽어야 한다)
 */
export function 값근거보기(입력: Record<string, unknown>, m: 모델, 판단: 근거판단): { 빌드값칸: string[]; 막을칸: string[] } | { 틀림: string } {
  const 근거들 = 객체(입력.근거들);
  const 맞추기 = 객체(입력.맞추기);
  const 사유들 = 객체(입력.판전못읽음);
  const 꼴 = '시뮬 입력 근거들 은 { "<경로>": "<근거>" } 이다 — 경로는 칸이나 앞부분(조각 하나에 * — 예: 적종류.*.체력), 근거는 「값파일:<종류>」 · 「판:<판 기록 이름>」 · 측정 지도 줄 열쇠 · 「빌드 데이터:<타입 이름>」';
  if (Object.values(근거들).some((v) => !글인가(v)) || Object.values(사유들).some((v) => !글인가(v))) return { 틀림: `${꼴}. 판전못읽음 은 { "<경로>": "<판이 시작돼야 나와 미리 못 읽는 사유>" } 이다` };
  const 칸값들 = 근거칸값들(m);
  const 칸들 = 칸값들.map(([p]) => p);
  const 없음 = 칸들.filter((p) => 찾기(p, 근거들) === undefined && 찾기(p, 맞추기) === undefined);
  if (없음.length > 0) return { 틀림: `근거 없는 값 ${없음.length}칸(${처음(없음)}) — ${꼴}. 지침 본보기 · 다른 맵 값을 베끼지 않는다` };
  // 칸마다 그 칸이 고른 근거로 본다 — 값 파일 · 빌드 타입에는 그 칸의 숫자가 있어야 한다
  const 틀린 = 칸값들.flatMap(([p, 값]) => {
    if (찾기(p, 맞추기) !== undefined) return [];
    const 근거 = (찾기(p, 근거들) as string).trim();
    const 까닭 = 근거틀린까닭(근거, 값, 판단);
    return 까닭 === null ? [] : [`${p}: ${근거} — ${까닭}`];
  });
  if (틀린.length > 0) return { 틀림: `근거가 틀렸다 — ${처음(틀린)}` };
  const 빌드값칸 = 칸들.filter((p) => 찾기(p, 맞추기) === undefined && (찾기(p, 근거들) as string).trim().startsWith(빌드머리));
  return { 빌드값칸, 막을칸: 빌드값칸.filter((p) => 찾기(p, 사유들) === undefined) };
}

export const 빌드값글 = (칸들: readonly string[]): string => `빌드 값만 쓴 칸 ${칸들.length}(${처음(칸들)})`;
