import type { GameDriver } from '@platform/kit';

import { 로딩가림이걷힐때까지, 쉬기, 장면이름 } from './move.helper.js';
import { 맵골라들어가기 } from './stage.helper.js';

const 자리 = '/CharSelectLocal UI Canvas/Hud/Seats/CharSelectSeatPanel';
const 칸그림 = new Set(['Select_Bg', 'Select_Arrow', 'EmptyIcon']);
const 칸이름: Record<string, string> = { '불 꽃': 'Fire', '쌍둥이 꽃': 'Twin', '눈 버섯': 'Slow', 독뿡이: 'Poison', 아기별꽃: 'Sniper' };
const 식물자리: Record<string, [number, number]> = { '불 꽃': [0, 0], '쌍둥이 꽃': [0, 1], '눈 버섯': [0, 2], 독뿡이: [1, 0], 아기별꽃: [1, 1] };
const 맵글 = "//*[@name='MapTitleText']";

async function 눌러(game: GameDriver, 키: string) {
  await game.key(키, { duration: 0.15 });
  await 쉬기(400);
}

async function 숫자칸(game: GameDriver, 컴포넌트: string, 칸: string): Promise<number> {
  const 값 = Number(await game.get(자리, `${컴포넌트}.${칸}`));
  if (Number.isNaN(값)) throw new Error(`캐릭터 선택 ${컴포넌트}.${칸} 를 숫자로 못 읽었다`);
  return 값;
}

export async function 캐릭터선택화면까지(game: GameDriver): Promise<void> {
  if ((await 장면이름(game)) === 'CharSelectLocal') return 로딩가림이걷힐때까지(game);
  if ((await 장면이름(game)) !== 'MainMenu') throw new Error(`캐릭터 선택으로 갈 수 없는 장면이다: ${await 장면이름(game)}`);
  await game.click('QuickStartBtn');
  await game.waitFor('Count1Btn', { timeoutMs: 10_000 });
  await game.click('Count1Btn');
  for (let i = 0; i < 60 && (await 장면이름(game)) !== 'CharSelectLocal'; i++) await 쉬기(500);
  await game.waitFor(자리, { timeoutMs: 30_000 });
  await 로딩가림이걷힐때까지(game);
}

export async function 캐릭터선택화면이될때까지(game: GameDriver, 한도초 = 30): Promise<boolean> {
  const 끝 = Date.now() + 한도초 * 1000;
  while ((await 장면이름(game)) !== 'CharSelectLocal') {
    if (Date.now() >= 끝) return false;
    await 쉬기(500);
  }
  while ((await game.findAll(자리)).length === 0) {
    if (Date.now() >= 끝) return false;
    await 쉬기(500);
  }
  return true;
}

export async function 캐릭터번호(game: GameDriver): Promise<number> {
  return 숫자칸(game, 'CharSelectUI', 'avatarIdx');
}

export async function 캐릭터정함(game: GameDriver): Promise<boolean> {
  return (await game.find(`${자리}/Plants`)) !== null;
}

export async function 캐릭터고르기(game: GameDriver, 번호: number): Promise<number> {
  if ((await 캐릭터정함(game)) && (await 캐릭터번호(game)) !== 번호) {
    if (await 식물고르기창열림(game)) await 눌러(game, 'Escape');
    await 눌러(game, 'Escape');
  }
  for (let i = 0; i < 6 && (await 캐릭터번호(game)) !== 번호; i++) await 눌러(game, 'E');
  const 지금 = await 캐릭터번호(game);
  if (지금 !== 번호) throw new Error(`캐릭터 ${번호} 번을 못 골랐다 (지금 ${지금})`);
  for (let i = 0; i < 4 && !(await 캐릭터정함(game)); i++) {
    await 눌러(game, 'Return');
    const 떴다 = await game.waitFor(`${자리}/Plants`, { timeoutMs: 4_000 }).then(() => true, () => false);
    if (떴다) break;
  }
  await game.waitFor(`${자리}/Plants`, { timeoutMs: 10_000 });
  return 지금;
}

export async function 식물칸고르기(game: GameDriver): Promise<void> {
  await 첫식물칸으로(game);
}

export async function 식물고르기창열림(game: GameDriver): Promise<boolean> {
  return (await game.find(`${자리}/PlantPickWindow/PlantInfo`)) !== null;
}

export async function 칸식물(game: GameDriver, 칸: number): Promise<string | null> {
  const 자식 = await game.findAll(`${자리}/Plants/${칸}/*`);
  const 이름 = 자식.map((c) => c.path.split('/').pop() ?? '').find((n) => !칸그림.has(n));
  return 이름 ?? null;
}

export async function 고르기창식물(game: GameDriver): Promise<string> {
  return game.text(`${자리}/PlantPickWindow/PlantInfo/*/Text`);
}

