import type { GameDriver } from '@platform/kit';

import { 색떼기 } from '../components/hud-window.component.js';

const 창 = '/PopupPanelsCanvas/PopupPanelManager/PopupPanel(Clone)';
const 제목글 = `${창}/TitleText`;
const 본문글 = `${창}//MainText`;
const 확인버튼 = `${창}//Confirm Button`;

export class 안내창 {
  static readonly 주소 = 'game:MainMenu/PopupPanel(Clone)';

  private constructor(private readonly game: GameDriver) {}

  static async 뜰때까지(game: GameDriver, 한도초 = 30): Promise<안내창> {
    await game.waitFor(제목글, { timeoutMs: 한도초 * 1000 });
    return new 안내창(game);
  }

  static async 떠있나(game: GameDriver): Promise<boolean> {
    return (await game.find(제목글)) !== null;
  }

  async 제목(): Promise<string> {
    return 색떼기(await this.다시읽기(제목글));
  }

  async 본문(): Promise<string> {
    return 색떼기(await this.다시읽기(본문글));
  }

  async 본문줄들(): Promise<string[]> {
    return (await this.다시읽기(본문글))
      .split('\n')
      .map((줄) => 색떼기(줄))
      .filter((줄) => 줄 !== '');
  }

  async 버튼글들(): Promise<string[]> {
    return (await this.game.findAll(`${창}//Text (TMP)`)).map((글) => 색떼기(글.text)).filter((글) => 글 !== '');
  }

  async 확인누르기(): Promise<void> {
    await this.game.click(확인버튼);
    await this.game.waitFor(제목글, { gone: true, timeoutMs: 10_000 });
  }

  private async 다시읽기(주소: string): Promise<string> {
    const 끝 = Date.now() + 3_000;
    let 마지막오류: unknown = null;
    while (Date.now() < 끝) {
      try {
        return await this.game.text(주소);
      } catch (오류) {
        마지막오류 = 오류;
      }
    }
    throw new Error(`안내 창 ${주소} 를 3초 동안 다시 읽어도 못 읽었다: ${String(마지막오류)}`);
  }
}
