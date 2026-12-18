// 시뮬레이션 돌리기 — 손 시간 · 걷는 속도는 판 기록에서 재고, 걷는 거리는 격자 길찾기로 내고, 순서 찾기(kit gameplay)가 고른 순서를 줄로 낸다 (도메인/게임 §3.10 「게임 정보 먼저 쌓기」 ④)
// 계산기(authoring-game-calc.ts 의 `시뮬`) · 게이트(authoring-learn-sim.ts)가 같이 쓴다. 엔진 · 순서 찾기 · 순서대로 하기는 케이스도 쓰게 `packages/kit/src/gameplay` 에 있다
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { 막음안, 심기답들, 심기지도답, 심기지도읽기, 자리열쇠, 지도명령, 지도없음까닭, 훑기읽기 } from './authoring-game-nav-file.js';
import { 곧게펴기, 곳격자, 길내기, 맨쌍글, 설수있나 } from './authoring-game-path.js';
import { type 걷는거리, type 모델, type 시뮬결과, type 잰손, type 점, type 행동, 느린손배, 돌리기, 빌드머리, 손넣기, 손셈, 순서표, 엔진판, 입력읽기, 기본세계글, 정책글, 세계오류면, 찾기, 표글, 행동초첫값 } from '@platform/kit/gameplay';
import { type 지도줄, 지금지도 } from './authoring-game-find.js';
import { type 판기록, 판기록들 } from './authoring-learn-check.js';
import { 놀이시작뒤 } from './authoring-learn-io.js';
import { type 재현비교, 비교표글, 어긋남글, 재현비교하기, 판값들 } from './authoring-game-sim-compare.js';
import { type 맞출판, type 맞춘결과, 맞출값읽기, 맞출판수, 맞춘글, 맞춘입력, 숫자맞추기 } from './authoring-game-sim-fit.js';
import { 계획곳 } from './authoring-learn-play.js';
import { type 값연결결과 } from './authoring-game-sim-link.js';
import { 학습검사하기 } from './authoring-game-sim-plan.js';
import { 값근거보기, 근거아닌종류, 맵복사, 빌드값글, 빌드글, 빌드읽기, 빌드타입, 자료근거판단 } from './authoring-game-sim-sources.js';

export { type 잰손, 손넣기, 손셈, 행동초첫값, 빌드글 };

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 수 = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const 점읽기 = (v: unknown): 점 | undefined => (Array.isArray(v) && v.length >= 2 && 수(v[0]) && 수(v.at(-1)) ? [v[0], v.at(-1) as number] : undefined);

/** 판의 행동기록 — 순서대로 하기가 남긴 것(따라감.행동기록)이 먼저, 없으면 판 함수가 돌려준 값.행동기록(옛 판). 틀린 항목은 버린다. 옛 판 함수는 안 된 행동을 안됨: true 로 적었다 */
export function 행동기록읽기(r: 판기록): 행동[] | null {
  const 들 = 객체(r.따라감).행동기록 ?? 객체(r.값).행동기록;
  if (!Array.isArray(들)) return null;
  return 들.flatMap((v) => {
    const x = 객체(v);
    if (!수(x.초) || typeof x.행동 !== 'string') return [];
    const 자 = 점읽기(x.자리);
    const 자들 = Array.isArray(x.자리들) ? x.자리들.map(점읽기).filter((p): p is 점 => p !== undefined) : undefined;
    return [{ 초: x.초, 행동: x.행동, ...(typeof x.대상 === 'string' ? { 대상: x.대상 } : {}), ...(자 === undefined ? {} : { 자리: 자 }), ...(자들 === undefined ? {} : { 자리들: 자들 }), ...(수(x.시작초) ? { 시작초: x.시작초 } : {}), ...(수(x.도착초) ? { 도착초: x.도착초 } : {}), ...(수(x.끝초) ? { 끝초: x.끝초 } : {}), ...(typeof x.됨 === 'boolean' ? { 됨: x.됨 } : x.안됨 === true ? { 됨: false } : {}), ...(x.닿음 === false ? { 닿음: false as const } : {}), ...(typeof x.왜 === 'string' ? { 왜: x.왜 } : {}), ...(수(x.걸음) ? { 걸음: x.걸음 } : {}) }];
  });
}

/** 한 판을 여러 번에 나눠 돌았으면(시간 한도에서 멈췄다 이어 함) 앞 기록의 행동부터 이어 붙인다 — 재현이 판 처음부터 따라 하게 */
export function 판행동기록(기록들: readonly 판기록[], r: 판기록): 행동[] | null {
  const 내것 = 행동기록읽기(r);
  const 앞이름 = 객체(r.따라감).이어;
  const 앞 = typeof 앞이름 === 'string' ? 기록들.find((x) => x.이름 === 앞이름 && x.이름 < r.이름) : undefined;
  return 내것 === null || 앞 === undefined ? 내것 : [...(판행동기록(기록들, 앞) ?? []), ...내것];
}

