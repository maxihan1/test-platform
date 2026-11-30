import type { GameDriver } from '@platform/kit';

import { 맵선택창 } from '../pages/map-select.page.js';
import { 식물고르기창 } from '../pages/plant-pick.page.js';
import { 메인메뉴로, 지금장면 } from './flow.helper.js';
import { 걸어 } from './multi.helper.js';

export const 일P = '/Player(Clone)[0]';
export const 이P = '/Player(Clone)[1]';

const 자리패널 = (번: 0 | 1): string => `/CharSelectLocal UI Canvas/Hud/Seats/CharSelectSeatPanel[${번}]`;
const 이P자리 = 자리패널(1);
type 키묶음 = { 오른: string; 왼: string; 위: string; 아래: string; 확인: string };
const 키보드: 키묶음 = { 오른: 'RightArrow', 왼: 'LeftArrow', 위: 'UpArrow', 아래: 'DownArrow', 확인: 'Return' };
const 패드: 키묶음 = { 오른: 'Pad.Right', 왼: 'Pad.Left', 위: 'Pad.Up', 아래: 'Pad.Down', 확인: 'Pad.A' };
const 칸그림: Record<string, string> = { Fire: '불꽃', Twin: '쌍둥이꽃', Slow: '눈버섯', Poison: '독뿡이', Sniper: '아기별꽃' };
const 카드자리: Record<string, [number, number]> = { 불꽃: [0, 0], 쌍둥이꽃: [0, 1], 눈버섯: [0, 2], 독뿡이: [1, 0], 아기별꽃: [1, 1] };
const 이름표그림색: Record<string, string> = { Icon_1P: '주황', Icon_2P: '하늘' };
const 점그림색: [RegExp, string][] = [
  [/Orange/, '주황'],
  [/Sky/, '하늘'],
];

const 쉬기 = (ms: number): Promise<void> => new Promise((끝) => setTimeout(끝, ms));
const 붙여 = (글: string): string => 글.replace(/\s/g, '');

async function 될때까지(조건: () => Promise<boolean>, 한도ms: number, 간격ms = 250): Promise<boolean> {
  const 끝 = Date.now() + 한도ms;
  for (;;) {
    if (await 조건().catch(() => false)) return true;
    if (Date.now() >= 끝) return false;
    await 쉬기(간격ms);
  }
}

async function 켜진주소들(game: GameDriver, 주소: string): Promise<string[]> {
  return (await game.findAll(주소)).filter((o) => o.active !== false).map((o) => o.path);
}

export async function 둘이캐릭터선택에들어가기(game: GameDriver): Promise<void> {
  const 메뉴 = await 메인메뉴로(game);
  const 인원 = await 메뉴.빠른시작누르기();
  await 인원.이피누르기();
  await game.key('Q+E');
  await 쉬기(500);
  await game.key('Pad.L+Pad.R');
  await 쉬기(700);
  await game.key('Return');
  if (!(await 될때까지(async () => (await 지금장면(game)) === 'CharSelectLocal', 30_000))) throw new Error('키보드 1P 와 패드 2P 가 참가하고 Enter 를 눌렀는데 30초 안에 캐릭터 선택으로 가지 않았습니다');
  if (!(await 될때까지(async () => (await game.findAll(이P자리)).length > 0, 10_000))) throw new Error(`캐릭터 선택에 2P 자리(${이P자리})가 10초 안에 나오지 않았습니다`);
  await 쉬기(6_000);
}

async function 식물칸열렸나(game: GameDriver, 번: 0 | 1): Promise<boolean> {
  return (await 켜진주소들(game, `${자리패널(번)}/Plants/*`)).some((p) => /\/Plants\/1$/.test(p));
}

export async function 이P식물칸열렸나(game: GameDriver): Promise<boolean> {
  return 식물칸열렸나(game, 1);
}

export async function 이P식물칸열릴때까지(game: GameDriver, 한도ms = 8_000): Promise<boolean> {
  return 될때까지(() => 식물칸열렸나(game, 1), 한도ms);
}

async function 칸상태(game: GameDriver, 번: 0 | 1): Promise<{ 커서: number; 칸: string[] }> {
  let 커서 = -1;
  const 칸 = ['', '', ''];
  for (const p of await 켜진주소들(game, `${자리패널(번)}/Plants/*/*`)) {
    const m = /\/Plants\/(\d)\/([A-Za-z_]+)$/.exec(p);
    if (m === null) continue;
    const 칸번 = Number(m[1]) - 1;
    if (m[2] === 'Select_Arrow') 커서 = 칸번;
    else if (칸그림[m[2] as string] !== undefined) 칸[칸번] = 칸그림[m[2] as string] as string;
  }
  return { 커서, 칸 };
}

