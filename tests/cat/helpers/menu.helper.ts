import type { GameDriver } from '@platform/kit';

import { 캐릭터선택화면 } from '../pages/char-select.page.js';
import { 게임가이드창 } from '../pages/guide.page.js';
import { 랭킹창 } from '../pages/ranking.page.js';
import { 환경설정창 } from '../pages/setting.page.js';

import { 쉬기, 장면이름 } from './move.helper.js';
import { 고르기창식물, 식물고르기창열림, 창식물로옮기기, 칸식물 } from './select.helper.js';

const 인원수팝업 = '/MainMenu UI Canvas/PlayerCountPanel';
const 참가창안 = '/MainMenu UI Canvas/ControllerRegistrationPanel/Window';
const 캐릭터자리 = '/CharSelectLocal UI Canvas/Hud/Seats/CharSelectSeatPanel';
const 식물칸들 = `${캐릭터자리}/Plants`;
const 미니맵 = '/MinimapCanvas/MinimapRoot/Minimap';
const 고르기창정보 = `${캐릭터자리}/PlantPickWindow/PlantInfo`;
const 준비안내 = `${캐릭터자리}/ReadyFocus/IdleContent/Text`;
const 캐릭터아래안내 = '/CharSelectLocal UI Canvas/Hud/Keyboard_Bot';
const 랭킹창주소 = '/CharSelectLocal UI Canvas/LeaderboardPanel';
const 랭킹탭주소 = [
  `${랭킹창주소}/Header/PlayerTabs/Tab1/Label`,
  `${랭킹창주소}/Header/PlayerTabs/Tab2/Label`,
  `${랭킹창주소}/Header/PlayerTabs/Tab3/Label`,
  `${랭킹창주소}/Header/PlayerTabs/Tab4/Label`,
  `${랭킹창주소}/MyRecordLabel`,
];
const 태그뗀 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();

async function 눌러(game: GameDriver, 키: string): Promise<void> {
  await game.key(키, { duration: 0.15 });
  await 쉬기(400);
}

async function 사라질때까지(game: GameDriver, 주소: string, 무엇: string): Promise<void> {
  try {
    await game.waitFor(주소, { gone: true, timeoutMs: 10_000 });
  } catch (오류) {
    throw new Error(`${무엇}이 Esc 로 닫히지 않았다: ${String(오류)}`);
  }
}

export async function 인원수창닫기(game: GameDriver): Promise<void> {
  await game.key('Escape', { duration: 0.15 });
  await 사라질때까지(game, 인원수팝업, '[인원수 선택] 팝업');
}

export async function 참가창뒤로(game: GameDriver): Promise<void> {
  await game.key('Escape', { duration: 0.15 });
  await 사라질때까지(game, 참가창안, '참가 창');
}

export async function 환경설정창닫기(game: GameDriver): Promise<void> {
  const 창 = 환경설정창.지금(game);
  await 창.닫기();
  if (!(await 창.닫힐때까지())) throw new Error('환경설정 창이 Esc 로 닫히지 않았다: SettingPanel 이 화면 안에 남음');
}

export async function 배경음악값되돌리기(game: GameDriver, 값 = '50'): Promise<void> {
  if (await 환경설정창.지금(game).열려있나()) await 환경설정창닫기(game);
  if ((await 장면이름(game)) !== 'MainMenu') await game.restart();
  const 창 = await 환경설정창.열기(game);
  await 창.배경음악줄로옮기기();
  for (let i = 0; i < 10; i++) {
    const 지금 = Number(await 창.볼륨글('배경 음악'));
    if (Number.isNaN(지금)) throw new Error('배경 음악 값을 숫자로 못 읽었다');
    if (지금 === Number(값)) break;
    if (지금 > Number(값)) await 창.왼쪽누르기();
    else await 창.오른쪽누르기();
  }
  const 끝값 = await 창.볼륨글('배경 음악');
  await 환경설정창닫기(game);
  if (끝값 !== 값) throw new Error(`배경 음악 값을 ${값} 으로 되돌리지 못했다: ${끝값}`);
}

export async function 가이드창닫기(game: GameDriver): Promise<void> {
  const 창 = await 게임가이드창.지금(game);
  await 창.닫기();
  if (!(await 창.닫힐때까지())) throw new Error('게임 가이드 창이 Esc 로 닫히지 않았다: GuideBook 이 남음');
}

