import type { GameDriver } from '@platform/kit';

import { HUD부품 } from '../components/hud.component.js';

const 창 = '/Showcase HUD/Window 상점';
const 판 = `${창}/Panel 상점`;
const 목록 = `${판}/Scroll`;
const 줄이름글 = `${목록}/Content/*/Label[0]/Text`;

const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 첫색 = (글: string): string | null => /<color=(#[0-9A-Fa-f]{6})>/.exec(글)?.[1]?.toUpperCase() ?? null;
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
type 사각형 = [number, number, number, number];

export type 상품줄 = {
  주소: string;
  이름: string;
  이름색: string | null;
  효과: string;
  가격: string;
};

export class 상점창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 상점';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<상점창> {
    if ((await game.find(창)) === null) await new HUD부품(game).메뉴열기('상점', '상점');
    await game.waitFor(`${판}/TitleBar/Text`, { timeoutMs: 10_000 });
    return new 상점창(game);
  }

  async 떴나(): Promise<boolean> {
    return (await this.game.find(창)) !== null;
  }

  async 제목(): Promise<string> {
    return 색떼기(await this.game.text(`${판}/TitleBar/Text`));
  }

  async 보유골드글(): Promise<string> {
    return 색떼기(await this.game.text(`${판}/Label/Text`));
  }

  async 보유골드글기다리기(바람: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.보유골드글();
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.보유골드글();
    }
    return 지금;
  }

  async 상품이름들(): Promise<string[]> {
    return (await this.game.findAll(줄이름글)).map((x) => 색떼기(x.text ?? ''));
  }

  async 상품줄들(): Promise<상품줄[]> {
    const 답: 상품줄[] = [];
    for (const 이름칸 of await this.game.findAll(줄이름글)) {
      const 주소 = 이름칸.path.replace(/\/Label\[0\]\/Text$/, '');
      답.push({
        주소,
        이름: 색떼기(이름칸.text ?? ''),
        이름색: 첫색(이름칸.text ?? ''),
        효과: 색떼기(await this.game.text(`${주소}/Label[1]/Text`)),
        가격: 색떼기(await this.game.text(`${주소}/Label[2]/Text`)),
      });
    }
    return 답;
  }

  async 상품(이름: string): Promise<상품줄> {
    const 줄 = (await this.상품줄들()).find((x) => x.이름 === 이름);
    if (줄 === undefined) throw new Error(`[상점] 창에 ${이름} 줄이 없다`);
    return 줄;
  }

  async 구매버튼있나(이름: string): Promise<boolean> {
    return (await this.game.find(`${(await this.상품(이름)).주소}/Button 구매`)) !== null;
  }

  async 구매버튼눌림(이름: string): Promise<boolean> {
    const 찾음 = await this.game.find(`${(await this.상품(이름)).주소}/Button 구매`);
    if (찾음 === null) throw new Error(`[상점] ${이름} 줄에 [구매] 버튼이 없다`);
    return 찾음.interactable === true;
  }

  async 줄보이나(이름: string): Promise<boolean> {
    return (await this.자리(`${(await this.상품(이름)).주소}/Button 구매`)) === '안';
  }

  async 아래로내리기(): Promise<void> {
    await this.game.scroll(-5, { at: 목록 });
  }

  async 줄보이게(이름: string): Promise<string> {
    const 단추 = `${(await this.상품(이름)).주소}/Button 구매`;
    const 처음 = await this.자리(단추);
    if (처음 === '안') return 단추;
    await this.game.scroll(처음 === '아래' ? -5 : 5, { at: 목록 });
    const 끝 = Date.now() + 3_000;
    let 지금 = await this.자리(단추);
    while (지금 !== '안') {
      if (Date.now() > 끝) throw new Error(`[상점] ${이름} 줄이 목록 안으로 안 들어왔다 · ${지금}쪽`);
      await 쉬기(200);
      지금 = await this.자리(단추);
    }
    return 단추;
  }

  async 구매(이름: string): Promise<void> {
    await this.game.click(await this.줄보이게(이름));
  }

  async 빠르게두번구매(이름: string): Promise<void> {
    const 단추 = await this.줄보이게(이름);
    await Promise.all([this.game.click(단추), this.game.click(단추)]);
  }

  async 닫기(): Promise<void> {
    await this.game.click(`${판}/Button 닫기`);
    await this.game.waitFor(창, { gone: true, timeoutMs: 5_000 });
  }

  private async 자리(단추: string): Promise<'안' | '아래' | '위'> {
    const 버튼칸 = (await this.game.find(단추))?.rect;
    const 목록칸 = (await this.game.find(목록))?.rect;
    if (버튼칸 === undefined || 목록칸 === undefined) throw new Error(`[상점] 사각형을 못 읽었다 · ${단추}`);
    return 위아래(버튼칸, 목록칸);
  }
}

function 위아래(안: 사각형, 밖: 사각형): '안' | '아래' | '위' {
  if (안[1] < 밖[1] - 1) return '아래';
  if (안[1] + 안[3] > 밖[1] + 밖[3] + 1) return '위';
  return '안';
}
