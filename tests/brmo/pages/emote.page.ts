import type { GameDriver } from '@platform/kit';

import { 색떼기 } from '../components/hud-window.component.js';

export type 감정이름 = 'CHEER' | 'DANCE' | 'WAVE' | 'SIT';

const 막대 = '/BossRoomHudCanvas/Hero Emote Bar';
const 감정버튼 = '/BossRoomHudCanvas/Hero Action Bar/Button3';
const 순번: Record<감정이름, number> = { CHEER: 0, DANCE: 1, WAVE: 2, SIT: 3 };
const 모든감정: readonly 감정이름[] = ['CHEER', 'DANCE', 'WAVE', 'SIT'];

export class 감정표현막대창 {
  static readonly 주소 = 'game:BossRoom/BossRoomHudCanvas/Hero Emote Bar';

  private constructor(private readonly game: GameDriver) {}

  static async 열렸나(game: GameDriver): Promise<boolean> {
    return (await game.find(막대)) !== null;
  }

  static async 열기(game: GameDriver): Promise<감정표현막대창> {
    if (!(await 감정표현막대창.열렸나(game))) await game.click(감정버튼);
    await game.waitFor(`${막대}/Button0`, { timeoutMs: 10_000 });
    return new 감정표현막대창(game);
  }

  단추(감정: 감정이름): string {
    return `${막대}/Button${String(순번[감정])}`;
  }

  async 단추글(감정: 감정이름): Promise<string> {
    return 색떼기(await this.game.text(`${this.단추(감정)}/Text`));
  }

  async 단추키번호(감정: 감정이름): Promise<string> {
    return 색떼기(await this.game.text(`${this.단추(감정)}/Text (1)`));
  }

  async 단추글들(): Promise<string[]> {
    const 답: string[] = [];
    for (const 감정 of 모든감정) 답.push(await this.단추글(감정));
    return 답;
  }

  async 키번호들(): Promise<string[]> {
    const 답: string[] = [];
    for (const 감정 of 모든감정) 답.push(await this.단추키번호(감정));
    return 답;
  }

  async 감정누르기(감정: 감정이름): Promise<void> {
    await this.game.click(this.단추(감정));
  }

  async 감정버튼다시누르기(): Promise<void> {
    await this.game.click(감정버튼);
  }

  async 닫혔나(한도초 = 3): Promise<boolean> {
    const 끝 = Date.now() + 한도초 * 1000;
    while (Date.now() < 끝) {
      if (!(await 감정표현막대창.열렸나(this.game))) return true;
    }
    return !(await 감정표현막대창.열렸나(this.game));
  }
}
