import type { GameDriver } from '@platform/kit';

import { 일시정지창 } from '../pages/pause.page.js';
import { 튜토리얼화면 } from '../pages/tutorial.page.js';
import { 메인메뉴로, 지금장면, 튜토리얼에들어가기, 판에들어가기 } from './flow.helper.js';
import { 걸어가기, 거리, 더, 쉬기, 심긴식물, 심기, 오른쪽보기, 위치 } from './stage.helper.js';
import { 고기수, 미리보기, 수, 튜토리얼과제, 튜토리얼로걷기 } from './tutorial-step.helper.js';

class 닿았다 extends Error {}

const 진행자 = '/TutorialDirector';

export type 악마값 = { 체력: number; 빠르기: number; 공격간격: number };
export type 웨이브표 = { 길수: number; 카운트다운: number; 시작고기: number; 쉬는시간: string; 웨이브들: string[] };

export async function 새튜토리얼에들어가기(game: GameDriver): Promise<튜토리얼화면> {
  await 메인메뉴로(game);
  return 튜토리얼에들어가기(game);
}

export async function 미리보기닫기(game: GameDriver): Promise<void> {
  if ((await 미리보기(game).catch(() => null)) !== null) await game.key('F');
}

export async function 카드제목이될때까지(화면: 튜토리얼화면, 제목: string, 한도ms = 10_000): Promise<string> {
  const 끝 = Date.now() + 한도ms;
  for (;;) {
    const 지금 = await 화면.카드제목();
    if (지금 === 제목 || Date.now() >= 끝) return 지금;
    await 쉬기(250);
  }
}

const 과제단계 = ['MoveToTarget', 'AttackDevil', 'BombDevil', 'KillDevil', 'PickUpMeat', 'PlantSeed', 'PlantAutoAttack', 'HealPlant', 'UpgradePlant', 'DismantlePlant', 'GrantFinalMeat', 'DefendLumikantle'];

export async function 카드단계읽기(화면: 튜토리얼화면, 제목: string): Promise<{ 제목: string; 과제글: boolean; 키안내글: boolean }> {
  const 읽은제목 = await 카드제목이될때까지(화면, 제목, 10_000);
  if (과제단계.includes(await 화면.과제이름())) await 카드넘기고과제시작까지(화면);
  return { 제목: 읽은제목, 과제글: await 화면.과제글떴나(5_000), 키안내글: await 화면.키안내글떴나(5_000) };
}

export async function 단계카드까지(game: GameDriver, 목표과제: string): Promise<{ 고기: number }> {
  let 고기 = NaN;
  try {
    const 값 = await 튜토리얼과제(game, true, async (과제) => {
      if (과제 === 목표과제) {
        고기 = await 고기수(game);
        throw new 닿았다();
      }
    });
    throw new Error(`튜토리얼 과제가 「${목표과제}」 에 닿기 전에 멈췄습니다 (${JSON.stringify(값)})`);
  } catch (e) {
    if (e instanceof 닿았다) return { 고기 };
    throw e;
  }
}

export async function 카드넘기고과제시작까지(화면: 튜토리얼화면, 한도ms = 10_000): Promise<string> {
  const 제목 = await 화면.카드제목();
  const 끝 = Date.now() + 한도ms;
  let 누를때 = 0;
  let 누른수 = 0;
  for (;;) {
    const 때 = await 화면.때();
    if (때 !== 'Card' && 때 !== '?') return 때;
    const 지금제목 = 누른수 > 0 ? await 화면.카드제목() : 제목;
    if (지금제목 !== '' && 지금제목 !== 제목) return 때;
    if (Date.now() >= 끝) throw new Error(`카드 「${제목}」를 ${누른수}번 넘겼는데 ${한도ms / 1000}초 안에 과제가 시작되지 않았습니다 (지금 ${때})`);
    if (Date.now() >= 누를때) {
      await 화면.카드넘기기();
      누른수 += 1;
      누를때 = Date.now() + 1_500;
    }
    await 쉬기(200);
  }
}

export async function 제목카드까지넘기기(화면: 튜토리얼화면, 제목: string, 한도ms = 15_000): Promise<string> {
  const 끝 = Date.now() + 한도ms;
  let 누를때 = 0;
  for (;;) {
    const 지금 = await 화면.카드제목();
    if (지금 === 제목 || Date.now() >= 끝) return 지금;
    if ((await 화면.때()) === 'Card' && Date.now() >= 누를때) {
      await 화면.카드넘기기();
      누를때 = Date.now() + 1_500;
    }
    await 쉬기(200);
  }
}

