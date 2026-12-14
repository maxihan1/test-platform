// fun QA 싱크 — 실제 플레이 기록(real-out)에서 행동 표본을 뽑아 data/hand-samples.json 에 쓴다. 몬테카를로(montecarlo.ts)가 회차마다 이 표본을 복원 추출한다
// 옛 기록(걸음재기 표시 없음)은 걸음을 그 시각 위치(나자리)에서 walk.ts 격자 길 길이로 다시 잰다 — FQS-F2-01 이전 기록은 직선거리로 남아 걷기 속도가 낮게 잡혔다.
// 새 기록(real.ts 가 걸음재기: '격자' 를 남김)은 걸음을 행동 순간의 위치로 이미 격자 길로 쟀으니 그대로 둔다 — 나자리는 1초 표본이라 늦을 수 있다
// 안 된 시도에는 버린초(고른 때부터 끝날 때까지 + 뒤따른 다시 계산 대기)를, 판에는 첫여유초(첫 행동부터 첫 적이 나오기까지)를 단다. 몬테카를로가 이 둘로 도우미 실력을 시뮬에 넣는다(FQS-F4-04)
// 실행: npx tsx scripts/funqa-sync/extract-hand.ts [--out <표본 json>] [--cat <고양이>] <real-out.json>[:장면]... — 맵 정보가 없는 옛 기록은 :BossRoom3_2 처럼 장면을 붙인다(없으면 BossRoom3)
// --out 이 없으면 data/hand-samples.json · --cat 은 기록을 플레이한 고양이(없으면 루미 · montecarlo 가 걷기 속도를 고양이 빌드 걷기 비로 옮긴다)
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { type 행동 } from '@platform/kit/gameplay';
import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';
import { 격자걷기 } from './walk.js';

type 점 = readonly [number, number];
interface 기록파일 { 맵?: { 장면: string }; 나자리?: number[][]; 걸음재기?: '격자'; 기록: { 행동기록: 행동[]; 다시계산?: { 초: number; 걸린초?: number }[]; 시작때?: number }; 변화?: { prop: string; value: unknown; occurredAt: string }[] }
export type 표본행동 = 행동 & { 버린초?: number };
const 둘째자리 = (v: number): number => Math.round(v * 100) / 100;

/**
 * 안 된 시도에 버린 초 — 고른 때부터 끝날 때까지(못 닿은 걷기 · 시간 상한을 넘긴 손 포함)와 바로 뒤 다시 계산 대기(다음 행동을 고르기 전까지)의 합.
 * 다시 계산하는 동안 고양이는 서 있다(F4-03 지옥 유적지 4인 한 번에 2~10초 · 다시 계산 102번 중 66번이 안 된 놓기 뒤)
 */
export function 버린초달기(들: readonly 행동[], 다시계산: readonly { 초: number; 걸린초?: number }[]): 표본행동[] {
  return 들.map((x, i) => {
    if (x.됨 !== false) return x;
    const 끝 = x.끝초 ?? x.도착초 ?? x.초;
    const 다음 = 들[i + 1]?.초 ?? Infinity;
    const 대기 = 다시계산.filter((d) => d.초 >= 끝 && d.초 < 다음).reduce((a, d) => a + (d.걸린초 ?? 0), 0);
    return { ...x, 버린초: 둘째자리(끝 - x.초 + 대기) };
  });
}

/**
 * 측정 서버 시계 − 게임 PC 시계(초). 행동 시각은 측정 서버(admin 컨테이너) Date.now() 이고 변화 occurredAt 은 VISION PC 의 게임 시각이다.
 * 놓기 도우미는 고기가 줄어든 것을 보자마자 끝나므로(fast.helper 80ms 간격) 된 놓기마다 끝초 − 그 놓기 동안 고기가 마지막으로 준 시각을 재고 가운데 값을 쓴다. 못 재면 0.
 * F4-02: 12-13 이후 기록이 모두 2.0~2.4초(PC 시계가 늦다). 재현이 행동을 2초씩 늦게 넣어 세계수 옆 적을 치는 공격이 늦었고, 첫여유초가 2초 짧게 잡혔다
 */