async function 카드로가기(game: GameDriver, 창: 식물고르기창, 식물: string, 키: 키묶음): Promise<void> {
  const 목표 = 카드자리[식물];
  if (목표 === undefined) throw new Error(`모르는 식물 「${식물}」`);
  for (let i = 0; i < 8; i++) {
    const 지금 = 붙여(await 창.지금카드이름());
    if (지금 === 식물) return;
    const 자리 = 카드자리[지금];
    if (자리 === undefined) throw new Error(`식물 고르기 창 카드 「${지금}」 의 자리를 모릅니다`);
    const 누를 = 자리[0] === 목표[0] ? (목표[1] > 자리[1] ? 키.오른 : 키.왼) : 목표[0] > 자리[0] ? (자리[1] === 목표[1] ? 키.아래 : 자리[1] < 목표[1] ? 키.오른 : 키.왼) : 키.위;
    await game.key(누를);
    await 될때까지(async () => 붙여(await 창.지금카드이름()) !== 지금, 2_000, 150);
  }
  throw new Error(`식물 고르기 창에서 「${식물}」 까지 가지 못했습니다`);
}

async function 칸에식물(game: GameDriver, 번: 0 | 1, 키: 키묶음, 칸번호: number, 식물: string): Promise<void> {
  for (let i = 0; i < 8; i++) {
    const 지금 = await 칸상태(game, 번);
    if (지금.커서 === 칸번호 - 1) break;
    await game.key(지금.커서 < 0 ? 키.위 : 칸번호 - 1 > 지금.커서 ? 키.오른 : 키.왼);
    await 쉬기(500);
  }
  if ((await 칸상태(game, 번)).커서 !== 칸번호 - 1) throw new Error(`${번 + 1}P 식물 칸 ${칸번호} 로 커서를 옮기지 못했습니다`);
  await game.key(키.확인);
  const 창 = new 식물고르기창(game);
  await 창.열기();
  await 카드로가기(game, 창, 식물, 키);
  await game.key(키.확인);
  if (!(await 창.닫혔나())) throw new Error(`${번 + 1}P 가 「${식물}」 을 골랐는데 식물 고르기 창이 닫히지 않았습니다`);
}

async function 칸셋채우고준비(game: GameDriver, 번: 0 | 1, 키: 키묶음): Promise<void> {
  if (!(await 식물칸열렸나(game, 번))) {
    await game.key(키.확인);
    if (!(await 될때까지(() => 식물칸열렸나(game, 번), 5_000))) throw new Error(`${번 + 1}P 가 ${키.확인} 를 눌렀는데 식물 칸이 열리지 않았습니다`);
  }
  const 목표 = ['불꽃', '쌍둥이꽃', '아기별꽃'];
  for (let 차례 = 0; 차례 < 2; 차례++) {
    for (let 칸번호 = 1; 칸번호 <= 3; 칸번호++) {
      if ((await 칸상태(game, 번)).칸[칸번호 - 1] !== 목표[칸번호 - 1]) await 칸에식물(game, 번, 키, 칸번호, 목표[칸번호 - 1] as string);
    }
  }
  const 칸 = (await 칸상태(game, 번)).칸;
  if (칸.join('|') !== 목표.join('|')) throw new Error(`${번 + 1}P 식물 칸을 채우지 못했습니다 (지금 ${칸.join(' · ')})`);
  await game.key(키.아래);
  await 쉬기(500);
  await game.key(키.확인);
  await 쉬기(800);
}

export async function 둘이첫맵에들어가기(game: GameDriver): Promise<void> {
  if ((await 지금장면(game)) !== 'CharSelectLocal' || (await game.findAll(이P자리)).length === 0) await 둘이캐릭터선택에들어가기(game);
  await 칸셋채우고준비(game, 1, 패드);
  await 칸셋채우고준비(game, 0, 키보드);
  const 맵 = new 맵선택창(game);
  await 맵.열기(15_000);
  let 지금 = await 맵.맵이름읽기();
  for (let i = 0; i < 12 && 지금 !== '소심한 눈사람'; i++) 지금 = await 맵.다음맵으로();
  if (지금 !== '소심한 눈사람') throw new Error(`맵 선택 창에서 「소심한 눈사람」 을 찾지 못했습니다 (마지막 「${지금 ?? ''}」)`);
  await game.key('Return');
  if (!(await 될때까지(async () => (await 지금장면(game)) === 'BossRoom3', 60_000, 400))) throw new Error('맵을 고르고 Enter 를 눌렀는데 60초 안에 첫 맵으로 가지 않았습니다');
  if (!(await 될때까지(async () => (await 고양이수(game)) >= 2, 30_000))) throw new Error('첫 맵에 고양이 둘이 30초 안에 나오지 않았습니다');
  await 될때까지(async () => String(await game.get('/LoadingScreen', 'CanvasGroup.blocksRaycasts')) !== 'true', 30_000, 300);
}