export async function 울타리밖으로걸어가기(game: GameDriver): Promise<{ 북쪽안: boolean; 서쪽안: boolean }> {
  const [, 북쪽z] = await 위치(game, '//*[@name=TutorialFence_N]');
  const [서쪽x] = await 위치(game, '//*[@name=TutorialFence_W]');
  const 위쪽 = await 걸어가기(game, 25, 29, 6, 0.5);
  const 왼쪽 = await 걸어가기(game, 10, 위쪽.자리[1], 6, 0.5);
  return { 북쪽안: 위쪽.자리[1] < 북쪽z, 서쪽안: 왼쪽.자리[0] > 서쪽x };
}

export async function 길위에서심어보기(game: GameDriver, 화면: 튜토리얼화면): Promise<{ 안내글: string; 심긴수변화: number }> {
  await 걸어가기(game, 25.1, 14.6, 8, 0.4);
  const 앞 = (await 화면.심긴식물들()).length;
  await game.key('X');
  const 끝 = Date.now() + 2_500;
  while (Date.now() < 끝 && (await 화면.때()) !== 'Card') await 쉬기(150);
  if ((await 화면.때()) === 'Card') {
    await 화면.카드넘기기();
    await 쉬기(900);
  }
  await game.key('X');
  const 떴다 = await 화면.설치불가안내뜨나(3_000);
  const 안내글 = 떴다 ? ((await 화면.설치불가안내들())[0] ?? '') : '';
  const 뒤 = (await 화면.심긴식물들()).length;
  await 미리보기닫기(game);
  return { 안내글, 심긴수변화: 뒤 - 앞 };
}

export async function 심기준비카드띄우기(game: GameDriver, 화면: 튜토리얼화면, 제목: string): Promise<string> {
  if ((await 화면.카드제목()) === 제목) return 제목;
  if ((await 미리보기(game)) === null) await game.key('X');
  return 카드제목이될때까지(화면, 제목, 5_000);
}

export async function 식물체력과고기읽기(화면: 튜토리얼화면, 한도ms = 5_000): Promise<{ 체력퍼센트: number; 고기: number }> {
  const 끝 = Date.now() + 한도ms;
  for (;;) {
    const 비율 = await 화면.첫식물체력비율();
    const 고기 = await 화면.고기();
    if ((Number.isFinite(비율) && 비율 <= 0.25 && 고기 > 0) || Date.now() >= 끝) return { 체력퍼센트: Math.round(비율 * 100), 고기 };
    await 쉬기(200);
  }
}

export async function 고기가늘때까지(화면: 튜토리얼화면, 앞고기: number, 한도ms = 5_000): Promise<number> {
  const 끝 = Date.now() + 한도ms;
  for (;;) {
    const 고기 = await 화면.고기();
    if ((Number.isFinite(고기) && 고기 > 앞고기) || Date.now() >= 끝) return 고기;
    await 쉬기(200);
  }
}

export async function 식물회수하고고기읽기(game: GameDriver): Promise<number> {
  const p = (await 심긴식물(game))[0];
  if (p === undefined) throw new Error('회수할 식물이 튜토리얼에 없습니다');
  await 걸어가기(game, p.x - 1.3, p.z, 4, 0.35);
  await 걸어가기(game, p.x - 0.5, p.z, 3, 0.25);
  await game.key('F');
  await 쉬기(1000);
  return 고기수(game);
}

export async function 진행자값읽기(game: GameDriver, 칸: string): Promise<number> {
  return 수(game, 진행자, `TutorialDirector.${칸}`);
}

export async function 마지막웨이브시작까지(game: GameDriver): Promise<void> {
  const 값 = await 튜토리얼과제(game, true);
  if (값.못들어감 !== undefined || 값.막힌과제 !== undefined) throw new Error(`튜토리얼 마지막 웨이브에 닿지 못했습니다 (${JSON.stringify(값)})`);
}

export async function 불꽃심기(game: GameDriver, 자리들: [number, number][]): Promise<number> {
  let 심음 = 0;
  for (const [x, z] of 자리들) {
    await 튜토리얼로걷기(game, x, z, 8, 0.3);
    if ((await 심기(game, 0)).심음) 심음 += 1;
  }
  return 심음;
}

