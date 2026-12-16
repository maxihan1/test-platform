// fun QA 4인 실제 플레이 로비 — 가상 패드 4개로 참가 · 캐릭터 · 식물 · 준비 · 맵 선택까지 하고 맵에 들어간다(FQS-F4-03)
import type { Game } from 'control-cli';

import { 로딩가림이걷힐때까지, 쉬기, 장면이름 } from '../../tests/cat/helpers/move.helper.js';
import { 같은맵 } from '../../tests/cat/helpers/stage.helper.js';

const 자리 = '/CharSelectLocal UI Canvas/Hud/Seats/CharSelectSeatPanel';
const 칸이름: Record<string, string> = { '불 꽃': 'Fire', '쌍둥이 꽃': 'Twin', '눈 버섯': 'Slow', 독뿡이: 'Poison', 아기별꽃: 'Sniper' };
const 식물자리: Record<string, number> = { '불 꽃': 0, '쌍둥이 꽃': 1, '눈 버섯': 2, 독뿡이: 3, 아기별꽃: 4 };
const 맵글 = "//*[@name='MapTitleText']";
export const 패드들 = [1, 2, 3, 4] as const;

const 있나 = async (game: Game, 주소: string) => (await game.find(주소).catch(() => null)) !== null;

async function 될때까지(game: Game, 키: string, 패드: number, 됐나: () => Promise<boolean>, 할일: string, 횟수 = 4): Promise<void> {
  for (let i = 0; i < 횟수; i++) {
    if (await 됐나()) return;
    await game.key(키, { pad: 패드, duration: 0.3 });
    const 끝 = Date.now() + 2_500;
    while (Date.now() < 끝) {
      if (await 됐나()) return;
      await 쉬기(200);
    }
  }
  if (!(await 됐나())) throw new Error(`${할일}: ${패드}번 패드 ${키} 를 ${횟수}번 눌러도 화면이 안 바뀌었다`);
}

export async function 넷이참가(game: Game): Promise<void> {
  for (const n of 패드들) await game.pad('xbox', { pad: n });
  if ((await 장면이름(game as never)) !== 'MainMenu') throw new Error(`4인 참가는 메인 메뉴에서 시작한다 (지금 ${await 장면이름(game as never)})`);
  await game.click('QuickStartBtn');
  await game.waitFor('Count4Btn', { timeoutMs: 5_000 });
  await game.click('Count4Btn');
  await 쉬기(1000);
  // 참가 창 안내: "사용할 컨트롤러에서 동시에 눌러 참가" (LB + RB)
  for (const n of 패드들) {
    await game.key('Pad.LB+Pad.RB', { pad: n, duration: 0.3 });
    await 쉬기(1000);
  }
  for (let i = 0; i < 4 && (await 장면이름(game as never)) !== 'CharSelectLocal'; i++) {
    await game.key('Pad.A', { pad: 1, duration: 0.3 });
    for (let w = 0; w < 20 && (await 장면이름(game as never)) !== 'CharSelectLocal'; w++) await 쉬기(500);
  }
  if ((await 장면이름(game as never)) !== 'CharSelectLocal') throw new Error('4인 참가 뒤 1P 출발을 눌렀는데 캐릭터 선택 화면이 안 열렸다');
  await 로딩가림이걷힐때까지(game as never).catch(() => undefined);
}

async function 화살표칸(game: Game, 좌석: string): Promise<number | null> {
  for (const 칸 of [1, 2, 3]) if (await 있나(game, `${좌석}/Plants/${칸}/Select_Arrow`)) return 칸;
  return null;
}

