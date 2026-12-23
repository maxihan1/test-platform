// fun QA 싱크 — 1P 작전을 다듬는다. 심는 자리 · 서는 자리와 심고 키우는 기준을 한 군데씩 바꿔 보며, 거점이 거의 안 깎이고 이기는 비율이 높은 작전을 작전 파일의 그 맵 작전으로 적는다(FQS-F4-02)
// 휴리스틱(montecarlo.ts --heuristic)은 정책 틀만 고르고 자리는 덮는 길이로 정한다. 메리 크리스마스는 거점 앞을 막는 화분이 하나뿐이라, 그 자리에 못 심은 판(12-23 082338)은 적 둘이 새서 1웨이브에 졌다
// 회차마다 실제 손의 시도를 하나씩 뽑는다. 몬테카를로(회차모델)는 안 된 시도를 평균 시간으로만 넣지만, 실제로는 안 된 자리 둘레가 판 끝까지 빠진다(follow.ts 못놓음 · 엔진 차례별 손)
// 실행: npx tsx scripts/funqa-sync/tune-plan.ts --map winter2 [--minutes 20] [--seed 1] [--runs 400] [--plan <작전 json>] [--from <작전값 json>]
//   고치기 전 작전과 찾은 작전을 새 씨앗으로 비교해 나을 때만 파일을 고친다. 씨앗을 바꿔 여러 개를 같이 돌리고, --from 으로 가장 나은 값에서 이어 간다
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { type 규칙, type 모델, 난수만들기, 돌리기, 첫웨이브당기기 } from '@platform/kit/gameplay';
import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';
import { 맵들, 보스길넣기 } from './build-stages.js';
import type { 표본행동 } from './extract-hand.js';
import { type 집계, 맵표본, 모으기, 버린손셈, 양의정수, 작전싣기, 회차로 } from './montecarlo.js';
import { 격자걷기 } from './walk.js';

type 점 = readonly [number, number];
type 표본판 = Parameters<typeof 맵표본>[0][number];
type 걷기 = Parameters<typeof 돌리기>[2];
type 높낮 = '낮은' | '높은';

/**
 * 작전값 — 정책과 자리를 만드는 값. 처음심기 · 첫웨이브심기는 재화가 이만큼 있을 때만 심는다(0 이면 안 심는다). 2레벨로 키운 화분 하나가 1레벨 화분 넷만큼 쏴서, 심기만 하면 약하다.
 * 처음심기 '하나씩'은 하나를 심고 바로 키운 다음 다음 자리로 간다. 시작 고기(길마다 10)는 심기 · 키우기에 딱 맞아서, 다 심고 키우면 첫 화분이 심은 지 20초를 넘겨 체력 80% 아래가 되고 고기가 치료로 가 레벨이 안 오른다
 * 늦은심기는 그 웨이브에 재화가 넉넉하면 하나 더 심는다. 정리웨이브 전에는 거점까지 온 적을 먼저 때린다(12-23 082338 은 체력 18 · 6 인 적 둘이 거점 앞에 서서 졌다)
 */
export interface 작전값 { 자리: 점[]; 담당: 점; 자리무게: number; 처음심기: number | '하나씩'; 첫웨이브심기: number; 늦은심기: { 웨이브: number; 재화: number } | null; 처음키우기: 높낮; 키우기: 높낮; 먹이비율: number; 먹이나중: boolean; 정리웨이브: number }

/** 거점까지 온 적 — 메리 크리스마스는 두 길 끝이 거점 가운데에서 4 떨어져 있다 */
const 정리반경 = 4.5;

