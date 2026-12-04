import type { GameDriver } from '@platform/kit';

export type 인원 = 1 | 2 | 3 | 4;

const 패널 = '/MainMenu UI Canvas/PlayerCountPanel';
const 버튼 = {
  1: { 개체: 'Count1Btn', 글: `${패널}/CountButtons/Count1Btn/CountText` },
  2: { 개체: 'Count2Btn', 글: `${패널}/CountButtons/Count2Btn/CountText` },
  3: { 개체: 'Count3Btn', 글: `${패널}/CountButtons/Count3Btn/CountText` },
  4: { 개체: 'Count4Btn', 글: `${패널}/CountButtons/Count4Btn/CountText` },
} as const;
const 인원들: 인원[] = [1, 2, 3, 4];

export class 인원수선택창 {
  static readonly 주소 = 'game:MainMenu/MainMenu UI Canvas/PlayerCountPanel';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<인원수선택창> {
    await game.click('QuickStartBtn');
    await game.waitFor(패널);
    return new 인원수선택창(game);
  }

  static async 지금(game: GameDriver): Promise<인원수선택창> {
    await game.waitFor(패널);
    return new 인원수선택창(game);
  }

  async 제목글(): Promise<string> {
    return this.game.text(`${패널}/Title`);
  }

  async 버튼보이나(몇명: 인원): Promise<boolean> {
    return (await this.game.find(버튼[몇명].개체)) !== null;
  }

  async 버튼글(몇명: 인원): Promise<string> {
    return this.game.text(버튼[몇명].글);
  }

  async 버튼글들(): Promise<string[]> {
    const 글들: string[] = [];
    for (const 몇명 of 인원들) 글들.push(await this.버튼글(몇명));
    return 글들;
  }

  async 누르기(몇명: 인원): Promise<void> {
    await this.game.click(버튼[몇명].개체);
  }
}