export async function 고양이수(game: GameDriver): Promise<number> {
  return (await 켜진주소들(game, '//*[contains(@name,\'Player(Clone)\')]')).filter((p) => /^\/Player\(Clone\)\[\d\]$/.test(p)).length;
}

async function 평면자리(game: GameDriver, 주소: string, 칸: string): Promise<[number, number]> {
  const v = (await game.get(주소, 칸)) as number[];
  return 칸 === 'Transform.position' ? [Number(v[0]), Number(v[2])] : [Number(v[0]), Number(v[1])];
}

export async function 이름표점색읽기(game: GameDriver): Promise<{ 일P이름표: string; 일P점: string; 이P이름표: string; 이P점: string }> {
  const 이름표 = ['', ''];
  for (const p of (await 켜진주소들(game, '//*[contains(@name,\'PlayerNameUI(Clone)\')]')).filter((x) => /PlayerNameUI\(Clone\)(\[\d+\])?$/.test(x))) {
    const 자리번호 = Number(await game.get(p, 'PlayerNameUI.m_Slot'));
    const 그림 = String(await game.get(`${p}/Pivot/SlotIcon`, 'Image.sprite')).replace(/ \(.*\)$/, '');
    if (자리번호 === 0 || 자리번호 === 1) 이름표[자리번호] = 이름표그림색[그림] ?? 그림;
  }
  const 점들 = (await 켜진주소들(game, '//*[contains(@name,\'PlayerMinimapIcon(Clone)\')]')).filter((x) => /PlayerMinimapIcon\(Clone\)(\[\d+\])?$/.test(x));
  if (점들.length < 2) throw new Error(`미니맵 고양이 점이 ${점들.length}개라 1P · 2P 점을 가를 수 없습니다`);
  const 앞 = await Promise.all(점들.map((p) => 평면자리(game, p, 'MinimapIcon.AppliedMapPosition')));
  const 일P앞 = await 평면자리(game, 일P, 'Transform.position');
  let 걸음 = 0;
  for (const 키 of ['RightArrow', 'LeftArrow', 'UpArrow', 'DownArrow']) {
    await game.keyDown(키);
    await 쉬기(600);
    await game.keyUp(키);
    await 쉬기(400);
    const 지금 = await 평면자리(game, 일P, 'Transform.position');
    걸음 = Math.hypot(지금[0] - 일P앞[0], 지금[1] - 일P앞[1]);
    if (걸음 > 0.5) break;
  }
  if (걸음 <= 0.5) throw new Error('1P 고양이가 움직이지 않아 1P 미니맵 점을 가를 수 없습니다');
  const 뒤 = await Promise.all(점들.map((p) => 평면자리(game, p, 'MinimapIcon.AppliedMapPosition')));
  const 움직임 = 점들.map((_, i) => Math.hypot((뒤[i] as [number, number])[0] - (앞[i] as [number, number])[0], (뒤[i] as [number, number])[1] - (앞[i] as [number, number])[1]));
  const 일P점번 = 움직임.indexOf(Math.max(...움직임));
  const 색 = async (p: string): Promise<string> => {
    const 그림 = String(await game.get(`${p}/Mask/Image`, 'Image.sprite')).replace(/ \(.*\)$/, '');
    return 점그림색.find(([무늬]) => 무늬.test(그림))?.[1] ?? 그림;
  };
  const 이P점번 = 점들.findIndex((_, i) => i !== 일P점번);
  return { 일P이름표: 이름표[0] as string, 일P점: await 색(점들[일P점번] as string), 이P이름표: 이름표[1] as string, 이P점: await 색(점들[이P점번] as string) };
}

export async function 폭탄쿨타임(game: GameDriver, 누구: string): Promise<number> {
  return Number(await game.get(누구, 'PlayerStatus.BombCoolTime'));
}

export async function 폭탄쿨타임끝날때까지(game: GameDriver, 누구: string, 한도ms = 8_000): Promise<boolean> {
  return 될때까지(async () => (await 폭탄쿨타임(game, 누구)) <= 0, 한도ms);
}

export async function 쿨타임돌때까지(game: GameDriver, 누구: string, 한도ms = 3_000): Promise<number> {
  await 될때까지(async () => (await 폭탄쿨타임(game, 누구)) > 0, 한도ms, 150);
  return 폭탄쿨타임(game, 누구);
}

export async function 일P기절했나(game: GameDriver): Promise<boolean> {
  return (await 켜진주소들(game, `${일P}//*[@name='Stun_loop 1']`)).length > 0;
}

export async function 일P기절풀릴때까지(game: GameDriver, 한도ms = 8_000): Promise<boolean> {
  const 기절중이었다 = await 일P기절했나(game).catch(() => false);
  const 풀림 = await 될때까지(async () => !(await 일P기절했나(game)), 한도ms);
  if (기절중이었다 && 풀림) await 쉬기(3_500);
  return 풀림;
}