/** 작전값 → 정책. 차례는 정리 → 먹이 → 늦은 심기 → (2웨이브부터) 키우기 → 심기 → 키우기 → 먹이(나중) → 줍기 → 지킬것으로 */
export function 정책으로(v: 작전값, 화분 = 'Blaster'): 규칙[] {
  const 웨 = (비교: '<' | '>=', 기준: number) => ({ 값: '웨이브' as const, 비교, 기준 });
  const 재 = (기준: number) => ({ 값: '재화' as const, 비교: '>=' as const, 기준 });
  const 심기 = (조건: 규칙['조건']): 규칙 => ({ 조건, 행동: { 무엇: '놓기', 대상: 화분 } });
  const 키우기 = (고르기: 높낮, 조건: 규칙['조건'] = []): 규칙 => ({ 조건, 행동: { 무엇: '키우기', 대상: 화분, 고르기 } });
  const 먹이: 규칙 = { 조건: [{ 값: '유지최저비율', 비교: '<', 기준: v.먹이비율 }], 행동: { 무엇: '먹이', 대상: 화분 } };
  return [
    ...(v.정리웨이브 > 0 ? [{ 조건: [웨('<', v.정리웨이브), { 값: '지킬것둘레적수', 반경: 정리반경, 비교: '>=', 기준: 1 }], 행동: { 무엇: '공격', 반경: 정리반경 } } satisfies 규칙] : []),
    ...(v.먹이나중 ? [] : [먹이]),
    ...(v.늦은심기 === null ? [] : [심기([웨('>=', v.늦은심기.웨이브), 웨('<', v.늦은심기.웨이브 + 1), 재(v.늦은심기.재화)])]),
    키우기(v.키우기, [웨('>=', 2)]),
    ...(v.처음심기 === '하나씩' ? [40, 30, 20, 10].flatMap((n) => [심기([웨('<', 1), 재(n)]), 키우기('낮은', [웨('<', 1), 재(n - 5)])]) : v.처음심기 > 0 ? [심기([웨('<', 1), 재(v.처음심기)])] : []),
    ...(v.첫웨이브심기 > 0 ? [심기([웨('>=', 1), 웨('<', 2), 재(v.첫웨이브심기)])] : []),
    키우기(v.처음키우기),
    ...(v.먹이나중 ? [먹이] : []),
    { 조건: [], 행동: { 무엇: '줍기' } },
    { 조건: [], 행동: { 무엇: '이동', 대상: '지킬것' } },
  ];
}

/** 심기 도우미가 한 번 실패한 뒤 다시 심는 데 드는 초 — 표본은 도우미가 다시 심기 전 것이라, 안 된 심기는 이만큼 더 걸려 된 것으로 본다(fast.helper.ts 놓기) */
const 다시심는초 = 3.5;
/** 두 번 해도 안 되는 심기 비율 — 새 도우미로는 아직 못 쟀다. 자리 하나가 빠져도 버티는 작전을 고르게 넉넉히 넣는다. 2% 로 두면 자리 넷만 고르고, 실제로 8% 씩 안 심기면 안 깎이는 비율이 94% 에서 84% 로 떨어졌다 */
const 심기실패율 = 0.05;

/**
 * 고를 때 쓰는 힘든 모델 — 적 체력 8% 더 · 화분 간격 5% 길게. 엔진은 실제보다 웨이브마다 0.6초쯤 일찍 잡는다(처치 2,527번 · 2026-12-23).
 * 있는 그대로 재면 여러 작전이 모두 97% 안팎이라 갈리지 않고, 실제에서 모자란 작전이 뽑힐 수 있다
 */
export function 힘들게(m: 모델): 모델 {
  return {
    ...m,
    적종류: Object.fromEntries(Object.entries(m.적종류).map(([k, e]) => [k, { ...e, 체력: Math.round(e.체력 * 1.08) }])),
    설치물종류: Object.fromEntries(Object.entries(m.설치물종류).map(([k, t]) => [k, { ...t, 레벨: t.레벨.map((l) => ({ ...l, 간격: l.간격 * 1.05 })) }])),
  };
}

const 든초 = (x: 표본행동): number => x.끝초! - (x.도착초 ?? x.초) + ((x.시작초 ?? x.초) - x.초);
const 걸은속도 = (x: 표본행동): number | undefined => { const t = (x.도착초 ?? x.초) - (x.시작초 ?? x.초); return x.걸음 !== undefined && x.걸음 > 1 && t > 0.5 ? x.걸음 / t : undefined; };