export async function 불꽃키우고서기(game: GameDriver, 목표레벨: number, 설곳: [number, number]): Promise<string> {
  const 레벨들: number[] = [];
  for (const p of (await 심긴식물(game)).sort((a, b) => a.x - b.x)) {
    await 튜토리얼로걷기(game, p.x - 1.3, p.z, 6, 0.35);
    await 오른쪽보기(game);
    let 레벨 = p.레벨;
    for (let i = 0; i < 25 && 레벨 < 목표레벨 && (await 고기수(game)) > 0; i++) {
      await game.key('C', { duration: 0.6 });
      await 쉬기(400);
      const q = (await 심긴식물(game)).sort((a, b) => 거리([a.x, a.z], [p.x, p.z]) - 거리([b.x, b.z], [p.x, p.z]))[0];
      if (q !== undefined) 레벨 = q.레벨;
    }
    레벨들.push(레벨);
  }
  await 튜토리얼로걷기(game, 설곳[0], 설곳[1], 8, 0.4);
  await 오른쪽보기(game);
  return 레벨들.join(',');
}

export async function 첫악마자리기다리기(화면: 튜토리얼화면, 출현자리: [number, number], 한도ms = 60_000): Promise<number> {
  const 끝 = Date.now() + 한도ms;
  for (;;) {
    const 악마 = await 화면.악마자리들();
    if (악마.length > 0) return Math.min(...악마.map((a) => 거리([a.x, a.z], 출현자리)));
    if (Date.now() >= 끝) return NaN;
    await 쉬기(150);
  }
}

export async function 보스에폭탄던지기(game: GameDriver, 화면: 튜토리얼화면, 가까이: number, 멀리: number, 한도ms = 60_000): Promise<{ 던졌다: boolean; 기절했다: boolean; 읽은횟수: number }> {
  const 끝 = Date.now() + 한도ms;
  let 보스주소: string | null = null;
  while (Date.now() < 끝) {
    보스주소 = await 화면.보스찾기();
    if (보스주소 === null) break;
    const 나 = await 위치(game);
    const 보스자리 = await 위치(game, 보스주소).catch(() => null);
    if (보스자리 !== null) {
      const 떨어짐 = 거리(나, 보스자리);
      if (떨어짐 >= 가까이 && 떨어짐 <= 멀리) break;
    }
    await 쉬기(60);
  }
  if (보스주소 === null) return { 던졌다: false, 기절했다: false, 읽은횟수: 0 };
  if ((await 수(game, '/Player(Clone)', 'PlayerStatus.BombCoolTime')) > 0) return { 던졌다: false, 기절했다: false, 읽은횟수: 0 };
  await game.key('Q');
  await 쉬기(150);
  const 던졌다 = (await 수(game, '/Player(Clone)', 'PlayerStatus.BombCoolTime')) > 0;
  const 읽기끝 = Date.now() + 3_500;
  let 기절했다 = false;
  let 읽은횟수 = 0;
  while (Date.now() < 읽기끝) {
    const 값 = await 화면.보스기절읽기(보스주소);
    if (값 === null) break;
    읽은횟수 += 1;
    if (값) 기절했다 = true;
  }
  return { 던졌다, 기절했다, 읽은횟수 };
}

export async function 세계수가쓰러질때까지지켜보기(화면: 튜토리얼화면, 한도ms: number): Promise<{ 최소체력: number; 패배글: string }> {
  const 끝 = Date.now() + 한도ms;
  let 최소체력 = Infinity;
  let 패배글 = '';
  for (;;) {
    const 체력 = await 화면.세계수체력();
    if (Number.isFinite(체력)) 최소체력 = Math.min(최소체력, 체력);
    패배글 = await 화면.패배글읽기();
    if (패배글 !== '' || Date.now() >= 끝 || (await 화면.장면()) !== 'Tutorial') break;
    await 쉬기(120);
  }
  return { 최소체력, 패배글 };
}

