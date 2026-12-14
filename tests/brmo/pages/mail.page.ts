import type { GameDriver } from '@platform/kit';

import { HUD창, 색떼기 } from '../components/hud-window.component.js';

export type 우편줄 = { 제목: string; 안읽음표시: string | null; 보낸사람: string; 첨부: string };

const 안읽음머리 = /^<color=[^>]+>●\s*<\/color>/;
const 제목만 = (원문: string): string => 색떼기(원문.replace(안읽음머리, '')).replace(/^●\s*/, '');

export class 우편함창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 우편함';

  private readonly 창: HUD창;
  private readonly 모두받기단추: string;

  private constructor(private readonly game: GameDriver) {
    this.창 = new HUD창(game, '우편함');
    this.모두받기단추 = `${this.창.패널}/Button 모두 받기`;
  }

  static async 열기(game: GameDriver): Promise<우편함창> {
    const 우편함 = new 우편함창(game);
    await 우편함.창.열기();
    await game.waitFor(우편함.모두받기단추, { timeoutMs: 10_000 });
    return 우편함;
  }

  async 닫기(): Promise<void> {
    await this.창.닫기();
  }

  async 제목(): Promise<string> {
    return this.창.제목();
  }

  async 줄수(): Promise<number> {
    return this.창.줄수();
  }

  async 빈우편함안내(): Promise<string | null> {
    const 찾음 = await this.game.findAll(`${this.창.목록}/Row/Label/Text`);
    return 찾음.length === 1 ? 색떼기(찾음[0]?.text) : null;
  }

  async 모두받기단추가있나(): Promise<boolean> {
    return (await this.game.find(this.모두받기단추)) !== null;
  }

  async 모두받기(): Promise<void> {
    await this.game.click(this.모두받기단추);
  }

  async 우편제목들(): Promise<string[]> {
    const 제목들: string[] = [];
    for (const 줄 of await this.줄주소들()) 제목들.push(제목만(await this.원문읽기(`${줄}/Label[0]/Text`)));
    return 제목들;
  }

  async 줄찾기(제목: string): Promise<number> {
    const 제목들 = await this.우편제목들();
    const 순번 = 제목들.indexOf(제목);
    if (순번 < 0) throw new Error(`우편함 창에 "${제목}" 우편 줄이 없다 · 보이는 우편 ${제목들.join(', ') || '없음'}`);
    return 순번;
  }

  async 줄글(제목: string): Promise<우편줄> {
    const 줄 = await this.줄주소(제목);
    const 제목원문 = await this.원문읽기(`${줄}/Label[0]/Text`);
    return {
      제목: 제목만(제목원문),
      안읽음표시: 안읽음머리.exec(제목원문)?.[0] ?? null,
      보낸사람: await HUD창.글읽기(this.game, `${줄}/Label[1]/Text`),
      첨부: await HUD창.글읽기(this.game, `${줄}/Label[2]/Text`),
    };
  }

  async 바탕색(제목: string): Promise<number[]> {
    const 줄 = await this.줄주소(제목);
    const 값 = await this.game.get(줄, 'Image.color');
    if (!Array.isArray(값) || !값.every((v): v is number => typeof v === 'number')) throw new Error(`우편함 창 "${제목}" 줄 Image.color 가 숫자 목록이 아니다 · ${JSON.stringify(값)}`);
    return 값;
  }

  async 줄단추들(제목: string): Promise<string[]> {
    return (await this.game.findAll(`${await this.줄주소(제목)}/*`))
      .map((찾음) => /\/Button ([^/]+)$/.exec(찾음.path)?.[1])
      .filter((이름): 이름 is string => 이름 !== undefined);
  }

  async 받기(제목: string): Promise<void> {
    await this.줄단추누르기(제목, '받기');
  }

  async 삭제(제목: string): Promise<void> {
    await this.줄단추누르기(제목, '삭제');
  }

  async 창단추들(): Promise<string[]> {
    return (await this.game.findAll(`${this.창.패널}//*`))
      .map((찾음) => /\/Button ([^/]+)$/.exec(찾음.path)?.[1])
      .filter((이름): 이름 is string => 이름 !== undefined);
  }

  async 첨부색(제목: string): Promise<string> {
    const 값 = await this.game.get(`${await this.줄주소(제목)}/Label[2]/Text`, 'TextMeshProUGUI.color');
    if (!Array.isArray(값) || !값.every((v): v is number => typeof v === 'number')) throw new Error(`우편함 창 "${제목}" 첨부 글 색이 숫자 목록이 아니다 · ${JSON.stringify(값)}`);
    return `#${값.slice(0, 3).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  }

  async 모두받기자리(): Promise<string> {
    const 단추 = (await this.game.find(this.모두받기단추))?.rect;
    const 패널 = (await this.game.find(this.창.패널))?.rect;
    if (단추 === undefined || 패널 === undefined) throw new Error('우편함 창 [모두 받기] 버튼이나 패널 자리를 못 읽었다');
    const 가로 = 단추[0] + 단추[2] / 2 < 패널[0] + 패널[2] / 2 ? '왼쪽' : '오른쪽';
    const 세로 = 단추[1] + 단추[3] / 2 < 패널[1] + 패널[3] / 2 ? '아래' : '위';
    return `${가로} ${세로}`;
  }

  private async 줄단추누르기(제목: string, 단추: '받기' | '삭제'): Promise<void> {
    const 순번 = await this.줄찾기(제목);
    await this.창.줄보이게(순번);
    const 줄 = (await this.줄주소들())[순번];
    if (줄 === undefined) throw new Error(`우편함 창 "${제목}" 줄이 끌어 올리는 사이 사라졌다`);
    await this.game.click(`${줄}/Button ${단추}`);
  }

  private async 줄주소들(): Promise<string[]> {
    return (await this.game.findAll(`${this.창.목록}/Row`)).map((찾음) => 찾음.path);
  }

  private async 줄주소(제목: string): Promise<string> {
    const 순번 = await this.줄찾기(제목);
    const 줄 = (await this.줄주소들())[순번];
    if (줄 === undefined) throw new Error(`우편함 창 "${제목}" 줄 주소를 못 읽었다`);
    return 줄;
  }

  private async 원문읽기(주소: string, 한도ms = 5_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 맞은수 = 0;
    do {
      const 찾음 = await this.game.findAll(주소);
      맞은수 = 찾음.length;
      if (맞은수 === 1) return 찾음[0]?.text ?? '';
    } while (Date.now() < 끝);
    throw new Error(`우편함 창 ${주소} 글을 ${String(한도ms)}ms 동안 하나로 못 읽었다 · 마지막에 ${String(맞은수)}개 맞음`);
  }

  async 두번받기(제목: string): Promise<void> {
    const 순번 = await this.줄찾기(제목);
    await this.창.줄보이게(순번);
    const 줄 = (await this.줄주소들())[순번];
    if (줄 === undefined) throw new Error(`우편함 창 "${제목}" 줄이 끌어 올리는 사이 사라졌다`);
    await this.game.click(`${줄}/Button 받기`, { count: 2 });
  }
}
