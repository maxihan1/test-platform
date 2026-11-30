import type { GameDriver } from '@platform/kit';

import { 스테이지화면 } from '../pages/stage.page.js';
import { 튜토리얼과제, 튜토리얼로걷기 } from './tutorial-step.helper.js';
import { 걸어가기, 거리, 더, 쉬기, 심긴식물, 악마들, 오른쪽보기, 위치, 판상태, type 식물 } from './stage.helper.js';

export type 점 = [number, number];
type 찾음 = { path: string; text?: string; active?: false };

const 미리보기무늬 = "//*[contains(@name,'_Preview(Clone)')]";
const 고양이주소 = '/Player(Clone)';
const 한글이름: Record<string, string> = { RedFlower: '불꽃', Blaster: '쌍둥이 꽃', Mushroom: '눈 버섯', Poisoner: '독뿡이', Sniper: '아기별꽃' };

export const 모서리자리: 점[] = [
  [24.9, 27.1],
  [34, 34.6],
  [17.5, 27.1],
  [7.8, 31.5],
];

export const 종류이름 = (종류: string): string => 한글이름[종류] ?? 종류;
const 태그뗀 = (글: string): string => 글.replace(/<[^>]*>/g, '').trim();
const 수 = async (game: GameDriver, 곳: string, 칸: string): Promise<number> => Number(await game.get(곳, 칸).catch(() => NaN));
const 참 = async (game: GameDriver, 곳: string, 칸: string): Promise<boolean> => String(await game.get(곳, 칸).catch(() => '')).toLowerCase() === 'true';

export async function 기다리기(조건: () => Promise<boolean>, 한도ms: number, 간격ms = 150): Promise<boolean> {
  const 끝 = Date.now() + 한도ms;
  for (;;) {
    if (await 조건().catch(() => false)) return true;
    if (Date.now() >= 끝) return false;
    await 쉬기(간격ms);
  }
}

async function 켜진것(game: GameDriver, 무늬: string): Promise<찾음[]> {
  return ((await 더(game).findAll(무늬).catch(() => [])) as 찾음[]).filter((o) => o.active !== false);
}

export async function 미리보기주소(game: GameDriver): Promise<string | null> {
  return (await 켜진것(game, 미리보기무늬))[0]?.path ?? null;
}

export async function 미리보기종류(game: GameDriver): Promise<string | null> {
  const 주소 = await 미리보기주소(game);
  if (주소 === null) return null;
  return /([A-Za-z]+)_Level_1_Preview/.exec(주소.split('/').pop() ?? '')?.[1] ?? null;
}

export async function 미리보기닫기(game: GameDriver): Promise<void> {
  if ((await 미리보기주소(game)) === null) return;
  await game.key('F');
  await 기다리기(async () => (await 미리보기주소(game)) === null, 2_000);
}

export async function 고기(game: GameDriver): Promise<number> {
  return (await 판상태(game)).고기;
}

export async function 고기바뀔때까지(game: GameDriver, 앞: number, 한도ms = 3_000): Promise<number> {
  let 지금 = await 고기(game);
  await 기다리기(async () => {
    지금 = await 고기(game);
    return 지금 !== 앞;
  }, 한도ms);
  return 지금;
}

export async function 고기넉넉할때까지(game: GameDriver, 최소: number, 한도초: number): Promise<void> {
  const 됐다 = await 기다리기(async () => (await 고기(game)) > 최소, 한도초 * 1_000, 300);
  if (!됐다) throw new Error(`${한도초}초 안에 고기가 ${최소} 넘게 되지 않았습니다 (지금 ${await 고기(game)})`);
}

export function 가까운식물(식물들: 식물[], x: number, z: number, 반경: number): 식물 | null {
  const 정렬 = [...식물들].sort((a, b) => 거리([x, z], [a.x, a.z]) - 거리([x, z], [b.x, b.z]));
  const 첫째 = 정렬[0];
  return 첫째 !== undefined && 거리([x, z], [첫째.x, 첫째.z]) <= 반경 ? 첫째 : null;
}

export async function 식물다시(game: GameDriver, 기준: 식물): Promise<식물 | null> {
  return 가까운식물(await 심긴식물(game), 기준.x, 기준.z, 0.6);
}

export async function 식물상태(game: GameDriver, 기준: 식물) {
  const 지금 = await 식물다시(game, 기준);
  if (지금 === null) return null;
  const 체력 = await 수(game, 지금.주소, 'PlantStatus.CurHP.Value');
  const 최대 = await 수(game, 지금.주소, 'PlantStatus.MaxHP');
  return { 식물: 지금, 체력, 최대, 비율: 체력 / 최대, 먹인: await 수(game, 지금.주소, 'PlantStatus.MeatNum.Value'), 레벨: 지금.레벨 };
}

export async function 먹인합(game: GameDriver): Promise<number> {
  return 수(game, 고양이주소, 'PlayerStatus.GrowthFeedCount');
}

export async function 카운트다운중(game: GameDriver): Promise<boolean> {
  return (await new 스테이지화면(game).웨이브글().catch(() => '')).startsWith('0/');
}

export async function 웨이브시작까지(game: GameDriver, 한도초: number): Promise<boolean> {
  return 기다리기(async () => (await new 스테이지화면(game).웨이브글()).startsWith('1/'), 한도초 * 1_000, 200);
}

