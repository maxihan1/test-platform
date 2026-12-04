import type { GameDriver } from '@platform/kit';

import { 장면이름 } from '../helpers/move.helper.js';

const 감독 = '/TutorialDirector';

export class 튜토리얼화면 {
  static readonly 주소 = 'game:Tutorial';

  private constructor(private readonly game: GameDriver) {}

  static async 지금(game: GameDriver): Promise<튜토리얼화면> {
    await game.waitFor(감독, { timeoutMs: 30_000 });
    return new 튜토리얼화면(game);
  }

  async 튜토리얼인가(): Promise<boolean> {
    return (await 장면이름(this.game)) === 'Tutorial';
  }

  async 단계(): Promise<string> {
    return String(await this.game.get(감독, 'TutorialDirector.m_Step'));
  }

  async 국면(): Promise<string> {
    return String(await this.game.get(감독, 'TutorialDirector.m_Phase'));
  }

  async 단계가될때까지(단계이름: string, 한도초 = 30): Promise<boolean> {
    return this.game.waitForValue(감독, 'TutorialDirector.m_Step', 단계이름, { timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
  }

  async 국면이될때까지(국면이름: string, 한도초 = 30): Promise<boolean> {
    return this.game.waitForValue(감독, 'TutorialDirector.m_Phase', 국면이름, { timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
  }
}
