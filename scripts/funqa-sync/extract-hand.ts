// fun QA 싱크 — 실제 플레이 기록(real-out)에서 행동 표본을 뽑아 data/hand-samples.json 에 쓴다. 몬테카를로(montecarlo.ts)가 회차마다 이 표본을 복원 추출한다
// 옛 기록(걸음재기 표시 없음)은 걸음을 그 시각 위치(나자리)에서 walk.ts 격자 길 길이로 다시 잰다 — FQS-F2-01 이전 기록은 직선거리로 남아 걷기 속도가 낮게 잡혔다.
// 새 기록(real.ts 가 걸음재기: '격자' 를 남김)은 걸음을 행동 순간의 위치로 이미 격자 길로 쟀으니 그대로 둔다 — 나자리는 1초 표본이라 늦을 수 있다
// 실행: npx tsx scripts/funqa-sync/extract-hand.ts <real-out.json>[:장면]... — 맵 정보가 없는 옛 기록은 :BossRoom3_2 처럼 장면을 붙인다(없으면 BossRoom3)
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type 행동 } from '@platform/kit/gameplay';
import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';
import { 격자걷기 } from './walk.js';

type 점 = readonly [number, number];
interface 기록파일 { 맵?: { 장면: string }; 나자리?: number[][]; 걸음재기?: '격자'; 기록: { 행동기록: 행동[] } }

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

/** 표본에 남길 칸만 — 손 계산(kit hand.ts)이 보는 것. 걸음은 넘긴 값만(undefined 면 안 남긴다) */
export function 표본행동(x: 행동, 걸음: number | undefined): 행동 {
  const { 초, 행동: 종류, 시작초, 도착초, 끝초, 됨, 닿음 } = x;
  return { 초, 행동: 종류, ...(시작초 === undefined ? {} : { 시작초 }), ...(도착초 === undefined ? {} : { 도착초 }), ...(끝초 === undefined ? {} : { 끝초 }), ...(됨 === undefined ? {} : { 됨 }), ...(닿음 === undefined ? {} : { 닿음 }), ...(걸음 === undefined ? {} : { 걸음: Math.round(걸음 * 100) / 100 }) };
}

function 뽑기(파일들: readonly string[]): void {
  const 판들 = 파일들.map((인자) => {
    const [f, 붙인장면] = 인자.split(':') as [string, string | undefined];
    const r = JSON.parse(readFileSync(f, 'utf8')) as 기록파일;
    const 장면 = 붙인장면 ?? r.맵?.장면 ?? 'BossRoom3';
    const { 걷기 } = 격자걷기(장면격자[장면]!);
    const 행동들 = r.기록.행동기록.map((x) =>
      표본행동(x, r.걸음재기 === '격자' ? x.걸음 : 다시잰걸음(x, r.나자리 === undefined ? null : 그때자리(r.나자리, x.시작초 ?? x.초), 걷기)));
    return { 파일: basename(f), 장면, 행동들 };
  });
  const 출력 = join(dirname(fileURLToPath(import.meta.url)), 'data/hand-samples.json');
  writeFileSync(출력, JSON.stringify({ 출처: '실제 플레이 기록(real-out) 행동 — 걸음은 walk.ts 격자 길 길이(옛 기록은 다시 잼)', 판들 }));
  console.log(판들.map((p) => `${p.파일} ${p.장면} 행동 ${p.행동들.length}`).join('\n'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) 뽑기(process.argv.slice(2));