/** 회차 하나의 손 — 심기 · 키우기 · 공격은 그 맵 모든 판의 시도에서 하나씩 뽑고(초 · 걷기 속도 · 됨), 나머지는 뽑힌 판의 평균이다 */
export function 시도손(판들: readonly 표본판[], 판: 표본판, 난수: () => number): 모델['손'] {
  const 잰 = 버린손셈(판.행동들.filter((x) => x.행동 !== '놓기' || x.됨 !== false));
  const 뽑기 = (행동: '놓기' | '키우기' | '공격', 수: number): { 초: number; 됨: boolean; 걷기속도?: number }[] => {
    const 들 = 판들.flatMap((p) => p.행동들).filter((x) => x.행동 === 행동 && x.끝초 !== undefined && x.닿음 !== false);
    return 들.length === 0 ? [] : Array.from({ length: 수 }, () => {
      const x = 들[Math.floor(난수() * 들.length)]!;
      const 속도 = 걸은속도(x);
      // 안 된 키우기도 식물에 닿았으면 고기는 들어간다 — 세계가 결과를 정한다(sync.ts 차례손과 같다)
      return { 초: Math.max(0, 든초(x)) + (행동 === '놓기' && x.됨 === false ? 다시심는초 : 0), 됨: 행동 === '놓기' ? 난수() >= 심기실패율 : 행동 === '키우기' || x.됨 !== false, ...(속도 === undefined ? {} : { 걷기속도: 속도 }) };
    });
  };
  return { 행동초: 잰?.행동초 ?? 2.6, ...(잰?.종류별 ? { 종류별: 잰.종류별 } : {}), 차례별: { 놓기: 뽑기('놓기', 14), 키우기: 뽑기('키우기', 30), 공격: 뽑기('공격', 40) } };
}

/** 모델에 실린 작전을 회수만큼 돌린다. 회차마다 씨앗이 정해져 있어 후보끼리 같은 손 · 보스 길 · 기절로 비교한다. 바탕보다 뚜렷이 낮으면 일찍 그만둔다 */
export function 작전재기(m: 모델, 장면: string, 판들: readonly 표본판[], 걷: 걷기, 회수: number, 씨: number, 바탕 = -1): 집계 {
  const 회차들 = [];
  for (let i = 0; i < 회수; i += 1) {
    const 난수 = 난수만들기(씨 * 1000 + i);
    const 판 = 판들[Math.floor(난수() * 판들.length)]!;
    const 손 = 시도손(판들, 판, 난수);
    const 길들 = Object.keys(m.길);
    const 회차 = { ...m, 웨이브: 첫웨이브당기기(m.웨이브, 판.장면 === 장면 ? 판.첫여유초 : undefined), 기절씨: Math.floor(난수() * 1e6), 인원: 1, 손, 캐릭터: { ...m.캐릭터, 걷기속도: 버린손셈(판.행동들)?.걷기속도 ?? m.캐릭터.걷기속도 } };
    회차들.push(회차로(돌리기(보스길넣기(회차, 길들[Math.floor(난수() * 길들.length)]), m.정책들[0]!, 걷), m.지킬것.체력));
    if (i >= 19 && 회차들.filter((x) => x.안깎임).length / (i + 1) < 바탕 - 0.15) break;
  }
  return 모으기(회차들);
}

/** 후보를 고르는 점수 — 싱크가 맞으려면 거점이 안 깎여야 해서 안 깎인 비율이 먼저다 */
const 점수 = (s: 집계): number => s.안깎인율 + 0.2 * s.클리어율 - 0.004 * (50 - s.세계수.평균);