export async function 심기종류(game: GameDriver, 종류?: string): Promise<{ 심음: boolean; 식물: 식물 | null }> {
  const 앞 = await 심긴식물(game);
  if ((await 미리보기주소(game)) === null) {
    await game.key('X');
    await 기다리기(async () => (await 미리보기주소(game)) !== null, 3_000);
  }
  for (let 번 = 0; 번 < 5 && 종류 !== undefined && (await 미리보기종류(game)) !== 종류; 번++) {
    const 이전 = await 미리보기종류(game);
    await game.key('E');
    await 기다리기(async () => (await 미리보기종류(game)) !== 이전, 1_500);
  }
  if (종류 !== undefined && (await 미리보기종류(game)) !== 종류) {
    await 미리보기닫기(game);
    return { 심음: false, 식물: null };
  }
  await game.key('X');
  const 보관: { 식물: 식물 | null } = { 식물: null };
  await 기다리기(async () => {
    const 지금 = await 심긴식물(game);
    보관.식물 = 지금.find((p) => !앞.some((q) => 거리([p.x, p.z], [q.x, q.z]) < 0.5)) ?? null;
    return 보관.식물 !== null;
  }, 4_000);
  return { 심음: 보관.식물 !== null, 식물: 보관.식물 };
}

export async function 자리에서심기(game: GameDriver, 자리: 점, 종류?: string): Promise<{ 심음: boolean; 식물: 식물 | null; 쓴고기: number }> {
  await 걸어가기(game, 자리[0], 자리[1], 8, 0.4);
  const 앞 = await 고기(game);
  const 결과 = await 심기종류(game, 종류);
  const 뒤 = 결과.심음 ? await 고기바뀔때까지(game, 앞, 4_000) : 앞;
  return { ...결과, 쓴고기: 앞 - 뒤 };
}

export async function 카운트다운심기(game: GameDriver, 자리: 점): Promise<boolean> {
  await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  const 결과 = await 심기종류(game);
  return 결과.심음 && (await 카운트다운중(game));
}

export async function 엑스두번심기(game: GameDriver, 자리: 점) {
  await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  const 고기앞 = await 고기(game);
  const 결과 = await 심기종류(game);
  const 고양이 = await 위치(game);
  const 고기뒤 = 결과.심음 ? await 고기바뀔때까지(game, 고기앞, 4_000) : 고기앞;
  return {
    고양이자리에심김: 결과.식물 !== null && 거리(고양이, [결과.식물.x, 결과.식물.z]) < 1.6,
    고기앞,
    고기뒤,
    식물: 결과.식물,
  };
}

export async function 카드이름(game: GameDriver): Promise<string> {
  const 종류 = await 미리보기종류(game);
  return 종류 === null ? '' : 종류이름(종류);
}

export async function 카드열기(game: GameDriver, 자리: 점): Promise<string> {
  await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  if ((await 미리보기주소(game)) === null) {
    await game.key('X');
    await 기다리기(async () => (await 미리보기주소(game)) !== null, 3_000);
  }
  return 카드이름(game);
}

export async function 카드열렸나(game: GameDriver): Promise<boolean> {
  return (await 미리보기주소(game)) !== null;
}

export async function 카드넘기기(game: GameDriver, 키: 'E' | 'Q'): Promise<string> {
  const 이전 = await 미리보기종류(game);
  await game.key(키);
  await 기다리기(async () => (await 미리보기종류(game)) !== 이전, 2_000);
  return 카드이름(game);
}

export async function 카드맞추기(game: GameDriver, 이름: string, 키: 'E' | 'Q'): Promise<boolean> {
  for (let 번 = 0; 번 < 4 && (await 카드이름(game)) !== 이름; 번++) await 카드넘기기(game, 키);
  return (await 카드이름(game)) === 이름;
}

export function 마지막심은이름(식물: 식물 | null): string {
  return 식물 === null ? '' : 종류이름(식물.종류);
}

export async function 고기를적게만들기(game: GameDriver, 자리들: 점[], 기준 = 5): Promise<number> {
  for (const 자리 of 자리들) {
    if ((await 고기(game)) < 기준) break;
    await 엑스두번심기(game, 자리);
  }
  return 고기(game);
}

export async function 엑스두번시도(game: GameDriver, 자리: 점): Promise<{ 심음: boolean; 고기앞: number; 고기뒤: number }> {
  await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  const 고기앞 = await 고기(game);
  const 결과 = await 심기종류(game);
  await 미리보기닫기(game);
  const 고기뒤 = await 고기바뀔때까지(game, 고기앞, 2_000);
  return { 심음: 결과.심음, 고기앞, 고기뒤 };
}

export async function 자리판정(game: GameDriver, 자리: 점) {
  await 걸어가기(game, 자리[0], 자리[1], 8, 0.4);
  await 미리보기닫기(game);
  await game.key('X');
  await 기다리기(async () => (await 미리보기주소(game)) !== null, 3_000);
  const 주소 = await 미리보기주소(game);
  const 칸 = async (이름: string): Promise<boolean> => 주소 !== null && (await 참(game, 주소, `PlantPreview.${이름}`));
  const 결과 = { 미리보기떴나: 주소 !== null, 심김: await 칸('IsPlantable'), 빈자리: await 칸('IsPositionFree') };
  await 미리보기닫기(game);
  return 결과;
}

export async function 못심는자리시도(game: GameDriver, 경유: 점[], 자리: 점): Promise<{ 안내떴나: boolean; 고기앞: number }> {
  for (const [x, z] of 경유) await 걸어가기(game, x, z, 8, 0.5);
  await 걸어가기(game, 자리[0], 자리[1], 8, 0.5);
  await 미리보기닫기(game);
  const 고기앞 = await 고기(game);
  await game.key('X');
  await 기다리기(async () => (await 미리보기주소(game)) !== null, 3_000);
  await game.key('X');
  return { 안내떴나: await new 스테이지화면(game).설치불가안내떴나(3_000), 고기앞 };
}

export async function 헛회수시도(game: GameDriver): Promise<{ 식물수: number; 고기앞: number; 고기뒤: number }> {
  await 미리보기닫기(game);
  const 고기앞 = await 고기(game);
  await game.key('F');
  const 고기뒤 = await 고기바뀔때까지(game, 고기앞, 2_000);
  return { 식물수: (await 심긴식물(game)).length, 고기앞, 고기뒤 };
}