export async function 진행시간이흐르나(game: GameDriver, 한도ms = 5_000): Promise<boolean> {
  const 처음 = await 진행자값읽기(game, 'm_StepTime');
  const 끝 = Date.now() + 한도ms;
  while (Date.now() < 끝) {
    const 지금 = await 진행자값읽기(game, 'm_StepTime');
    if (Number.isFinite(처음) && Number.isFinite(지금) && 지금 > 처음) return true;
    await 쉬기(200);
  }
  return false;
}

export async function 일시정지창다시열기(game: GameDriver): Promise<일시정지창> {
  const 창 = new 일시정지창(game);
  if (await 창.떴나(1_000)) return 창;
  await game.key('Escape');
  if (!(await 창.떴나(10_000))) throw new Error('Esc 를 쳤는데 일시정지 창이 10초 안에 뜨지 않았습니다');
  return 창;
}

export async function 맵에들어가있기(game: GameDriver, 맵: string, 장면이름: string): Promise<void> {
  if ((await 지금장면(game).catch(() => '')) === 장면이름) return;
  await 판에들어가기(game, { 맵 });
}

async function 글읽기(game: GameDriver, 곳: string, 칸: string): Promise<string> {
  return String(await game.get(곳, 칸).catch(() => '?'));
}

const 이름뗀 = (글: string): string => 글.replace(/ \([^()]*\)$/, '');

async function 출현기찾기(game: GameDriver): Promise<string> {
  const 곳 = (await 더(game).findAll('//*[@name=MonsterSpawner]'))[0]?.path;
  if (곳 === undefined) throw new Error('출현기(MonsterSpawner)를 찾지 못했습니다');
  return 곳;
}

async function 값세칸읽기(game: GameDriver, 곳: string, 접두: string): Promise<악마값> {
  return {
    체력: await 수(game, 곳, `${접두}MonsterAI.TypeData.MaxHP`),
    빠르기: await 수(game, 곳, `${접두}MonsterAI.TypeData.MaxSpeed`),
    공격간격: await 수(game, 곳, `${접두}MonsterAI.TypeData.AttackTime`),
  };
}

const 읽혔나 = (값: 악마값): boolean => Number.isFinite(값.체력) && Number.isFinite(값.빠르기) && Number.isFinite(값.공격간격);

async function 악마담기(game: GameDriver, 표: Map<string, 악마값>, 출현기: string, 칸: string): Promise<void> {
  const 이름 = 이름뗀(await 글읽기(game, 출현기, 칸));
  if (이름 === '?' || 이름 === '' || 이름 === 'null' || 표.has(이름)) return;
  let 값 = await 값세칸읽기(game, 출현기, `${칸}.`);
  if (!읽혔나(값)) {
    const 찾음 = await 더(game).findAll(`//*[contains(@name,'${이름}')]`, { inactive: true }).catch(() => []);
    for (const o of 찾음) {
      if (!o.path.includes('(Clone)')) continue;
      값 = await 값세칸읽기(game, o.path, '');
      if (읽혔나(값)) break;
    }
  }
  if (읽혔나(값)) 표.set(이름, 값);
}

export async function 악마표읽기(game: GameDriver, 더찾을이름: string[] = []): Promise<Map<string, 악마값>> {
  const 출현기 = await 출현기찾기(game);
  const 표 = new Map<string, 악마값>();
  const 웨이브수 = await 수(game, 출현기, 'MonsterSpawner.WaveDatas.Count');
  for (let w = 0; w < 웨이브수; w++) {
    const 칸수 = await 수(game, 출현기, `MonsterSpawner.WaveDatas[${w}].MonsterSpawnData.Count`);
    for (let i = 0; i < 칸수; i++) await 악마담기(game, 표, 출현기, `MonsterSpawner.WaveDatas[${w}].MonsterSpawnData[${i}].Monster`);
    await 악마담기(game, 표, 출현기, `MonsterSpawner.WaveDatas[${w}].BossMonster`);
  }
  for (const 이름 of 더찾을이름) {
    if (표.has(이름)) continue;
    for (const o of await 더(game).findAll(`//*[contains(@name,'${이름}')]`, { inactive: true }).catch(() => [])) {
      if (!o.path.includes('(Clone)')) continue;
      const 값 = await 값세칸읽기(game, o.path, '');
      if (읽혔나(값)) {
        표.set(이름, 값);
        break;
      }
    }
  }
  return 표;
}