export async function 식물칸이떴나(game: GameDriver, timeoutMs = 10_000): Promise<boolean> {
  return game.waitFor(식물칸들, { timeoutMs }).then(() => true, () => false);
}

export async function 빈식물칸수(game: GameDriver): Promise<number> {
  let 빈칸 = 0;
  for (const 칸 of [1, 2, 3]) {
    if ((await 칸식물(game, 칸)) === null) 빈칸 += 1;
  }
  return 빈칸;
}

export async function 고르기창식물로이동(game: GameDriver, 이름: string): Promise<string> {
  if (!(await 식물고르기창열림(game))) throw new Error('식물 고르기 창이 열려 있지 않다');
  await 창식물로옮기기(game, 이름);
  const 고른 = await 고르기창식물(game);
  if (고른 !== 이름) throw new Error(`식물 고르기 창에서 ${이름} 대신 ${고른} 에 멈췄다`);
  return 고른;
}

export async function 미니맵플레이어아이콘그림들(game: GameDriver): Promise<string[]> {
  const 아이콘들 = await game.findAll(`${미니맵}/PlayerMinimapIcon(Clone)/Mask/Image`);
  const 그림들: string[] = [];
  for (const 아이콘 of 아이콘들) {
    const 그림 = String(await game.get(아이콘.path, 'Image.sprite'));
    그림들.push(그림.replace(/\s*\(UnityEngine\.Sprite\)$/, ''));
  }
  return 그림들;
}

export async function 이름표와미니맵색이같나(_game: GameDriver, 번호: 1 | 2): Promise<boolean> {
  throw new Error(`${번호}P 이름표 색을 읽을 주소가 없다: PlayerNameUI(Clone) 의 SlotIcon 그림 이름(Icon_${번호}P)에 색이 없다`);
}

export async function 캐릭터선택아래안내(game: GameDriver): Promise<string> {
  const 글 = async (경로: string): Promise<string> => 태그뗀(await game.text(`${캐릭터아래안내}/${경로}`));
  const 바꾸기 = `${await 글('Change/Key_Q/KeyText')} ${await 글('Change/Key_E/KeyText')} ${await 글('Change/txt')}`;
  const 이동 = await 글('Move/txt');
  const 자세히 = `${await 글('Detail/Key_Tab/KeyText')} ${await 글('Detail/txt')}`;
  const 선택 = `${await 글('Select/Key_Enter/KeyText')} ${await 글('Select/txt')}`;
  const 취소 = `${await 글('Cancel/Key_Esc/KeyText')} ${await 글('Cancel/txt')}`;
  return [바꾸기, 이동, 자세히, 선택, 취소].join(' · ');
}

export async function 식물태그읽기(game: GameDriver, 이름: string): Promise<string> {
  await 고르기창식물로이동(game, 이름);
  const 화면 = await 캐릭터선택화면.지금(game);
  return (await 화면.고르기창태그글들()).join(' · ');
}

export async function 고르기창항목글(game: GameDriver): Promise<string> {
  const 화면 = await 캐릭터선택화면.지금(game);
  return [await 화면.고르기창데미지글(), await 화면.고르기창사거리글(), await 화면.고르기창공격속도글()].join(' · ');
}

export async function 식물고르기창닫기(game: GameDriver): Promise<void> {
  if (await 식물고르기창열림(game)) await 눌러(game, 'Escape');
  try {
    await game.waitFor(고르기창정보, { gone: true, timeoutMs: 10_000 });
  } catch (오류) {
    throw new Error(`식물 고르기 창이 Esc 로 닫히지 않았다: ${String(오류)}`);
  }
}

export async function 준비안내글읽기(game: GameDriver, timeoutMs = 10_000): Promise<string> {
  const 떴나 = await game.waitFor(준비안내, { timeoutMs }).then(() => true, () => false);
  if (!떴나) return '준비 안내가 안 뜸';
  const 화면 = await 캐릭터선택화면.지금(game);
  return 화면.준비안내글();
}

export async function 랭킹탭이름들(game: GameDriver): Promise<string> {
  const 글들: string[] = [];
  for (const 주소 of 랭킹탭주소) 글들.push(`[${태그뗀(await game.text(주소))}]`);
  return 글들.join(' · ');
}

export async function 랭킹창닫기(game: GameDriver): Promise<void> {
  const 창 = await 랭킹창.지금(game);
  if (!(await 창.Esc로닫기())) throw new Error('랭킹 창이 Esc 로 닫히지 않았다: LeaderboardPanel 이 화면 안에 남음');
}