export async function 식물곁서기(game: GameDriver, 기준: 식물): Promise<boolean> {
  const 지금 = (await 식물다시(game, 기준)) ?? 기준;
  let 간 = await 걸어가기(game, 지금.x - 1.3, 지금.z, 6, 0.35);
  if (!간.닿음 && 지금.x > 26) {
    await 걸어가기(game, 24.3, 27.4, 4, 0.6);
    간 = await 걸어가기(game, 지금.x - 1.3, 지금.z, 6, 0.35);
  }
  if (!간.닿음) return false;
  await 오른쪽보기(game);
  return true;
}

export async function 식물있을때까지(game: GameDriver, 한도초: number): Promise<void> {
  const 떴다 = await 기다리기(async () => (await game.findAll("//*[contains(@name,'PlantUI(Clone)')]").catch(() => [])).length > 0, 한도초 * 1_000, 200);
  if (!떴다) throw new Error(`심은 식물의 이름표(PlantUI)가 ${한도초}초 안에 화면에 나타나지 않았습니다`);
}

export async function 카운트다운체력(game: GameDriver, 기준: 식물): Promise<{ 읽은수: number; 줄음: number }> {
  const 읽음: number[] = [];
  await 기다리기(
    async () => {
      if (!(await 카운트다운중(game))) return true;
      const 상태 = await 식물상태(game, 기준);
      if (상태 !== null) 읽음.push(상태.체력);
      return false;
    },
    40_000,
    200,
  );
  const 처음 = 읽음[0];
  const 끝 = 읽음[읽음.length - 1];
  return { 읽은수: 읽음.length, 줄음: 처음 === undefined || 끝 === undefined ? 0 : 처음 - 끝 };
}

export async function 체력줄어드나(game: GameDriver, 기준: 식물, 한도초: number, 허용: number): Promise<boolean> {
  const 앞 = await 식물상태(game, 기준);
  if (앞 === null) return false;
  return 기다리기(async () => {
    const 지금 = await 식물상태(game, 기준);
    return 지금 !== null && 지금.체력 < 앞.체력 - 허용;
  }, 한도초 * 1_000, 300);
}

export async function 머리위표시(game: GameDriver): Promise<{ 방패숫자: boolean; 초록막대: boolean; 노란막대: boolean }> {
  const 레벨글들 = (await 켜진것(game, '//*[@name=LevelText]')).map((o) => 태그뗀(o.text ?? ''));
  return {
    방패숫자: 레벨글들.some((글) => /(^|\D)[1-5](\D|$)/.test(글)),
    초록막대: (await 켜진것(game, '//*[@name=Bar_Green]')).length > 0,
    노란막대: (await 켜진것(game, '//*[@name=MeatBack]//*[@name=Bar]')).length > 0,
  };
}

export async function 체력이준식물(game: GameDriver, 비율: number, 한도초: number): Promise<식물> {
  const 보관: { 식물: 식물 | null } = { 식물: null };
  await 기다리기(
    async () => {
      for (const p of await 심긴식물(game)) {
        const 상태 = await 식물상태(game, p);
        if (상태 !== null && 상태.비율 < 비율) {
          보관.식물 = p;
          return true;
        }
      }
      return false;
    },
    한도초 * 1_000,
    1_000,
  );
  if (보관.식물 === null) throw new Error(`${한도초}초 안에 체력이 ${Math.round(비율 * 100)}% 아래로 줄어든 식물이 없습니다`);
  return 보관.식물;
}

export async function 먹여보기(game: GameDriver, 기준: 식물, 누름초: number) {
  const 앞 = await 식물상태(game, 기준);
  const 고기앞 = await 고기(game);
  await game.key('C', { duration: 누름초 });
  await 기다리기(
    async () => {
      const 지금 = await 식물상태(game, 기준);
      return 지금 !== null && 앞 !== null && (지금.체력 > 앞.체력 + 0.2 || 지금.먹인 > 앞.먹인 || 지금.레벨 > 앞.레벨);
    },
    3_000,
  );
  const 뒤 = await 식물상태(game, 기준);
  return {
    체력앞: 앞?.체력 ?? NaN,
    체력뒤: 뒤?.체력 ?? NaN,
    먹인앞: 앞?.먹인 ?? NaN,
    먹인뒤: 뒤?.먹인 ?? NaN,
    고기앞,
    고기뒤: await 고기(game),
  };
}

export async function 레벨올리기(game: GameDriver, 기준: 식물, 목표레벨: number, 한도번 = 30) {
  const 처음 = await 식물상태(game, 기준);
  const 레벨앞 = 처음?.레벨 ?? NaN;
  let 체력앞 = 처음?.체력 ?? NaN;
  for (let 번 = 0; 번 < 한도번; 번++) {
    const 상태 = await 식물상태(game, 기준);
    if (상태 !== null && 상태.레벨 >= 목표레벨) return { 레벨앞, 레벨뒤: 상태.레벨, 체력앞, 체력뒤: 상태.체력 };
    if ((await 고기(game)) <= 0) break;
    if (상태 !== null) 체력앞 = 상태.체력;
    await game.key('C', { duration: 0.6 });
    await 기다리기(async () => ((await 식물상태(game, 기준))?.레벨 ?? 0) > (상태?.레벨 ?? 0), 800, 150);
  }
  const 끝 = await 식물상태(game, 기준);
  return { 레벨앞, 레벨뒤: 끝?.레벨 ?? NaN, 체력앞, 체력뒤: 끝?.체력 ?? NaN };
}

