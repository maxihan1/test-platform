// fun QA 작전 탐색의 결과 형태와 탐색기 없이 도는 도우미 — 팀 순위 · 이웃 팀 작전 옮기기 · 최적 배치 (authoring-funqa-sim.ts 가 300줄을 넘어 나눴다 · 도메인/게임-플레이 "fun QA 작성" "시뮬레이션")
import type { 규칙 } from '@platform/kit/gameplay';

import type { 몬테결과 } from './authoring-funqa-mc.js';

export const 역할들 = ['공격수', '심기', '둘다'] as const;
export type 역할 = (typeof 역할들)[number];

/** 정책 — 휴리스틱 작전(1P · 팀)이면 순서 · 고르기 · 문턱 · 공반경 대신 이 정책을 쓴다(kit 휴리스틱고르기 · FQS-F3-01). 다른 값(조합 · 담당 · 자리끔 · 줍기순서 · 자리무게)은 그 팀이 찾은 작전 것이다 */
export interface 작전 { 조합: number; 역할: 역할; 담당: number; 순서: number[]; 고르기: Record<number, '높은' | '낮은' | undefined>; 문턱: Record<string, number>; 자리끔: boolean[]; 줍기순서: '줍기먼저' | '공격먼저'; 자리무게: number; 공반경: number | undefined; 정책?: 규칙[] }
export interface 팀결과 { 인원: number; 팀: string[]; 이김: boolean; 견고: number; 배수: number | null; 점: number; 무작위승률: number; 무작위최고점: number; 최선웨이브: number; 짐: string | null; 실행수: number; 역할: { 캐릭터: string; 역할: 역할; 설치물: string; 담당: string }[]; 작전?: 작전[]; 건너뜀?: string; /** 몬테카를로 비교에서 휴리스틱 작전이 이겨 작전을 그것으로 바꿨으면 그 이름. 견고 · 배수 · 점은 찾은 작전 값이다 */ 휴리스틱?: string }
export interface 칸결과 {
  맵: string; 인원: number; 웨이브수: number; 팀들: 팀결과[];
  식물: { 캐릭터번호: number; 캐릭터: string; 역할: 역할; 순위: { 설치물: string; 이김: boolean; 견고: number; 웨이브: number }[] }[];
  최선: {
    팀: string[]; 이김: boolean; 웨이브: { 이름: string; 지킬것: number; 초: number; 처치: number }[]; 행동: Record<string, number | string>[];
    /** 심은 설치물과 키운 레벨 — [fun QA] 화면 최적 배치. 누구는 0 부터 */
    배치: { 누구: number; 종류: string; 자리: [number, number]; 레벨: number }[];
    /** 같은 작전을 재화를 팀이 같이 쓰게 다시 실행한 결과. 1P 는 null (자원 공유 비교) */
    공유: { 이김: boolean; 웨이브: number } | null;
  } | null;
  /** 최선 작전을 도우미 실력 분포로 실행한 몬테카를로. 도우미 실력을 재지 못했으면 null(결정 48) */
  몬테: 몬테결과 | null;
}
/** 맵 하나를 시뮬하는 데 쓴 초. 몬테카를로는 팀몬테 호출 전체(휴리스틱 거름 비교 포함), 탐색은 그 밖의 전부다. 결과 · 리포트 · 작전 저장에 섞이지 않게 결과 파일 옆 시간 파일에 따로 싣는다 */
export interface 시간기록 { 탐색초: number; 몬테초: number }
/** 맵 완료 알림 끝에 붙일 글. 시간 파일이 없거나(옛 결과) 값이 수가 아니면 붙이지 않는다 */
export function 시간글(시간: Partial<시간기록> | null): string {
  if (시간 === null || !Number.isFinite(시간.탐색초) || !Number.isFinite(시간.몬테초)) return '';
  const 분 = (초: number): string => (초 / 60).toFixed(1);
  return ` · 탐색 ${분(시간.탐색초!)}분 · 몬테카를로 ${분(시간.몬테초!)}분`;
}
export interface 맵결과 {
  맵: string; 칸들: 칸결과[];
  /** 모델의 적 길 · 지킬 대상 — [fun QA] 화면 최적 배치 · 웨이브별 거점 HP 세로축 */
  길: { 이름: string; 점들: [number, number][] }[];
  지킬것: { 자리: [number, number]; 체력: number };
}

