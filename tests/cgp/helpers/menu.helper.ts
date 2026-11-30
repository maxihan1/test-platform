import type { GameDriver } from '@platform/kit';

type 찾은것 = { path: string; text?: string; active?: false };
type 모두찾기 = { findAll(주소: string, o?: { inactive?: boolean }): Promise<찾은것[]> };

import { 쉬기 } from './stage.helper.js';

async function 바뀔때까지(읽기: () => Promise<string>, 앞: string, 한도ms: number): Promise<string> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = await 읽기();
  while (지금 === 앞 && Date.now() < 끝) {
    await 쉬기(100);
    지금 = await 읽기();
  }
  return 지금;
}

export async function 켜진카드(game: GameDriver): Promise<string> {
  const 모두 = (await (game as unknown as 모두찾기).findAll('//*[@name=PlantInfo]//*', { inactive: true })).filter((o) => o.active !== false);
  const 이름 = 모두.find((o) => /PlantInfo\/[^/]+\/Text$/.test(o.path))?.text ?? '?';
  const 셈 = (칸: string) => 모두.filter((o) => o.path.includes(`/status/${칸}/bar/`) && o.path.endsWith('/full')).length;
  const 글 = 모두.filter((o) => /\/Text$/.test(o.path) && o.text && o.text.length > 8).map((o) => o.text).join(' ');
  return `${이름} 데미지${셈('Damage')} 사거리${셈('Range')} 공속${셈('AttackSpeed')} ${글}`;
}

export async function 식물카드다섯(game: GameDriver): Promise<string[]> {
  const 줄: string[] = [await 켜진카드(game)];
  for (const 키 of ['RightArrow', 'RightArrow', 'DownArrow', 'LeftArrow']) {
    const 앞 = await 켜진카드(game);
    await game.key(키);
    줄.push(`${키} → ${await 바뀔때까지(() => 켜진카드(game), 앞, 2000)}`);
  }
  return 줄;
}

const 카드차례 = ['불 꽃', '쌍둥이 꽃', '눈 버섯', '독뿡이', '아기별꽃'];
const 카드로가는키: Record<string, string[]> = {
  '불 꽃': [],
  '쌍둥이 꽃': ['RightArrow'],
  '눈 버섯': ['RightArrow', 'RightArrow'],
  독뿡이: ['DownArrow'],
  아기별꽃: ['DownArrow', 'RightArrow'],
};

async function 켜진카드이름(game: GameDriver): Promise<string> {
  const 모두 = (await (game as unknown as 모두찾기).findAll('//*[@name=PlantInfo]//*', { inactive: true })).filter((o) => o.active !== false);
  return 모두.find((o) => /PlantInfo\/[^/]+\/Text$/.test(o.path))?.text ?? '';
}

export async function 칸에식물(game: GameDriver, 오른쪽: number, 식물: string): Promise<{ 됐다: boolean; 카드: string }> {
  if (!카드차례.includes(식물)) throw new Error(`모르는 식물 ${식물}`);
  for (let i = 0; i < 오른쪽; i++) await game.key('RightArrow');
  await game.key('Return');
  const 처음 = await 바뀔때까지(() => 켜진카드이름(game), '', 3000);
  if (처음 !== '불 꽃') return { 됐다: false, 카드: `창 첫 카드 ${처음}` };
  let 지금 = 처음;
  for (const 키 of 카드로가는키[식물]) {
    await game.key(키);
    지금 = await 바뀔때까지(() => 켜진카드이름(game), 지금, 2000);
  }
  if (지금 !== 식물) return { 됐다: false, 카드: 지금 };
  await game.key('Return');
  await 바뀔때까지(() => 켜진카드이름(game), 지금, 3000);
  return { 됐다: true, 카드: 지금 };
}

export async function 맵목록(game: GameDriver, 번 = 10): Promise<string[]> {
  const 줄: string[] = [];
  for (let i = 0; i < 번; i++) {
    const 모두 = (await (game as unknown as 모두찾기).findAll('//*[@name=MapSelectOverlay]//*', { inactive: true })).filter((o) => o.active !== false);
    const 제목 = 모두.find((o) => o.path.endsWith('/MapTitleText'));
    const 묶음 = 제목 ? 제목.path.replace(/\/MapTitleText$/, '') : '';
    const 글 = 모두.filter((o) => 묶음 && o.path.startsWith(묶음) && o.text).map((o) => o.text!.replace(/<[^>]*>/g, ''));
    const 이름들 = 모두.filter((o) => 묶음 && o.path.startsWith(`${묶음}/`) && !o.text).map((o) => o.path.slice(묶음.length + 1));
    const 줄글 = `${묶음.split('/').pop()} | ${글.join(' · ')} | ${이름들.join(',')}`;
    줄.push(줄글);
    await game.key('E');
    await 바뀔때까지(async () => ((await (game as unknown as 모두찾기).findAll('//*[@name=MapTitleText]', { inactive: true })).find((o) => o.active !== false)?.text ?? ''), 제목?.text ?? '', 2000);
  }
  return 줄;
}