export async function 고기비우기(game: GameDriver, 기준: 식물, 한도번 = 25): Promise<number> {
  await 식물곁서기(game, 기준);
  for (let 번 = 0; 번 < 한도번 && (await 고기(game)) > 0; 번++) {
    await game.key('C', { duration: 0.6 });
    await 쉬기(300);
  }
  return 고기(game);
}

export async function 고기없이먹이기(game: GameDriver, 기준: 식물) {
  await 식물곁서기(game, 기준);
  const 앞 = await 식물상태(game, 기준);
  const 고기앞 = await 고기(game);
  await game.key('C', { duration: 1 });
  await 기다리기(async () => (await 고기(game)) !== 고기앞, 1_500);
  const 뒤 = await 식물상태(game, 기준);
  return { 체력앞: 앞?.체력 ?? NaN, 체력뒤: 뒤?.체력 ?? NaN, 먹인앞: 앞?.먹인 ?? NaN, 먹인뒤: 뒤?.먹인 ?? NaN, 고기앞, 고기뒤: await 고기(game) };
}

export async function 체력0까지지켜보기(game: GameDriver, 기준: 식물, 한도초: number, 사라질한도초: number) {
  let 영때: number | null = null;
  let 사라짐 = false;
  const 끝 = Date.now() + 한도초 * 1_000;
  while (Date.now() < 끝) {
    const 지금 = await 식물다시(game, 기준);
    if (지금 === null) {
      사라짐 = !(await 판상태(game)).끝;
      break;
    }
    const 체력 = await 수(game, 지금.주소, 'PlantStatus.CurHP.Value');
    if (영때 === null && 체력 <= 0.001) 영때 = Date.now();
    if (영때 !== null && Date.now() - 영때 > (사라질한도초 + 1) * 1_000) break;
    await 쉬기(500);
  }
  const 영뒤초 = 영때 === null ? 0 : (Date.now() - 영때) / 1_000;
  return { 영봄: 영때 !== null, 사라짐, 안에사라짐: 사라짐 && 영뒤초 <= 사라질한도초 + 0.5 };
}

async function 먹임멎을때까지(game: GameDriver, 시작값: number, 한도ms: number, 조용ms = 1_500): Promise<number> {
  let 마지막 = 시작값;
  let 바뀐때 = Date.now();
  await 기다리기(
    async () => {
      const 값 = await 먹인합(game);
      if (값 !== 마지막) {
        마지막 = 값;
        바뀐때 = Date.now();
      }
      return 마지막 > 시작값 && Date.now() - 바뀐때 >= 조용ms;
    },
    한도ms,
    200,
  );
  return 마지막;
}

export async function 짧게먹이기(game: GameDriver, 기준: 식물): Promise<{ 곁에섬: boolean; 먹인양: number; 레벨앞: number; 레벨뒤: number }> {
  const 곁에섬 = await 식물곁서기(game, 기준);
  const 앞 = await 먹인합(game);
  const 레벨앞 = (await 식물상태(game, 기준))?.레벨 ?? NaN;
  await game.key('C', { duration: 0.1 });
  const 뒤 = await 먹임멎을때까지(game, 앞, 8_000);
  return { 곁에섬, 먹인양: 뒤 - 앞, 레벨앞, 레벨뒤: (await 식물상태(game, 기준))?.레벨 ?? NaN };
}

export async function 길게먹이기(game: GameDriver, 기준: 식물, 초: number): Promise<{ 누르는동안: number; 뗀뒤: number }> {
  await 식물곁서기(game, 기준);
  const 앞 = await 먹인합(game);
  await game.keyDown('C');
  try {
    const 끝 = Date.now() + 초 * 1_000;
    while (Date.now() < 끝) await 먹인합(game);
  } finally {
    await game.keyUp('C');
  }
  const 뗄때 = await 먹인합(game);
  let 뒤 = 뗄때;
  await 기다리기(async () => {
    뒤 = await 먹인합(game);
    return 뒤 !== 뗄때;
  }, 1_500);
  return { 누르는동안: 뗄때 - 앞, 뗀뒤: 뒤 - 뗄때 };
}

export async function 등지고먹이기(game: GameDriver, 기준: 식물): Promise<{ 등졌나: boolean; 먹인양: number; 고기줄음: number }> {
  await 식물곁서기(game, 기준);
  const 끝 = Date.now() + 900;
  await game.keyDown('LeftArrow');
  try {
    for (;;) {
      const y = Number(((await game.get(고양이주소, 'Transform.eulerAngles').catch(() => [0, 0, 0])) as number[])[1]);
      if ((y >= 250 && y <= 290) || Date.now() >= 끝) break;
    }
  } finally {
    await game.keyUp('LeftArrow');
  }
  const 각 = Number(((await game.get(고양이주소, 'Transform.eulerAngles').catch(() => [0, 0, 0])) as number[])[1]);
  const 합앞 = await 먹인합(game);
  const 고기앞 = await 고기(game);
  await game.key('C', { duration: 1 });
  await 기다리기(async () => (await 먹인합(game)) !== 합앞, 1_500);
  return { 등졌나: 각 >= 250 && 각 <= 290, 먹인양: (await 먹인합(game)) - 합앞, 고기줄음: 고기앞 - (await 고기(game)) };
}

export async function 톡먹이고떠나기(game: GameDriver, 기준: 식물): Promise<{ 먹인양: number; 남은필요: number }> {
  await 식물곁서기(game, 기준);
  const 지금 = (await 식물다시(game, 기준)) ?? 기준;
  const 상태 = await 식물상태(game, 지금);
  const 가득 = await 수(game, 지금.주소, 'PlantStatus.TypeData.MaxMeatnum');
  const 남은필요 = 가득 - (상태?.먹인 ?? 0);
  const 앞 = await 먹인합(game);
  await game.key('C', { duration: 0.1 });
  await 걸어가기(game, 지금.x - 9, 지금.z, 3, 0.6);
  const 뒤 = await 먹임멎을때까지(game, 앞, 5_000);
  return { 먹인양: 뒤 - 앞, 남은필요 };
}

