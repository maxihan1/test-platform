import type { GameDriver } from '@platform/kit';

import { 고양이칸맵 } from './sniper.helper.js';
import { 거리, 더, 쉬기, 스테이지로, 위치, 장면, 주소, 판상태 } from './stage.helper.js';

type 점 = [number, number];

const 미리보기 = async (game: GameDriver) =>
  ((await 더(game).findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])) as { path: string; active?: false }[]).filter((o) => o.active !== false).map((o) => o.path)[0] ?? null;

const 고기수 = async (game: GameDriver) => Number(((await game.text(주소.고기).catch(() => '')) .replace(/<[^>]*>/g, '').match(/-?\d+/) ?? ['NaN'])[0]);

async function 미리열기(game: GameDriver, 종류 = 'Sniper') {
  let p = await 미리보기(game);
  if (p === null) {
    await game.key('X');
    for (let i = 0; i < 8 && (p = await 미리보기(game)) === null; i++) await 쉬기(120);
  }
  for (let i = 0; i < 5 && p !== null && !p.includes(종류); i++) {
    await game.key('E');
    await 쉬기(250);
    p = await 미리보기(game);
  }
  return p !== null && p.includes(종류) ? p : null;
}

export async function 미리닫기(game: GameDriver) {
  for (let i = 0; i < 2 && (await 미리보기(game)) !== null; i++) {
    await game.key('F');
    await 쉬기(300);
  }
}

export async function 걸으며심기(game: GameDriver, 길: 점[], 최대 = 8, 한도초 = 35, 종류 = 'Sniper', 남길고기 = 0, 심기부터 = 0) {
  const 시작 = Date.now();
  const 심은: 점[] = [];
  const 본: { 자리: 점; 됨: boolean }[] = [];
  const 못감: 점[] = [];
  let 눌린: string[] = [];
  const 바꾸기 = async (새: string[]) => {
    for (const k of 눌린) if (!새.includes(k)) await game.keyUp(k);
    for (const k of 새) if (!눌린.includes(k)) await game.keyDown(k);
    눌린 = 새;
  };
  try {
    let p = await 미리열기(game, 종류);
    const 헛심기: 점[] = [];
    for (const [번, [x, z]] of 길.entries()) {
      let 가장가까이 = 거리(await 위치(game), [x, z]);
      let 다가간때 = Date.now();
      while (Date.now() - 시작 < 한도초 * 1000 && 심은.length < 최대) {
        const 나 = await 위치(game);
        const 남은 = 거리(나, [x, z]);
        if (남은 < 0.6) break;
        if (남은 < 가장가까이 - 0.3) {
          가장가까이 = 남은;
          다가간때 = Date.now();
        } else if (Date.now() - 다가간때 > 1000) {
          못감.push([Number(나[0].toFixed(1)), Number(나[1].toFixed(1))]);
          break;
        }
        if (p === null) p = await 미리열기(game, 종류);
        const 됨 = p !== null && String(await game.get(p, 'PlantPreview.IsPlantable').catch(() => 'false')) === 'true';
        if (본.length === 0 || 거리(본[본.length - 1].자리, 나) > 0.7 || 본[본.length - 1].됨 !== 됨) 본.push({ 자리: [Number(나[0].toFixed(1)), Number(나[1].toFixed(1))], 됨 });
        if (됨 && 번 >= 심기부터 && !헛심기.some((h) => 거리(h, 나) < 1) && (await 고기수(game)) >= 5 + 남길고기) {
          await 바꾸기([]);
          const 앞 = await 고기수(game);
          await game.key('X');
          let 심김 = false;
          for (let i = 0; i < 6 && !심김; i++) {
            await 쉬기(120);
            심김 = (await 고기수(game)) < 앞;
          }
          if (심김) 심은.push([Number(나[0].toFixed(1)), Number(나[1].toFixed(1))]);
          else 헛심기.push(나);
          p = await 미리열기(game, 종류);
          다가간때 = Date.now();
          continue;
        }
        const dx = x - 나[0];
        const dz = z - 나[1];
        const 키: string[] = [];
        if (Math.abs(dx) > 0.35) 키.push(dx > 0 ? 'RightArrow' : 'LeftArrow');
        if (Math.abs(dz) > 0.35) 키.push(dz > 0 ? 'UpArrow' : 'DownArrow');
        await 바꾸기(키);
      }
      if (Date.now() - 시작 > 한도초 * 1000 || 심은.length >= 최대) break;
    }
  } finally {
    await 바꾸기([]);
  }
  await 미리닫기(game);
  return { 심은, 못감, 본: 본.filter((b) => b.됨).map((b) => b.자리), 안됨: 본.filter((b) => !b.됨).map((b) => b.자리), 초: (Date.now() - 시작) / 1000, 고기: await 고기수(game) };
}

export async function 맵가서걸으며심기(game: GameDriver, 맵이름: string, 길: 점[], 최대 = 8, 한도초 = 35) {
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 판 };
  const 심기 = await 걸으며심기(game, 길, 최대, 한도초);
  return { 시작자리: 판.자리, 장면: await 장면(game), 심기, 상태: await 판상태(game) };
}

export async function 여기서걸으며심기(game: GameDriver, 길: 점[], 최대 = 8, 한도초 = 35) {
  const 심기 = await 걸으며심기(game, 길, 최대, 한도초);
  return { 심기, 끝자리: await 위치(game), 상태: await 판상태(game) };
}

export async function 들어가걸으며심기(game: GameDriver, 맵이름: string, 고양이: string, 식물들: string[] | null, 길: 점[], 최대 = 8, 한도초 = 35) {
  const 준비 = await 고양이칸맵(game, 고양이, 식물들);
  if (!준비.됐다) return { 준비 };
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 준비, 판 };
  const 심기 = await 걸으며심기(game, 길, 최대, 한도초);
  return { 칸: 준비.칸, 시작자리: 판.자리, 장면: await 장면(game), 심기, 상태: await 판상태(game) };
}
