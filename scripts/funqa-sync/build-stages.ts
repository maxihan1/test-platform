// fun QA 싱크 — CAT 모든 스테이지(맵 10개) 시뮬 모델을 만든다. 맵 값(길 · 세계수 · 웨이브 · 적)은 작성 에이전트가 게임에서 읽은 계산 파일(data/stages/calc)에서,
// 게임 규칙(세계 코드 · 식물 · 손 · 아이템)은 1스테이지 실측 보정 모델(data/rules_code2_lumi.json)에서 가져와 data/stages/<맵>_lumi.json 에 쓴다
// 실행: npx tsx scripts/funqa-sync/build-stages.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { 모델 } from '@platform/kit/gameplay';
import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';

type 점 = [number, number];
interface 출현 { 길: string; 수: number; 간격: number; 종류: string; 처음초: number }
interface 계산적 { 이름: string; 체력: number; 속도: number; 끝초당피해: number }
interface 계산 { 곳: string; 근거들: Record<string, string>; 지킬것: { 자리: 점 }; 길: Record<string, 점[]>; 캐릭터: { 자리: 점 }; 재화: { 시작: number }; 적종류: 계산적[]; 웨이브: { 이름: string; 쉬는초: number; 출현: 출현[] }[] }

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

/** 출현기의 기다림(WaitForSeconds)은 한 프레임 늦게 끝난다. 60프레임 PC 에서 1.0초가 1.017초 · 0.4초가 0.417초였다(실제 기록 22건의 출현 간격 · FQS-F4-02) */
const 프레임초 = 1 / 60;
/** Blaster 미리보기 캡슐 반지름(빌드 PlantTypeData BlasterType ColRange 1.4) — 자리 후보는 쌍둥이 꽃 기준이다 */
const 식물반지름 = 1.4;
const 둥 = (v: number): number => Math.round(v * 1000) / 1000;
/**
 * 보스는 출현 목록의 마지막 적을 내보내고 그 기다림이 끝나자마자 나온다. 게임은 목록을 다 낸 뒤 SpawnBossServerRPC 를 부른다(MonsterSpawner SpawnWave @532~551).
 * 실제 기록 16건 모두 출현 수(MonsterNumber)가 그때 1 늘었다(1스테이지 9건 1.52초 뒤 · 메리 크리스마스 7건 1.02초 뒤 · FQS-F4-02).
 * 예전에는 표본(4초마다)에 처음 보인 자리에서 거꾸로 셈해 24초 뒤로 봤다. 1스테이지 9건은 나온 지 4 ~ 6.5초 만에 이미 길 위를 걷고 있었다
 */
export const 보스출현초 = (일반: readonly 출현[]): number => 둥(Math.max(0, ...일반.map((o) => o.처음초 + o.수 * o.간격)));

/**
 * 길마다 게임 출현기(MonsterSpawner SpawnWave)처럼 출현 목록을 돌아가며 처음초를 다시 매긴다 — 보스(이름이 보스)는 보스출현초(목록 끝 뒤).
 * 계산 파일의 간격은 한 번 들를 때 내보내는 수(SpawnInverval)이고 처음초는 한 마리 내보낸 뒤 기다리는 초(SpawnDelay)다. 다 나온 줄은 기다리지 않고 건너뛴다.
 * 들를 때마다 출현 한 줄(수 = 그때 내보낸 수 · 간격 = 기다리는 초)로 나눈다.
 * 첫 적은 웨이브가 시작하자마자 나온다. 게임은 내보내기부터 하고 기다린다(SpawnWave @230~370). 2웨이브 넘게 간 실제 기록 17건 모두 남은 적이 0 이 된 뒤 15.03초 · 30.03초에
 * 다음 첫 적이 나왔다. 예전에는 웨이브 시작 1.5초 뒤로 봐서 웨이브마다 그만큼씩 밀렸다(FQS-F4-02)
 * 예전에는 1스테이지 실측(목록 차례대로 1.52초)을 모든 맵에 썼다. 1스테이지는 SpawnDelay 가 1.5 라 맞았고, 지옥 고요한 유적지 4인 실제는 1웨이브 92마리가 8.75초에 다 나왔는데 모델은 37초로 나눠 냈다(2026-12-12 FQS-F4-04)
 */
export function 출현다시매기기(출현들: readonly 출현[]): 출현[] {
  const 줄들 = 출현들.filter((o) => o.종류 !== '보스');
  const r: 출현[] = [];
  for (const 길 of new Set(줄들.map((o) => o.길))) {
    const 목록 = 줄들.filter((o) => o.길 === 길).map((o) => ({ o, 남은: o.수 }));
    let t = 0;
    for (let i = 0; 목록.some((x) => x.남은 > 0); i = (i + 1) % 목록.length) {
      const x = 목록[i]!;
      if (x.남은 === 0) continue;
      // 간격 0 줄(보스 밖에 이름이 다른 한 마리)도 한 마리씩 낸다 — 0 이면 남은 수가 안 줄어 끝나지 않는다
      const 수 = Math.min(Math.max(1, x.o.간격), x.남은);
      const 기다림 = x.o.처음초 + 프레임초;
      r.push({ ...x.o, 수, 간격: 둥(기다림), 처음초: 둥(t) });
      x.남은 -= 수;
      t += 수 * 기다림;
    }
  }
  return [...r, ...출현들.filter((o) => o.종류 === '보스').map((o) => ({ ...o, 간격: 0, 처음초: 보스출현초(r) }))];
}