export async function 먹이며쏨(game: GameDriver, 기준: 식물, 누를초: number, 기다릴초: number): Promise<{ 악마곁: boolean; 먹이며쏨: boolean }> {
  await 식물곁서기(game, 기준);
  const 곁 = await 기다리기(async () => (await 악마들(game)).some((a) => 거리([a.x, a.z], [기준.x, 기준.z]) < 7), 기다릴초 * 1_000, 400);
  if (!곁) return { 악마곁: false, 먹이며쏨: false };
  const 씨앗 = async (): Promise<number> => (await 켜진것(game, "//*[contains(@name,'BlasterProjectile(Clone)')]")).length;
  const 지금 = (await 식물다시(game, 기준)) ?? 기준;
  let 최대 = 0;
  let 먹임 = false;
  await game.keyDown('C');
  try {
    const 끝 = Date.now() + 누를초 * 1_000;
    while (Date.now() < 끝) {
      최대 = Math.max(최대, await 씨앗());
      if (!먹임 && (await 참(game, 지금.주소, 'PlantStatus.IsBeingFed'))) 먹임 = true;
    }
  } finally {
    await game.keyUp('C');
  }
  return { 악마곁: true, 먹이며쏨: 먹임 && 최대 > 0 };
}

export async function 회수하기(game: GameDriver, 기준: 식물) {
  const 상태 = await 식물상태(game, 기준);
  const 지금 = 상태?.식물 ?? 기준;
  await 걸어가기(game, 지금.x - 1, 지금.z, 6, 0.35);
  const 체력비 = (await 식물상태(game, 지금))?.비율 ?? NaN;
  const 고기앞 = await 고기(game);
  await game.key('F');
  const 사라짐 = await 기다리기(async () => (await 식물다시(game, 지금)) === null, 3_000);
  const 고기뒤 = await 고기바뀔때까지(game, 고기앞, 3_000);
  return { 사라짐, 돌려받음: 고기뒤 - 고기앞, 체력비 };
}

export async function 레벨2식물만들기(game: GameDriver, 자리: 점): Promise<{ 식물: 식물 | null; 레벨: number; 쓴고기: number }> {
  const 앞 = await 고기(game);
  const 심음 = await 자리에서심기(game, 자리);
  if (심음.식물 === null) return { 식물: null, 레벨: NaN, 쓴고기: 0 };
  await 식물곁서기(game, 심음.식물);
  const 결과 = await 레벨올리기(game, 심음.식물, 2);
  const 뒤 = await 고기바뀔때까지(game, 앞 - 심음.쓴고기, 2_000);
  return { 식물: (await 식물상태(game, 심음.식물))?.식물 ?? 심음.식물, 레벨: 결과.레벨뒤, 쓴고기: 앞 - 뒤 };
}

export async function 체력줄어든식물심기(game: GameDriver, 자리: 점, 비율: number, 한도초: number): Promise<{ 식물: 식물 | null; 비율: number }> {
  const 심음 = await 자리에서심기(game, 자리);
  if (심음.식물 === null) return { 식물: null, 비율: NaN };
  const 기준 = 심음.식물;
  await 기다리기(async () => ((await 식물상태(game, 기준))?.비율 ?? 1) < 비율, 한도초 * 1_000, 500);
  return { 식물: 기준, 비율: (await 식물상태(game, 기준))?.비율 ?? NaN };
}

export async function 튜토리얼마지막웨이브앞으로(game: GameDriver): Promise<{ 됐다: boolean; 고기: number; 심김: number }> {
  const 과제값 = await 튜토리얼과제(game, false);
  if (과제값.못들어감 !== undefined || 과제값.막힌과제 !== undefined) return { 됐다: false, 고기: NaN, 심김: 0 };
  for (const [x, z] of [
    [28.2, 8.0],
    [31.4, 8.0],
  ]) {
    await 튜토리얼로걷기(game, x, z, 8, 0.3);
    await 심기종류(game);
  }
  return { 됐다: true, 고기: await 고기(game), 심김: (await 심긴식물(game)).length };
}

export async function 튜토리얼키우기(game: GameDriver, 목표레벨: number): Promise<{ 큰식물: 식물 | null; 작은식물: 식물 | null; 레벨: number }> {
  const 심김 = (await 심긴식물(game)).sort((a, b) => a.x - b.x);
  const 큰 = 심김[0];
  const 작은 = 심김[1];
  if (큰 === undefined || 작은 === undefined) return { 큰식물: null, 작은식물: null, 레벨: NaN };
  await 튜토리얼로걷기(game, 큰.x - 1.3, 큰.z, 6, 0.35);
  await 오른쪽보기(game);
  const 결과 = await 레벨올리기(game, 큰, 목표레벨, 40);
  return { 큰식물: (await 식물다시(game, 큰)) ?? 큰, 작은식물: 작은, 레벨: 결과.레벨뒤 };
}

export async function 만렙체력줄었나(game: GameDriver, 큰: 식물, 재는초: number, 허용: number): Promise<{ 웨이브옴: boolean; 줄음: boolean }> {
  const 웨이브옴 = await 웨이브시작까지(game, 60);
  const 앞 = await 식물상태(game, 큰);
  await 기다리기(async () => ((await 식물상태(game, 큰))?.체력 ?? 99) < (앞?.체력 ?? 0) - 허용, 재는초 * 1_000, 500);
  const 뒤 = await 식물상태(game, 큰);
  return { 웨이브옴, 줄음: 앞 !== null && 뒤 !== null && 뒤.체력 < 앞.체력 - 허용 };
}

