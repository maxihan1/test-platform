// fun QA 싱크 — CAT 모든 스테이지(맵 10개) 시뮬 모델을 만든다. 맵 값(길 · 세계수 · 웨이브 · 적)은 작성 에이전트가 게임에서 읽은 계산 파일(data/stages/calc)에서,
// 게임 규칙(세계 코드 · 식물 · 손 · 아이템)은 1스테이지 실측 보정 모델(data/rules_code2_lumi.json)에서 가져와 data/stages/<맵>_lumi.json 에 쓴다
// 실행: npx tsx scripts/funqa-sync/build-stages.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';

type 점 = [number, number];
interface 출현 { 길: string; 수: number; 간격: number; 종류: string; 처음초: number }
interface 계산적 { 이름: string; 체력: number; 속도: number; 끝초당피해: number }
interface 계산 { 곳: string; 근거들: Record<string, string>; 지킬것: { 자리: 점 }; 길: Record<string, 점[]>; 캐릭터: { 자리: 점 }; 적종류: 계산적[]; 웨이브: { 이름: string; 쉬는초: number; 출현: 출현[] }[] }

const 여기 = dirname(fileURLToPath(import.meta.url));
const 자료 = join(여기, 'data');

/** 맵 파일 이름 · 장면 · 게임 화면의 맵 이름 · 빌드 데이터 접두사 */
export const 맵들 = [
  ['spring', 'BossRoom', '고양이 마을', 'B1_'], ['spring2', 'BossRoom1_2', '고양이 마을 2', 'B1_2_'],
  ['fall', 'BossRoom2', '가을 밤의 허수아비', 'B2_'], ['fall2', 'BossRoom2_2', '회오리 절벽', 'B2_2_'],
  ['winter', 'BossRoom3', '소심한 눈사람', 'B3_'], ['winter2', 'BossRoom3_2', '메리 크리스마스', 'B3_2_'],
  ['ruins', 'BossRoom4', '고요한 유적지', 'B4_'], ['ruins2', 'BossRoom4_2', '고요한 유적지 2', 'B4_2_'],
  ['seashore', 'BossRoom5', '들쑥날쑥 해변', 'B5_'], ['seashore2', 'BossRoom5_2', '들쑥날쑥 해변 2', 'B5_2_'],
] as const;

// 1스테이지 실제 기록(real-out8~10)으로 맞춘 출현 규칙: 길마다 출현 목록 차례대로 1.52초 간격(빌드 SpawnInverval 과 무관) · 첫 출현 1.5초 · 보스는 81.5초
export const 출현간격 = 1.52;
const 첫출현초 = 1.5;
const 보스출현초 = 81.5;

/** 길마다 출현 목록 차례대로 이어 나오게 처음초를 다시 매긴다 — 보스(이름이 보스)는 보스출현초 */
export function 출현다시매기기(출현들: readonly 출현[]): 출현[] {
  const 다음: Record<string, number> = {};
  return 출현들.map((o) => {
    if (o.종류 === '보스') return { ...o, 간격: 0, 처음초: 보스출현초 };
    const 처음초 = 다음[o.길] ?? 첫출현초;
    다음[o.길] = 처음초 + o.수 * 출현간격;
    return { ...o, 간격: o.수 > 1 ? 출현간격 : 0, 처음초: Math.round(처음초 * 10) / 10 };
  });
}

const 선분거리 = (p: 점, a: 점, b: 점): number => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const L = dx * dx + dy * dy;
  const t = L === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};

/**
 * 심을 자리 후보 — 걸을 수 있는 짝수 칸 가운데, 길 위(1.2 안)가 아니고 세계수 둘레 밖이며 길에서 6 안(Blaster 1레벨 사거리 7).
 * ponytail: 게임의 실제 심기 가능 판정(IsPositionFree)이 아니다. 실제 플레이에서 막힌 자리가 나오면 그 맵 모델에서 뺀다(1스테이지 근거_자리)
 */
export function 자리후보만들기(격: { 최소i: number; 최소j: number; 너비: number; 높이: number; 칸: string }, 길: Record<string, 점[]>, 지킬자리: 점, 둘레: number): 점[] {
  const 선분들 = Object.values(길).flatMap((점들) => 점들.slice(1).map((b, k) => [점들[k]!, b] as const));
  const 후보: 점[] = [];
  for (let i = 격.최소i; i < 격.최소i + 격.너비; i += 1) {
    for (let j = 격.최소j; j < 격.최소j + 격.높이; j += 1) {
      if (i % 2 !== 0 || j % 2 !== 0 || 격.칸[(j - 격.최소j) * 격.너비 + (i - 격.최소i)] !== '1') continue;
      const p: 점 = [i + 0.5, j + 0.5];
      const d = Math.min(...선분들.map(([a, b]) => 선분거리(p, a, b)));
      if (d >= 1.2 && d <= 6 && Math.hypot(p[0] - 지킬자리[0], p[1] - 지킬자리[1]) >= 둘레) 후보.push(p);
    }
  }
  return 후보;
}