/** 이어 부른 판이면 앞 조각부터 — 재현 비교가 조각마다 값기록 시계를 맞춘다 */
export function 판조각들(기록들: readonly 판기록[], r: 판기록): 판기록[] {
  const 앞이름 = 객체(r.따라감).이어;
  const 앞 = typeof 앞이름 === 'string' ? 기록들.find((x) => x.이름 === 앞이름 && x.이름 < r.이름) : undefined;
  return 앞 === undefined ? [r] : [...판조각들(기록들, 앞), r];
}

/** 숫자 맞추기에 쓸 판 — 그 곳을 계획으로 돈 판 가운데 행동기록과 시뮬과 이을 값기록이 있는 가장 새 판들(이어 부른 판은 끝 조각 하나로 · 치트 판은 빼고) */
export function 맞출판들(자료: string, m: 모델): 맞출판[] {
  const 지도 = 지금지도(자료);
  if (지도 === null) return [];
  const 기록들 = 판기록들(자료);
  const 이어진 = new Set(기록들.map((r) => 객체(r.따라감).이어).filter((x): x is string => typeof x === 'string'));
  return 기록들
    .flatMap((r): 맞출판[] => {
      if (r.값기록 === undefined || r.치트 === true || 이어진.has(r.이름) || 계획곳(지도.줄들, r.값기록.계획) !== m.곳) return [];
      const 행 = 판행동기록(기록들, r);
      if (행 === null || 행.length === 0) return [];
      const 조각들 = 판조각들(기록들, r).flatMap((x) => (x.값기록 === undefined ? [] : [{ 값기록: x.값기록, 따라감: x.따라감 }]));
      const 판 = 판값들(조각들, m.볼값연결, Math.max(...행.map((x) => x.끝초 ?? x.초)));
      return 판.length === 0 ? [] : [{ 이름: r.이름, 판, 행 }];
    })
    .slice(-맞출판수);
}

/** 그 판을 재현해(행동기록을 그 시각에 그대로) 판 값기록과 같은 시각끼리 견준다. 행동기록이 없으면 null · 볼값을 못 이으면 비교.본수 0 */
export function 판재현(m: 모델, 걷기: 걷는거리 | undefined, 기록들: readonly 판기록[], r: 판기록): { 결과: 시뮬결과; 행: 행동[]; 비교: 재현비교 } | null {
  const 행 = 판행동기록(기록들, r);
  if (행 === null || 행.length === 0) return null;
  const 결과 = 돌리기(m, [], 걷기, 행);
  const 조각들 = 판조각들(기록들, r).flatMap((x) => (x.값기록 === undefined ? [] : [{ 값기록: x.값기록, 따라감: x.따라감 }]));
  const 행동끝 = Math.max(...행.map((x) => x.끝초 ?? x.초));
  return { 결과, 행, 비교: 재현비교하기(판값들(조각들, m.볼값연결, 행동끝), 결과, m.볼값연결, 행, m.지킬것.체력) };
}

/**
 * 손 — 그 곳을 적은 계획으로 해 본 새 판(놀이시작 뒤) 가운데 행동기록이 있는 가장 새 판에서 잰다. 그 곳 판이 없으면 다른 곳의 가장 새 판(같은 게임 · 같은 손이다).
 * 지난 판의 바퀴 시간표는 안 쓴다(2026-11-28 사용자 — 정책을 받은 판 함수는 읽고 쉬는 시간이 없다)
 */
export function 손재기(자료: string, 곳: string): 잰손 {
  const 지도 = 지금지도(자료);
  if (지도 === null) return { 행동초: 행동초첫값 };
  // 잴 것이 없는 판(끝낸 행동이 없거나 못 닿은 시도뿐)은 건너뛴다 — 그 판을 고르면 앞 판에서 잰 값을 두고 첫 값으로 돌아간다
  const 판들 = [...놀이시작뒤(자료, 판기록들(자료))].reverse().filter((r) => r.값기록 !== undefined && 손셈(행동기록읽기(r) ?? []) !== null);
  const 판 = 판들.find((r) => 계획곳(지도.줄들, r.값기록!.계획) === 곳) ?? 판들[0];
  const 잰 = 판 === undefined ? null : 손셈(행동기록읽기(판)!);
  return 잰 === null ? { 행동초: 행동초첫값 } : { ...잰, 기록: 판!.이름 };
}