// 좌석 k 를 k+1 번 패드로 — 캐릭터를 번호까지 넘기고 정한 뒤 식물 3칸을 채우고 준비 버튼에 둔다
async function 좌석준비(game: Game, k: number, 캐릭터번호: number, 식물: string[]): Promise<void> {
  const 좌석 = `${자리}[${k}]`;
  const 패드 = k + 1;
  const 이름 = `${패드}P`;
  const 캐릭터 = async () => Number(await game.get(좌석, 'CharSelectUI.avatarIdx'));
  for (let i = 0; i < 4 && (await 캐릭터()) !== 캐릭터번호; i++) {
    await game.key('Pad.RB', { pad: 패드, duration: 0.2 });
    await 쉬기(600);
  }
  if ((await 캐릭터()) !== 캐릭터번호) throw new Error(`${이름} 캐릭터를 ${캐릭터번호} 번으로 못 넘겼다 (지금 ${await 캐릭터()})`);
  await 될때까지(game, 'Pad.A', 패드, () => 있나(game, `${좌석}/Plants`), `${이름} 캐릭터 정하기`);
  const 칸에있나 = (칸: number) => 있나(game, `${좌석}/Plants/${칸}/${칸이름[식물[칸 - 1]!]}`);
  for (let 칸 = 1; 칸 <= 식물.length; 칸++) {
    if (await 칸에있나(칸)) continue;
    if ((await 화살표칸(game, 좌석)) === null) await 될때까지(game, 'Pad.Up', 패드, async () => (await 화살표칸(game, 좌석)) !== null, `${이름} 식물 칸으로 가기`, 3);
    const 지금칸 = (await 화살표칸(game, 좌석)) ?? 1;
    if (지금칸 !== 칸) await 될때까지(game, 지금칸 < 칸 ? 'Pad.Right' : 'Pad.Left', 패드, async () => (await 화살표칸(game, 좌석)) === 칸, `${이름} ${칸} 번 칸으로 가기`, 3);
    const 창 = `${좌석}/PlantPickWindow/PlantInfo`;
    await 될때까지(game, 'Pad.A', 패드, () => 있나(game, 창), `${이름} ${칸} 번 칸 식물 고르기 창 열기`);
    const 창식물 = async () => game.text(`${창}/*/Text`);
    const 목표 = 식물[칸 - 1]!;
    const 시작 = 식물자리[await 창식물()];
    if (시작 === undefined) throw new Error(`${이름} 식물 고르기 창의 첫 식물을 모른다: ${await 창식물()}`);
    if (시작 !== 식물자리[목표]) await 될때까지(game, 시작 < 식물자리[목표]! ? 'Pad.Right' : 'Pad.Left', 패드, async () => (await 창식물()) === 목표, `${이름} 창에서 ${목표} 로 가기`, 5);
    await 될때까지(game, 'Pad.A', 패드, () => 칸에있나(칸), `${이름} ${칸} 번 칸에 ${목표} 넣기`);
  }
  const 준비자리 = async () => (await 있나(game, `${좌석}/ReadyFocus/FocusMark`)) || (await 있나(game, `${좌석}/ReadyFocus/DoneContent`));
  await 될때까지(game, 'Pad.Down', 패드, 준비자리, `${이름} 준비 버튼으로 가기`, 3);
}

// 맵 선택 창 — 1P 패드 RB 로 넘기고 A 로 들어간다. 패드가 안 먹으면 키보드 E · Return 으로
async function 맵골라넷이들어가기(game: Game, 맵: string): Promise<string> {
  await game.waitFor(맵글, { timeoutMs: 10_000 });
  for (let i = 0; i < 20; i++) {
    const 글 = await game.text(맵글).catch(() => '');
    if (같은맵(글, 맵)) break;
    await game.key('Pad.RB', { pad: 1, duration: 0.2 });
    await 쉬기(600);
    if ((await game.text(맵글).catch(() => '')) === 글) {
      await game.key('E');
      await 쉬기(600);
    }
  }
  const 고름 = await game.text(맵글).catch(() => '');
  if (!같은맵(고름, 맵)) throw new Error(`맵 선택 창에서 ${맵} 까지 못 넘겼다 (지금 ${고름})`);
  for (let i = 0; i < 3 && (await 장면이름(game as never)) === 'CharSelectLocal'; i++) {
    await game.key(i === 2 ? 'Return' : 'Pad.A', { pad: 1, duration: 0.3 });
    for (let w = 0; w < 30 && (await 장면이름(game as never)) === 'CharSelectLocal'; w++) await 쉬기(500);
  }
  if ((await 장면이름(game as never)) === 'CharSelectLocal') throw new Error(`${맵} 을 고르고 A 를 눌렀는데 맵에 안 들어갔다`);
  await 로딩가림이걷힐때까지(game as never);
  return 장면이름(game as never);
}

export async function 넷이판들어가기(game: Game, 고를: { 캐릭터: number; 식물: string[]; 맵: string }): Promise<string> {
  await 넷이참가(game);
  for (let k = 0; k < 4; k++) await 좌석준비(game, k, 고를.캐릭터, 고를.식물);
  // 1P 부터 준비 — 마지막 사람이 준비하면 맵 선택 창이 열린다
  for (let k = 0; k < 4; k++) {
    const 좌석 = `${자리}[${k}]`;
    await 될때까지(game, 'Pad.A', k + 1, async () => (await 있나(game, `${좌석}/ReadyFocus/DoneContent`)) || (await 있나(game, 맵글)), `${k + 1}P 준비`);
  }
  return 맵골라넷이들어가기(game, 고를.맵);
}
