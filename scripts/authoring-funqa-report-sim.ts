// fun QA 리포트의 상세(sim) 만들기. 시뮬 결과(맵결과)를 [fun QA] 화면이 시안대로 그리는 형태(funQaSim.ts 시뮬상세)로 옮긴다. 값은 다시 계산하지 않는다 (결정 47 · 2026-12-08 사용자 "시안대로")
import { type 시뮬배움, type 시뮬상세, type 시뮬실제, type 시뮬칸, type 시뮬팀, 시뮬상한 } from '../apps/admin/src/authoring/funQaSim.js';

import type { 맵결과, 칸결과, 팀결과 } from './authoring-funqa-sim.js';

const 상 = 시뮬상한;
const 팀차례 = (a: 시뮬팀, b: 시뮬팀): number => Number(b.result !== 'fail') - Number(a.result !== 'fail') || b.rate - a.rate || b.reached - a.reached;

function 팀줄(t: 팀결과, 웨이브수: number): 시뮬팀 {
  return {
    team: t.팀,
    result: t.건너뜀 !== undefined ? 'skip' : t.이김 ? 'clear' : 'fail',
    rate: t.견고,
    reached: t.건너뜀 !== undefined || t.이김 ? 웨이브수 : t.최선웨이브,
    power: t.배수,
  };
}

function 칸줄(칸: 칸결과, 실제: 시뮬실제 | undefined): 시뮬칸 | null {
  const 최선 = 칸.최선;
  if (최선 === null) return null;
  const 최선팀 = 칸.팀들.find((t) => t.건너뜀 === undefined && t.팀.join('+') === 최선.팀.join('+'));
  const 수 = (v: number | string | undefined): number => (typeof v === 'number' ? v : 0);
  return {
    stage: `${칸.맵}@${칸.인원}P`,
    waves: 칸.웨이브수,
    reached: 최선.이김 ? 칸.웨이브수 : 최선.웨이브.length,
    // 진 작전은 무너진 웨이브를 0 점으로 끝낸다. 웨이브 목록에는 넘긴 웨이브만 있다
    hp: [...최선.웨이브.map((w) => w.지킬것), ...(최선.이김 ? [] : [0])].slice(0, 상.웨이브),
    teams: 칸.팀들.map((t) => 팀줄(t, 칸.웨이브수)).sort(팀차례).slice(0, 상.팀),
    plants: 최선.배치.slice(0, 상.설치).map((p) => ({ cat: p.누구, kind: p.종류, level: p.레벨, at: p.자리 })),
    actions: 최선.행동.slice(0, 상.캐릭터).map((h, k) => ({
      cat: k,
      name: String(h['캐릭터'] ?? 최선.팀[k]),
      role: 최선팀?.역할[k]?.역할 ?? '-',
      lane: 최선팀?.역할[k]?.담당 ?? '-',
      attack: 수(h['공격']), plant: 수(h['놓기']), grow: 수(h['키우기']), feed: 수(h['먹이']), pick: 수(h['줍기']),
    })),
    loadouts: 칸.식물.slice(0, 상.캐릭터).map((p) => ({ cat: p.캐릭터번호, name: p.캐릭터, ranks: p.순위.slice(0, 상.순위).map((r) => ({ loadout: r.설치물, clear: r.이김, rate: r.견고, reached: r.이김 ? 칸.웨이브수 : r.웨이브 })) })),
    shared: 최선.공유 === null ? null : { clear: 최선.공유.이김, reached: 최선.공유.이김 ? 칸.웨이브수 : 최선.공유.웨이브 },
    ...(실제 === undefined ? {} : { actual: { ...실제, hp: 실제.hp.slice(0, 상.웨이브) } }),
    // 비율은 반올림하지 않는다 — 검사가 합이 진 비율(1 - wins / runs)을 넘지 않는지 본다
    ...(칸.몬테 === null ? {} : { mc: { runs: 칸.몬테.회수, wins: 칸.몬테.이김, waveLoss: 칸.몬테.웨이브짐.map((x) => x / 칸.몬테!.회수) } }),
  };
}

/** 모든 칸이 건너뛴 칸(최선 없음)이면 그 칸은 cells 에 없다 — 화면이 "건너뛴 칸" 안내를 낸다. 실제들은 맵 키마다 1P 칸의 실제 플레이 결과, 배움은 게임 규칙 배우기 결과다(결정 48) */
export function 시뮬상세만들기(결과들: readonly 맵결과[], 실제들: ReadonlyMap<string, 시뮬실제> = new Map(), 배움?: 시뮬배움): 시뮬상세 {
  return {
    maps: 결과들.slice(0, 상.맵).map((r) => ({
      key: r.맵,
      baseHp: r.지킬것.체력,
      base: r.지킬것.자리,
      paths: r.길.slice(0, 상.길).map((g) => ({ name: g.이름, points: g.점들.slice(0, 상.점) })),
    })),
    cells: 결과들.slice(0, 상.맵).flatMap((r) => r.칸들.flatMap((칸) => { const 줄 = 칸줄(칸, 칸.인원 === 1 ? 실제들.get(r.맵) : undefined); return 줄 === null ? [] : [줄]; })),
    ...(배움 === undefined ? {} : { learn: 배움 }),
  };
}
