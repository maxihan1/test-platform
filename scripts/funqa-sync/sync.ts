// fun QA 싱크 — 실제 플레이 기록(real.ts 출력)마다 예측 싱크 · 엔진 싱크를 낸다(절차 2 · 6단계 · FQS-F4-01)
// 예측: 그 기록에서 잰 도우미 실력(시도 순서별 손 시간 · 됨 · 걷기 속도 · 첫여유초)을 넣고 작전을 시뮬로 한 번 실행한다(몬테카를로 회차모델과 같은 계산)
// 엔진: 실제 행동을 그대로 재현한다(제품 규칙 확인 측정과 같은 엔진싱크 함수). 둘 다 세계수 HP 를 첫 적부터 실제 끝까지 5초마다 비교해 그 시각 앞뒤 1초 안의 실제 값이 최대 체력 5% 안이면 맞은 점이다(HP싱크)
// 기록에 보스길이 있으면 예측 · 엔진 모두 보스를 그 길로 내보낸다(게임이 판마다 무작위로 고른다). 없는 옛 기록은 모델의 길 그대로다
// 실행: npx tsx scripts/funqa-sync/sync.ts <모델 json> <작전 json> <real-out.json>... — 작전이 휴리스틱 결과(montecarlo-1p-heuristic.json)면 모델 맵의 작전을 쓴다
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { type 모델, type 시뮬결과, type 행동종류, 돌리기, 첫웨이브당기기 } from '@platform/kit/gameplay';

import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';
import { HP싱크, 엔진싱크 } from '../authoring-funqa-engine-sync.js';
import type { 측정기록 } from '../authoring-funqa-learn.js';
import { 보스길넣기 } from './build-stages.js';
import { type 표본행동, 기록표본, 서버시계로, 첫여유초 } from './extract-hand.js';
import { 맵정책, 버린손셈 } from './montecarlo.js';
import { 격자걷기 } from './walk.js';

/** real.ts 출력 — 엔진싱크가 읽는 측정기록에 맵 장면과 보스가 온 길이 더 있다. 맵이 없는 옛 기록은 1스테이지(real.ts · extract-hand 와 같은 기본) */
type 실제기록 = 측정기록 & { 맵?: { 이름: string; 장면: string }; 보스길?: string };

/** 시뮬 결과의 지킬것 HP 줄 — 지면 그 초에 0 */
const 시뮬HP = (r: 시뮬결과, 키: string): [number, number][] => [...r.예상.flatMap((x) => (typeof x.값[키] === 'number' ? [[x.초, x.값[키]!] as [number, number]] : [])), ...(r.짐 === undefined ? [] : [[r.짐.초, 0] as [number, number]])];

/**
 * 그 기록의 손을 시도 순서대로 — 종류마다 [든초(손셈과 같은 계산), 됨, 그 시도의 걷기 속도]. 안 된 시도는 버린초에서 걸은 시간을 뺀 값이다(시뮬이 걷기를 따로 센다 · 다시 계산 대기는 든다).
 * 평균 하나로 넣으면 첫 놓기 4.8초 · 둘째 6.7초인 판도 놓기마다 8.8초가 되어 1웨이브 식물이 실제보다 늦었고, 안 된 시도를 다음 된 시도에 얹으면 실제는 다른 자리로 넘어갔는데 시뮬은 같은 자리에 늦게 놓았다걷기도 시도마다 2.7~3.8 로 달라 평균 속도로는 첫 놓기부터 2초씩 어긋났다(F4-01 214944 · 220955). 줍기 · 이동은 뺀다
 */
export function 차례손(들: readonly 표본행동[]): Partial<Record<행동종류, { 초: number; 됨: boolean; 걷기속도?: number }[]>> {
  const 목록: Partial<Record<행동종류, { 초: number; 됨: boolean; 걷기속도?: number }[]>> = {};
  for (const x of 들) {
    const k = x.행동 as 행동종류;
    if (k === '줍기' || k === '이동') continue;
    const 시작 = x.시작초 ?? x.초;
    const 초 = x.됨 === false ? (x.버린초 ?? 0) - ((x.도착초 ?? 시작) - 시작) : x.끝초 === undefined ? undefined : x.끝초 - (x.도착초 ?? x.초) + (시작 - x.초);
    const 걸은초 = (x.도착초 ?? 시작) - 시작;
    const 속도 = x.걸음 !== undefined && x.걸음 > 1 && 걸은초 > 0.5 ? { 걷기속도: Math.round((x.걸음 / 걸은초) * 100) / 100 } : {};
    // 키우기는 식물에 닿았으면 레벨이 안 올라도 고기를 냈으니 시뮬 세계가 결과를 정한다(kit 재현과 같은 규칙)
    const 됨 = x.됨 !== false || (k === '키우기' && x.닿음 !== false);
    if (초 !== undefined) (목록[k] ??= []).push({ 초: Math.round(Math.max(0, 초) * 100) / 100, 됨, ...속도 });
  }
  return 목록;
}

