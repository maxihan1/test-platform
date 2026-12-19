import type { GameDriver } from '@platform/kit';

import { HUD창, 색떼기 } from '../components/hud-window.component.js';

export type 퀘스트줄 = { 이름: string; 보상: string; 진행: string; 받음: string | null };
export type 보상받기단추 = { 있나: boolean; 켜졌나: boolean | null };

export class 일일퀘스트창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 일일 퀘스트';

  private readonly 창: HUD창;

  private constructor(private readonly game: GameDriver) {
    this.창 = new HUD창(game, '일일 퀘스트');
  }

  static async 열기(game: GameDriver): Promise<일일퀘스트창> {
    const 퀘스트 = new 일일퀘스트창(game);
    await 퀘스트.창.열기();
    await game.waitFor(`${퀘스트.창.목록}/Row[0]/Label[0]/Text`, { timeoutMs: 10_000 });
    return 퀘스트;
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

  async 퀘스트이름들(): Promise<string[]> {
    const 수 = await this.창.줄수();
    const 이름들: string[] = [];
    for (let 순번 = 0; 순번 < 수; 순번 += 1) 이름들.push(색떼기(await this.한글읽기(`${this.창.줄(순번)}/Label[0]/Text`)));
    return 이름들;
  }

  async 줄찾기(이름: string): Promise<number> {
    const 이름들 = await this.퀘스트이름들();
    const 순번 = 이름들.indexOf(이름);
    if (순번 < 0) throw new Error(`일일 퀘스트 창에 "${이름}" 줄이 없다 · 보이는 퀘스트 ${이름들.join(', ')}`);
    return 순번;
  }

  async 줄글(이름: string): Promise<퀘스트줄> {
    const 줄 = this.창.줄(await this.줄찾기(이름));
    const 받음 = await this.있으면읽기(`${줄}/Label[3]/Text`);
    return {
      이름: 색떼기(await this.한글읽기(`${줄}/Label[0]/Text`)),
      보상: 색떼기(await this.한글읽기(`${줄}/Label[1]/Text`)),
      진행: 색떼기(await this.한글읽기(`${줄}/Label[2]/Text`)),
      받음: 받음 === null ? null : 색떼기(받음),
    };
  }

  async 받음글색(이름: string): Promise<string | null> {
    const 받음 = await this.있으면읽기(`${this.창.줄(await this.줄찾기(이름))}/Label[3]/Text`);
    return 받음 === null ? null : (/<color=(#[0-9A-Fa-f]{6})>/.exec(받음)?.[1]?.toUpperCase() ?? null);
  }

  async 보상받기단추(이름: string): Promise<보상받기단추> {
    const 찾음 = await this.있으면찾기(`${this.창.줄(await this.줄찾기(이름))}/Button 보상 받기`);
    return 찾음 === null ? { 있나: false, 켜졌나: null } : { 있나: true, 켜졌나: 찾음.interactable !== false };
  }

  async 보상받기(이름: string): Promise<void> {
    const 순번 = await this.줄찾기(이름);
    await this.창.줄보이게(순번);
    await this.game.click(`${this.창.줄(순번)}/Button 보상 받기`);
  }

  async 창단추들(): Promise<string[]> {
    return (await this.game.findAll(`${this.창.패널}//*`))
      .map((찾음) => /\/Button ([^/]+)$/.exec(찾음.path)?.[1])
      .filter((이름): 이름 is string => 이름 !== undefined);
  }

  async 진행막대보이나(이름: string): Promise<boolean> {
    return (await this.game.find(`${this.창.줄(await this.줄찾기(이름))}/Bar/Fill`)) !== null;
  }

  async 바탕색(이름: string): Promise<number[]> {
    const 값 = await this.game.get(this.창.줄(await this.줄찾기(이름)), 'Image.color');
    if (!Array.isArray(값) || !값.every((v): v is number => typeof v === 'number')) throw new Error(`일일 퀘스트 창 "${이름}" 줄 Image.color 가 숫자 목록이 아니다 · ${JSON.stringify(값)}`);
    return 값;
  }

  private async 있으면찾기(주소: string, 한도ms = 5_000): Promise<{ interactable?: boolean } | null> {
    const 끝 = Date.now() + 한도ms;
    do {
      const 찾음 = await this.game.findAll(주소);
      if (찾음.length === 0) return null;
      if (찾음.length === 1) return 찾음[0] ?? null;
    } while (Date.now() < 끝);
    throw new Error(`일일 퀘스트 창 ${주소} 가 ${String(한도ms)}ms 동안 여럿 맞았다`);
  }

  private async 있으면읽기(주소: string): Promise<string | null> {
    const 찾음 = await this.있으면찾기(주소);
    return 찾음 === null ? null : this.한글읽기(주소);
  }

  private async 한글읽기(주소: string, 한도ms = 5_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 맞은수 = 0;
    do {
      const 찾음 = await this.game.findAll(주소);
      맞은수 = 찾음.length;
      if (맞은수 === 1) return 찾음[0]?.text ?? '';
    } while (Date.now() < 끝);
    throw new Error(`일일 퀘스트 창 ${주소} 글을 ${String(한도ms)}ms 동안 하나로 못 읽었다 · 마지막에 ${String(맞은수)}개 맞음`);
  }
}
