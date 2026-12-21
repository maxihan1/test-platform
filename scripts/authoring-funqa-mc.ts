// fun QA 몬테카를로 — 칸의 최선 작전을 규칙 확인 측정에서 잰 도우미 실력 분포로 여러 번 실행해 클리어 수와 웨이브마다 진 회차 수를 낸다 (도메인/게임-플레이 "시뮬레이션" · 결정 48)
// 회차 뽑기는 사람 싱크 도구(scripts/funqa-sync/montecarlo.ts)와 같다 — 측정 기록 하나를 고르고 그 행동을 복원 추출해 손 시간 · 걷기 속도를 다시 잰다
import { join } from 'node:path';

import { type 걷는거리, type 모델, type 캐릭터작전, type 행동, 난수만들기, 돌리기여럿, 복원추출, 손셈, 첫웨이브당기기 } from '@platform/kit/gameplay';

import { 읽기 } from './authoring-funqa-design.js';

/** 측정 기록 · 도우미 실력은 에이전트(root) 폴더에 둔다 — 되묻는 설계 세션(자식 계정)이 읽기만 하고 기록을 바꿔 엔진 싱크를 맞추지 못하게 */
export const 측정폴더 = 'funqa-measure';
export const 손파일 = (자료: string): string => join(자료, 측정폴더, '손.json');

/** 도우미 실력 표본 — 측정한 맵마다 행동기록과 첫 행동부터 첫 적까지 여유(초). 측정 기록의 첫 캐릭터(설계서 캐릭터들[0])가 한 플레이다 */
export interface 손표본 { 판들: { 맵: string; 행동들: 행동[]; 첫여유초?: number }[] }

/** 에이전트가 쓴 손 표본 — 없거나 행동이 없으면 빈 목록(도우미 실력을 재지 못한 측정) */
export function 손표본읽기(자료: string): 손표본['판들'] {
  const v = 읽기<손표본>(손파일(자료));
  return Array.isArray(v?.판들) ? v.판들.filter((p) => typeof p?.맵 === 'string' && Array.isArray(p.행동들) && p.행동들.length > 0) : [];
}

export interface 몬테결과 { 회수: number; 이김: number; /** 웨이브마다 그 웨이브에서 진 회차 수 */ 웨이브짐: number[] }

const 가운데 = (들: readonly number[]): number | undefined => (들.length === 0 ? undefined : [...들].sort((a, b) => a - b)[Math.floor(들.length / 2)]);

/**
 * 몬테카를로 — 회차마다 표본 판 하나를 고르고 그 행동을 복원 추출해 손셈으로 손 시간(안 된 시도에 쓴 시간 포함 · 된 비율이 여기 실린다) · 걷기 속도를 다시 낸다.
 * 걷기는 잰 속도 / 기준걷기(측정한 캐릭터의 설계 걷기) 배를 캐릭터마다 곱한다. 걸은 시간이 짧아 속도가 안 나온 회차는 판별 속도의 가운데 값이다.
 * 고른 판이 이 맵 측정이면 첫 웨이브를 그 여유에 맞춰 당긴다. 팀은 부르는 쪽이 모델 · 걷기 배로 캐릭터 작전을 만든다. 걷기는 시뮬과 같은 걷는 거리(격자 길찾기)다
 */
export function 몬테실행(m: 모델, 맵: string, 판들: 손표본['판들'], 회수: number, 씨: number, 기준걷기: number, 팀: (m: 모델, 걷기배: number) => 캐릭터작전[], 걷기?: 걷는거리): 몬테결과 {
  const 난수 = 난수만들기(씨);
  const 판속도 = 가운데(판들.flatMap((p) => { const s = 손셈(p.행동들)?.걷기속도; return s === undefined ? [] : [s]; }));
  const 웨이브짐 = m.웨이브.map(() => 0);
  let 이김 = 0;
  for (let i = 0; i < 회수; i += 1) {
    const 판 = 판들[Math.floor(난수() * 판들.length)]!;
    const 잰 = 손셈(복원추출(판.행동들, 난수));
    const 걸음 = 잰?.걷기속도 ?? 판속도;
    const mm: 모델 = { ...m, 웨이브: 첫웨이브당기기(m.웨이브, 판.맵 === 맵 ? 판.첫여유초 : undefined), ...(잰 === null ? {} : { 손: { 행동초: 잰.행동초, ...(잰.종류별 === undefined ? {} : { 종류별: 잰.종류별 }) } }) };
    const r = 돌리기여럿(mm, 팀(mm, 걸음 === undefined || 기준걷기 <= 0 ? 1 : 걸음 / 기준걷기), false, 걷기);
    if (r.이김) 이김 += 1;
    // 진 웨이브는 엔진이 준 진 순간의 웨이브다(사람 싱크 도구와 같은 기준 · 웨이브가 겹치는 게임). 이름을 못 찾으면 넘긴 웨이브 수로 센다
    else if (웨이브짐.length > 0) {
      const k = r.짐 === undefined ? -1 : m.웨이브.findIndex((w) => w.이름 === r.짐!.웨이브);
      웨이브짐[Math.min(k >= 0 ? k : r.웨이브.length, 웨이브짐.length - 1)]! += 1;
    }
  }
  return { 회수, 이김, 웨이브짐 };
}