/**
 * 판에서 놓기가 안 될 자리후보를 뺀다 — 맵 훑기의 못 심는 곳 안이거나(authoring-game-nav.ts), 게임에 물어 만든 심기 지도에서 가장 가까운 칸이 못 심음이거나,
 * 게임에 물어 못 심는다는 답이 하나라도 있는 자리(authoring-game-plant-ask.ts · 종류마다 물었으면 가장 좁은 쪽).
 * 안물음 — 남은 자리 가운데 설치물 종류 수만큼 서로 다른 미리보기로 안 물은 것(종류마다 심는 둘레가 다르다). 판 여는 검사가 막는다(16114 는 훑기를 통과한 다리 · 물 자리에 놓다 졌다).
 * 맵 훑기도 심기 답도 없는 곳(2D 게임 · NavMeshAgent 가 없는 게임)은 물을 길이 없어 안 센다.
 * 지도없음 — 이 게임에서 맵 훑기를 한 곳이 있는데(물을 길이 있는 게임) 자리후보가 있는 이 곳의 맵 훑기가 끊겼거나 심기 지도가 없거나 · 끊겼거나 · 안 물은 묶음이 남았거나 · 칸 크기가 다르거나 · 낡았으면 그 이유 글(아니면 null). 판 여는 검사가 막는다
 * (16116 둘째 맵은 훑기 · 답이 다 없어 검사를 지나갔고 (26,24) 놓기가 안 됐다 · 2026-11-29 사용자 「빌드 데이터가 아니라 cli 로 확인한 데이터!!」로 빌드 충돌체 지도를 이것으로 바꿨다). 계산기 · 판 여는 검사가 같이 부른다
 */
export function 못심는곳빼기(자료: string, m: 모델): { 모델: 모델; 뺀: number; 안물음: 점[]; 지도없음: string | null; 판못: 점[] } {
  const 훑음 = 훑기읽기(자료, m.곳);
  const 지도 = 심기지도읽기(자료, m.곳);
  const 못 = 훑음?.못심음 ?? [];
  const 답 = 심기답들(자료, m.곳);
  const 판못 = 판못놓음(자료, m.곳).filter((p) => m.자리후보.some((q) => 자리열쇠(q) === 자리열쇠(p)));
  // 그 자리에 바로 물은 답이 있으면 그것을 믿는다 — 심기 지도는 칸 가운데만 물은 거친 지도다
  const 남은 = m.자리후보.filter((p) => {
    if (못.some((s) => 막음안(s, p)) || 판못.some((q) => 자리열쇠(q) === 자리열쇠(p))) return false;
    const 바로 = 답.filter((a) => 자리열쇠(a.자리) === 자리열쇠(p));
    return 바로.length > 0 ? 바로.every((a) => a.됨) : 지도 === null || 심기지도답(지도, p) !== false;
  });
  const 종류수 = Object.keys(m.설치물종류).length;
  const 안물음 = 훑음 === null && 답.length === 0 ? [] : 남은.filter((p) => new Set(답.filter((a) => 자리열쇠(a.자리) === 자리열쇠(p)).map((a) => a.미리보기)).size < 종류수);
  const 지도없음 = m.자리후보.length === 0 ? null : 지도없음까닭(자료, m.곳);
  return { 모델: 남은.length === m.자리후보.length ? m : { ...m, 자리후보: 남은 }, 뺀: m.자리후보.length - 남은.length, 안물음, 지도없음, 판못 };
}

/**
 * 놀이시작 뒤 그 곳 판에서 닿고도 놓기가 안 된 자리 — 다음 계획(계산기 · 판 여는 검사)에서 뺀다. 교훈을 글이 아니라 금지 자리로 남긴다(2026-12-05 리서치 제안 1 · 6).
 * 같은 자리(0.75 안 — 자리후보 간격보다 좁게 · 된 놓기는 판 함수가 돌려준 놓인 자리로 남는다)에서 한 번이라도 됐거나 마감을 넘겨 안 된 것이면 안 넣는다 — 판 함수 탓인 실패를 자리 탓으로 굳히지 않게. 판 함수를 고쳐 놀이시작을 다시 적으면 풀린다
 */
export function 판못놓음(자료: string, 곳: string): 점[] {
  const 지도 = 지금지도(자료);
  if (지도 === null) return [];
  const 놓기들 = 놀이시작뒤(자료, 판기록들(자료)).filter((r) => r.값기록 !== undefined && 계획곳(지도.줄들, r.값기록.계획) === 곳).flatMap((r) => (행동기록읽기(r) ?? []).filter((x) => x.행동 === '놓기' && x.자리 !== undefined));
  const 된 = 놓기들.filter((x) => x.됨 !== false).map((x) => x.자리!);
  const 못 = new Map(놓기들.filter((x) => x.됨 === false && x.닿음 !== false && x.왜?.startsWith('시간 상한') !== true && !된.some((p) => Math.hypot(p[0] - x.자리![0], p[1] - x.자리![1]) <= 0.75)).map((x) => [자리열쇠(x.자리!), x.자리!]));
  return [...못.values()];
}