export async function 더먹여보기(game: GameDriver, 큰: 식물, 번: number): Promise<{ 레벨: number }> {
  await 튜토리얼로걷기(game, 큰.x - 1.3, 큰.z, 6, 0.35);
  await 오른쪽보기(game);
  for (let i = 0; i < 번 && (await 고기(game)) > 0; i++) {
    await game.key('C', { duration: 0.6 });
    await 쉬기(300);
  }
  return { 레벨: (await 식물상태(game, 큰))?.레벨 ?? NaN };
}

export async function 만렙에서먹이기(game: GameDriver, 큰: 식물): Promise<{ 고기앞: number; 고기뒤: number }> {
  await 튜토리얼로걷기(game, 큰.x - 1.3, 큰.z, 6, 0.35);
  await 오른쪽보기(game);
  const 고기앞 = await 고기(game);
  await game.key('C', { duration: 0.6 });
  await 기다리기(async () => (await 고기(game)) !== 고기앞, 1_500);
  return { 고기앞, 고기뒤: await 고기(game) };
}

export async function 식물틀읽기(game: GameDriver, 종류: string, 레벨: number, 칸: string): Promise<number> {
  return 수(game, `/PooledObjectsRoot/${종류}_Level${레벨}`, `PlantStatus.TypeData.${칸}`);
}

export async function 식물값읽기(game: GameDriver, 종류: string, 레벨: number): Promise<number[]> {
  const 값: number[] = [];
  for (const 칸 of ['Damage', 'AttackRange', 'AttackTime', 'MaxHP', 'MaxMeatnum', 'ReturnMeatnum']) 값.push(await 식물틀읽기(game, 종류, 레벨, 칸));
  return 값;
}

export async function 틀읽기(game: GameDriver, 이름: string, 칸: string): Promise<number> {
  return 수(game, `/PooledObjectsRoot/${이름}`, `MonsterAI.TypeData.${칸}`);
}

export async function 틀보스인가(game: GameDriver, 이름: string): Promise<boolean> {
  return 참(game, `/PooledObjectsRoot/${이름}`, 'MonsterAI.TypeData.IsBoss');
}

const 이름뜻: [RegExp, string][] = [
  [/GhostBig/, '큰 유령'],
  [/Ghost/, '유령'],
  [/RangeDevil/, '원거리 악마'],
  [/RedDevil/, '빨간 악마'],
  [/Slime/, '슬라임'],
  [/Mimic/, '미믹'],
  [/Beholder/, '관찰자'],
];

export function 웨이브글정렬(글: string): string {
  return 글
    .split(' · ')
    .map((조각) => 조각.trim())
    .filter((조각) => 조각 !== '')
    .sort((a, b) => a.localeCompare(b, 'ko'))
    .join(' · ');
}

async function 출현기주소(game: GameDriver): Promise<string> {
  const 모두 = (await 더(game).findAll('//*[@name=MonsterSpawner]').catch(() => [])) as 찾음[];
  return 모두[0]?.path ?? '';
}

export async function 출현기값(game: GameDriver, 칸: string): Promise<number> {
  return 수(game, await 출현기주소(game), `MonsterSpawner.${칸}`);
}

export async function 웨이브표(game: GameDriver): Promise<string[]> {
  const 곳 = await 출현기주소(game);
  const 줄: string[] = [];
  for (let i = 0; i < 12; i++) {
    const 이름 = String(await game.get(곳, `MonsterSpawner.WaveDatas[${i}]`).catch(() => ''));
    if (이름 === '') break;
    if (await 참(game, 곳, `MonsterSpawner.WaveDatas[${i}].IsVoteWave`)) continue;
    const 합: Record<string, number> = {};
    for (let j = 0; j < 8; j++) {
      const 종류 = String(await game.get(곳, `MonsterSpawner.WaveDatas[${i}].MonsterSpawnData[${j}]`).catch(() => ''));
      if (종류 === '') break;
      const 수량 = await 수(game, 곳, `MonsterSpawner.WaveDatas[${i}].MonsterSpawnData[${j}].SpawnCount`);
      const 뜻 = 이름뜻.find(([무늬]) => 무늬.test(종류))?.[1] ?? 종류;
      합[뜻] = (합[뜻] ?? 0) + 수량;
    }
    줄.push(웨이브글정렬(Object.entries(합).map(([뜻, 수량]) => `${뜻} ${수량}`).join(' · ')));
  }
  return 줄;
}

export async function 쉬는시간표(game: GameDriver): Promise<number[]> {
  const 값: number[] = [];
  for (let i = 0; i < 4; i++) 값.push(await 출현기값(game, `BreakTimes[${i}]`));
  return 값;
}

export async function 시작고기읽기(game: GameDriver): Promise<number> {
  return 고기(game);
}

export async function 원거리악마길끝(game: GameDriver): Promise<{ 봤다: boolean; 길끝에섬: boolean }> {
  const 끝점들 = await 길끝점들(game);
  const 보관: { 주소: string | null; 자리: 점 | null; 멎은때: number } = { 주소: null, 자리: null, 멎은때: 0 };
  const 선것: { 값: boolean } = { 값: false };
  const 봤다 = await 기다리기(
    async () => {
      const 원거리 = (await 악마들(game)).filter((a) => /RangeDevil/.test(a.주소));
      const 고른 = 원거리.find((a) => a.주소 === 보관.주소) ?? 원거리[0];
      if (고른 === undefined) return false;
      if (고른.주소 !== 보관.주소) {
        보관.주소 = 고른.주소;
        보관.자리 = [고른.x, 고른.z];
        보관.멎은때 = Date.now();
        return false;
      }
      const 앞 = 보관.자리 ?? [고른.x, 고른.z];
      if (거리(앞, [고른.x, 고른.z]) > 0.05) {
        보관.자리 = [고른.x, 고른.z];
        보관.멎은때 = Date.now();
        return false;
      }
      if (Date.now() - 보관.멎은때 < 3_000) return false;
      선것.값 = 끝점들.some((끝) => 거리(끝, [고른.x, 고른.z]) <= 3);
      return true;
    },
    90_000,
    500,
  );
  return { 봤다, 길끝에섬: 선것.값 };
}

