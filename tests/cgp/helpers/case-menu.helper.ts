import type { GameDriver } from '@platform/kit';

import type { 캐릭터선택화면 } from '../pages/char-select.page.js';
import { 게임가이드창 } from '../pages/menu-guide.page.js';
import type { 맵선택창 } from '../pages/map-select.page.js';
import { 로딩창 } from '../pages/loading.page.js';
import type { 메인메뉴화면 } from '../pages/main-menu.page.js';
import { 인원수선택창 } from '../pages/player-count.page.js';
import { 참가창 } from '../pages/join.page.js';
import { 환경설정창 } from '../pages/menu-setting.page.js';
import { 스테이지화면 } from '../pages/stage.page.js';
import { 로비로 } from './cat.helper.js';
import { 기본식물, 메인메뉴로, 지금장면, 캐릭터선택으로, 판에들어가기 } from './flow.helper.js';
import { 둘이판만 } from './duo.helper.js';
import { 피해재기 } from './hit.helper.js';
import { 걸어가기, 거리, 쉬기, type 식물 as 심긴, 심기, 심긴식물, 위치 } from './stage.helper.js';

const 고양이주소 = '/Player(Clone)';

export async function 글읽기(읽기: () => Promise<string>): Promise<string> {
  return 읽기().then(
    (글) => 글.trim(),
    () => '(읽지 못함)',
  );
}

export async function 열려있어야한다(창: { 열릴때까지(한도?: number): Promise<boolean> }, 이름: string): Promise<void> {
  if (!(await 창.열릴때까지(10_000))) throw new Error(`${이름}이 10초 안에 열리지 않았습니다`);
}

export async function 메뉴정리(game: GameDriver): Promise<void> {
  if ((await 지금장면(game).catch(() => '')) === 'MainMenu') {
    const 창들 = [new 환경설정창(game), new 게임가이드창(game), new 참가창(game), new 인원수선택창(game)];
    for (let 번 = 0; 번 < 6; 번++) {
      let 열림 = false;
      for (const 창 of 창들) if (await 창.열렸나()) 열림 = true;
      if (!열림) break;
      await game.key('Escape');
      await 쉬기(400);
    }
  }
  await 메인메뉴로(game);
}

export async function 기록등록엔터(창: 환경설정창, 한도ms = 5_000): Promise<boolean> {
  const 앞 = await 창.기록등록켜짐읽기();
  await 창.Enter누르기();
  const 끝 = Date.now() + 한도ms;
  let 지금 = 앞;
  while (지금 === 앞 && Date.now() < 끝) {
    await 쉬기(200);
    지금 = await 창.기록등록켜짐읽기();
  }
  return 지금;
}

export async function 언어눌러보기(창: 환경설정창, 방향: '왼쪽' | '오른쪽'): Promise<{ 앞: string; 뒤: string }> {
  const 앞 = await 창.지금언어읽기();
  await 창.언어바꾸기(방향, 5_000).catch(() => undefined);
  return { 앞, 뒤: await 창.지금언어읽기() };
}

export async function 설정되돌리기(game: GameDriver, 처음: { 언어?: string; 기록등록?: boolean }): Promise<void> {
  if (처음.언어 === undefined && 처음.기록등록 === undefined) return;
  const 창 = await (await 메인메뉴로(game)).환경설정누르기();
  for (let 번 = 0; 번 < 8 && 처음.언어 !== undefined && (await 창.지금언어읽기()) !== 처음.언어; 번++) await 창.언어바꾸기('왼쪽', 5_000);
  if (처음.기록등록 !== undefined && (await 창.기록등록켜짐읽기()) !== 처음.기록등록) {
    await 창.기록등록칸으로가기();
    await 기록등록엔터(창);
  }
  await 창.닫기();
}

export async function 탭눌러열린장들(창: 게임가이드창): Promise<string> {
  const 열린: string[] = [];
  for (const 번호 of [1, 2, 3, 4, 5, 6, 7] as const) {
    await 창.탭누르기(번호).catch(() => undefined);
    열린.push(String((await 창.열린장찾기()) ?? 0));
  }
  return 열린.join(',');
}

export async function 캐릭터선택안내줄들(화면: 캐릭터선택화면): Promise<string[]> {
  const 안 = await 화면.조작안내읽기().catch(() => undefined);
  if (안 === undefined) return Array<string>(5).fill('(읽지 못함)');
  return [`${안.바꿈키들.join(' ')} ${안.바꿈}`, 안.이동, `${안.자세히키} ${안.자세히}`, `${안.선택키} ${안.선택}`, `${안.취소키} ${안.취소}`];
}