async function 고른식물칸(game: GameDriver): Promise<number | null> {
  for (const 칸 of [1, 2, 3]) if ((await game.find(`${자리}/Plants/${칸}/Select_Arrow`)) !== null) return 칸;
  return null;
}

async function 첫식물칸으로(game: GameDriver): Promise<void> {
  if ((await 고른식물칸(game)) === null) await 눌러(game, 'UpArrow');
  for (let i = 0; i < 3; i++) await 눌러(game, 'LeftArrow');
}

async function 식물칸으로돌아가기(game: GameDriver, 칸: number): Promise<void> {
  for (let i = 0; i < 4 && (await 캐릭터정함(game)); i++) {
    await 눌러(game, 'Escape');
    await game.waitFor(`${자리}/Plants`, { gone: true, timeoutMs: 4_000 }).then(() => true, () => false);
  }
  if (await 캐릭터정함(game)) throw new Error(`${칸} 번 칸 대신 준비가 눌려 맵 선택 창이 열렸고, Esc 로 캐릭터 고르기까지 못 돌아갔다`);
  for (let i = 0; i < 4 && !(await 캐릭터정함(game)); i++) {
    await 눌러(game, 'Return');
    await game.waitFor(`${자리}/Plants`, { timeoutMs: 4_000 }).then(() => true, () => false);
  }
  if (!(await 캐릭터정함(game))) throw new Error(`${칸} 번 칸으로 돌아가려고 캐릭터를 다시 정했는데 식물 칸이 안 켜졌다`);
  await 눌러(game, 'UpArrow');
  for (let i = 0; i < 3; i++) await 눌러(game, 'LeftArrow');
  for (let i = 1; i < 칸; i++) await 눌러(game, 'RightArrow');
}

const 창 = `${자리}/PlantPickWindow`;

function 창칸(경로: string): [number, number] | null {
  const m = /\/Line(\d+)\/(\d+)\//.exec(경로);
  return m === null ? null : [Number(m[1]), Number(m[2])];
}

async function 창커서(game: GameDriver): Promise<[number, number] | null> {
  const 화살표 = await game.findAll(`${창}/*/*/Select_Arrow`);
  return 화살표[0] === undefined ? null : 창칸(화살표[0].path);
}

async function 바뀔때까지(읽기: () => Promise<string>, 앞: string, 한도ms = 2_000): Promise<string> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = await 읽기();
  while (지금 === 앞 && Date.now() < 끝) {
    await 쉬기(100);
    지금 = await 읽기();
  }
  return 지금;
}

async function 준비에있나(game: GameDriver): Promise<boolean> {
  return (await game.find(`${자리}/ReadyFocus/FocusMark`)) !== null;
}

async function 칸으로(game: GameDriver, 칸: number): Promise<void> {
  const 읽기 = async () => `${String(await 준비에있나(game))}|${String(await 고른식물칸(game))}`;
  for (let i = 0; i < 6; i++) {
    const 앞 = await 읽기();
    if (await 준비에있나(game)) {
      await game.key('UpArrow', { duration: 0.15 });
      await 바뀔때까지(읽기, 앞);
      continue;
    }
    const 지금 = await 고른식물칸(game);
    if (지금 === 칸) return;
    if (await 식물고르기창열림(game)) {
      await game.key('Escape', { duration: 0.15 });
      await game.waitFor(`${창}/PlantInfo`, { gone: true, timeoutMs: 3_000 });
      continue;
    }
    await game.key(지금 === null ? 'UpArrow' : 지금 < 칸 ? 'RightArrow' : 'LeftArrow', { duration: 0.15 });
    await 바뀔때까지(읽기, 앞);
  }
  throw new Error(`식물 ${칸} 번 칸으로 못 갔다 (화살표 ${String(await 고른식물칸(game))} 번 칸)`);
}

async function 창커서옮기기(game: GameDriver, 목표: [number, number], 이름: string): Promise<void> {
  const 읽기 = async () => String(await 창커서(game));
  for (let i = 0; i < 8; i++) {
    const 지금 = await 창커서(game);
    if (지금 === null) throw new Error(`식물 고르기 창의 커서(Select_Arrow)를 못 찾았다`);
    if (지금[0] === 목표[0] && 지금[1] === 목표[1]) return;
    const 키 = 지금[0] < 목표[0] ? 'DownArrow' : 지금[0] > 목표[0] ? 'UpArrow' : 지금[1] < 목표[1] ? 'RightArrow' : 'LeftArrow';
    await game.key(키, { duration: 0.15 });
    await 바뀔때까지(읽기, String(지금));
  }
  throw new Error(`식물 고르기 창에서 ${이름}(Line${목표[0]}/${목표[1]}) 로 못 갔다 (커서 ${String(await 창커서(game))})`);
}