/** 격자 길찾기로 걷는 거리와 거쳐 갈 점 — 칸 쌍마다 한 번만 찾는다. 격자를 못 지으면 곧은 거리(길은 없다 · 조작 도우미가 곧게 간다) */
export function 격자걷기(자료: string, m: 모델): { 걷기: 걷는거리; 글: string; 길?: (a: 점, b: 점) => readonly 점[] | null } {
  const 덧: 점[] = [m.지킬것.자리, m.캐릭터.자리, ...m.자리후보, ...Object.values(m.길).flat()];
  const g = 곳격자(자료, m.곳, 덧);
  const 곧은: 걷는거리 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (typeof g === 'string') return { 걷기: 곧은, 글: `격자를 못 지어 곧은 거리로 걸었다 — ${g}` };
  const 표 = new Map<string, number>();
  const 길표 = new Map<string, 점[] | null>();
  const 섬표 = new Map<string, boolean>();
  // 막힌 도착도 옮겨 길이를 내니 서는 자리는 칸으로 따로 본다(kit 걷는거리 설수 · 지킬자리 · 칠적)
  const 설수 = (p: 점): boolean => {
    const 열쇠 = `${Math.floor(p[0])},${Math.floor(p[1])}`;
    if (!섬표.has(열쇠)) 섬표.set(열쇠, 설수있나(g, p));
    return 섬표.get(열쇠)!;
  };
  // 시뮬 캐릭터가 걷는 동안 따라 가는 꺾임점(걷는 중 자리 둘레 바닥 재화를 줍는다 · kit 걷기시작) — 칸 쌍마다 한 번만 찾고, 양 끝은 그 처음 부른 출발 · 도착이라 빼고 가운데만 준다
  const 꺾임표 = new Map<string, readonly 점[] | null>();
  const 꺾임 = (a: 점, b: 점): readonly 점[] | null => { const k = `${Math.floor(a[0])},${Math.floor(a[1])}>${Math.floor(b[0])},${Math.floor(b[1])}`; if (!꺾임표.has(k)) { const r = 길내기(g, a, b); 꺾임표.set(k, '점들' in r ? 곧게펴기(g, r.점들).slice(1, -1) : null); } return 꺾임표.get(k)!; };
  return {
    글: ['걷는 거리는 격자 길찾기', ...맨쌍글(g)].join(' · '),
    걷기: Object.assign((a: 점, b: 점): number => {
      const 열쇠 = `${Math.floor(a[0])},${Math.floor(a[1])}>${Math.floor(b[0])},${Math.floor(b[1])}`;
      let d = 표.get(열쇠);
      if (d === undefined) {
        const r = 길내기(g, a, b);
        // 길이 없으면 못 간다 — 곧은 거리 × 3 으로 치면 물 건너 섬에도 닿아 그곳 적을 쳤다(2026-11-28 16105 첫 맵). 판에서 걸은 칸은 막힘을 덮으니 실제로 건넌 다리는 열려 있다
        d = '길이' in r ? r.길이 : Infinity;
        표.set(열쇠, d);
      }
      return d;
    }, { 설수, 길: 꺾임 }),
    // 판에서 손이 같은 길로 걷게 거쳐 갈 점을 낸다(2026-11-29 사용자 — 손이 곧게 가다 막혔다 · kit followWalk). 8방향 격자 길은 비스듬히 가면 칸마다 꺾여 손이 칸마다 멈춘다 — 막힘 없이 곧게 닿는 점까지 건너뛴다
    길: (a, b) => {
      const 열쇠 = `${a.join(',')}>${b.join(',')}`;
      if (!길표.has(열쇠)) { const r = 길내기(g, a, b); 길표.set(열쇠, '점들' in r ? 곧게펴기(g, r.점들) : null); }
      return 길표.get(열쇠)!;
    },
  };
}

const 숫자있음 = (o: unknown, 수: number): boolean => (typeof o === 'number' ? Math.abs(o - 수) < 1e-6 : o !== null && typeof o === 'object' && Object.values(o).some((v) => 숫자있음(v, 수)));

/**
 * 유지 · 설치물둘레 · 캐릭터(걷기속도) 값이 잰 값인지 — 근거가 측정 줄(규칙 · 시간 · 값 줄 따위)의 지도 열쇠이거나 `빌드 데이터:<타입 이름>`(빌드 데이터에 그 이름이 있다)이어야 한다.
 * 16102 는 지침 본보기 숫자를 베끼고 마지막 레벨 유지없음을 빠뜨려 깬 맵까지 이기는 안이 없다고 냈다. 지도 열쇠 근거는 지도를 못 읽으면 못 봐 안 받는다
 */
