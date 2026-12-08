import type { APIRequestContext } from '@playwright/test';
import type { GameDriver } from '@platform/kit';

import { 던전화면 } from '../pages/dungeon.page.js';
import { 결과화면 } from '../pages/result.page.js';
import { 상점창 } from '../pages/shop.page.js';
import { GM골드, GM모두처치, GM부르기, GM쓰러지기, GM읽기, GM전리품, GM체력, 봇켜기, 봇시키기, 서버상태 } from './game-state.helper.js';
import { 던전들어가기, 로비로, 장면 } from './scene.helper.js';

const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export interface 표값 {
  값: number;
  사거리: number;
  재사용: number;
}

export function 표줄값(줄들: string[], 대상: string, 스킬: string): 표값 | null {
  const 줄 = 줄들.find((g) => g.includes(대상) && g.includes(`${스킬}(`));
  if (줄 === undefined) return null;
  const 이름 = 스킬.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`${이름}\\(값 (-?[\\d.]+) · 사거리 (-?[\\d.]+) · 재사용 (-?[\\d.]+)초\\)`).exec(줄);
  if (m?.[1] === undefined || m[2] === undefined || m[3] === undefined) return null;
  return { 값: Number(m[1]), 사거리: Number(m[2]), 재사용: Number(m[3]) };
}

export async function 던전다시들어가기(game: GameDriver, admin: APIRequestContext, 자리번호: number): Promise<void> {
  await 로비로(game, admin);
  await 던전들어가기(game, 자리번호);
}

export async function 봇과던전들어가기(game: GameDriver, admin: APIRequestContext, 봇자리: number, 내자리: number): Promise<string> {
  await 로비로(game, admin);
  const 봇 = await 봇켜기(admin, '두 번째 플레이어');
  await 봇시키기(admin, 봇, `seat:${String(봇자리)}`);
  await 봇시키기(admin, 봇, 'ready');
  await 던전들어가기(game, 내자리);
  return 봇;
}

export async function 방장면기다리기(admin: APIRequestContext, 바람: string, 한도ms = 60_000): Promise<string> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = (await 서버상태(admin)).scene;
  while (지금 !== 바람) {
    if (Date.now() >= 끝) throw new Error(`서버 장면이 ${String(한도ms / 1000)}초 안에 ${바람} 이 안 됐다 · 지금 ${지금}`);
    await 쉬기(1_000);
    지금 = (await 서버상태(admin)).scene;
  }
  return 지금;
}

export async function 전리품고정풀기(game: GameDriver): Promise<void> {
  const 지금 = await 장면(game);
  if (지금 === 'CharSelect' || 지금 === 'BossRoom') await GM전리품(game, 'off');
}

export async function 가방아이템수(game: GameDriver): Promise<number> {
  const 끝줄 = (await GM읽기(game, 'data bag')).find((g) => /끝 \d+개/.test(g));
  const 수 = 끝줄 === undefined ? undefined : /끝 (\d+)개/.exec(끝줄)?.[1];
  if (수 === undefined) throw new Error(`/gm data bag 에 끝 N개 줄이 없다 · ${끝줄 ?? '없음'}`);
  return Number(수);
}

export async function 물약수맞추기(game: GameDriver, 수: number): Promise<number> {
  const 화면 = new 던전화면(game);
  let 지금 = await 화면.물약수();
  if (지금 < 수) {
    await GM골드(game, 1_000);
    const 상점 = await 상점창.열기(game);
    for (let i = 지금; i < 수; i += 1) {
      const 앞 = await 화면.물약수();
      await 상점.구매('체력 물약');
      const 끝 = Date.now() + 10_000;
      while ((await 화면.물약수()) === 앞) {
        if (Date.now() >= 끝) throw new Error(`체력 물약을 사도 물약 수가 ${String(앞)} 그대로다`);
        await 쉬기(300);
      }
    }
    await 상점.닫기();
  }
  지금 = await 화면.물약수();
  while (지금 > 수) {
    await GM체력(game, 1);
    await 화면.물약누르기();
    const 끝 = Date.now() + 10_000;
    while ((await 화면.물약수()) === 지금) {
      if (Date.now() >= 끝) throw new Error(`물약 버튼을 눌러도 물약 수가 ${String(지금)} 그대로다`);
      await 쉬기(300);
    }
    지금 = await 화면.물약수();
  }
  return 지금;
}

const 안내확인 = 'Confirmation Button';

export async function 안내창뜬던전으로(game: GameDriver, admin: APIRequestContext, 자리번호 = 0): Promise<void> {
  if ((await 장면(game)) === 'BossRoom' && (await game.find(안내확인)) !== null) return;
  await 로비로(game, admin);
  await 던전들어가기(game, 자리번호, false);
  await game.waitFor(안내확인, { timeoutMs: 15_000 });
}

export async function 안내닫힌던전으로(game: GameDriver, 자리번호 = 0): Promise<void> {
  await 던전들어가기(game, 자리번호);
  if ((await game.find(안내확인)) !== null) {
    await game.click(안내확인);
    await game.waitFor(안내확인, { gone: true, timeoutMs: 5_000 });
  }
}

export async function 항아리골라두기(game: GameDriver): Promise<void> {
  await 안내닫힌던전으로(game);
  const 화면 = new 던전화면(game);
  if ((await 화면.내대상번호()) !== 0 && (await game.find(던전화면.항아리)) !== null) return;
  await GM모두처치(game);
  await GM부르기(game, 'pot');
  await game.waitFor(던전화면.항아리, { timeoutMs: 10_000 });
  await 화면.항아리고르기();
}

export async function 패배결과화면으로(game: GameDriver, admin: APIRequestContext): Promise<void> {
  if ((await 장면(game)) === 'PostGame') return;
  await 로비로(game, admin);
  await 던전들어가기(game, 0);
  await GM쓰러지기(game);
  await 결과화면.뜰때까지(game, 30_000);
}