export function 시계차(r: Pick<기록파일, '기록' | '변화'>): number {
  const 시작때 = r.기록.시작때;
  if (시작때 === undefined || r.변화 === undefined) return 0;
  const 앞: Record<string, number> = {};
  const 내림: number[] = [];
  for (const c of r.변화) {
    if (!c.prop.endsWith('MeatNum.Value')) continue;
    const v = Number(c.value);
    if (c.prop in 앞 && v < 앞[c.prop]!) 내림.push((Date.parse(c.occurredAt) - 시작때) / 1000);
    앞[c.prop] = v;
  }
  const 차들 = r.기록.행동기록.flatMap((x) => {
    if (x.행동 !== '놓기' || x.됨 !== true || x.끝초 === undefined) return [];
    const 끝 = x.끝초;
    // PC 시계가 앞서면 고기가 끝보다 늦게 찍힌다 — 끝 뒤 3초까지 보고 끝에 가장 가까운 내림을 쓴다(다음 행동의 고기는 걸어가는 시간만큼 더 멀다)
    const t = 내림.filter((s) => s >= x.초 && s <= 끝 + 3).sort((a, b) => Math.abs(끝 - a) - Math.abs(끝 - b))[0];
    return t === undefined ? [] : [끝 - t];
  }).sort((a, b) => a - b);
  return 차들.length === 0 ? 0 : 둘째자리(차들[Math.floor(차들.length / 2)]!);
}

/** 변화 occurredAt 을 측정 서버 시계로 옮긴 기록 — 행동 시각과 같은 시계로 비교하게 기록을 읽자마자 한 번 부른다 */
export function 서버시계로<T extends Pick<기록파일, '기록' | '변화'>>(r: T): T {
  const 차 = 시계차(r);
  return 차 === 0 || r.변화 === undefined ? r : { ...r, 변화: r.변화.map((c) => ({ ...c, occurredAt: new Date(Date.parse(c.occurredAt) + 차 * 1000).toISOString() })) };
}

/**
 * 첫 행동을 고른 때부터 첫 적이 나오기까지 초(출현기 MonsterNumber 가 처음 0 보다 커진 때) — 못 읽으면 undefined.
 * 시뮬은 고양이가 0초에 첫 행동을 고르니, 실제는 입장 뒤 늦게 붙고 판 시작 다시 계산(F4-03 9초)을 기다린 만큼 준비 시간이 짧다
 */
export function 첫여유초(r: 기록파일): number | undefined {
  const 출현 = r.변화?.find((c) => c.prop.endsWith('MonsterNumber.Value') && Number(c.value) > 0);
  const 첫 = r.기록.행동기록[0];
  if (출현 === undefined || 첫 === undefined || r.기록.시작때 === undefined) return undefined;
  return 둘째자리((Date.parse(출현.occurredAt) - r.기록.시작때) / 1000 - 첫.초);
}

/** 그 시각 이전 마지막 위치(나자리 [초, x, z]) — 없으면 null */
export function 그때자리(나자리: readonly number[][], 초: number): 점 | null {
  let p: number[] | undefined;
  for (const x of 나자리) { if (x[0]! > 초) break; p = x; }
  return p === undefined ? null : [p[1]!, p[2]!];
}

/**
 * 옛 기록의 걸음을 격자 길로 다시 잰다 — 줍기는 출발 → 자리들 각 구간의 합(follow.ts 줍기 기록과 같다).
 * 못 재면(원래 걸음 없음 · 출발 모름 · 격자 길 없음) undefined — 직선 값을 남기면 걷기 속도가 다시 낮게 잡힌다
 */