/** 지금 작전값에서 한 군데를 바꾼 후보 — 자리는 모델 자리후보에서만 고르고 셋보다 적게 남기지 않는다 */
export function 이웃(지금: 작전값, 모든: readonly 점[], 거점: 점, 난수: () => number): 작전값 {
  const 뽑 = <T>(xs: readonly T[]): T => xs[Math.floor(난수() * xs.length)]!;
  const { 자리 } = 지금;
  const i = Math.floor(난수() * 자리.length);
  const 없는 = 모든.filter((p) => !자리.some((q) => q[0] === p[0] && q[1] === p[1]));
  const 가까운 = 없는.filter((p) => Math.hypot(p[0] - 자리[i]![0], p[1] - 자리[i]![1]) < 10);
  const 바꾼 = (p: 점): 점[] => 자리.map((q, j) => (j === i ? p : q));
  const k = 난수();
  if (k < 0.34) return 가까운.length === 0 ? 지금 : { ...지금, 자리: 바꾼(뽑(가까운)) };
  if (k < 0.44) return 없는.length === 0 ? 지금 : { ...지금, 자리: 난수() < 0.5 ? 바꾼(뽑(없는)) : [...자리, 뽑(없는)] };
  if (k < 0.52) return 자리.length <= 3 ? 지금 : { ...지금, 자리: 자리.filter((_, j) => j !== i) };
  if (k < 0.6) return { ...지금, 담당: 난수() < 0.3 ? 거점 : [Math.round(거점[0] + (난수() - 0.5) * 14), Math.round(거점[1] + (난수() - 0.5) * 12)] };
  if (k < 0.67) return { ...지금, 자리무게: 뽑([0, 0.5, 1, 1.5, 2, 3]) };
  if (k < 0.74) return { ...지금, 처음심기: 뽑([5, 10, 15, '하나씩'] as const) };
  if (k < 0.81) return { ...지금, 첫웨이브심기: 뽑([0, 10, 15, 20]) };
  if (k < 0.88) return { ...지금, 늦은심기: 난수() < 0.4 ? null : { 웨이브: 뽑([2, 3, 4]), 재화: 뽑([10, 15, 20, 30]) } };
  if (k < 0.94) return { ...지금, 처음키우기: 뽑(['낮은', '높은']), 키우기: 뽑(['낮은', '높은']) };
  if (k < 0.98) return { ...지금, 먹이비율: 뽑([0.3, 0.4, 0.5, 0.65]), 먹이나중: 난수() < 0.6 };
  return { ...지금, 정리웨이브: 뽑([0, 2, 3, 4]) };
}

