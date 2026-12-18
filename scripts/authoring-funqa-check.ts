// fun QA 검사 — ② 출현 비교 · 엔진 건강(헛손질 비율 · 같은 작전 같은 결과 · 요구 전력 상한이면 첫 웨이브는 넘김 · 여러 캐릭터면 캐릭터 함수) · ③ 결과(최선 작전 다시 실행) · ④ 기준선(찾은 점수 ≥ 무작위 최고) (도메인/게임-플레이 "fun QA 작성" "검사 넷" · 결정 47)
import { type 모델, 세계만들기 } from '@platform/kit/gameplay';

import type { 설계, 선택 } from './authoring-funqa-design.js';
import { type 맵결과, 탐색기, 탐색값, 틀만들기 } from './authoring-funqa-sim.js';

/** 상한 · 판 수의 정본 */
export const 검사값 = { 건강판: 4, 헛손질상한: 0.3, 헛손질최소공격: 20 } as const;
/**
 * 규칙 확인 측정(결정 48)의 정본 — 측정 세션 시간 상한 · 맵마다 측정 횟수 · 엔진 싱크를 비교하는 간격(초) · 맞은 점의 허용(거점 최대 체력 비율) · 시각 여유(초) · 시뮬레이션으로 가는 엔진 싱크 문턱.
 * 비교 값은 사람 싱크 절차(5초마다 · 최대 체력 5% · 앞뒤 1초 · 95%)와 같다. 측정을 두 번 하는 것은 틀린 규칙 둘이 서로 가려 한 기록에서만 맞아 보이는 것을 잡으려는 것이다(2026-12-14 사용자 · LEFT-F1-90)
 * 시각 여유는 시뮬 예상이 2초 간격이고 PC 시계 보정도 2초 남짓 흔들려서 둔다. 거점이 초당 5 씩 깎이면 1초 어긋남이 5% 를 넘었다(FQS-F4-02)
 */
export const 규칙확인값 = { 마감ms: 60 * 60_000, 회수: 2, 간격초: 5, 허용: 0.05, 여유초: 1, 문턱: 0.95 } as const;

/** 출현 비교 허용(마릿수 · 초는 1초와 표의 5% 중 큰 것) · 새 적이 없으면 그만 재는 초(가장 긴 쉬는초 위에 더한다) · 재는 상한 초 */
export const 출현값 = { 마리: 1, 초: 1, 비: 0.05, 쉼더: 150, 상한초: 4000 } as const;

/**
 * 세계 코드를 처음부터 끝까지 0.1초씩 실행해 웨이브마다 나온 적 수와 첫~마지막 출현 초를 잰다. 적은 나오자마자 처치한다(체력 1 · 공격력 크게 · 지킬것은 안 무너지게).
 * 웨이브를 떼어 실행하면 세계 코드가 웨이브 번호로 찾는 표를 못 찾아 틀린 것처럼 보여서 처음부터 끝까지 실행한다(2026-12-17 실험)
 */
export function 출현재기(m0: 모델): { 마릿수: number; 초: number }[] {
  const m = structuredClone(m0);
  m.지킬것 = { ...m.지킬것, 체력: 1e9 };
  for (const e of Object.values(m.적종류)) e.체력 = 1;
  m.캐릭터 = { ...m.캐릭터, 공격: { 사거리: 1e6, 공격력: 1e9, 간격: 0.1 } };
  const s = 세계만들기(m);
  const 때 = new Map<number, { t: number; 웨: number }>();
  const 쉼 = 출현값.쉼더 + Math.max(0, ...m.웨이브.map((w) => w.쉬는초));
  let 끝t = 0;
  for (let i = 1; i <= 출현값.상한초 * 10; i += 1) {
    const t = i / 10;
    s.흘리기(t, m.캐릭터.자리[0], m.캐릭터.자리[1]);
    const 웨 = s.읽기().웨이브;
    for (const e of s.적들()) {
      if (!때.has(e.번호)) {
        때.set(e.번호, { t, 웨 });
        끝t = t;
      } else s.공격(e.번호, t, e.x, e.z);
    }
    if (s.끝내기(t) !== null || (때.size > 0 && t - 끝t > 쉼)) break;
  }
  const 웨별 = new Map<number, number[]>();
  for (const { t, 웨 } of 때.values()) 웨별.set(웨, [...(웨별.get(웨) ?? []), t]);
  return [...웨별.keys()].sort((a, b) => a - b).map((w) => {
    const 들 = 웨별.get(w)!;
    return { 마릿수: 들.length, 초: Math.round((Math.max(...들) - Math.min(...들)) * 10) / 10 };
  });
}