export async function 맵선택안내줄들(맵: 맵선택창): Promise<string[]> {
  const 안 = await 맵.조작안내읽기().catch(() => undefined);
  if (안 === undefined) return Array<string>(4).fill('(읽지 못함)');
  return [`${안.이동키들.join(' ')} ${안.이동}`, `${안.선택키} ${안.선택}`, `${안.취소키} ${안.취소}`, `${안.랭킹키} ${안.랭킹}`];
}

export async function 가이드그림될때까지(메뉴: 메인메뉴화면, 그림: '키보드' | '패드', 한도ms = 5_000): Promise<string> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = await 메뉴.가이드버튼그림읽기();
  while (지금 !== 그림 && Date.now() < 끝) {
    await 쉬기(200);
    지금 = await 메뉴.가이드버튼그림읽기();
  }
  return 지금;
}

export async function 로딩보기(로딩: 로딩창): Promise<{ 떴나: boolean; 글: string }> {
  const 떴나 = await 로딩.떴나(10_000);
  const 글 = 떴나 ? ((await 로딩.글읽기(3_000)) ?? '') : '';
  return { 떴나, 글 };
}

export async function 로딩보며첫맵들어가기(game: GameDriver): Promise<{ 떴나: boolean; 글: string }> {
  const 화면 = await 캐릭터선택으로(game);
  await 화면.칸셋채우기(기본식물);
  const 맵 = await 화면.준비누르기();
  let 지금 = await 맵.맵이름읽기();
  for (let 번 = 0; 번 < 12 && 지금 !== '소심한 눈사람'; 번++) 지금 = await 맵.다음맵으로();
  await game.key('Return');
  const 본것 = await 로딩보기(new 로딩창(game));
  await new 스테이지화면(game).열릴때까지(60_000);
  return 본것;
}

export type 고양이수치 = { 걷기: number; 달리기: number; 공격: number; Z피해: number | null };

const 수치칸 = async (game: GameDriver, 칸: string): Promise<number> => Number(await game.get(고양이주소, `PlayerStatus.Data.${칸}`));

export async function 지금고양이(game: GameDriver): Promise<string> {
  return (await 캐릭터선택으로(game)).지금고양이이름();
}

async function 고양이판에서재기(game: GameDriver, 고양이: string, 피해도: boolean): Promise<고양이수치> {
  if ((await 지금장면(game)) === 'BossRoom3') await 로비로(game);
  await 판에들어가기(game, { 고양이 });
  const 수치: 고양이수치 = { 걷기: await 수치칸(game, 'WalkSpeed'), 달리기: await 수치칸(game, 'RunSpeed'), 공격: await 수치칸(game, 'AttackDamage'), Z피해: null };
  if (피해도) {
    const 잰 = await 피해재기(game, 1, 40);
    수치.Z피해 = 'Z피해' in 잰 ? (잰.Z피해 ?? null) : null;
  }
  return 수치;
}

export async function 고양이수치얻기(game: GameDriver, 잰것: Map<string, 고양이수치>, 고양이: string, 피해도: boolean): Promise<고양이수치> {
  const 있음 = 잰것.get(고양이);
  if (있음 !== undefined) return 있음;
  const 새것 = await 고양이판에서재기(game, 고양이, 피해도);
  잰것.set(고양이, 새것);
  return 새것;
}

export async function 고양이되돌리기(game: GameDriver, 고양이: string | undefined): Promise<void> {
  if (고양이 !== undefined) {
    if ((await 지금장면(game)) === 'BossRoom3') await 로비로(game);
    const 화면 = await 캐릭터선택으로(game);
    if ((await 화면.지금고양이이름()) !== 고양이) await 화면.고양이고르기(고양이);
  }
  await 메인메뉴로(game);
}

export async function 고양이종류읽기(game: GameDriver): Promise<string> {
  return String(await game.get(고양이주소, 'PlayerStatus.Data.name'));
}

export async function 악마고양이인가(game: GameDriver): Promise<boolean> {
  return String(await game.get(고양이주소, 'PlayerStatus.IsDevil.Value')) === 'true';
}