export async function 창식물로옮기기(game: GameDriver, 식물: string): Promise<void> {
  const 이름 = 칸이름[식물];
  if (이름 === undefined) throw new Error(`모르는 식물: ${식물}`);
  const 식물칸 = (await game.findAll(`${창}/*/*/${이름}`))[0];
  const 목표 = 식물칸 === undefined ? null : 창칸(식물칸.path);
  if (목표 === null) throw new Error(`식물 고르기 창에 ${식물}(${이름}) 칸이 없다`);
  await 창커서옮기기(game, 목표, 식물);
}

async function 칸에넣기(game: GameDriver, 칸: number, 식물: string): Promise<void> {
  const 이름 = 칸이름[식물];
  await 칸으로(game, 칸);
  if (!(await 식물고르기창열림(game))) {
    await game.key('Return', { duration: 0.15 });
    const 열림 = await game.waitFor(`${창}/PlantInfo`, { timeoutMs: 3_000 }).then(() => true, () => false);
    if (!열림 && (await game.find(맵글)) !== null) await 식물칸으로돌아가기(game, 칸);
    if (!(await 식물고르기창열림(game))) throw new Error(`${칸} 번 칸의 식물 고르기 창이 안 열렸다`);
  }
  await 창식물로옮기기(game, 식물);
  await game.key('Return', { duration: 0.15 });
  const 들어감 = await game.waitFor(`${자리}/Plants/${칸}/${이름}`, { timeoutMs: 3_000 }).then(() => true, () => false);
  if (!들어감) throw new Error(`${칸} 번 칸에 ${식물} 를 넣으려고 Enter 를 눌렀는데 칸이 ${String(await 칸식물(game, 칸))} 이다`);
}

export async function 식물셋고르기(game: GameDriver, 이름들: string[]): Promise<(string | null)[]> {
  for (const 식물 of 이름들) if (칸이름[식물] === undefined) throw new Error(`모르는 식물: ${식물}`);
  const 지금들 = async () => Promise.all(이름들.map((_, i) => 칸식물(game, i + 1)));
  for (let 번 = 0; 번 < 6; 번++) {
    const 지금 = await 지금들();
    const 틀린칸 = 이름들.map((_, i) => i).filter((i) => 지금[i] !== 칸이름[이름들[i]]);
    if (틀린칸.length === 0) return 지금;
    const 넣을칸 = 틀린칸.find((i) => !지금.includes(칸이름[이름들[i]]));
    if (넣을칸 !== undefined) await 칸에넣기(game, 넣을칸 + 1, 이름들[넣을칸]);
    else {
      const 빈식물 = Object.keys(칸이름).find((식물) => !지금.includes(칸이름[식물]) && !이름들.includes(식물));
      if (빈식물 === undefined) throw new Error(`비켜 넣을 식물이 없다 (지금 ${지금.join(' · ')})`);
      await 칸에넣기(game, 틀린칸[0] + 1, 빈식물);
    }
  }
  throw new Error(`식물 셋을 ${이름들.join(' · ')} 로 못 맞췄다 (지금 ${(await 지금들()).join(' · ')})`);
}

export async function 맵선택창열기(game: GameDriver): Promise<string> {
  for (let i = 0; i < 4 && (await game.find(맵글)) === null; i++) {
    await 눌러(game, 'DownArrow');
    await 눌러(game, 'Return');
    await 쉬기(800);
  }
  await game.waitFor(맵글, { timeoutMs: 10_000 });
  return game.text(맵글);
}

export const 캐릭터 = { 루미: 0, 캣피: 1, 보보: 2 } as const;

export async function 판들어가기(game: GameDriver, 고를: { 캐릭터: number; 식물: string[]; 맵: string }): Promise<string> {
  if ((await 장면이름(game)) !== 'MainMenu') {
    await game.restart();
    await game.waitFor('QuickStartBtn', { timeoutMs: 90_000 });
  }
  await 캐릭터선택화면까지(game);
  await 캐릭터고르기(game, 고를.캐릭터);
  await 식물셋고르기(game, 고를.식물);
  const 들어감 = await 맵골라들어가기(game, 고를.맵);
  if (!들어감.들어감) throw new Error(`${고를.맵} 에 못 들어갔다 — ${JSON.stringify(들어감)}`);
  await 로딩가림이걷힐때까지(game);
  return String(들어감.장면);
}

type 좌석번호 = 0 | 1;
const 좌석키 = {
  0: { 확인: 'Return', 오른: 'RightArrow', 왼: 'LeftArrow', 위: 'UpArrow', 아래: 'DownArrow' },
  1: { 확인: 'Pad.A', 오른: 'Pad.Right', 왼: 'Pad.Left', 위: 'Pad.Up', 아래: 'Pad.Down' },
} as const;
const 둘이식물 = ['불 꽃', '쌍둥이 꽃', '눈 버섯'];