/** 출현 비교 — 맵마다 세계 코드가 낸 웨이브별 출현을 설계의 출현 표(값 파일 · 게임 코드로 계산)와 비교한다. 소심한 눈사람 2웨이브가 게임 36초 · 시뮬 236초였는데 검사를 통과했다(#16839) */
export function 출현걸림(자료: string, 설: 설계, 고른: 선택): string[] {
  const 틀림: string[] = [];
  for (const 맵 of 고른.maps) {
    const 표 = 설.출현[맵]?.웨이브 ?? [];
    let 잰: { 마릿수: number; 초: number }[];
    try {
      잰 = 출현재기(틀만들기(자료, 설, 맵).m);
    } catch (e) {
      틀림.push(`${맵}: 출현 비교로 세계 코드를 끝까지 실행하지 못했다 — ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }
    if (잰.length !== 표.length) 틀림.push(`${맵}: 세계 코드는 웨이브 ${잰.length}개에서 적을 냈는데 출현 표는 ${표.length}개다 — 세계 코드의 웨이브 넘김과 출현 표의 웨이브(혼자 할 때 건너뛰는 웨이브 등)를 게임 코드와 다시 비교한다`);
    표.forEach((w, i) => {
      const r = 잰[i];
      if (r !== undefined && (Math.abs(r.마릿수 - w.마릿수) > 출현값.마리 || Math.abs(r.초 - w.초) > Math.max(출현값.초, w.초 * 출현값.비))) {
        틀림.push(`${맵} ${i + 1}웨이브: 출현 표 ${w.마릿수}마리 · ${w.초}초, 세계 코드 ${r.마릿수}마리 · ${r.초}초 — 세계 코드의 출현 순서 · 간격과 출현 표 계산을 게임 코드와 다시 비교한다`);
      }
    });
  }
  return 틀림;
}

/**
 * 엔진 건강 검사(②) — 틀린 곳 글 목록. 맵마다 캐릭터별 무작위 작전 몇 판으로 본다.
 * 12-08 CAT 시험에서 헛손질 10연속 · 줍기가 공격을 가로챔 · 근거 없는 맞춘 값으로 가장 쉬운 맵도 1웨이브에서 진 것을 막는다
 */
export function 엔진걸림(자료: string, 설: 설계, 고른: 선택): string[] {
  const 틀림: string[] = [];
  for (const 맵 of 고른.maps) {
    let t: ReturnType<typeof 틀만들기>;
    try {
      t = 틀만들기(자료, 설, 맵);
    } catch (e) {
      틀림.push(`${맵}: 시뮬 모델을 못 만들었다 — ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }
    if (t.m.자리후보.length === 0) 틀림.push(`${맵}: 설치 자리 후보가 0개다 — 자리후보반경 · 심기 지도를 본다`);
    const 세 = Math.max(...고른.players) > 1 ? 세계만들기(t.m) : null;
    if (세 !== null && 세.캐릭터 === undefined) 틀림.push(`${맵}: 2P 이상을 골랐는데 세계 코드에 캐릭터(번호) 함수가 없다 — 캐릭터마다 재화 · 쿨을 나누지 못한다`);
    if (세 !== null && 세.자리들 === undefined) 틀림.push(`${맵}: 2P 이상을 골랐는데 세계 코드에 자리들(목록글) 함수가 없다 — 첫 캐릭터 자리만 보여 다른 캐릭터의 접촉 · 줍기가 빠진다`);
    const s = 탐색기(t, `건강:${맵}`);
    let 공격 = 0;
    let 헛 = 0;
    let 넘김 = false;
    for (const 캐 of 설.캐릭터들) {
      for (let i = 0; i < 검사값.건강판; i += 1) {
        const a = [s.무작위작전(true)];
        const r = s.실행([캐.이름], a);
        const 다시 = s.실행([캐.이름], a);
        if (r.이김 !== 다시.이김 || r.웨이브.length !== 다시.웨이브.length || r.행동기록.length !== 다시.행동기록.length) 틀림.push(`${맵}: 같은 작전을 두 번 실행했는데 결과가 다르다(${캐.이름}) — 세계 코드가 무작위 · 바깥 상태를 쓰는지 본다`);
        const 친 = r.행동기록.filter((x) => x.행동 === '공격');
        공격 += 친.length;
        헛 += 친.filter((x) => x.됨 === false).length;
        const 센 = s.실행([캐.이름], a, 탐색값.배수상한);
        넘김 ||= 센.이김 || 센.웨이브.length > 0;
      }
    }
    if (공격 >= 검사값.헛손질최소공격 && 헛 / 공격 > 검사값.헛손질상한) 틀림.push(`${맵}: 공격 ${공격}번 가운데 ${헛}번이 헛손질이다(상한 ${검사값.헛손질상한 * 100}%) — 세계 코드 앞자리(번호, 초)가 적이 갈 자리를 돌려주는지 · 공격 사거리 판정을 본다`);
    if (!넘김) 틀림.push(`${맵}: 전력 ${탐색값.배수상한}×에서도 어떤 작전도 첫 웨이브를 못 넘긴다 — 설치물 · 공격 값이나 세계 코드(처치 · 피해)가 틀렸을 가능성이 크다`);
  }
  return [...new Set(틀림)];
}

/** 결과 검사(③) · 기준선 검사(④) — 시뮬이 낸 결과를 다시 실행해 본다 */
export function 결과걸림(자료: string, 설: 설계, 결과들: readonly 맵결과[]): string[] {
  const 틀림: string[] = [];
  for (const 맵결 of 결과들) {
    const t = 틀만들기(자료, 설, 맵결.맵);
    const s = 탐색기(t, `결과:${맵결.맵}`);
    for (const 칸 of 맵결.칸들) {
      const 이름 = `${맵결.맵} ${칸.인원}P`;
      for (const 팀 of 칸.팀들) {
        if (팀.건너뜀 !== undefined) continue;
        if (팀.점 < 팀.무작위최고점) 틀림.push(`${이름} ${팀.팀.join('+')}: 찾은 점수 ${팀.점} 가 무작위 최고 ${팀.무작위최고점} 보다 낮다(기준선)`);
      }
      const 최선팀 = 칸.팀들.find((x) => 칸.최선 !== null && x.작전 !== undefined && x.팀.join('+') === 칸.최선.팀.join('+'));
      if (칸.최선 === null || 최선팀 === undefined) continue;
      const r = s.실행(최선팀.팀, 최선팀.작전!);
      if (r.이김 !== 칸.최선.이김 || r.웨이브.length !== 칸.최선.웨이브.length) 틀림.push(`${이름}: 최선 작전을 다시 실행하니 ${r.이김 ? '이김' : `${r.웨이브.length}웨이브`} 로 기록(${칸.최선.이김 ? '이김' : `${칸.최선.웨이브.length}웨이브`})과 다르다`);
    }
  }
  return 틀림;
}