/** 고양이 한 마리만 다른 같은 인원 팀이면 이긴 작전을 그 팀 자리 순서로 옮긴다. 같은 캐릭터는 그 작전을, 바뀐 자리는 빠진 캐릭터의 작전을 받는다 */
export function 이웃작전(w: Pick<팀결과, '팀' | '작전'>, 구성: readonly string[]): 작전[] | null {
  if (w.작전 === undefined || w.팀.length !== 구성.length) return null;
  const 남 = w.팀.map((c, k) => ({ c, a: w.작전![k]! }));
  const 맞춤 = 구성.map((c) => { const i = 남.findIndex((x) => x.c === c); return i < 0 ? undefined : 남.splice(i, 1)[0]!.a; });
  return 남.length === 1 ? 맞춤.map((a) => a ?? 남[0]!.a) : null;
}

/**
 * 진 팀을 고양이 한 마리만 다른 이긴 팀의 작전에서 다시 찾는다. 팀마다 탐색이 따로라 이웃 팀이 이긴 작전을 못 찾고 끝나,
 * 능력이 같거나 나은 캐릭터로 바꾼 팀이 지는 일이 있었다(#16831 57쌍). 다시 찾은 결과가 순위로 앞서면 변경한다
 */
export function 이웃다시찾기(결과들: 팀결과[], 다시: (구성: string[], 씨앗들: 작전[][], 앞: 팀결과) => 팀결과): 팀결과[] {
  return 결과들.map((r) => {
    if (r.이김) return r;
    const 씨앗들 = 결과들.filter((w) => w.이김).flatMap((w) => { const a = 이웃작전(w, r.팀); return a === null ? [] : [a]; });
    if (씨앗들.length === 0) return r;
    const 새 = 다시(r.팀, 씨앗들, r);
    // 진 결과끼리는 배수가 점보다 앞서 순위가 정해져, 점이 무작위 기준선 아래인 결과로 변경하면 결과 · 기준선 검사에 걸린다
    return 순위(새, r) < 0 && 새.점 >= r.무작위최고점 ? 새 : { ...r, 실행수: 새.실행수 };
  });
}

export const 순위 = (x: 팀결과, y: 팀결과): number => Number(y.이김) - Number(x.이김) || y.견고 - x.견고 || (x.배수 ?? 999) - (y.배수 ?? 999) || y.점 - x.점;

/** 놓기로 심은 자리마다 레벨 1, 키우기는 같은 종류 중 가장 가까운 자리를 한 단계 올린다 (12-08 시험 mc-best 와 같은 셈) */
export function 배치(r: { 행동기록: { 누구: number; 행동: string; 대상?: string; 자리?: readonly number[]; 됨?: boolean }[] }): NonNullable<칸결과['최선']>['배치'] {
  const 탑: NonNullable<칸결과['최선']>['배치'] = [];
  for (const x of r.행동기록) {
    if (!x.됨 || x.자리 === undefined || x.대상 === undefined) continue;
    const 자리: [number, number] = [x.자리[0]!, x.자리[1]!];
    if (x.행동 === '놓기') 탑.push({ 누구: x.누구, 종류: x.대상, 자리, 레벨: 1 });
    if (x.행동 === '키우기') {
      const 가까운 = 탑.filter((v) => v.종류 === x.대상).sort((a, b) => Math.hypot(a.자리[0] - 자리[0], a.자리[1] - 자리[1]) - Math.hypot(b.자리[0] - 자리[0], b.자리[1] - 자리[1]))[0];
      if (가까운 !== undefined) 가까운.레벨 += 1;
    }
  }
  return 탑;
}