export async function 불꽃레벨2로올리기(game: GameDriver): Promise<{ 종류: string; 레벨: number; 먹인고기: number }> {
  const 간 = await 걸어가기(game, 17.5, 28.2, 8, 0.4);
  if (!간.닿음) throw new Error(`식물을 심을 자리 (17.5, 28.2) 에 닿지 못했습니다 (선 자리 ${간.자리.join(', ')})`);
  const 심음 = await 심기(game, 0);
  let 식물 = (await 심긴식물(game))[0];
  if (!심음.심음 || 식물 === undefined) throw new Error('식물이 심기지 않았습니다');
  const 앞 = Number(await game.get(고양이주소, 'PlayerStatus.GrowthFeedCount'));
  await game.key('C', { duration: 0.1 });
  const 끝 = Date.now() + 12_000;
  while (식물.레벨 < 2 && Date.now() < 끝) {
    await 쉬기(300);
    식물 = (await 심긴식물(game))[0] ?? 식물;
  }
  return { 종류: 식물.종류, 레벨: 식물.레벨, 먹인고기: Number(await game.get(고양이주소, 'PlayerStatus.GrowthFeedCount')) - 앞 };
}

export async function 별꽃곁에심기(game: GameDriver): Promise<심긴> {
  const 간 = await 걸어가기(game, 17.5, 28.2, 8, 0.4);
  if (!간.닿음) throw new Error(`식물을 심을 자리 (17.5, 28.2) 에 닿지 못했습니다 (선 자리 ${간.자리.join(', ')})`);
  const 심음 = await 심기(game, 0);
  const 식물 = (await 심긴식물(game))[0];
  if (!심음.심음 || 식물 === undefined || 식물.종류 !== 'Sniper' || 식물.레벨 !== 1) throw new Error(`아기별꽃 레벨 1 이 심기지 않았습니다 (심긴 것 ${식물 === undefined ? '없음' : `${식물.종류} 레벨 ${식물.레벨}`})`);
  return 식물;
}

export async function 오라덤읽기(game: GameDriver, 식물: 심긴, 켜짐: boolean): Promise<{ 덤: number; 거리: number }> {
  const 읽기 = async (): Promise<number> => Number(await game.get(식물.주소, 'PlantStatus.m_AuraDamageBonus.Value'));
  const 끝 = Date.now() + 4_000;
  let 덤 = await 읽기();
  while ((켜짐 ? 덤 <= 0 : 덤 > 0) && Date.now() < 끝) {
    await 쉬기(200);
    덤 = await 읽기();
  }
  return { 덤, 거리: 거리(await 위치(game), [식물.x, 식물.z]) };
}

export async function 둘이판들어가기(game: GameDriver): Promise<string> {
  const 판 = await 둘이판만(game);
  return 판.재판.장면 ?? `못 들어감 ${판.재판.못감 ?? ''}`;
}

export async function 심긴수늘때까지(game: GameDriver, 앞: number, 한도ms = 5_000): Promise<number> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = (await 심긴식물(game)).length;
  while (지금 <= 앞 && Date.now() < 끝) {
    await 쉬기(200);
    지금 = (await 심긴식물(game)).length;
  }
  return 지금;
}

export async function 폭탄쿨타임이찰때까지(game: GameDriver, 한도ms = 5_000): Promise<number> {
  const 읽기 = async (): Promise<number> => Number(await game.get(고양이주소, 'PlayerStatus.BombCoolTime'));
  const 끝 = Date.now() + 한도ms;
  let 지금 = await 읽기();
  while (!(지금 > 0) && Date.now() < 끝) {
    await 쉬기(100);
    지금 = await 읽기();
  }
  return 지금;
}

export async function 빠진칸살펴보기(game: GameDriver): Promise<Record<string, string>> {
  const 읽기 = async (곳: string, 칸: string): Promise<string> => JSON.stringify(await game.get(곳, 칸).catch((e: unknown) => `없음: ${String(e).slice(0, 80)}`));
  return {
    고양이색번호: await 읽기('/Player(Clone)', 'GraphicsHandler.colorIndex.Value'),
    이름표그림색: await 읽기('/WorldUIRoot/PersonalWorldHud(Clone)', 'Image.color'),
    물: await 읽기('/Water', 'Transform.position'),
    별꽃1대상수: await 읽기('/PooledObjectsRoot/Sniper_Level1', 'PlantStatus.TypeData.TargetNum'),
    불꽃1틀: await 읽기('/PooledObjectsRoot/RedFlower_Level1', 'Transform.childCount'),
  };
}
