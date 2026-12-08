import type { GameDriver } from '@platform/kit';

import { 장면기다리기 } from '../helpers/scene.helper.js';

export type 사각형 = [number, number, number, number];

export class 종료확인창 {
  static readonly 주소 = 'game:*/SettingsPanelCanvas/QuitPanel';
  static readonly 창 = '/SettingsPanelCanvas/QuitPanel';
  static readonly X버튼 = 'Quit Button';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<종료확인창> {
    await game.click(종료확인창.X버튼);
    await game.waitFor(`${종료확인창.창}/QuitLabel`, { timeoutMs: 5_000 });
    return new 종료확인창(game);
  }

  static async 떴나(game: GameDriver): Promise<boolean> {
    return (await game.find(`${종료확인창.창}/QuitLabel`)) !== null;
  }

  static async X자리(game: GameDriver): Promise<사각형 | null> {
    return (await game.find(종료확인창.X버튼))?.rect ?? null;
  }

  async 묻는글(): Promise<string> {
    return (await this.game.text(`${종료확인창.창}/QuitLabel`)).trim();
  }

  async 메인메뉴로돌아가기(): Promise<void> {
    await this.game.click(`${종료확인창.창}/Confirm Button`);
    await 장면기다리기(this.game, ['MainMenu']);
  }

  async 취소(): Promise<void> {
    await this.game.click(`${종료확인창.창}//Cancel Button`);
    await this.game.waitFor(`${종료확인창.창}/QuitLabel`, { gone: true, timeoutMs: 5_000 });
  }
}