/**
 * 예측 싱크 — 시뮬 0초 = 실제 첫 행동. 첫 웨이브를 실제 첫여유초에 당기고 그 기록의 손 · 걷기 속도로 작전을 한 번 실행한다.
 * 첫여유초를 못 읽으면(변화 기록이 잘림) 이유
 */
export function 예측싱크(m: 모델, 실: 실제기록): { 싱크: number; 틀린초: number[]; 시뮬: 시뮬결과; 손: 모델['손']; 걷기속도: number } | { 왜: string } {
  const 여유 = 첫여유초(실);
  const 첫 = 실.기록.행동기록[0];
  if (여유 === undefined || 첫 === undefined) return { 왜: '첫 행동 · 첫 적 출현을 기록에서 못 읽었다' };
  const 장면 = 실.맵?.장면 ?? 'BossRoom3';
  const 표본 = 기록표본(실, 장면);
  const 잰 = 버린손셈(표본);
  const 손 = { 행동초: 잰?.행동초 ?? 2.6, ...(잰?.종류별 ? { 종류별: 잰.종류별 } : {}), 차례별: 차례손(표본) };
  const 걷기속도 = 잰?.걷기속도 ?? m.캐릭터.걷기속도;
  const 정책 = m.정책들[0] ?? [];
  const 시뮬 = 돌리기({ ...m, 웨이브: 첫웨이브당기기(m.웨이브, 여유), 손, 캐릭터: { ...m.캐릭터, 걷기속도 } }, 정책, 격자걷기(장면격자[장면]!).걷기);
  const 시작때 = 실.기록.시작때 ?? 실.시작;
  const 초 = (iso: string): number => (Date.parse(iso) - 시작때) / 1000 - 첫.초;
  const 실HP = 실.변화.filter((c) => c.prop.includes('Lumikantle')).map((c) => [초(c.occurredAt), c.value] as const);
  const 비교 = HP싱크(실HP, 시뮬HP(시뮬, m.볼값연결.지킬것 ?? '지킬것'), m.지킬것.체력, 여유, (실.기록.걸린초 ?? 0) - 첫.초);
  return 비교 === null ? { 왜: '첫 적이 나오기 전에 기록이 끝났다' } : { ...비교, 시뮬, 손, 걷기속도 };
}

function 재기(): void {
  const [모델파일, 작전파일, ...기록파일들] = process.argv.slice(2);
  if (모델파일 === undefined || 작전파일 === undefined || 기록파일들.length === 0) throw new Error('npx tsx scripts/funqa-sync/sync.ts <모델 json> <작전 json> <real-out.json>...');
  const f = JSON.parse(readFileSync(모델파일, 'utf8')) as { 모델: 모델 };
  const m: 모델 = { ...f.모델, 정책들: [맵정책(JSON.parse(readFileSync(작전파일, 'utf8')), 모델파일)] };
  const 퍼 = (v: number): string => `${Math.round(v * 100)}%`;
  const 초글 = (들: readonly number[]): string => (들.length === 0 ? '' : ` · 어긋난 초 ${들.slice(0, 12).map(Math.round).join(' ')}${들.length > 12 ? ' …' : ''}`);
  for (const 파일 of 기록파일들) {
    const 실 = 서버시계로(JSON.parse(readFileSync(파일, 'utf8')) as 실제기록);
    const 그판 = 보스길넣기(m, 실.보스길);
    const 예 = 예측싱크(그판, 실);
    const 엔 = 엔진싱크(그판, 실, { hp: 'Lumikantle', 적: 'MonsterNumber', 재화: 'MeatNum' }, 격자걷기(장면격자[실.맵?.장면 ?? 'BossRoom3']!).걷기);
    const 실끝 = `${실.기록.끝 ?? '끝 모름'} ${Math.round(실.기록.걸린초 ?? 0)}초`;
    console.log(`${파일} · 실제 ${실끝} · 행동 ${실.기록.행동기록.length} · 보스 길 ${실.보스길 ?? '모름(모델 그대로)'}`);
    console.log('왜' in 예 ? `  예측 싱크: 못 냄(${예.왜})` : `  예측 싱크 ${퍼(예.싱크)} · 시뮬 ${예.시뮬.이김 ? '이김' : `짐 ${예.시뮬.짐?.웨이브} ${Math.round(예.시뮬.짐?.초 ?? 0)}초`} · 손 ${JSON.stringify(예.손)} · 걷기 ${예.걷기속도.toFixed(2)}${초글(예.틀린초)}`);
    console.log('왜' in 엔 ? `  엔진 싱크: 못 냄(${엔.왜})` : `  엔진 싱크 ${퍼(엔.싱크)}${엔.어긋남 ? ` · 어긋난 구간 ${엔.어긋남}` : ''}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) 재기();