export function 악마값글(표: Map<string, 악마값>, 열쇠: string): string {
  const 값 = 표.get(열쇠);
  return 값 === undefined ? '읽지 못함' : `체력 ${값.체력} · 빠르기 ${값.빠르기} · 공격 간격 ${값.공격간격}`;
}

export function 악마표기대(글: string): Map<string, string> {
  const 표 = new Map<string, string>();
  for (const 조각 of 글.split(' / ')) {
    const m = 조각.match(/\(([^()]+)\) 체력 ([\d.]+) · 빠르기 ([\d.]+) · 공격 간격 ([\d.]+)/);
    if (m !== null) 표.set(m[1] ?? '', `체력 ${Number(m[2])} · 빠르기 ${Number(m[3])} · 공격 간격 ${Number(m[4])}`);
  }
  return 표;
}

export function 악마기대글(표: Map<string, string>, 열쇠: string): string {
  return 표.get(열쇠) ?? '기대 표에 없음';
}

const 종류순서 = ['유령', '큰 유령', '원거리 악마', '빨간 악마', '슬라임', '미믹', '코브라'];

function 종류(이름: string): string {
  if (/GhostBig/.test(이름)) return '큰 유령';
  if (/Ghost/.test(이름)) return '유령';
  if (/RangeDevil/.test(이름)) return '원거리 악마';
  if (/RedDevil/.test(이름)) return '빨간 악마';
  if (/Slime/.test(이름)) return '슬라임';
  if (/Mimic/.test(이름)) return '미믹';
  if (/Cobra/.test(이름)) return '코브라';
  return 이름;
}

function 웨이브글(수들: Map<string, number>): string {
  const 순서 = (k: string) => (종류순서.includes(k) ? 종류순서.indexOf(k) : 종류순서.length);
  return [...수들.entries()]
    .sort((a, b) => 순서(a[0]) - 순서(b[0]))
    .map(([k, n]) => `${k} ${n}`)
    .join(' · ');
}

export async function 웨이브표읽기(game: GameDriver): Promise<웨이브표> {
  const 출현기 = await 출현기찾기(game);
  const 쉼수 = await 수(game, 출현기, 'MonsterSpawner.BreakTimes.Count');
  const 쉼: number[] = [];
  for (let i = 0; i < 쉼수; i++) 쉼.push(await 수(game, 출현기, `MonsterSpawner.BreakTimes[${i}]`));
  const 웨이브들: string[] = [];
  const 전체 = await 수(game, 출현기, 'MonsterSpawner.WaveDatas.Count');
  for (let w = 0; w < 전체; w++) {
    if ((await 글읽기(game, 출현기, `MonsterSpawner.WaveDatas[${w}].IsVoteWave`)).toLowerCase() === 'true') continue;
    const 수들 = new Map<string, number>();
    const 칸수 = await 수(game, 출현기, `MonsterSpawner.WaveDatas[${w}].MonsterSpawnData.Count`);
    for (let i = 0; i < 칸수; i++) {
      const 이름 = 이름뗀(await 글읽기(game, 출현기, `MonsterSpawner.WaveDatas[${w}].MonsterSpawnData[${i}]`));
      const 개수 = await 수(game, 출현기, `MonsterSpawner.WaveDatas[${w}].MonsterSpawnData[${i}].SpawnCount`);
      수들.set(종류(이름), (수들.get(종류(이름)) ?? 0) + 개수);
    }
    웨이브들.push(웨이브글(수들));
  }
  return {
    길수: await 수(game, 출현기, 'MonsterSpawner.LaneCount'),
    카운트다운: await 수(game, 출현기, 'MonsterSpawner.PreTime'),
    시작고기: await 수(game, 출현기, 'MonsterSpawner.StartMeatPerLane'),
    쉬는시간: 쉼.join(' · '),
    웨이브들,
  };
}

export function 웨이브표기대(글: string): string[] {
  const 목록: string[] = [];
  for (const 조각 of 글.split(' / ')) {
    const m = 조각.match(/^(\d+)웨이브 (.+)$/);
    if (m === null) continue;
    const 수들 = new Map<string, number>();
    for (const 항목 of (m[2] ?? '').split(' · ')) {
      const n = 항목.match(/^(.+) (\d+)$/);
      if (n !== null) 수들.set(n[1] ?? '', Number(n[2]));
    }
    목록[Number(m[1]) - 1] = 웨이브글(수들);
  }
  return 목록;
}