function 다듬기(): void {
  const { values: v } = parseArgs({ options: { map: { type: 'string' }, minutes: { type: 'string', default: '20' }, seed: { type: 'string', default: '1' }, runs: { type: 'string', default: '400' }, plan: { type: 'string' }, from: { type: 'string' } } });
  const 자료 = join(dirname(fileURLToPath(import.meta.url)), 'data');
  const 맵 = 맵들.find(([파일]) => 파일 === v.map);
  if (맵 === undefined) throw new Error(`--map 은 ${맵들.map(([파일]) => 파일).join(' · ')} 중 하나여야 합니다`);
  const [파일, 장면] = 맵;
  const [회수, 씨, 분] = [양의정수('runs', v.runs), 양의정수('seed', v.seed), Number(v.minutes)];
  const 작전파일 = v.plan ?? join(자료, 'montecarlo-1p-heuristic.json');
  const 작전 = JSON.parse(readFileSync(작전파일, 'utf8'));
  // 끝에 그 맵 작전을 이 파일에 적는다. 적을 자리가 없으면 20분 돌린 뒤에 멈춘다
  if (작전.맵작전?.[파일] === undefined) throw new Error(`작전 파일에 ${파일} 맵 작전이 없습니다 — 휴리스틱 결과(montecarlo.ts --heuristic --out)를 주세요`);
  const 본 = (JSON.parse(readFileSync(join(자료, `stages/${파일}_lumi.json`), 'utf8')) as { 모델: 모델 }).모델;
  const { 판들 } = 맵표본((JSON.parse(readFileSync(join(자료, 'hand-samples.json'), 'utf8')) as { 판들: 표본판[] }).판들, 장면);
  const { 걷기: 걷 } = 격자걷기(장면격자[장면]!);
  const 앞모델 = 작전싣기(본, 작전, 파일);
  const 실은 = (a: 작전값): 모델 => ({ ...본, 자리후보: a.자리 as 모델['자리후보'], 담당: a.담당 as 모델['담당'], 자리무게: a.자리무게, 정책들: [정책으로(a)] });
  // 시작은 앞 작전이 보통 손으로 심는 자리들이다. 후보를 다 두면(98곳) 하나를 바꿔도 다른 후보가 뽑혀 비교가 안 된다
  const 심은 = 돌리기({ ...앞모델, 손: { 행동초: 3 } }, 앞모델.정책들[0]!, 걷).행동기록.filter((x) => x.행동 === '놓기' && x.됨 !== false).map((x) => x.자리!);
  let 지금: 작전값 = v.from === undefined
    ? { 자리: 심은, 담당: 앞모델.담당 ?? 본.지킬것.자리, 자리무게: 앞모델.자리무게 ?? 0, 처음심기: 10, 첫웨이브심기: 10, 늦은심기: null, 처음키우기: '낮은', 키우기: '낮은', 먹이비율: 0.5, 먹이나중: true, 정리웨이브: 3 }
    : JSON.parse(readFileSync(v.from, 'utf8'));
  const 난수 = 난수만들기(씨 * 7919);
  let 씨앗 = 씨 * 10;
  const 힘 = (a: 작전값, 씨앗: number, 바탕 = -1): 집계 => 작전재기(힘들게(실은(a)), 장면, 판들, 걷, 80, 씨앗, 바탕);
  let 지점 = 힘(지금, 씨앗);
  const 끝날때 = Date.now() + 분 * 60_000;
  for (let 번 = 1; Date.now() < 끝날때; 번 += 1) {
    const 새 = 이웃(지금, 본.자리후보, 본.지킬것.자리, 난수);
    if (새 === 지금) continue;
    const s = 힘(새, 씨앗, 지점.안깎인율);
    if (s.회수 === 80 && 점수(s) > 점수(지점)) { [지금, 지점] = [새, s]; console.log(`${번} 안 깎임 ${(s.안깎인율 * 100).toFixed(1)}% · 클리어 ${(s.클리어율 * 100).toFixed(1)}% ${JSON.stringify(새)}`); }
    // 같은 회차에만 맞는 작전을 걸러 낸다 — 40번마다 새 씨앗으로 다시 잰다
    if (번 % 40 === 0) 지점 = 힘(지금, (씨앗 += 1));
  }
  const [앞, 뒤, 앞힘, 뒤힘] = [앞모델, 실은(지금), 힘들게(앞모델), 힘들게(실은(지금))].map((m) => 작전재기(m, 장면, 판들, 걷, 회수, 9_001)) as [집계, 집계, 집계, 집계];
  const 글 = (s: 집계): string => `안 깎임 ${(s.안깎인율 * 100).toFixed(1)}% · 클리어 ${(s.클리어율 * 100).toFixed(1)}%`;
  console.log(`${파일} ${회수}회 · 고치기 전 ${글(앞)} → 뒤 ${글(뒤)} · 힘든 모델 ${글(앞힘)} → ${글(뒤힘)}\n${JSON.stringify(지금)}`);
  if (점수(뒤힘) <= 점수(앞힘)) return;
  const { 자리후보, 담당, 자리무게, 정책들 } = 실은(지금);
  작전.맵작전[파일] = { 이름: '다듬은 작전 · tune-plan.ts', 작전값: 지금, 정책: 정책들[0], 모델: { 자리후보, 담당, 자리무게 }, 다듬기: { 회수, 고치기전: 앞, 고친뒤: 뒤, 힘든모델: { 고치기전: 앞힘, 고친뒤: 뒤힘 } }, 휴리스틱: 작전.맵작전[파일].휴리스틱 ?? 작전.맵작전[파일] };
  writeFileSync(작전파일, JSON.stringify(작전, null, 1));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) 다듬기();