/**
 * 길 앞에 출현 자리를 붙인다. 게임은 적을 출현 자리(MonsterSpawner.SpawnPos)에 만들고 첫 웨이포인트까지 걷게 한다(monster-rules.md 12절).
 * 계산 파일의 길은 웨이포인트부터라, 붙이지 않으면 시뮬 적이 6.5~9.4칸 앞에서 출발했다(지옥 고요한 유적지 4인 재현 세계수가 평균 3초 일찍 0 · LEFT-F1-87)
 */
export function 출현자리붙이기(길: Record<string, 점[]>, 자리들: Record<string, 점> | undefined): Record<string, 점[]> {
  return Object.fromEntries(Object.entries(길).map(([이름, 점들]) => [이름, 자리들?.[이름] === undefined ? 점들 : [자리들[이름]!, ...점들]]));
}

const 선분거리 = (p: 점, a: 점, b: 점): number => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const L = dx * dx + dy * dy;
  const t = L === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};

/** 게임 오브젝트 경로가 보스인가 — 맵마다 프리팹 이름이 …Boss · …_boss 로 끝난다(B3_2_Boss · B1_RabbitBoss · B3_MonsterGhostBig_Wave6_boss). 중간보스(…MiddleBoss…)는 아니다 */
export const 보스주소 = /(?<!Middle)boss\(Clone\)(\[\d+\])?$/i;

/**
 * 그 자리에서 가장 가까운 길 이름 — 보스가 처음 보인 자리로 보스가 온 길을 가른다(real.ts 보스길). 표본이 늦어 몇 초 걸은 뒤여도 갈린다(두 길이 가장 가까운 곳이 메리 크리스마스 2.7칸 · 1스테이지 7.6칸)
 * ponytail: 가을 밤의 허수아비 · 고양이 마을 2 는 나온 지 4초쯤 걷는 곳에서 길이 엇갈린다. 거기서 처음 보이면 다른 길로 남을 수 있다. 그 맵을 실제로 플레이하게 되면 표본 둘로 가른다
 */
export function 가까운길(길: Readonly<Record<string, readonly (readonly [number, number])[]>>, p: 점): string {
  const 거리 = (점들: readonly (readonly [number, number])[]): number => Math.min(...점들.slice(1).map((b, i) => 선분거리(p, 점들[i] as 점, b as 점)));
  return Object.keys(길).reduce((a, k) => (거리(길[k]!) < 거리(길[a]!) ? k : a));
}

/**
 * 보스가 나오는 길을 바꾼 모델 — 게임은 보스 길을 판마다 무작위로 고른다(MonsterSpawner SpawnBossServerRPC @184~193 Random.Range).
 * 모델의 보스 길은 하나뿐이라, 재현 · 예측은 실제 기록의 길을 넣고 작전 고르기는 회차마다 뽑은 길을 넣는다. 길을 모르면(옛 기록) 모델 그대로다.
 * 메리 크리스마스 기록 051956 · 053237 은 어느 길을 넣느냐에 따라 엔진 싱크가 100% 와 52% 로 갈렸다(FQS-F4-02)
 */
export function 보스길넣기<T extends 모델>(m: T, 길: string | undefined): T {
  if (길 === undefined) return m;
  const 보스인가 = (종류: string): boolean => (m.적종류[종류] as { 보스?: boolean }).보스 === true;
  return { ...m, 웨이브: m.웨이브.map((w) => ({ ...w, 출현: w.출현.map((o) => (보스인가(o.종류) ? { ...o, 길 } : o)) })) };
}

/** 심기 금지 충돌체(빌드 레이어 18) — 상자는 중심 · 반 크기 · y축 각도(도), 구는 중심 · 반지름. x · z 평면으로 본다 */
export type 막기모양 = { 중심: 점; 반: 점; 각?: number } | { 중심: 점; 반지름: number };

/** 점에서 막기 모양 가장자리까지 거리 — 안이면 0 이하 */
export function 막기거리(m: 막기모양, p: 점): number {
  if ('반지름' in m) return Math.hypot(p[0] - m.중심[0], p[1] - m.중심[1]) - m.반지름;
  const a = ((m.각 ?? 0) * Math.PI) / 180;
  const [dx, dz] = [p[0] - m.중심[0], p[1] - m.중심[1]];
  const x = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) - m.반[0];
  const z = Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) - m.반[1];
  return Math.hypot(Math.max(x, 0), Math.max(z, 0)) + Math.min(Math.max(x, z), 0);
}

/** 도우미가 미리보기를 맞출 때 받아 주는 어긋남의 상한(fast-plant.helper.ts 빠른미리보기 · fast.helper.ts 놓기). 막는 물체에서 이만큼 더 떨어져야 어긋나게 놓아도 심긴다 */
const 놓기오차 = 0.45;
/** 후보를 옮겨 볼 차이 — 1칸 안을 0.1칸 간격으로, 가까운 것부터. 첫째는 옮기지 않는 것이다 */
const 옮길차이: 점[] = Array.from({ length: 21 * 21 }, (_, k): 점 => [(k % 21) - 10, Math.floor(k / 21) - 10]).filter(([x, z]) => Math.hypot(x, z) <= 10).sort((a, b) => Math.hypot(...a) - Math.hypot(...b)).map(([x, z]) => [x / 10, z / 10]);

