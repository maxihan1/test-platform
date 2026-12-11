// fun QA 싱크 — 맵마다 몬테카를로 N회 시뮬로 난이도를 잰다. 회차마다 실제 플레이 행동 표본(hand-samples.json)을 복원 추출해
// kit 손 계산으로 손 시간 · 걷기 속도 · 실패 비용을 다시 내고, 보스 식물 기절 씨앗도 회차마다 달리한다(FQS-F2-02)
// 한 번 실행하는 예측은 걷기 속도 0.3 차이로 결과가 뒤집혀(FQS-F2-01) 클리어 확률로 본다
// 실행: npx tsx scripts/funqa-sync/montecarlo.ts [--runs 1000] [--maps winter,winter2] [--plan <작전 json>] [--players 1] [--out <결과 json>]
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { type 행동, type 시뮬결과, 돌리기, 손셈 } from '@platform/kit/gameplay';
import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';
import { 맵들 } from './build-stages.js';
import { 격자걷기 } from './walk.js';

/** 씨앗으로 정한 난수(mulberry32) — 같은 씨앗이면 같은 회차들이 나온다 */
export function 난수만들기(씨: number): () => number {
  let a = 씨 >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 복원 추출 — 판마다 행동 수만큼 판 하나를 고르고 그 판에서 행동을 뽑는다(판 사이 차이와 판 안 차이를 둘 다 싣는다) */
export function 복원추출(판들: readonly (readonly 행동[])[], 난수: () => number): 행동[] {
  const 판 = 판들[Math.floor(난수() * 판들.length)]!;
  return Array.from({ length: 판.length }, () => 판[Math.floor(난수() * 판.length)]!);
}

export interface 회차 { 이김: boolean; 짐웨이브?: string; 짐초?: number; 끝지킬것: number; 웨이브끝지킬것: number[] }
export interface 집계 { 회수: number; 클리어: number; 클리어율: number; 웨이브별짐: Record<string, number>; 세계수: { 평균: number; p10: number; p50: number; p90: number } }

const 분위 = (정렬: readonly number[], q: number): number => (정렬.length === 0 ? 0 : 정렬[Math.min(정렬.length - 1, Math.floor(q * 정렬.length))]!);

/** 회차들을 클리어율 · 웨이브별 짐 수 · 마지막 세계수 분포(진 회차는 0)로 모은다 */
export function 모으기(회차들: readonly 회차[]): 집계 {
  const 클리어 = 회차들.filter((x) => x.이김).length;
  const 웨이브별짐: Record<string, number> = {};
  for (const x of 회차들) if (!x.이김) 웨이브별짐[x.짐웨이브 ?? '?'] = (웨이브별짐[x.짐웨이브 ?? '?'] ?? 0) + 1;
  const 세계수 = 회차들.map((x) => (x.이김 ? x.끝지킬것 : 0)).sort((a, b) => a - b);
  return {
    회수: 회차들.length, 클리어, 클리어율: 회차들.length === 0 ? 0 : 클리어 / 회차들.length, 웨이브별짐,
    세계수: { 평균: Math.round((세계수.reduce((a, v) => a + v, 0) / Math.max(1, 세계수.length)) * 10) / 10, p10: 분위(세계수, 0.1), p50: 분위(세계수, 0.5), p90: 분위(세계수, 0.9) },
  };
}

export const 회차로 = (r: 시뮬결과): 회차 => ({
  이김: r.이김, ...(r.짐 ? { 짐웨이브: r.짐.웨이브, 짐초: Math.round(r.짐.초) } : {}),
  끝지킬것: r.웨이브.at(-1)?.끝지킬것 ?? 0, 웨이브끝지킬것: r.웨이브.map((w) => w.끝지킬것),
});

function 실행(): void {
  const { values: v } = parseArgs({ options: { runs: { type: 'string', default: '1000' }, maps: { type: 'string' }, plan: { type: 'string' }, players: { type: 'string', default: '1' }, out: { type: 'string' }, seed: { type: 'string', default: '1' } } });
  const 자료 = join(dirname(fileURLToPath(import.meta.url)), 'data');
  const 작전 = JSON.parse(readFileSync(v.plan ?? join(자료, 'best_upgrade_focus_lumi.json'), 'utf8'));
  const 표본 = (JSON.parse(readFileSync(join(자료, 'hand-samples.json'), 'utf8')).판들 as { 행동들: 행동[] }[]).map((p) => p.행동들);
  const 고른 = v.maps?.split(',');
  const 결과: Record<string, 집계> = {};
  for (const [파일, 장면, 이름] of 맵들) {
    if (고른 !== undefined && !고른.includes(파일)) continue;
    const f = JSON.parse(readFileSync(join(자료, `stages/${파일}_lumi.json`), 'utf8'));
    const { 걷기 } = 격자걷기(장면격자[장면]!);
    const 난수 = 난수만들기(Number(v.seed));
    const 회차들: 회차[] = [];
    for (let i = 0; i < Number(v.runs); i += 1) {
      const 잰 = 손셈(복원추출(표본, 난수));
      const 손 = { 행동초: 잰?.행동초 ?? 2.6, ...(잰?.종류별 ? { 종류별: 잰.종류별 } : {}) };
      const 걸음 = 잰?.걷기속도 ?? f.모델.캐릭터.걷기속도;
      const r = 돌리기({ ...f.모델, 인원: Number(v.players), 기절씨: Math.floor(난수() * 1e6), 손, 캐릭터: { ...f.모델.캐릭터, 걷기속도: 걸음 }, 정책들: [작전.정책] }, 작전.정책, 걷기);
      회차들.push(회차로(r));
    }
    const s = 모으기(회차들);
    결과[파일] = s;
    const 짐 = Object.entries(s.웨이브별짐).map(([w, n]) => `${w} ${n}`).join(' · ');
    console.log(`${이름}(${파일}) ${s.회수}회 · 클리어 ${(s.클리어율 * 100).toFixed(1)}% · 마지막 세계수 평균 ${s.세계수.평균} · p10/50/90 ${s.세계수.p10}/${s.세계수.p50}/${s.세계수.p90}${짐 ? ` · 짐 ${짐}` : ''}`);
  }
  if (v.out) writeFileSync(v.out, JSON.stringify({ 작전: v.plan ?? 'best_upgrade_focus_lumi.json', 인원: Number(v.players), 회수: Number(v.runs), 결과 }, null, 1));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) 실행();
