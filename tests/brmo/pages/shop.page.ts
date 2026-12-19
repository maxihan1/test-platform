import type { GameDriver } from '@platform/kit';

import { HUD창, 색떼기 } from '../components/hud-window.component.js';

export type 상점줄 = { 이름: string; 설명: string; 가격: string };

export class 상점창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 상점';

  private readonly 창: HUD창;

  private constructor(private readonly game: GameDriver) {
    this.창 = new HUD창(game, '상점');
  }

  static async 열기(game: GameDriver): Promise<상점창> {
    const 상점 = new 상점창(game);
    await 상점.창.열기();
    await game.waitFor(`${상점.창.목록}/Row[0]/Button 구매`, { timeoutMs: 10_000 });
    return 상점;
  }

  async 닫기(): Promise<void> {
    await this.창.닫기();
  }

  async 제목(): Promise<string> {
    return this.창.제목();
  }

  async 보유골드글(): Promise<string> {
    return 색떼기(await this.한글읽기(`${this.창.패널}/Label/Text`));
  }

  async 줄수(): Promise<number> {
    return this.창.줄수();
  }

  async 상품이름들(): Promise<string[]> {
    const 수 = await this.창.줄수();
    const 이름들: string[] = [];
    for (let 순번 = 0; 순번 < 수; 순번 += 1) 이름들.push(색떼기(await this.한글읽기(`${this.창.줄(순번)}/Label[0]/Text`)));
    return 이름들;
  }

  async 줄찾기(이름: string): Promise<number> {
    const 이름들 = await this.상품이름들();
    const 순번 = 이름들.indexOf(이름);
    if (순번 < 0) throw new Error(`상점 창에 "${이름}" 줄이 없다 · 보이는 상품 ${이름들.join(', ')}`);
    return 순번;
  }

  async 줄글(이름: string): Promise<상점줄> {
    const 줄 = this.창.줄(await this.줄찾기(이름));
    return {
      이름: 색떼기(await this.한글읽기(`${줄}/Label[0]/Text`)),
      설명: 색떼기(await this.한글읽기(`${줄}/Label[1]/Text`)),
      가격: 색떼기(await this.한글읽기(`${줄}/Label[2]/Text`)),
    };
  }

  async 가격(이름: string): Promise<string> {
    return (await this.줄글(이름)).가격;
  }

  async 이름색(이름: string): Promise<string | null> {
    const 원문 = await this.한글읽기(`${this.창.줄(await this.줄찾기(이름))}/Label[0]/Text`);
    return /<color=(#[0-9A-Fa-f]{6})>/.exec(원문)?.[1]?.toUpperCase() ?? null;
  }

  async 구매단추가켜졌나(이름: string): Promise<boolean> {
    const 단추 = await this.game.find(`${this.창.줄(await this.줄찾기(이름))}/Button 구매`);
    if (단추 === null) throw new Error(`상점 창 "${이름}" 줄에 [구매] 단추가 없다`);
    return 단추.interactable !== false;
  }

  async 구매(이름: string): Promise<void> {
    const 순번 = await this.줄찾기(이름);
    await this.창.줄보이게(순번);
    await this.game.click(`${this.창.줄(순번)}/Button 구매`);
  }

  async 끝줄까지끌기(): Promise<void> {
    await this.창.줄보이게((await this.창.줄수()) - 1);
  }

  async 줄이보이나(이름: string): Promise<boolean> {
    const 영역 = await this.game.find(`${this.창.패널}/Scroll`);
    const 줄 = await this.game.find(this.창.줄(await this.줄찾기(이름)));
    if (영역?.rect === undefined || 줄?.rect === undefined) return false;
    const [, 영역y, , 영역h] = 영역.rect;
    const [, 줄y, , 줄h] = 줄.rect;
    return 줄y >= 영역y && 줄y + 줄h <= 영역y + 영역h;
  }

  private async 한글읽기(주소: string, 한도ms = 5_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 맞은수 = 0;
    do {
      const 찾음 = await this.game.findAll(주소);
      맞은수 = 찾음.length;
      if (맞은수 === 1) return 찾음[0]?.text ?? '';
    } while (Date.now() < 끝);
    throw new Error(`상점 창 ${주소} 글을 ${String(한도ms)}ms 동안 하나로 못 읽었다 · 마지막에 ${String(맞은수)}개 맞음`);
  }

  async 두번구매(이름: string): Promise<void> {
    const 순번 = await this.줄찾기(이름);
    await this.창.줄보이게(순번);
    await this.game.click(`${this.창.줄(순번)}/Button 구매`, { count: 2 });
  }
}