/**
 * 심을 자리 후보 — 게임은 미리보기 캡슐(반지름 = 식물 ColRange)에 다른 충돌체가 겹치면 못 심는다(PlantPreview.RefreshOverlap · IsPositionFree).
 * 걸을 수 있는 짝수 칸 가운데 심기 금지 충돌체(레이어 18 · 길 막기 · 물 · 막기 구)와 반지름 안에서 안 겹치고, 세계수 둘레 밖이며, 길 중심선에서 반지름 ~ 6(Blaster 1레벨 사거리 7)인 칸.
 * 12-11 실제 놓기 기록 133건 중 127건과 맞다(이미 심은 식물 간격 2.8 포함 · 세계 코드 설치물둘레).
 * 막는 물체까지 여유가 놓기오차보다 좁은 칸은 1칸 안에서 여유가 되는 가장 가까운 지점으로 옮기고, 없으면 뺀다. 메리 크리스마스 실제 10회의 "자리 막힘" 실패 9번이 모두 여유 0.23 아래 자리였다(FQS-F4-02)
 * ponytail: 모양 정보가 없는 메시 충돌체(돌 등)는 못 본다 — 1스테이지 (20.5,23.5) · (24.5,34.5) 처럼 실제 플레이에서 막힌 자리는 맵 모델에서 뺀다
 */