export function 근거틀림(m: 모델, 줄들: readonly Pick<지도줄, 'kind' | 'key' | 'learned'>[] | null, 빌드: string | null): string | null {
  const 근거들 = [...Object.values(m.설치물종류).flatMap((t) => (t.유지 === undefined ? [] : [t.유지.근거])), ...(m.설치물둘레 === undefined ? [] : [m.설치물둘레.근거]), ...(m.캐릭터.근거 === undefined ? [] : [m.캐릭터.근거])];
  const 빌드값 = 빌드읽기(빌드);
  const 틀린 = 근거들.filter((k) => {
    if (k.startsWith(빌드머리)) return 빌드타입(빌드값, k.slice(빌드머리.length).trim()) === undefined;
    const 줄 = 줄들?.find((x) => x.key === k && x.learned !== null);
    return 줄 === undefined || 근거아닌종류.has(줄.kind);
  });
  // 빌드 데이터 근거의 걷기속도는 판에서 잰 값으로 안 덮이니 그 타입 안의 값이어야 한다(지어낸 빠른 걷기를 막는다)
  const 캐 = m.캐릭터;
  if (틀린.length === 0 && 캐.근거?.startsWith(빌드머리) === true && !숫자있음(빌드타입(빌드값, 캐.근거.slice(빌드머리.length).trim()), 캐.걷기속도)) return `캐릭터 걷기속도 ${캐.걷기속도} 가 근거 ${캐.근거} 의 값에 없다 — 빌드 데이터의 그 타입 값(걷기 속도 칸)을 그대로 적는다`;
  if (틀린.length === 0) return null;
  if (줄들 === null && 틀린.some((k) => !k.startsWith(빌드머리))) return `지도를 못 읽어 유지 · 설치물둘레 · 캐릭터 근거 ${틀린.join(' · ')} 를 못 봤다 — 자료 폴더의 game-calc 안에서 다시 계산한다`;
  return `유지 · 설치물둘레 · 캐릭터 근거 ${틀린.join(' · ')} 가 잰 값의 출처가 아니다 — 판 · 지도에서 잰 값이면 그 측정 줄(규칙 · 시간 · 값 줄) 열쇠, 빌드 데이터면 「빌드 데이터:<타입 이름>」을 적는다(곳 · 계획 · 계산 줄은 안 받는다 · 지침 본보기 숫자를 쓰지 않는다)`;
}

/**
 * 입력의 세계(게임 세계 코드 파일 이름 — 입력 파일과 같은 폴더)를 읽어 세계글로 넣는다. 세계가 없으면 그대로(본보기 세계).
 * 파일 이름만 받는다 — 폴더를 넘나들어 작성 폴더 밖 파일을 읽지 못하게. 해시는 줄에 남겨 게이트가 줄을 낸 뒤 세계 코드가 바뀌었나 본다
 */
export function 세계넣기(입력: Record<string, unknown>, 입력폴더: string | undefined): { 입력: Record<string, unknown>; 세계?: { 파일: string; 해시: string } } | { 틀림: string } {
  // 세계 파일이 없으면 본보기 세계의 해시를 남긴다 — 본보기 세계가 바뀌면 게이트가 옛 줄을 다시 계산하게
  if (입력.세계 === undefined) return { 입력, 세계: { 파일: '본보기 세계', 해시: 해시(기본세계글) } };
  if (typeof 입력.세계 !== 'string' || !/^[^/\\]+\.js$/.test(입력.세계) || 입력.세계.startsWith('.')) return { 틀림: '세계 는 입력 파일과 같은 폴더에 둔 게임 세계 코드 파일 이름이다(예: "catsgo.world.js" — 폴더를 넘나들지 않는다)' };
  if (입력폴더 === undefined) return { 틀림: '세계 파일은 입력 파일과 같은 폴더에서 읽는다 — 입력을 파일로 준다' };
  let 글: string;
  try {
    글 = readFileSync(join(입력폴더, 입력.세계), 'utf8');
  } catch (e) {
    return { 틀림: `세계 파일 ${입력.세계} 을 못 읽었다 — ${e instanceof Error ? e.message : String(e)}` };
  }
  const { 세계: _세계, ...남은 } = 입력;
  return { 입력: { ...남은, 세계글: 글 }, 세계: { 파일: 입력.세계, 해시: 해시(글) } };
}