async function 될때까지눌러(game: GameDriver, 키: string, 됐나: () => Promise<boolean>, 할일: string, 횟수 = 4): Promise<void> {
  for (let i = 0; i < 횟수; i++) {
    if (await 됐나()) return;
    await game.key(키, { duration: 키.startsWith('Pad.') ? 0.3 : 0.15 });
    const 끝 = Date.now() + 3_000;
    while (Date.now() < 끝) {
      if (await 됐나()) return;
      await 쉬기(200);
    }
  }
  if (!(await 됐나())) throw new Error(`${할일} — ${키} 를 ${횟수}번 눌러도 화면이 안 바뀌었다`);
}

async function 좌석화살표칸(game: GameDriver, 좌석: string): Promise<number | null> {
  for (const 칸 of [1, 2, 3]) if ((await game.find(`${좌석}/Plants/${칸}/Select_Arrow`)) !== null) return 칸;
  return null;
}

async function 좌석준비(game: GameDriver, 번호: 좌석번호): Promise<void> {
  const 좌석 = `${자리}[${번호}]`;
  const 키 = 좌석키[번호];
  const 이름 = `${번호 + 1}P`;
  const 칸에있나 = async (칸: number) => (await game.find(`${좌석}/Plants/${칸}/${칸이름[둘이식물[칸 - 1]]}`)) !== null;
  const 준비자리 = async () => (await game.find(`${좌석}/ReadyFocus/FocusMark`)) !== null || (await game.find(`${좌석}/ReadyFocus/DoneContent`)) !== null;
  await 될때까지눌러(game, 키.확인, async () => (await game.find(`${좌석}/Plants`)) !== null, `${이름} 캐릭터 정하기`);
  let 다찼다 = true;
  for (let 칸 = 1; 칸 <= 둘이식물.length; 칸++) if (!(await 칸에있나(칸))) 다찼다 = false;
  if (!다찼다) {
    await 될때까지눌러(game, 키.위, async () => (await 좌석화살표칸(game, 좌석)) !== null, `${이름} 식물 칸으로 가기`, 3);
    for (let 칸 = 1; 칸 <= 둘이식물.length; 칸++) {
      const 식물 = 둘이식물[칸 - 1];
      if ((await 좌석화살표칸(game, 좌석)) === null) await 될때까지눌러(game, 키.위, async () => (await 좌석화살표칸(game, 좌석)) !== null, `${이름} 식물 칸으로 돌아가기`, 3);
      const 지금칸 = (await 좌석화살표칸(game, 좌석)) ?? 1;
      await 될때까지눌러(game, 지금칸 < 칸 ? 키.오른 : 키.왼, async () => (await 좌석화살표칸(game, 좌석)) === 칸, `${이름} ${칸} 번 칸으로 가기`, 3);
      if (await 칸에있나(칸)) continue;
      const 창 = `${좌석}/PlantPickWindow/PlantInfo`;
      await 될때까지눌러(game, 키.확인, async () => (await game.find(창)) !== null, `${이름} ${칸} 번 칸 식물 고르기 창 열기`);
      const 창식물 = async () => game.text(`${창}/*/Text`);
      const 시작 = 식물자리[await 창식물()];
      if (시작 === undefined) throw new Error(`${이름} 식물 고르기 창의 첫 식물을 모른다: ${await 창식물()}`);
      await 될때까지눌러(game, 시작[1] < 식물자리[식물][1] ? 키.오른 : 키.왼, async () => (await 창식물()) === 식물, `${이름} 창에서 ${식물} 로 가기`, 4);
      await 될때까지눌러(game, 키.확인, async () => 칸에있나(칸), `${이름} ${칸} 번 칸에 ${식물} 넣기`);
    }
  }
  await 될때까지눌러(game, 키.아래, 준비자리, `${이름} 준비 버튼으로 가기`, 3);
}

export async function 둘이판들어가기(game: GameDriver, 맵: string): Promise<string> {
  await 좌석준비(game, 1);
  await 될때까지눌러(game, 좌석키[1].확인, async () => (await game.find(`${자리}[1]/ReadyFocus/DoneContent`)) !== null, '2P 준비');
  await 좌석준비(game, 0);
  await 될때까지눌러(game, 좌석키[0].확인, async () => (await game.find(맵글)) !== null, '1P 준비 뒤 맵 선택 창 열기');
  const 들어감 = await 맵골라들어가기(game, 맵);
  if (!들어감.들어감) throw new Error(`2인으로 ${맵} 에 못 들어갔다 — ${JSON.stringify(들어감)}`);
  await 로딩가림이걷힐때까지(game);
  return 장면이름(game);
}
