import type { GameDriver } from '@platform/kit';

import { HUD알림, HUD창, 색떼기 } from '../components/hud-window.component.js';

export type 채팅탭 = '전체' | '파티' | '길드';

const 패널 = '/Showcase HUD/Window 채팅/Panel 채팅';
const 입력칸 = 'Input 메시지 입력 (100자)';
const 입력칸안내 = `${패널}/Input 메시지 입력 (100자)/Text Area/Text[0]`;
const 보내기버튼 = `${패널}/Button 보내기`;
const 줄글 = `${패널}/Scroll/Content/Row/Text`;

export class 채팅창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 채팅';

  readonly 알림: HUD알림;

  private constructor(
    private readonly game: GameDriver,
    private readonly 창: HUD창,
  ) {
    this.알림 = new HUD알림(game);
  }

  static async 열기(game: GameDriver): Promise<채팅창> {
    const 창 = new HUD창(game, '채팅');
    await 창.열기();
    await game.waitFor(보내기버튼, { timeoutMs: 10_000 });
    return new 채팅창(game, 창);
  }

  async 닫기(): Promise<void> {
    await this.창.닫기();
  }

  async 제목(): Promise<string> {
    return this.창.제목();
  }

  async 탭(이름: 채팅탭): Promise<void> {
    await this.game.click(`${패널}/Button ${이름}`);
  }

  async 탭색(이름: 채팅탭): Promise<number[]> {
    const 값 = await this.game.get(`${패널}/Button ${이름}`, 'Image.color');
    if (!Array.isArray(값)) throw new Error(`채팅 [${이름}] 탭 Image.color 를 색 배열로 못 읽었다 · ${JSON.stringify(값)}`);
    return 값.map(Number);
  }

  async 탭글들(): Promise<string[]> {
    const 글들: string[] = [];
    for (const 이름 of ['전체', '파티', '길드'] as const) {
      const 찾음 = await this.game.find(`${패널}/Button ${이름}/Text`);
      if (찾음 !== null) 글들.push(색떼기(찾음.text));
    }
    return 글들;
  }

  async 입력칸안내글(): Promise<string> {
    return HUD창.글읽기(this.game, 입력칸안내);
  }

  async 입력(글: string): Promise<string> {
    return this.game.type(입력칸, 글);
  }

  async 입력칸글(): Promise<string> {
    return this.game.text(입력칸);
  }

  async 보내기누르기(): Promise<void> {
    await this.game.click(보내기버튼);
  }

  async 보내기(글: string): Promise<string> {
    const 들어간글 = await this.입력(글);
    await this.보내기누르기();
    return 들어간글;
  }

  async 줄원문들(): Promise<string[]> {
    return (await this.game.findAll(줄글)).flatMap((t) => (t.text ?? '').split('\n')).filter((x) => x.trim() !== '');
  }

  async 줄들(): Promise<string[]> {
    return (await this.줄원문들()).map(색떼기);
  }

  async 줄기다리기(글조각: string, 한도초 = 15): Promise<string> {
    const 끝 = Date.now() + 한도초 * 1000;
    let 본줄: string[] = [];
    while (Date.now() < 끝) {
      본줄 = await this.줄들();
      const 맞은줄 = 본줄.find((줄) => 줄.includes(글조각));
      if (맞은줄 !== undefined) return 맞은줄;
    }
    throw new Error(`채팅 창에 "${글조각}" 줄이 ${String(한도초)}초 안에 안 떴다 · 마지막 줄: ${본줄.slice(-5).join(' / ')}`);
  }
}
