// fun QA 검사 — ② 엔진 건강(헛손질 비율 · 같은 작전 같은 결과 · 요구 전력 상한이면 첫 웨이브는 넘김 · 여러 캐릭터면 캐릭터 함수) · ③ 결과(최선 작전 다시 실행 · 클리어한 팀 요구 전력 ≤ 1×) · ④ 기준선(찾은 점수 ≥ 무작위 최고) (도메인/게임-플레이 "fun QA 작성" "검사 넷" · 결정 47)
import { 세계만들기 } from '@platform/kit/gameplay';

import type { 설계, 선택 } from './authoring-funqa-design.js';
import { type 맵결과, 탐색기, 탐색값, 틀만들기 } from './authoring-funqa-sim.js';

/** 상한 · 판 수의 정본 */
export const 검사값 = { 건강판: 4, 헛손질상한: 0.3, 헛손질최소공격: 20, 배수여유: 1.01 } as const;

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
        if (팀.이김 && 팀.배수 !== null && 팀.배수 > 검사값.배수여유) 틀림.push(`${이름} ${팀.팀.join('+')}: 클리어했는데 요구 전력이 ${팀.배수}× 다 — 전력과 승패가 거꾸로 움직인다`);
      }
      const 최선팀 = 칸.팀들.find((x) => 칸.최선 !== null && x.작전 !== undefined && x.팀.join('+') === 칸.최선.팀.join('+'));
      if (칸.최선 === null || 최선팀 === undefined) continue;
      const r = s.실행(최선팀.팀, 최선팀.작전!);
      if (r.이김 !== 칸.최선.이김 || r.웨이브.length !== 칸.최선.웨이브.length) 틀림.push(`${이름}: 최선 작전을 다시 실행하니 ${r.이김 ? '이김' : `${r.웨이브.length}웨이브`} 로 기록(${칸.최선.이김 ? '이김' : `${칸.최선.웨이브.length}웨이브`})과 다르다`);
    }
  }
  return 틀림;
}