async function 길끝점들(game: GameDriver): Promise<점[]> {
  const 모두 = (await 더(game).findAll('//*[contains(@name,"WayPoint")]').catch(() => [])) as 찾음[];
  const 길들 = new Map<string, { 번호: number; 주소: string }>();
  for (const o of 모두) {
    const 이름 = o.path.split('/').pop() ?? '';
    const 맞음 = /^WayPoint(\d+)_(\w+?)(\d+)?$/.exec(이름);
    if (맞음 === null) continue;
    const 길 = 맞음[1] ?? '';
    const 번호 = Number((이름.match(/(\d+)$/) ?? ['0'])[0]);
    const 앞 = 길들.get(길);
    if (앞 === undefined || 번호 > 앞.번호) 길들.set(길, { 번호, 주소: o.path });
  }
  const 끝들: 점[] = [];
  for (const { 주소 } of 길들.values()) {
    const 자리 = await 위치(game, 주소).catch(() => null);
    if (자리 !== null) 끝들.push(자리);
  }
  return 끝들;
}

export async function 원거리악마곁체력(game: GameDriver, 기준: 식물, 곁초한도: number, 관찰한도초: number): Promise<{ 곁초: number; 초당줄음: number }> {
  let 곁초 = 0;
  let 줄음 = 0;
  const 끝 = Date.now() + 관찰한도초 * 1_000;
  let 앞체력 = (await 식물상태(game, 기준))?.체력 ?? NaN;
  let 앞때 = Date.now();
  while (Date.now() < 끝 && 곁초 < 곁초한도) {
    await 쉬기(1_000);
    const 곁 = (await 악마들(game)).some((a) => /RangeDevil/.test(a.주소) && 거리([a.x, a.z], [기준.x, 기준.z]) < 8);
    const 체력 = (await 식물상태(game, 기준))?.체력 ?? NaN;
    const 지난 = (Date.now() - 앞때) / 1_000;
    if (곁 && !Number.isNaN(체력) && !Number.isNaN(앞체력)) {
      곁초 += 지난;
      줄음 += 앞체력 - 체력;
    }
    앞체력 = 체력;
    앞때 = Date.now();
  }
  return { 곁초, 초당줄음: 곁초 > 0 ? 줄음 / 곁초 : NaN };
}

async function 악마체력(game: GameDriver, 주소: string): Promise<number> {
  return 수(game, 주소, 'MonsterNetworkHP.HP.Value');
}

export async function 별꽃피해재기(game: GameDriver, 식물: 식물, 초: number): Promise<{ 피해: number; 가장먼거리: number }> {
  await 걸어가기(game, 30, 36, 6, 0.8);
  const 앞 = new Map<string, number>();
  const 피해들 = new Map<number, number>();
  let 가장먼거리 = 0;
  const 끝 = Date.now() + 초 * 1_000;
  while (Date.now() < 끝) {
    for (const 악마 of (await 악마들(game)).slice(0, 14)) {
      const 체력 = await 악마체력(game, 악마.주소);
      const 전 = 앞.get(악마.주소);
      if (전 !== undefined && 전 > 0 && 체력 < 전) {
        const 크기 = Math.round((전 - 체력) * 10) / 10;
        피해들.set(크기, (피해들.get(크기) ?? 0) + 1);
        가장먼거리 = Math.max(가장먼거리, 거리([식물.x, 식물.z], [악마.x, 악마.z]));
      }
      앞.set(악마.주소, 체력);
    }
    if ([...피해들.values()].some((횟수) => 횟수 >= 2)) break;
    await 쉬기(150);
  }
  const 많은 = [...피해들.entries()].sort((a, b) => b[1] - a[1])[0];
  return { 피해: 많은?.[0] ?? NaN, 가장먼거리 };
}

export const 별똥별봄 = (game: GameDriver) => {
  const 앞 = new Map<string, number>();
  return async (식물: 식물): Promise<boolean> => {
    for (const 악마 of (await 악마들(game)).slice(0, 14)) {
      const 체력 = await 악마체력(game, 악마.주소);
      const 전 = 앞.get(악마.주소);
      앞.set(악마.주소, 체력);
      if (전 !== undefined && 체력 < 전 && 거리([식물.x, 식물.z], [악마.x, 악마.z]) > 11) return true;
    }
    return false;
  };
};

export const 세계수가까운악마맞음 = (game: GameDriver) => {
  const 앞 = new Map<string, number>();
  return async (): Promise<boolean> => {
    const 세계수 = await 위치(game, '/Lumikantle').catch(() => null);
    const 목록 = (await 악마들(game)).slice(0, 14);
    if (세계수 === null || 목록.length < 2) return false;
    const 가까운 = [...목록].sort((a, b) => 거리(세계수, [a.x, a.z]) - 거리(세계수, [b.x, b.z]))[0];
    for (const 악마 of 목록) {
      const 체력 = await 악마체력(game, 악마.주소);
      const 전 = 앞.get(악마.주소);
      앞.set(악마.주소, 체력);
      if (전 !== undefined && 체력 < 전 && 가까운 !== undefined && 악마.주소 === 가까운.주소) return true;
    }
    return false;
  };
};

export const 독숨결봄 = (game: GameDriver) => async (): Promise<boolean> => {
  const 숨결 = (await 켜진것(game, "//*[contains(@name,'PoisonBreath')]")).length > 0;
  if (!숨결) return false;
  for (const 악마 of (await 악마들(game)).slice(0, 14)) if ((await 수(game, 악마.주소, 'MonsterAI.CurPoisonTime')) > 0) return true;
  return false;
};