/** 입력 파일 해시 — 게이트가 시뮬 줄을 낸 뒤 입력이 바뀌었나 본다 */
export const 해시 = (글: string): string => createHash('sha256').update(글).digest('hex').slice(0, 16);
/** 키를 정렬하고 근거 글을 뺀 값 — 키 순서 · 근거 글만 다른 입력이 같은 모델 해시가 되게 */
const 정리 = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(정리) : typeof v === 'object' && v !== null ? Object.fromEntries(Object.keys(v).filter((k) => k !== '근거').sort().map((k) => [k, 정리((v as Record<string, unknown>)[k])])) : v;
/**
 * 시뮬이 읽는 모델과 맞추기 설정의 해시. 같은 작전인지 본다. 입력 파일 글은 시뮬과 상관없는 글(출발 물음 · 근거)만 바꿔도 달라져 같은 작전을 되풀이했다(#16192).
 * 손 · 세계 글 · 재현 기록은 뺀다. 손은 판마다 다시 재고, 세계 코드는 줄의 세계 해시가 따로 본다. 맞추기 설정(경로 · 범위)은 넣는다. 맞춘 값은 판마다 바뀌지만 무엇을 맞추나는 작전이다
 */
export const 모델해시 = (m: 모델, 입력: Record<string, unknown>): string => 해시(JSON.stringify(정리({ ...m, 손: undefined, 세계글: undefined, 재현: undefined, 맞추기: 입력.맞추기 })));

const 웨이브글 = (r: 시뮬결과): string[] => r.웨이브.map((w) => `  ${w.이름} 처치 ${w.처치} · 새어 나감 ${w.새어나감} · 끝 지킬것 ${w.끝지킬것} · 끝 재화 ${w.끝재화} · ${w.끝초}초`);
export const 짐글 = (r: Pick<시뮬결과, '짐'>): string => (r.짐 === undefined ? '' : r.짐.시간넘음 === true ? `${r.짐.웨이브} 에서 ${r.짐.초}초가 넘도록 안 끝남` : `${r.짐.웨이브} ${r.짐.초}초에 지킬것 0 · 그 웨이브에서 새어 나간 적의 남은 체력 ${r.짐.새어나간체력} · 쥔 재화 ${r.짐.쥔재화}`);
const 손글 = (잰: 잰손): string => `행동 하나 ${잰.행동초}초${잰.종류별 === undefined ? '' : `(${Object.entries(잰.종류별).map(([k, v]) => `${k} ${v}`).join(' · ')})`}${잰.걷기속도 === undefined ? '' : ` · 걷는 속도 ${잰.걷기속도}`}(${잰.기록 === undefined ? '잰 판 없음 · 첫 값' : `${잰.기록} 에서 잼`})`;

/**
 * 계산기의 `시뮬` — 입력 파일이 `<자료 폴더>/game-calc/<이름>.json` 이면 손 시간 · 격자 · 재현 기록을 그 자료 폴더에서 읽는다.
 * 결과는 CALC 줄 data 에 그대로 실리니 판마다 늘어나는 예상 · 행동기록은 안 싣는다(게이트가 다시 돌려 얻는다)
 */
