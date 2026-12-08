// fun QA 리포트의 상세(sim) 만들기 — 시뮬 결과(맵결과)를 [fun QA] 화면이 시안대로 그리는 형태(funQaSim.ts 시뮬상세)로 옮긴다. 값은 다시 계산하지 않는다 (결정 47 · 2026-12-08 사용자 "시안대로")
import type { 시뮬상세, 시뮬칸, 시뮬팀 } from '../apps/admin/src/authoring/funQaSim.js';

import type { 맵결과, 칸결과, 팀결과 } from './authoring-funqa-sim.js';

const 점상한 = 300;

function 팀줄(t: 팀결과, 웨이브수: number): 시뮬팀 {
  return {
    team: t.팀,
    result: t.건너뜀 !== undefined ? 'skip' : t.이김 ? 'clear' : 'fail',
    rate: t.견고,
    reached: t.건너뜀 !== undefined || t.이김 ? 웨이브수 : t.최선웨이브,
    power: t.배수,
  };
}

function 칸줄(칸: 칸결과): 시뮬칸 | null {
  const 최선 = 칸.최선;
  if (최선 === null) return null;
  const 최선팀 = 칸.팀들.find((t) => t.건너뜀 === undefined && t.팀.join('+') === 최선.팀.join('+'));
  const 수 = (v: number | string | undefined): number => (typeof v === 'number' ? v : 0);
  return {
    stage: `${칸.맵}@${칸.인원}P`,
    waves: 칸.웨이브수,
    reached: 최선.이김 ? 칸.웨이브수 : 최선.웨이브.length,
    hp: 최선.웨이브.map((w) => w.지킬것),
    teams: 칸.팀들.map((t) => 팀줄(t, 칸.웨이브수)),
    plants: 최선.배치.map((p) => ({ cat: p.누구, kind: p.종류, level: p.레벨, at: p.자리 })),
    actions: 최선.행동.map((h, k) => ({
      cat: k,
      name: String(h['캐릭터'] ?? 최선.팀[k]),
      role: 최선팀?.역할[k]?.역할 ?? '-',
      lane: 최선팀?.역할[k]?.담당 ?? '-',
      attack: 수(h['공격']), plant: 수(h['놓기']), grow: 수(h['키우기']), feed: 수(h['먹이']), pick: 수(h['줍기']),
    })),
    loadouts: 칸.식물.map((p) => ({ cat: p.캐릭터번호, name: p.캐릭터, ranks: p.순위.map((r) => ({ loadout: r.설치물, clear: r.이김, rate: r.견고, reached: r.이김 ? 칸.웨이브수 : r.웨이브 })) })),
    shared: 최선.공유 === null ? null : { clear: 최선.공유.이김, reached: 최선.공유.이김 ? 칸.웨이브수 : 최선.공유.웨이브 },
  };
}

/** 모든 칸이 건너뛴 칸(최선 없음)이면 그 칸은 cells 에 없다 — 화면이 "건너뛴 칸" 안내를 낸다 */
export function 시뮬상세만들기(결과들: readonly 맵결과[]): 시뮬상세 {
  return {
    maps: 결과들.map((r) => ({
      key: r.맵,
      baseHp: r.지킬것.체력,
      base: r.지킬것.자리,
      paths: r.길.map((g) => ({ name: g.이름, points: g.점들.slice(0, 점상한) })),
    })),
    cells: 결과들.flatMap((r) => r.칸들.flatMap((칸) => { const 줄 = 칸줄(칸); return 줄 === null ? [] : [줄]; })),
  };
}