export const 독뒤체력줆 = (game: GameDriver) => {
  const 앞 = new Map<string, number>();
  return async (): Promise<boolean> => {
    for (const 악마 of (await 악마들(game)).slice(0, 14)) {
      const 독 = (await 수(game, 악마.주소, 'MonsterAI.CurPoisonTime')) > 0;
      const 체력 = await 악마체력(game, 악마.주소);
      const 전 = 앞.get(악마.주소);
      if (독 && 전 === undefined) 앞.set(악마.주소, 체력);
      else if (독 && 전 !== undefined && 체력 < 전) return true;
    }
    return false;
  };
};

export const 씨앗봄 = (game: GameDriver) => async (): Promise<boolean> => (await 켜진것(game, "//*[contains(@name,'BlasterProjectile(Clone)')]")).length > 0;

export const 씨앗대상바뀜 = (game: GameDriver) => {
  const 앞 = new Map<string, { 대상: string; 자리: 점 }>();
  return async (식물: 식물): Promise<boolean> => {
    const 모두 = await 켜진것(game, "//*[contains(@name,'BlasterProjectile(Clone)')]");
    for (const o of 모두) {
      const 대상 = String(await game.get(o.path, 'BlasterProjectile.m_TargetNetworkObjectId').catch(() => ''));
      const 자리 = await 위치(game, o.path).catch(() => null);
      if (자리 === null || 대상 === '') continue;
      const 전 = 앞.get(o.path);
      앞.set(o.path, { 대상, 자리 });
      if (전 !== undefined && 전.대상 !== 대상 && 대상 !== '0' && 거리(전.자리, 자리) < 1.5 && 거리([식물.x, 식물.z], 자리) > 1.2) return true;
    }
    return false;
  };
};

export const 폭탄씨앗봄 = (game: GameDriver) => async (): Promise<boolean> => (await 켜진것(game, "//*[contains(@name,'RedflowerProjectile(Clone)')]")).length > 0;

export const 불꽃같이맞음 = (game: GameDriver) => {
  const 앞 = new Map<string, number>();
  return async (식물: 식물): Promise<boolean> => {
    const 맞음: 점[] = [];
    for (const 악마 of (await 악마들(game)).filter((a) => 거리([a.x, a.z], [식물.x, 식물.z]) < 9).slice(0, 14)) {
      const 체력 = await 악마체력(game, 악마.주소);
      const 전 = 앞.get(악마.주소);
      앞.set(악마.주소, 체력);
      if (전 !== undefined && 체력 < 전 - 0.5) 맞음.push([악마.x, 악마.z]);
    }
    return 맞음.length >= 2;
  };
};

export const 불꽃둘레안 = (game: GameDriver, 반경: number) => {
  const 앞 = new Map<string, number>();
  return async (식물: 식물): Promise<boolean> => {
    const 맞음: 점[] = [];
    for (const 악마 of (await 악마들(game)).filter((a) => 거리([a.x, a.z], [식물.x, 식물.z]) < 9).slice(0, 14)) {
      const 체력 = await 악마체력(game, 악마.주소);
      const 전 = 앞.get(악마.주소);
      앞.set(악마.주소, 체력);
      if (전 !== undefined && 체력 < 전 - 0.5) 맞음.push([악마.x, 악마.z]);
    }
    if (맞음.length < 2) return false;
    const 가운데: 점 = [맞음.reduce((합, p) => 합 + p[0], 0) / 맞음.length, 맞음.reduce((합, p) => 합 + p[1], 0) / 맞음.length];
    return 맞음.every((p) => 거리(가운데, p) <= 반경);
  };
};

export const 여럿얼림 = (game: GameDriver) => async (): Promise<boolean> => {
  let 얼림 = 0;
  for (const 악마 of (await 악마들(game)).slice(0, 20)) if ((await 수(game, 악마.주소, 'MonsterAI.SlowLevel')) > 0) 얼림++;
  return 얼림 >= 2;
};

async function 눈버섯느림읽기(game: GameDriver): Promise<number> {
  const 배율들: number[] = [];
  for (const 악마 of (await 악마들(game)).slice(0, 20)) {
    if ((await 수(game, 악마.주소, 'MonsterAI.SlowLevel')) !== 1) continue;
    const 빠르기 = await 수(game, 악마.주소, 'NavMeshAgent.speed');
    const 최대 = await 수(game, 악마.주소, 'MonsterAI.TypeData.MaxSpeed');
    if (빠르기 > 0 && 최대 > 0) 배율들.push(빠르기 / 최대);
  }
  배율들.sort((x, y) => x - y);
  return 배율들[Math.floor(배율들.length / 2)] ?? NaN;
}

export async function 눈버섯느림배율재기(game: GameDriver, 기준: 식물, 초: number): Promise<number> {
  await 걸어가기(game, 30, 36, 6, 0.8);
  const 값 = { 배율: NaN };
  await 기다리기(
    async () => {
      값.배율 = await 눈버섯느림읽기(game);
      return !Number.isNaN(값.배율);
    },
    초 * 1_000,
    300,
  );
  const 남은 = await 식물다시(game, 기준);
  if (남은 !== null) await 회수하기(game, 남은);
  return Math.round(값.배율 * 100) / 100;
}

export async function 지켜보고회수(game: GameDriver, 기준: 식물, 초: number, 봄: (식물: 식물) => Promise<boolean>): Promise<boolean> {
  await 걸어가기(game, 30, 36, 6, 0.8);
  const 봤다 = await 기다리기(async () => 봄(기준), 초 * 1_000, 200);
  const 남은 = await 식물다시(game, 기준);
  if (남은 !== null) await 회수하기(game, 남은);
  return 봤다;
}