/** 계산 파일 근거(값파일:B3_2_MonsterGhost_Wave1)로 빌드 MonsterTypeData 이름을 찾는다 — 못 찾으면 null */
export function 타입이름(근거: string | undefined, 접두: string, 타입들: Record<string, unknown>): string | null {
  const 값 = 근거?.split(':')[1];
  if (값 === undefined) return null;
  // 일반 적은 B3_2_MonsterGhost_Wave1 → B3_2_MonsterGhostData_Wave1, 보스는 B1_RabbitBoss → B1_RabbitBossMonsterTypeData, 중간보스는 B4_TempMiddleBossMonsterTypeData(_6)
  const 웨이브 = /_Wave ?(\d+)$/.exec(값)?.[1];
  const 후보 = [값.replace(/_Wave/, 'Data_Wave'), `${값}MonsterTypeData`];
  if (/MiddleBoss/.test(값)) 후보.push(`${접두}TempMiddleBossMonsterTypeData_${웨이브 ?? ''}`, `${접두}TempMiddleBossMonsterTypeData`);
  // B2_Boss 처럼 종류 없이 적힌 보스는 그 접두의 보스 타입(B2_CobraBossMonsterTypeData) — B2_ 가 B2_2_ 를 집지 않게 접두 뒤가 2_ 인 것은 뺀다
  if (/_Boss$/.test(값)) 후보.push(...Object.keys(타입들).filter((k) => k.startsWith(접두) && !k.slice(접두.length).startsWith('2_') && /^[A-Za-z]+BossMonsterTypeData$/.test(k.slice(접두.length)) && !/Middle/.test(k)));
  return 후보.find((k) => k in 타입들) ?? null;
}

function 만들기(): void {
  const 기준 = JSON.parse(readFileSync(join(자료, 'rules_code2_lumi.json'), 'utf8'));
  const W = 기준.모델;
  const 타입들 = JSON.parse(readFileSync(join(자료, 'stages/monster-types.json'), 'utf8')).MonsterTypeData as Record<string, Record<string, unknown>>;
  for (const [파일, 장면, 이름, 접두] of 맵들) {
    const A = JSON.parse(readFileSync(join(자료, `stages/calc/${파일}.json`), 'utf8')) as 계산;
    // 1스테이지는 실제 플레이로 맞춘 모델을 그대로 쓴다
    if (파일 === 'winter') {
      writeFileSync(join(자료, `stages/${파일}_lumi.json`), JSON.stringify({ ...기준, 모델: { ...W, 맵: { 파일, 장면, 이름 } } }));
      console.log(`${이름}(${장면}) 1스테이지 보정 모델 그대로`);
      continue;
    }
    const 적종류: Record<string, unknown> = {};
    const 못찾은: string[] = [];
    for (const e of A.적종류) {
      const t = 타입이름(A.근거들[`적종류.${e.이름}`], 접두, 타입들);
      if (t === null) 못찾은.push(e.이름);
      const 원본 = t === null ? undefined : 타입들[t]!;
      const 보스 = 원본 === undefined ? e.끝초당피해 > 0.3 : Number(원본.IsBoss) === 1 || Number(원본.IsMiddleBoss) === 1;
      // 끝 피해 · 보상은 1스테이지 실측(일반 0.5 · 보스 1 · 처치 고기 1). 원본은 특수 행동(원거리 · 기절 스킬)을 모델에 넣을 때 쓴다
      적종류[e.이름] = { 이름: e.이름, 체력: e.체력, 속도: e.속도, 닿으면피해: 0, 끝초당피해: 보스 ? 1 : 0.5, 보상: 1, ...(원본 === undefined ? {} : { 원본: { 타입: t, ...원본 } }) };
    }
    const 웨이브 = A.웨이브.map((w) => {
      const 출현 = 출현다시매기기(w.출현);
      return { 보스: 출현.some((o) => o.종류 === '보스'), 이름: w.이름, 출현, 쉬는초: w.쉬는초 };
    });
    const 격 = 장면격자[장면];
    if (격 === undefined) throw new Error(`${장면} 격자가 tests/cat/helpers/grid.helper.ts 에 없다`);
    const 자리후보 = 자리후보만들기(격, A.길, A.지킬것.자리, W.설치물둘레.반경);
    const 모델: Record<string, unknown> = { ...W, 맵: { 파일, 장면, 이름 }, 곳: A.곳, 길: A.길, 지킬것: { ...W.지킬것, 자리: A.지킬것.자리 }, 담당: A.지킬것.자리, 캐릭터: { ...W.캐릭터, 자리: A.캐릭터.자리 }, 적종류, 웨이브, 자리후보 };
    for (const k of ['근거_출현', '근거_자리']) delete 모델[k];
    모델.근거_맵 = `계산 파일 calc/${파일}.json(맵 값) + rules_code2_lumi.json(게임 규칙) · 출현 ${출현간격}초 차례 · 끝 피해 0.5/1 · 처치 고기 1 · 자리후보 격자 짝수 칸 ${자리후보.length}곳 · 적 특수 행동(원거리 · 분열 · 보스 식물 기절)은 세계 코드에 아직 없다(monster-rules.md)`;
    writeFileSync(join(자료, `stages/${파일}_lumi.json`), JSON.stringify({ ...기준, 모델 }));
    const 수 = 웨이브.map((w) => w.출현.reduce((a, o) => a + o.수, 0));
    console.log(`${이름}(${장면}) 길 ${Object.keys(A.길).length} · 웨이브 ${웨이브.length} · 적 ${수.join('/')} · 자리후보 ${자리후보.length}${못찾은.length > 0 ? ` · 빌드 타입 못 찾음 ${못찾은.join(',')}` : ''}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) 만들기();
