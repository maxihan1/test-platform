import type { GameDriver } from '@platform/kit';

import { 쉬기 } from '../helpers/move.helper.js';
import { 맵선택창열기 } from '../helpers/select.helper.js';

import { 랭킹창 } from './ranking.page.js';

const 맵글 = "//*[@name='MapTitleText']";
const 랭킹맵이름 = '/CharSelectLocal UI Canvas/LeaderboardPanel/Header/MapName';

const 태그뗀 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();

export class 맵선택창 {
  static readonly 주소 = 'game:CharSelectLocal/CharSelectLocal UI Canvas/MapSelectOverlay';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<맵선택창> {
    await 맵선택창열기(game);
    return new 맵선택창(game);
  }

  static async 지금(game: GameDriver): Promise<맵선택창> {
    await game.waitFor(맵글, { timeoutMs: 10_000 });
    return new 맵선택창(game);
  }

  async 열렸나(): Promise<boolean> {
    return (await this.game.find(맵글)) !== null;
  }

  async 맵이름(): Promise<string> {
    return 태그뗀(await this.game.text(맵글));
  }

  async 다음맵으로(): Promise<string> {
    const 앞 = await this.맵이름();
    await this.game.key('E', { duration: 0.15 });
    for (let i = 0; i < 20; i++) {
      const 지금 = await this.맵이름();
      if (지금 !== 앞) return 지금;
      await 쉬기(300);
    }
    return 앞;
  }

  async 맵이될때까지돌리기(이름: string, 최대횟수 = 12): Promise<boolean> {
    for (let i = 0; i < 최대횟수; i++) {
      if ((await this.맵이름()) === 이름) return true;
      await this.다음맵으로();
    }
    return (await this.맵이름()) === 이름;
  }

  async 랭킹창열기(): Promise<랭킹창> {
    await this.game.key('R', { duration: 0.15 });
    await this.game.waitFor(랭킹맵이름, { timeoutMs: 10_000 });
    return 랭킹창.지금(this.game);
  }
}