export function 시뮬계산(...a: Parameters<typeof 시뮬계산안>): ReturnType<typeof 시뮬계산안> {
  return 세계오류면(() => 시뮬계산안(...a), (글) => ({ 틀림: 글 }));
}
function 시뮬계산안(모델: 모델, 자료: string | undefined, 파일글: string, 파일: string, 넣은입력?: Record<string, unknown>, 세계?: { 파일: string; 해시: string }, 연결: Pick<값연결결과, '채움' | '다름'> = { 채움: [], 다름: [] }): { 글: string; 줄글: string[]; 결과: Record<string, unknown>; 입력요약: Record<string, unknown> } | { 틀림: string } {
  const 원입력 = 넣은입력 ?? (JSON.parse(파일글) as Record<string, unknown>);
  if (자료 !== undefined) {
    const 틀 = 근거틀림(모델, 지금지도(자료)?.줄들 ?? null, 빌드글(자료)) ?? 맵복사(자료, 원입력, 지금지도(자료)?.줄들 ?? []);
    if (틀 !== null) return { 틀림: 틀 };
  }
  const 잰: 잰손 = 자료 === undefined ? { 행동초: 행동초첫값 } : 손재기(자료, 모델.곳);
  const 뺌 = 자료 === undefined ? { 모델, 뺀: 0, 안물음: [], 지도없음: null, 판못: [] } : 못심는곳빼기(자료, 모델);
  let m = 손넣기(뺌.모델, 잰);
  const 걸음 = 자료 === undefined ? { 걷기: undefined, 글: '자료 폴더 밖 입력이라 곧은 거리로 걸었다' } : 격자걷기(자료, m);
  // 맞추기에 적은 못 잰 값은 그 곳 판들의 재현 오차가 가장 작은 값으로 바꿔 넣고 계산한다 — 맞춘 값은 줄에 남아 게이트 · 케이스가 같은 값을 쓴다
  const 맞출들 = 맞출값읽기(원입력);
  if ('틀림' in 맞출들) return 맞출들;
  // 값마다 근거 — 빌드 값만 쓴 칸은 줄에 남아 판 여는 검사가 그 곳 첫 판 전에 읽게 한다
  const 값근 = 자료 === undefined ? { 빌드값칸: [], 막을칸: [] } : 값근거보기(원입력, 모델, 자료근거판단(자료));
  if ('틀림' in 값근) return 값근;
  let 맞춤: 맞춘결과 | undefined;
  if (맞출들.length > 0) {
    맞춤 = 숫자맞추기(원입력, 맞출들, 자료 === undefined ? [] : 맞출판들(자료, 모델), 잰, 걸음.걷기);
    const 맞춘모델 = 입력읽기(맞춘입력(원입력, 맞출들, 맞춤.값));
    if ('틀림' in 맞춘모델) return 맞춘모델;
    m = 손넣기(자료 === undefined ? 맞춘모델 : 못심는곳빼기(자료, 맞춘모델).모델, 잰);
  }
  let 재현: { 기록: string; 이김: boolean; 웨이브수: number; 짐?: 시뮬결과['짐']; 맞음?: boolean; 어긋남?: 재현비교['어긋남'] } | undefined;
  const 줄글: string[] = [...(자료 === undefined ? ['이 입력은 <자료 폴더>/game-calc/ 밖에 있다 — 이 줄로는 판이 안 돈다(조작 도우미가 그 자리에서 입력을 다시 읽는다). 입력을 그 폴더로 옮겨 다시 계산한다'] : []), `손 — ${손글({ ...잰, 행동초: m.손.행동초 })} · ${걸음.글}${뺌.뺀 === 0 ? '' : ` · 맵 훑기의 못 심는 곳이거나 게임이 못 심는다고 한(심기 지도 · 자리후보 답) 자리후보 ${뺌.뺀}개를 뺐다`}${뺌.판못.length === 0 ? '' : `(그 가운데 판에서 닿고도 놓기가 안 된 자리 ${뺌.판못.length}개 — ${뺌.판못.map((p) => `(${p.join(',')})`).join(' ')} · 행동기록의 왜 를 보고 판 함수 탓이면 고친 뒤 놀이시작을 다시 적는다)`}`, ...(뺌.지도없음 !== null ? [`이 곳의 ${뺌.지도없음} — 이대로는 판이 안 열린다. ${지도명령(자료 ?? "<자료 폴더>", 모델.곳)} 로 만든 뒤 다시 계산한다(지침 「맵 훑기」)`] : []), ...(뺌.안물음.length === 0 ? [] : [`게임에 안 물은 자리후보 ${뺌.안물음.length}개(${뺌.안물음.map((p) => `(${p.join(',')})`).join(' ')}) — 이대로는 판이 안 열린다. 그 맵에서 웨이브 전에 심기 준비로 미리보기를 띄우고 \`npx tsx scripts/authoring-game-plant-ask.ts ${자료} ${join(자료 ?? '', 파일)} <미리보기 선택자> <컴포넌트.칸>\` 으로 물은 뒤 다시 계산한다`]), ...(맞춤 === undefined ? [] : 맞춘글(맞출들, 맞춤))];
  if (m.재현 !== undefined) {
    const 판들 = 자료 === undefined ? [] : 판기록들(자료);
    const 판 = 판들.find((r) => r.이름 === m.재현!.기록);
    const 재 = 판 === undefined ? null : 판재현(m, 걸음.걷기, 판들, 판);
    if (재 === null) return { 틀림: `재현.기록 ${m.재현.기록} 판 기록에 행동기록이 없다 — 순서대로 하기가 남긴 행동기록을 그대로 따라 돌린다` };
    const { 결과: r, 행, 비교 } = 재;
    재현 = { 기록: m.재현.기록, 이김: r.이김, 웨이브수: r.웨이브.length, ...(r.짐 === undefined ? {} : { 짐: r.짐 }), ...(비교.본수 === 0 ? {} : { 맞음: 비교.맞음, ...(비교.어긋남 === null ? {} : { 어긋남: 비교.어긋남 }) }) };
    줄글.push(
      `재현 ${m.재현.기록} — 판 행동기록 ${행.length}개를 그대로 했다 → ${r.이김 ? '이김' : 짐글(r)}`,
      ...웨이브글(r),
      비교.본수 === 0
        ? '재현 비교 — 판 값기록을 시뮬과 못 이었다(볼값연결 이름이 그 판 계획의 볼값 이름과 같아야 한다) · 웨이브 수로만 견준다'
        : 비교.맞음
          ? `재현 비교 — 판과 맞는다(${비교.본수}번 견줌)`
          : `재현 비교 — 판과 어긋난다: ${어긋남글(비교.어긋남!)}. 재현이 맞을 때까지 아래 순서는 믿을 수 없다(게이트가 판을 막는다)`,
      ...비교표글(비교),
    );
  }
  if (값근.빌드값칸.length > 0) 줄글.push(`${빌드값글(값근.빌드값칸)} — 판이 시뮬과 어긋나거나 지면 이 칸부터 CLI 로 읽어 근거를 바꾼다${값근.막을칸.length === 0 ? '' : ` · 그 가운데 ${값근.막을칸.length}칸은 이 곳 첫 판 전에 읽어야 판이 열린다(못 읽으면 입력 판전못읽음 에 사유)`}`);
  const 찾음 = 찾기(m, 걸음.걷기);
  if ('틀림' in 찾음) return 찾음;
  const 안 = 찾음.가장 ?? 찾음.가장멀리;
  const 보스 = m.웨이브.some((w) => w.보스);
  const 느린글 = 안.느려도이김 ? `손이 ${느린손배}배 느려도 이김` : `손이 ${느린손배}배 느리면 짐(여유 없음)`;
  줄글.push(
    `순서 ${찾음.전체}가지를 돌려 ${찾음.이긴수}가지 이김 — AI 가 적은 정책 ${m.정책들.length}개에서 시작해 규칙 자리 · 문턱 · 키우기 대상을 바꿔 가며 찾았다`,
    `${찾음.가장 === null ? '가장 멀리 간 순서' : '고른 순서'} — ${정책글(안.정책)}${찾음.가장 === null ? '' : ` · ${느린글}`}`,
    ...웨이브글(안.결과),
    `순서표(첫 웨이브 끝까지) — ${표글(순서표(안.결과))}`,
    ...(찾음.가장 === null ? [] : ['판은 조작 도우미가 이 순서대로 한다 — 판 함수는 손동작(상태 · 설치물 · 떨어진 · 걷기 · 놓기 · 키우기 · 먹이 · 줍기 …)만 돌려준다. 정책을 인자로 넘기지 않는다']),
  );
  const 학 = 학습검사하기(원입력, 모델, 자료 === undefined ? undefined : (지금지도(자료)?.줄들 ?? []), 연결, 안.결과.웨이브);
  줄글.push(...학.줄글);
  const 낮은 = Math.min(...안.결과.웨이브.map((w) => w.끝지킬것));
  const 글 = 찾음.가장 === null ? `이기는 안 없음 — 가장 멀리 간 순서도 ${짐글(안.결과)}` : `이기는 안 있음 — ${m.웨이브.length}웨이브${보스 ? '와 보스' : ''}까지 · 가장 낮은 지킬것 ${낮은} · ${느린글}(${찾음.이긴수}/${찾음.전체} 이김)`;
  return {
    글: 재현 === undefined ? 글 : `${글} · 재현 ${재현.기록} ${재현.이김 ? '이김' : `${재현.짐?.웨이브 ?? '?'} 에서 짐`}${재현.맞음 === undefined ? '' : 재현.맞음 ? ' · 판과 맞음' : ` · 판과 어긋남(${재현.어긋남!.초}초 ${재현.어긋남!.값})`}`,
    줄글,
    결과: { 계산: '시뮬', 이김: 찾음.가장 !== null, 정책: 안.정책, 문턱: 안.문턱, 느려도이김: 안.느려도이김, 버금: 찾음.버금.filter((x) => x.결과.이김).map((x) => x.정책), 이긴수: 찾음.이긴수, 전체: 찾음.전체, 웨이브: 안.결과.웨이브, ...(안.결과.짐 === undefined ? {} : { 짐: 안.결과.짐 }), 학습검사: 학.검사, 손: { ...잰, 행동초: m.손.행동초 }, ...(뺌.뺀 === 0 ? {} : { 자리후보: m.자리후보 }), ...(재현 === undefined ? {} : { 재현 }), ...(맞춤 === undefined ? {} : { 맞춘값: 맞춤.값, 맞추기: { 판: 맞춤.판, 처음오차: 맞춤.처음오차, 끝오차: 맞춤.끝오차, 빠짐: 맞춤.빠짐 } }) },
    입력요약: { 파일, 해시: 해시(파일글), 모델해시: 모델해시(모델, 원입력), 엔진판, 웨이브수: m.웨이브.length, 보스, 볼값연결: m.볼값연결, ...(세계 === undefined ? {} : { 세계 }), ...(뺌.뺀 === 0 ? {} : { 못심음뺀: 뺌.뺀 }), ...(값근.빌드값칸.length === 0 ? {} : { 빌드값칸: 값근.빌드값칸 }) },
  };
}