export async function 일P를이P앞에세우기(game: GameDriver, 거리 = 4): Promise<void> {
  const [x, z] = await 평면자리(game, 이P, 'Transform.position');
  const 각 = (Number(((await game.get(이P, 'Transform.eulerAngles')) as number[])[1]) * Math.PI) / 180;
  if (!(await 걸어(game, 일P, x + 거리 * Math.sin(각), z + 거리 * Math.cos(각)))) throw new Error(`1P 고양이를 2P 앞 ${거리}칸까지 걸어가게 하지 못했습니다`);
}

export async function 기절이켜질때까지(game: GameDriver, 한도ms = 5_000): Promise<boolean> {
  return 될때까지(() => 일P기절했나(game), 한도ms, 120);
}

export async function 고기(game: GameDriver, 누구: string): Promise<number> {
  return Number(await game.get(누구, 'PlayerStatus.MeatNum.Value'));
}

export async function 고기가줄때까지(game: GameDriver, 누구: string, 앞: number, 한도ms = 5_000): Promise<number> {
  await 될때까지(async () => (await 고기(game, 누구)) < 앞, 한도ms, 150);
  return 고기(game, 누구);
}

export async function 바닥고기수(game: GameDriver): Promise<number> {
  return (await 켜진주소들(game, "//*[contains(@name,'MeatDrop(Clone)')]")).length;
}

export async function 심긴식물수(game: GameDriver): Promise<number> {
  return (await 켜진주소들(game, "//*[contains(@name,'_Level')]")).filter((p) => /_Level\d\(Clone\)(\[\d+\])?$/.test(p)).length;
}

export async function 식물이늘때까지(game: GameDriver, 앞: number, 한도ms = 5_000): Promise<number> {
  await 될때까지(async () => (await 심긴식물수(game)) > 앞, 한도ms);
  return 심긴식물수(game);
}

export async function 이P패드로걸어(game: GameDriver, x: number, z: number, 한도ms = 8_000): Promise<boolean> {
  const 끝 = Date.now() + 한도ms;
  const 세기: Record<'Pad.LX' | 'Pad.LY', number> = { 'Pad.LX': 0, 'Pad.LY': 0 };
  const 기울이기 = async (축: 'Pad.LX' | 'Pad.LY', 값: number): Promise<void> => {
    if (세기[축] === 값) return;
    if (값 === 0) await game.keyUp(축);
    else await game.keyDown(축, { power: 값 });
    세기[축] = 값;
  };
  try {
    while (Date.now() < 끝) {
      const [px, pz] = await 평면자리(game, 이P, 'Transform.position');
      if (Math.hypot(x - px, z - pz) < 0.4) {
        await 기울이기('Pad.LX', 0);
        await 기울이기('Pad.LY', 0);
        await 쉬기(500);
        const [sx, sz] = await 평면자리(game, 이P, 'Transform.position');
        if (Math.hypot(x - sx, z - sz) < 0.8) return true;
        continue;
      }
      const 세게 = Math.hypot(x - px, z - pz) > 1.5 ? 1 : 0.6;
      await 기울이기('Pad.LX', Math.abs(x - px) > 0.25 ? (x > px ? 세게 : -세게) : 0);
      await 기울이기('Pad.LY', Math.abs(z - pz) > 0.25 ? (z > pz ? 세게 : -세게) : 0);
    }
    return false;
  } finally {
    await 기울이기('Pad.LX', 0);
    await 기울이기('Pad.LY', 0);
  }
}

const 미리보기 = "//*[contains(@name,'_Preview(Clone)')]";
const 이P미리보기 = async (game: GameDriver): Promise<string | undefined> => (await 켜진주소들(game, 미리보기)).find((p) => p.startsWith(`${이P}/`));

export async function 이P심을자리에서기(game: GameDriver, 자리들: [number, number][]): Promise<boolean> {
  for (const [x, z] of 자리들) {
    if (!(await 이P패드로걸어(game, x, z))) continue;
    await game.key('Pad.Y');
    await 될때까지(async () => (await 이P미리보기(game)) !== undefined, 3_000);
    const 곳 = await 이P미리보기(game);
    const 심김 = 곳 !== undefined && String(await game.get(곳, 'PlantPreview.IsPlantable')).toLowerCase() === 'true';
    await game.key('Pad.B');
    await 될때까지(async () => (await 이P미리보기(game)) === undefined, 3_000);
    if (심김) return true;
  }
  return false;
}

export async function 판이끝날때까지(game: GameDriver, 한도ms: number): Promise<boolean> {
  return 될때까지(async () => (await 켜진주소들(game, '//*[@name=RankLabel]')).length >= 2, 한도ms, 1_000);
}