export function 자리후보만들기(격: { 최소i: number; 최소j: number; 너비: number; 높이: number; 칸: string }, 길: Record<string, 점[]>, 지킬자리: 점, 둘레: number, 막기: readonly 막기모양[], 반지름: number): 점[] {
  const 선분들 = Object.values(길).flatMap((점들) => 점들.slice(1).map((b, k) => [점들[k]!, b] as const));
  const 심기나 = (p: 점, 여유: number): boolean => {
    const [a, b] = [Math.floor(p[0]) - 격.최소i, Math.floor(p[1]) - 격.최소j];
    if (a < 0 || a >= 격.너비 || 격.칸[b * 격.너비 + a] !== '1' || 막기.some((m) => 막기거리(m, p) < 반지름 + 여유 - 1e-9)) return false;
    const d = Math.min(...선분들.map(([s, e]) => 선분거리(p, s, e)));
    // 길 막기 충돌체가 없는 맵(BossRoom2 · 3 · 4 · 5 는 PlantBlocking 길 막기가 없다)도 길 위에 심지 않게 길 중심선에서 반지름 안은 뺀다
    return d >= 반지름 && d <= 6 && Math.hypot(p[0] - 지킬자리[0], p[1] - 지킬자리[1]) >= 둘레;
  };
  const 후보: 점[] = [];
  for (let i = 격.최소i; i < 격.최소i + 격.너비; i += 1) {
    for (let j = 격.최소j; j < 격.최소j + 격.높이; j += 1) {
      const p: 점 = [i + 0.5, j + 0.5];
      if (i % 2 !== 0 || j % 2 !== 0 || !심기나(p, 0)) continue;
      const 옮긴 = 옮길차이.map(([x, z]): 점 => [둥(p[0] + x), 둥(p[1] + z)]).find((q) => 심기나(q, 놓기오차));
      if (옮긴 !== undefined) 후보.push(옮긴);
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

/**
 * 이름으로 못 찾은 적은 같은 접두에서 체력 · 속도가 같은 빌드 타입이 하나뿐일 때 그것 — 계산 파일 능력치는 장면 프리팹이 가리킨 타입 값이라 같으면 그 타입이다
 * (12-11 B5 들쑥날쑥 해변 MonsterSlime_Wave4 는 B5_MonsterRedDevilData_Wave4 값을 쓴다 · 분열하지 않는다)
 */
export function 능력치짝(적: { 체력: number; 속도: number }, 접두: string, 타입들: Record<string, Record<string, unknown>>): string | null {
  const 같은 = Object.keys(타입들).filter((k) => k.startsWith(접두) && !k.slice(접두.length).startsWith('2_') && 타입들[k]!.MaxHP === 적.체력 && 타입들[k]!.MaxSpeed === 적.속도);
  return 같은.length === 1 ? 같은[0]! : null;
}

/** 죽을 때 소환하는 적의 빌드 타입 — SLIME(5)은 같은 웨이브 미니 슬라임 2마리, MIMIC(3)은 비홀더 1마리(monster-rules.md 4절) */
export function 소환타입(타입: string, 종: number, 타입들: Record<string, unknown>): { 타입: string; 수: number } | null {
  const 접두 = /^(B\d(?:_2)?_)/.exec(타입)?.[1] ?? '';
  const 웨이브 = /Wave ?(\d+)$/.exec(타입)?.[1];
  const [찾을, 수] = 종 === 5 ? ['MonsterSlimeMiniData', 2] : 종 === 3 ? ['MonsterBeholderData', 1] : [null, 0];
  if (찾을 === null) return null;
  const 맞음 = Object.keys(타입들).find((k) => k.startsWith(`${접두}${찾을}_Wav`) && /(\d+)$/.exec(k)?.[1] === 웨이브) ?? (찾을 in 타입들 ? 찾을 : undefined);
  return 맞음 === undefined ? null : { 타입: 맞음, 수 };
}

/**
 * 세계 코드에 게임 코드 규칙 셋을 더한다(monster-rules.md) — 적종류에 필드가 없으면 예전과 같다
 * 1. 세계수 공격 간격 = AttackTime + 0.3(공격간격) · 피해는 늘 1(끝초당피해 0.5 × 2)
 * 2. 죽으면 그 자리 · 같은 길 진행에서 소환(죽으면소환)
 * 3. 보스 식물 기절 — 나온 뒤 쓰기[i].초가 지나면 1초 서서 식물 수만큼 표식, 표식초 뒤 기절초 동안 식물이 못 쏜다(유지는 계속 준다).
 *    게임은 세계수를 치는 동안 다음 대기 틈(1초 안)까지 미루는데 시뮬은 미루지 않는다. 판 중간에서 이어 흘리면 나온 시각을 이은 때로 친다
 * 4. 인원수 — 적은 나올 때 체력이 시작 인원수(모델 인원 · 기본 1)에 따라 1 · 1.5 · 1.75 · 2배(정수로 버림 · MonsterNetworkHP.OnNetworkSpawn). 소환된 적도 같다.
 *    웨이브 사이 쉬는 시간은 모델 쉬는초인원별[인원 - 1](맵 BreakTimes · break-times.json)이고, 아직 못 읽은 맵은 1인 값이다.
 *    첫 웨이브 대기는 인원과 상관없이 웨이브 쉬는초 그대로다 — 게임은 출현기가 생길 때 WaitTime = PreTime 으로 잡는다(MonsterSpawner.OnNetworkSpawn)
 * 5. 고양이마다 체력 · 쓰러짐 · 아이템 쿨(PlayerStatus 는 고양이마다다 · 읽기 · 회복 · 쿨은 지금 행동하는 고양이 것). 적은 고양이를 치지 않는다(근접은 세계수만 · 원거리는 AttackType 1 이 없어 꺼짐 · monster-rules.md 1 · 2절).
 *    모델에 적 공격이 있으면 사거리 안의 쓰러지지 않은 가장 가까운 고양이를 친다(MonsterRangeAttackAction.FindTarget).
 *    고양이가 쓰러지는 길은 폭탄뿐이다 — 기절을 주는 아이템은 범위 안의 다른 고양이도 3초 기절시키고(BombProjectile.PerformAttack 이 Player 태그도 Stun · LumiStunAction Duration 3),
 *    기절이 시작되면 7초 동안 다시 안 걸리며(PlayerStunAction m_ImmuneUntil) 가진 고기 (고기 + 3) / 4 를 그 자리에 떨어뜨린다(DropMeatCount).
 *    재화함께면 게임의 고양이별 고기(MeatNum) 대신 팀 지갑을 인원으로 나눈 몫을 그 고양이 고기로 본다
 *    던진 고양이는 안 걸린다 — 폭탄은 몸 앞 6.6(BombRange 6 × 1.1)에 떨어져 범위 5 밖이다
 * 기절 대상은 게임처럼 균등 무작위 — 시뮬이 재현되게 모델 기절씨(없으면 0)와 적 번호로 정한 의사 난수를 쓴다. 씨를 바꿔 여러 번 흘리면 운의 폭이 보인다
 */
/** 시작 인원수별 적 체력 배율 — 그 밖의 인원은 1배(MonsterNetworkHP.OnNetworkSpawn) */
export const 인원체력배 = [1, 1.5, 1.75, 2] as const;
const 인원체력 = `Math.trunc(종.체력 * ([${인원체력배.join(', ')}][(m.인원 ?? 1) - 1] ?? 1))`;
/** 웨이브 사이 쉬는 시간 — 게임은 BreakTimes[Clamp(인원 - 1)] 을 쓴다. 모델 쉬는초인원별(실제 플레이에서 읽은 배열)이 없으면 웨이브 쉬는초(1인 값) */
const 인원쉬는초 = (웨이브: string): string => `(m.쉬는초인원별 ? m.쉬는초인원별[Math.min(Math.max((m.인원 ?? 1) - 1, 0), m.쉬는초인원별.length - 1)] : ${웨이브}.쉬는초)`;

/** 적이 죽고 사라지기까지 초 — 남은 적 수(MonsterNumber)는 사라질 때(OnNetworkDespawn) 준다. 그 전까지 웨이브가 안 끝나 쉬는 시간도 안 켜지고 식물 체력도 준다(MonsterDeathAction DeathCo WaitForSeconds 3) */
const 사라짐초 = 3;

export function 세계글고치기(글: string): string {
  const 바꿀 = [
    // 웨이브는 마지막 적이 죽고 사라짐초 뒤에 닫힌다. 1스테이지 실제 웨이브 끝이 웨이브마다 3초씩 늦어 쉬는 시간 · 식물 체력이 밀렸다(F4-01 225116 · 왼쪽 식물이 시뮬에서만 먹이 1초 전에 사라졌다)
    // 키우기도 C 다. 식물 체력이 80%(HealFirstHPRate) 아래면 고기를 치료에 먼저 쓰고 남은 고기로 키운다(PlayerPlantHPAction · rule:치료우선).
    // 시뮬은 바로 키워 체력을 가득 채웠고, 실제는 치료만 되고 레벨이 안 오른 일(C 2번 · 고기 0)을 안 된 행동으로만 봤다(F4-01 225116 · 230214 왼쪽 식물이 시뮬에서만 사라졌다)
    ['      if (값 === undefined) return false;\n      const 낼값 =', `      if (값 === undefined) return false;
      const 유 = m.설치물종류[t.종류].유지;
      if (유 !== undefined && 유.먹이 !== undefined && 유지받나(t)) while (t.유지 < 유.체력 * 0.8 && 지갑[지(k)] >= 1) { 지갑[지(k)] -= 1; t.유지 = Math.min(유.체력, t.유지 + 유.먹이.양 / 유.먹이.값); }
      const 낼값 =`],
    // 남은 고기는 한 덩이씩 식물에 쌓이고(PlantStatus.AddMeatServerRpc MeatNum + 1) MaxMeatnum 이 차면 레벨이 오른다. 고기가 모자라도 낸 만큼은 식물에 남는다
    ['      if (지갑[지(k)] < 낼값) return false;\n      지갑[지(k)] -= 낼값;\n      t.레벨 += 1;\n', `      const 낼 = Math.min(지갑[지(k)], 낼값 - (t.고기 ?? 0));
      지갑[지(k)] -= 낼;
      t.고기 = (t.고기 ?? 0) + 낼;
      if (t.고기 < 낼값) return false;
      t.고기 = 0;
      t.레벨 += 1;
`],
    ['        셈[e.웨이브].처치 += 1;\n', '        셈[e.웨이브].처치 += 1;\n        셈[e.웨이브].막죽 = 지금;\n'],
    ['셈[j].남은출현 === 0 && !적들.some((e) => e.웨이브 === j); j += 1) {', `셈[j].남은출현 === 0 && !적들.some((e) => e.웨이브 === j) && t >= (셈[j].막죽 ?? -Infinity) + ${사라짐초}; j += 1) {`],
    ['e.때림 += 2.3;', 'e.때림 += m.적종류[e.종류].공격간격 ?? 2.3;'],
    ['다음시작 = t + 다음.쉬는초;', `다음시작 = t + ${인원쉬는초('다음')};`],
    ['적들.push({ 번호, 종류: 종.이름, 체력: 종.체력, 길, 누적, 진행: Math.min(', `적들.push({ 번호, 종류: 종.이름, 체력: ${인원체력}, 길, 누적, 진행: Math.min(`],
    ['적들.push({ 번호, 종류: 종.이름, 체력: 종.체력, 길, 누적: 누적길이(길), 진행: 0', `적들.push({ 번호, 종류: 종.이름, 체력: ${인원체력}, 길, 누적: 누적길이(길), 진행: 0`],
    ['웨이브: s.웨이브, 쿨: 0, 닿음: false });', '웨이브: s.웨이브, 쿨: 0, 닿음: false, 나온: 지금 });'],
    ['닿음: e.진행 >= 끝, 때림: 지금 + 2 });', '닿음: e.진행 >= 끝, 때림: 지금 + 2, 나온: 지금 });'],
    ['      for (const e of 산적()) {\n        if (e.기절 > 0) e.기절 -= 칸초;',
      `      for (const e of 산적()) {
        const 술 = m.적종류[e.종류].기절스킬;
        const u = 술 === undefined ? undefined : 술.쓰기[e.술 || 0];
        if (u === undefined || 지금 < (e.나온 ?? 0) + u.초) continue;
        e.술 = (e.술 || 0) + 1; e.기절 = Math.max(e.기절, 1);
        const 후보 = 탑들.filter((t) => !(t.기절끝 > 지금));
        const 난수 = (n) => { const x = Math.sin(((m.기절씨 ?? 0) + 1) * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
        for (let k = 0; k < u.수 && 후보.length > 0; k += 1) { const t = 후보.splice(Math.floor(난수(e.번호 * 31 + e.술 * 7 + k) * 후보.length), 1)[0]; t.기절시작 = 지금 + 술.표식초; t.기절끝 = t.기절시작 + u.기절초; }
      }
      for (const e of 산적()) {
        if (e.기절 > 0) e.기절 -= 칸초;`],
    ['if (t.자람 > 0) { t.자람 -= 칸초; continue; }', 'if (t.자람 > 0) { t.자람 -= 칸초; continue; }\n        if (t.기절끝 > 지금 && 지금 >= t.기절시작) continue;'],
    // Blaster 는 한 번에 쏘는 여러 발(ShotNum)을 모두 지금 노리는 적 하나(CurTarget)에 쏜다(BlasterAttackAction AttackCo · PlantAI SpawnAttackOnServer).
    // 맞기 전에 그 적이 죽으면 남은 탄은 옆 적으로 튄다(BlasterProjectile TryBounce). 그래서 한 발씩 다음 적에게 넘긴다
    // ponytail: 튀는 반경 5 는 안 따진다. 사거리 안 다음 적으로 넘긴다. 탄이 멀리 튀어 빗나가는 일이 싱크를 깨면 그때 넣는다
    // 노리는 적은 화분에서 가장 가까운 적이다(PlantAI.FindTargetServerRPC 가 OverlapSphere 로 모은 적을 Vector3.Distance 로 정렬).
    // 메리 크리스마스 실제 측정(FQS-F4-02 · CurTarget 88건 중 59건이 가장 가까운 적, 나머지도 1칸 안쪽 차이)과 맞는다. 길 끝에 가까운 적부터 쏘면 6웨이브 실제와 반대로 오른쪽 길 적부터 잡았다
    ['.sort((a, b) => 먼저얼림(a) - 먼저얼림(b) || 남은(a) - 남은(b)).slice(0, l.타깃수);',
      `.sort((a, b) => 먼저얼림(a) - 먼저얼림(b) || (m.설치물종류[t.종류].한적에 ? 거리(자리(a), t.자리) - 거리(자리(b), t.자리) : 남은(a) - 남은(b))).slice(0, m.설치물종류[t.종류].한적에 ? undefined : l.타깃수);
        if (m.설치물종류[t.종류].한적에) {
          const 후보 = 대상들.splice(0);
          const 이번 = new Map();
          for (let n = 0; n < l.타깃수; n += 1) {
            const e = 후보.find((x) => 날아감(x) + (이번.get(x.번호) ?? 0) < x.체력);
            if (e === undefined) break;
            대상들.push(e);
            이번.set(e.번호, (이번.get(e.번호) ?? 0) + l.공격력);
          }
        }`],
    // 이어 쏘는 동안은 앞 간격이 끝난 때부터 센다(본보기 세계와 같은 줄). 쏜 때부터 세면 시뮬 칸 0.1초로 올림돼 0.83초 간격이 0.9초가 되고 화분이 8% 약했다
    ['        t.쿨 = 지금 + l.간격;\n', '        t.쿨 = Math.round(((t.쿨 > 지금 - 칸초 ? t.쿨 : 지금) + l.간격) * 1000) / 1000;\n'],
    ['        else 지갑[0] += 보상;\n',
      `        else 지갑[0] += 보상;
        const 소 = m.적종류[e.종류].죽으면소환;
        if (소 !== undefined) for (let j = 0; j < 소.수; j += 1) { 번호 += 1; const 종 = m.적종류[소.종류]; 적들.push({ 번호, 종류: 종.이름, 체력: ${인원체력}, 길: e.길, 누적: e.누적, 진행: e.진행, 둔화: 0, 배율: 1, 기절: 0, 웨이브: e.웨이브, 쿨: 0, 닿음: e.닿음, 때림: 지금 + 0.3, 나온: 지금 }); }
`],
    // 5. 고양이마다 체력 · 쓰러짐 · 면역 · 아이템 쿨
    ['  let 캐체력 = 캐체력최대;\n  let 쓰러짐 = 0;\n', '  const 캐체력들 = 팀.map(() => 캐체력최대);\n  const 쓰러짐들 = 팀.map(() => 0);\n  const 면역들 = 팀.map(() => 0);\n'],
    ['  const 쿨 = {};\n', '  const 쿨들 = 팀.map(() => ({}));\n  let 쿨 = 쿨들[0];\n'],
    ['    캐릭터(i) { k = i; },', '    캐릭터(i) { k = i; 쿨 = 쿨들[i]; },'],
    [`        if (공 !== undefined && 쓰러짐 <= 지금 && e.쿨 <= 지금 && 거리(자리(e), 캐자리) <= 공.사거리) {
          캐체력 -= 공.피해;
          e.쿨 = 지금 + 공.간격;
          if (캐체력 <= 0) { 쓰러짐 = 지금 + m.캐릭터.쓰러지면초; 캐체력 = 캐체력최대; }
        }
`, `        const 맞을 = 공 === undefined || e.쿨 > 지금 ? undefined : 팀.map((_, i) => i).filter((i) => 쓰러짐들[i] <= 지금 && 거리(자리(e), 캐자리들[i]) <= 공.사거리).sort((a, b) => 거리(자리(e), 캐자리들[a]) - 거리(자리(e), 캐자리들[b]))[0];
        if (맞을 !== undefined) {
          캐체력들[맞을] -= 공.피해;
          e.쿨 = 지금 + 공.간격;
          if (캐체력들[맞을] <= 0) { 쓰러짐들[맞을] = 지금 + m.캐릭터.쓰러지면초; 캐체력들[맞을] = 캐체력최대; }
        }
`],
    ['캐체력비율: Number.isFinite(캐체력최대) ? 캐체력 / 캐체력최대 : 1, 쓰러짐까지: 쓰러짐 };', '캐체력비율: Number.isFinite(캐체력최대) ? 캐체력들[k] / 캐체력최대 : 1, 쓰러짐까지: 쓰러짐들[k] };'],
    ["if (수단.대상 === '캐릭터') 캐체력 = Math.min(캐체력최대, 캐체력 + 수단.양);", "if (수단.대상 === '캐릭터') 캐체력들[k] = Math.min(캐체력최대, 캐체력들[k] + 수단.양);"],
    ['for (const x of 둘레적(중심, Math.max(템.범위, 0.01))) 맞기(x, 템.피해, undefined, 템.기절);\n',
      `for (const x of 둘레적(중심, Math.max(템.범위, 0.01))) 맞기(x, 템.피해, undefined, 템.기절);
      if (템.기절 !== undefined) for (let i = 0; i < 팀.length; i += 1) {
        if (i === k || 면역들[i] > t || 거리(캐자리들[i], 중심) > 템.범위) continue;
        쓰러짐들[i] = Math.max(쓰러짐들[i], t + 템.기절);
        면역들[i] = t + 7;
        const 고기 = Math.floor(지갑[지(i)] / (함께 ? 팀.length : 1));
        const 떨굼 = 고기 > 0 ? Math.floor((고기 + 3) / 4) : 0;
        지갑[지(i)] -= 떨굼;
        for (let j = 0; j < 떨굼; j += 1) 떨어진.push({ 자리: 캐자리들[i], 값: 1, 줍기만: true });
      }
`],
    // 6. 판 중간 팀 다시 계산 — 고양이마다 판에서 읽은 자리 · 고기에서 잇는다(시작 상태 팀 · FQS-F4-03)
    ['  const 지갑 = 팀.map(() => (시 ? 시.재화 : m.재화.시작));', '  const 지갑 = 팀.map((_, i) => (시 ? (시.팀 && 시.팀[i] ? 시.팀[i].재화 : 시.재화) : m.재화.시작));'],
    ['  const 캐자리들 = 팀.map(() => (시 ? 시.자리 : m.캐릭터.자리));', '  const 캐자리들 = 팀.map((_, i) => (시 ? (시.팀 && 시.팀[i] ? 시.팀[i].자리 : 시.자리) : m.캐릭터.자리));'],
  ] as const;
  return 바꿀.reduce((s, [옛, 새]) => {
    if (s.split(옛).length !== 2) throw new Error(`세계 코드에서 고칠 자리를 하나로 못 찾았다: ${옛.slice(0, 40)}`);
    return s.replace(옛, 새);
  }, 글);
}

function 만들기(): void {
  const 기준 = JSON.parse(readFileSync(join(자료, 'rules_code2_lumi.json'), 'utf8'));
  const W = 기준.모델;
  const 빌드 = JSON.parse(readFileSync(join(자료, 'stages/monster-types.json'), 'utf8'));
  const 타입들 = 빌드.MonsterTypeData as Record<string, Record<string, unknown>>;
  const 기절표 = 빌드.BossPlantStunSkillData as Record<string, { Uses: { TimeAfterSpawn: number; TargetCount: number; StunDuration: number }[]; MarkDuration: number }>;
  const 세계글 = 세계글고치기(W.세계글);
  const 막기표 = JSON.parse(readFileSync(join(자료, 'stages/plant-blocking.json'), 'utf8')).장면 as Record<string, { 모양: 막기모양 }[]>;
  // 맵별 BreakTimes(인원수별 쉬는 시간) — 실제 플레이 기록의 쉬는시간을 옮겨 적는다. 없는 맵은 1인 값으로 흘린다
  const 쉬는표 = JSON.parse(readFileSync(join(자료, 'stages/break-times.json'), 'utf8')).장면 as Record<string, number[]>;
  // 맵별 출현 자리 — 실제 플레이 적 표본에서 잰 것. 없는 맵은 계산 파일 길(첫 웨이포인트부터) 그대로다
  const 출현표 = JSON.parse(readFileSync(join(자료, 'stages/spawn-points.json'), 'utf8')).장면 as Record<string, Record<string, 점>>;
  // 식물끼리 간격 — 두 미리보기 캡슐(Blaster ColRange 1.4)이 겹치면 못 심는다. 세계 코드 놓을수있나가 이 반경을 쓴다
  // Blaster 의 레벨별 타깃수(1 · 2 · 2 · 3 · 3)는 빌드 ShotNum 이다. 서로 다른 적 수가 아니라 한 적에게 쏘는 발 수다(TargetNum 0 · 세계글고치기 참고)
  // 발사 간격 0.827 은 실제로 이어 쏜 22번을 잰 평균이다(2026-12-11 측정). 보정 모델의 0.83 은 동작 0.5초 + 찾기 0.33초로 셈한 값이다
  const 설치물종류 = { ...W.설치물종류, Blaster: { ...W.설치물종류.Blaster, 한적에: true, 레벨: (W.설치물종류.Blaster.레벨 as object[]).map((l) => ({ ...l, 간격: 0.827 })) } };
  const 설치물둘레 = { 반경: 식물반지름 * 2, 근거: `PlantPreview 캡슐 겹침 · ColRange ${식물반지름} + ${식물반지름} (실제 놓기 133건 중 127건)` };
  for (const [파일, 장면, 이름, 접두] of 맵들) {
    const A = JSON.parse(readFileSync(join(자료, `stages/calc/${파일}.json`), 'utf8')) as 계산;
    // 1스테이지는 실제 플레이로 맞춘 모델을 그대로 쓰고, 보스(B3_MonsterGhostBigData_Wave6 · 식물 기절 Easy)에만 다른 맵과 같은 보스 규칙을 붙인다.
    // 끝초당피해도 1 → 0.5(한 번에 1) — 게임 코드는 타입과 상관없이 DamageLumikantle(1)이고(monster-rules.md 1절), 예전 1은 실제 3번 플레이에서 보스가 세계수에 안 닿아 실측으로 맞춘 값이 아니다.
    // 싱크 측정은 rules_code2_lumi.json 을 그대로 쓰므로 이 파일과 상관없다
    if (파일 === 'winter') {
      const 보스원본 = 타입들.B3_MonsterGhostBigData_Wave6!;
      const 술 = 기절표[String(보스원본.PlantStunSkill).split('/')[1]!]!;
      const 큰유령보스 = { ...W.적종류.큰유령보스, 끝초당피해: 0.5, 공격간격: Number(보스원본.AttackTime) + 0.3, 보스: true, 기절스킬: { 표식초: 술.MarkDuration, 쓰기: 술.Uses.map((u) => ({ 초: u.TimeAfterSpawn, 수: u.TargetCount, 기절초: u.StunDuration })) } };
      // 1스테이지 출현은 실측(차례대로 1.52초 · 프레임이 들어 있다)이 출현기 순서와 같아 간격은 그대로 두고, 첫 적을 웨이브 시작으로 당기고 보스를 목록 끝 뒤로 옮긴다
      // 담당은 다른 맵처럼 세계수 자리다. 보정 모델의 왼쪽 길 끝은 근거가 없고, 놓기가 왼쪽 길에 몰려 오른쪽 첫 식물이 늦어 1웨이브에 졌다(FQS-F4-01 · 휴리스틱 클리어 65.7% → 83.8%)
      const 웨이브 = (W.웨이브 as { 출현: 출현[] }[]).map((w) => {
        const 첫 = Math.min(...w.출현.map((o) => o.처음초));
        const 일반 = w.출현.filter((o) => o.종류 !== '큰유령보스').map((o) => ({ ...o, 처음초: 둥(o.처음초 - 첫) }));
        return { ...w, 출현: [...일반, ...w.출현.filter((o) => o.종류 === '큰유령보스').map((o) => ({ ...o, 처음초: 보스출현초(일반) }))] };
      });
      writeFileSync(join(자료, `stages/${파일}_lumi.json`), JSON.stringify({ ...기준, 모델: { ...W, 세계글, 설치물둘레, 설치물종류, 담당: W.지킬것.자리, 맵: { 파일, 장면, 이름 }, 적종류: { ...W.적종류, 큰유령보스 }, 웨이브, ...(쉬는표[장면] ? { 쉬는초인원별: 쉬는표[장면] } : {}) } }));
      console.log(`${이름}(${장면}) 1스테이지 보정 모델 + 보스 규칙`);
      continue;
    }
    const 적종류: Record<string, unknown> = {};
    const 못찾은: string[] = [];
    for (const e of A.적종류) {
      const t = 타입이름(A.근거들[`적종류.${e.이름}`], 접두, 타입들) ?? 능력치짝(e, 접두, 타입들);
      if (t === null) 못찾은.push(e.이름);
      const 원본 = t === null ? undefined : 타입들[t]!;
      // 게임 코드 규칙(monster-rules.md): 세계수 피해는 늘 1(끝초당피해 0.5 × 2) · 간격 AttackTime + 0.3 · 보스(IsBoss)만 경직 없음 · 중간보스는 일반과 같다
      const 종: Record<string, unknown> = { 이름: e.이름, 체력: e.체력, 속도: e.속도, 닿으면피해: 0, 끝초당피해: 0.5, 보상: 1 };
      if (원본 !== undefined) {
        Object.assign(종, { 공격간격: Number(원본.AttackTime) + 0.3, 원본: { 타입: t, ...원본 } });
        if (Number(원본.IsBoss) === 1) 종.보스 = true;
        const 술 = typeof 원본.PlantStunSkill === 'string' ? 기절표[원본.PlantStunSkill.split('/')[1]!] : undefined;
        if (술 !== undefined) 종.기절스킬 = { 표식초: 술.MarkDuration, 쓰기: 술.Uses.map((u) => ({ 초: u.TimeAfterSpawn, 수: u.TargetCount, 기절초: u.StunDuration })) };
        const 소 = 소환타입(t!, Number(원본.Species), 타입들);
        if (소 !== null) {
          const 미 = 타입들[소.타입]!;
          적종류[소.타입] = { 이름: 소.타입, 체력: 미.MaxHP, 속도: 미.MaxSpeed, 닿으면피해: 0, 끝초당피해: 0.5, 보상: 1, 공격간격: Number(미.AttackTime) + 0.3 };
          종.죽으면소환 = { 종류: 소.타입, 수: 소.수 };
        }
      }
      적종류[e.이름] = 종;
    }
    const 웨이브 = A.웨이브.map((w) => {
      const 출현 = 출현다시매기기(w.출현);
      return { 보스: 출현.some((o) => o.종류 === '보스'), 이름: w.이름, 출현, 쉬는초: w.쉬는초 };
    });
    const 격 = 장면격자[장면];
    if (격 === undefined) throw new Error(`${장면} 격자가 tests/cat/helpers/grid.helper.ts 에 없다`);
    const 길 = 출현자리붙이기(A.길, 출현표[장면]);
    const 자리후보 = 자리후보만들기(격, 길, A.지킬것.자리, W.설치물둘레.반경, (막기표[장면] ?? []).map((x) => x.모양), 식물반지름);
    const 모델: Record<string, unknown> = { ...W, 세계글, 설치물둘레, 설치물종류, 맵: { 파일, 장면, 이름 }, 곳: A.곳, 길, 지킬것: { ...W.지킬것, 자리: A.지킬것.자리 }, 담당: A.지킬것.자리, 캐릭터: { ...W.캐릭터, 자리: A.캐릭터.자리 }, 재화: { ...W.재화, 시작: A.재화.시작 }, 적종류, 웨이브, 자리후보, ...(쉬는표[장면] ? { 쉬는초인원별: 쉬는표[장면] } : {}) };
    for (const k of ['근거_출현', '근거_자리']) delete 모델[k];
    모델.근거_맵 = `계산 파일 calc/${파일}.json(맵 값) + rules_code2_lumi.json(게임 규칙) · 출현은 게임 출현기처럼 목록을 돌며(SpawnInverval · SpawnDelay)${출현표[장면] ? ' · 길은 출현 자리(spawn-points.json)부터' : ''} · 끝 피해 0.5/1 · 처치 고기 1 · 자리후보 격자 짝수 칸 중 심기 금지 충돌체(plant-blocking.json)와 안 겹치는 ${자리후보.length}곳(여유가 ${놓기오차} 보다 좁은 칸은 1칸 안에서 옮기거나 뺌) · 적 규칙(공격 간격 · 죽으면 소환 · 보스 식물 기절)은 monster-rules.md`;
    writeFileSync(join(자료, `stages/${파일}_lumi.json`), JSON.stringify({ ...기준, 모델 }));
    const 수 = 웨이브.map((w) => w.출현.reduce((a, o) => a + o.수, 0));
    console.log(`${이름}(${장면}) 길 ${Object.keys(A.길).length} · 웨이브 ${웨이브.length} · 적 ${수.join('/')} · 자리후보 ${자리후보.length}${못찾은.length > 0 ? ` · 빌드 타입 못 찾음 ${못찾은.join(',')}` : ''}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) 만들기();
