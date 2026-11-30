import type { GameDriver } from '@platform/kit';

import { 쉬기, 장면 } from './stage.helper.js';

async function 누름(game: GameDriver, 키들: string[], ms = 450) {
  for (const k of 키들) {
    await game.key(k);
    await 쉬기(ms);
  }
}

type 찾은것 = { path: string; active?: false };

const 켜진것 = async (game: GameDriver, 무늬: string, 끝: RegExp) =>
  ((await game.findAll(무늬).catch(() => [])) as 찾은것[]).filter((o) => o.active !== false && 끝.test(o.path)).map((o) => o.path);

const 둘 = async (game: GameDriver, 곳: string, 칸: string): Promise<[number, number]> => {
  const v = (await game.get(곳, 칸)) as number[];
  return 칸 === 'Transform.position' ? [Number(v[0]), Number(v[2])] : [Number(v[0]), Number(v[1])];
};

const 거리 = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export async function 이름표점색(game: GameDriver, 누구 = 0) {
  const 고양이들 = await 켜진것(game, '//*[contains(@name,\'Player(Clone)\')]', /^\/Player\(Clone\)(\[\d+\])?$/);
  if (고양이들.length < 2) return { 색: { 못봄: `고양이 ${고양이들.length}` } };
  const 일P = 고양이들[0];
  const 대상 = 고양이들[누구];
  const 대상자리 = await 둘(game, 대상, 'Transform.position');
  const 이름표들 = await 켜진것(game, '//*[contains(@name,\'PlayerNameUI(Clone)\')]', /PlayerNameUI\(Clone\)(\[\d+\])?$/);
  let 이름표 = '';
  let 이름표번호 = -1;
  for (const p of 이름표들) {
    if (거리(await 둘(game, p, 'Transform.position'), 대상자리) < 0.3) {
      이름표 = String(await game.get(`${p}/Pivot/SlotIcon`, 'Image.sprite'));
      이름표번호 = Number(await game.get(p, 'PlayerNameUI.m_Slot'));
    }
  }
  const 점들 = await 켜진것(game, '//*[contains(@name,\'PlayerMinimapIcon(Clone)\')]', /PlayerMinimapIcon\(Clone\)(\[\d+\])?$/);
  const 앞 = await Promise.all(점들.map((p) => 둘(game, p, 'MinimapIcon.AppliedMapPosition')));
  const 일P앞 = await 둘(game, 일P, 'Transform.position');
  let 일P걸음 = 0;
  for (const 키 of ['RightArrow', 'LeftArrow', 'UpArrow', 'DownArrow']) {
    await game.keyDown(키);
    await 쉬기(600);
    await game.keyUp(키);
    await 쉬기(400);
    일P걸음 = 거리(await 둘(game, 일P, 'Transform.position'), 일P앞);
    if (일P걸음 > 0.5) break;
  }
  if (일P걸음 <= 0.5) return { 색: { 못봄: '1P 가 안 움직여 점을 못 가림' } };
  const 뒤 = await Promise.all(점들.map((p) => 둘(game, p, 'MinimapIcon.AppliedMapPosition')));
  const 움직임 = 점들.map((_, i) => 거리(앞[i], 뒤[i]));
  const 일P점 = 움직임.indexOf(Math.max(...움직임));
  const 고른점 = 누구 === 0 ? 일P점 : 점들.findIndex((_, i) => i !== 일P점);
  const 점 = String(await game.get(`${점들[고른점]}/Mask/Image`, 'Image.sprite'));
  return {
    색: {
      누구: `${누구 + 1}P`,
      이름표,
      이름표번호,
      점,
      일P걸음: Number(일P걸음.toFixed(2)),
      점움직임: 움직임.map((m) => Number(m.toFixed(2))).join(','),
    },
  };
}

export async function 키눌러보기(game: GameDriver, 키들: string[] = ['Return']) {
  await 누름(game, 키들, 700);
  await 쉬기(800);
  const 맵 = ((await game.findAll('//*[@name=MapTitleText]').catch(() => [])) as { text?: string; active?: false }[]).filter((o) => o.active !== false)[0]?.text ?? '';
  const 창 = ((await game.findAll('//*[@name=PlantPickWindow]').catch(() => [])) as { active?: false }[]).filter((o) => o.active !== false).length;
  return { 봄: { 장면: await 장면(game), 맵, 식물창: 창 } };
}

export async function 등록창닫고둘이판(game: GameDriver) {
  const 창 = ((await game.findAll('//*[@name=ControllerRegistrationPanel]').catch(() => [])) as { active?: false }[]).filter((o) => o.active !== false).length;
  if (창 === 0) return { 판: { 못감: '참가 창이 없음' } };
  await 누름(game, ['Q+E', 'Pad.L+Pad.R', 'Return'], 600);
  for (let i = 0; i < 30 && (await 장면(game)) !== 'CharSelectLocal'; i++) await 쉬기(500);
  return { 판: { 장면: await 장면(game) } };
}