export function 다시잰걸음(x: 행동, 출발: 점 | null, 걷기: (a: 점, c: 점) => number): number | undefined {
  const 점들 = x.자리들 !== undefined && x.자리들.length > 0 ? x.자리들 : x.자리 === undefined ? [] : [x.자리];
  if (x.걸음 === undefined || 출발 === null || 점들.length === 0) return undefined;
  const d = 점들.reduce((a, p, i) => a + 걷기(i === 0 ? 출발 : 점들[i - 1]!, p), 0);
  return Number.isFinite(d) ? d : undefined;
}

/** 표본에 남길 칸만 — 손 계산(kit hand.ts · montecarlo 버린손셈)이 보는 것. 걸음은 넘긴 값만(undefined 면 안 남긴다) */
export function 표본행동(x: 표본행동, 걸음: number | undefined): 표본행동 {
  const { 초, 행동: 종류, 시작초, 도착초, 끝초, 됨, 닿음, 버린초 } = x;
  return { 초, 행동: 종류, ...(시작초 === undefined ? {} : { 시작초 }), ...(도착초 === undefined ? {} : { 도착초 }), ...(끝초 === undefined ? {} : { 끝초 }), ...(됨 === undefined ? {} : { 됨 }), ...(닿음 === undefined ? {} : { 닿음 }), ...(걸음 === undefined ? {} : { 걸음: Math.round(걸음 * 100) / 100 }), ...(버린초 === undefined ? {} : { 버린초 }) };
}

/** 기록 하나의 행동 표본 — 안 된 시도에 버린초를 달고, 옛 기록(걸음재기 표시 없음)은 걸음을 격자 길로 다시 잰다. 싱크(sync.ts) 예측도 같은 표본으로 손을 잰다 */
export function 기록표본(r: 기록파일, 장면: string): 표본행동[] {
  const { 걷기 } = 격자걷기(장면격자[장면]!);
  return 버린초달기(r.기록.행동기록, r.기록.다시계산 ?? []).map((x) =>
    표본행동(x, r.걸음재기 === '격자' ? x.걸음 : 다시잰걸음(x, r.나자리 === undefined ? null : 그때자리(r.나자리, x.시작초 ?? x.초), 걷기)));
}

function 뽑기(): void {
  const { values: v, positionals: 파일들 } = parseArgs({ allowPositionals: true, options: { out: { type: 'string' }, cat: { type: 'string' } } });
  const 판들 = 파일들.map((인자) => {
    const [f, 붙인장면] = 인자.split(':') as [string, string | undefined];
    const r = 서버시계로(JSON.parse(readFileSync(f, 'utf8')) as 기록파일);
    const 장면 = 붙인장면 ?? r.맵?.장면 ?? 'BossRoom3';
    const 행동들 = 기록표본(r, 장면);
    const 여유 = 첫여유초(r);
    // 4인 기록은 회마다 cat0~3.json 이라 회 폴더 이름을 붙여 판을 가른다
    const 파일 = /^cat\d\.json$/.test(basename(f)) ? `${basename(dirname(f))}/${basename(f)}` : basename(f);
    return { 파일, 장면, 행동들, ...(여유 === undefined ? {} : { 첫여유초: 여유 }) };
  });
  const 출력 = v.out ?? join(dirname(fileURLToPath(import.meta.url)), 'data/hand-samples.json');
  writeFileSync(출력, JSON.stringify({ 출처: '실제 플레이 기록(real-out) 행동 — 걸음은 walk.ts 격자 길 길이(옛 기록은 다시 잼) · 버린초 · 첫여유초는 FQS-F4-04', ...(v.cat === undefined ? {} : { 고양이: v.cat }), 판들 }));
  console.log(판들.map((p) => `${p.파일} ${p.장면} 행동 ${p.행동들.length}${p.첫여유초 === undefined ? '' : ` · 첫여유 ${p.첫여유초}초`}`).join('\n'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) 뽑기();
