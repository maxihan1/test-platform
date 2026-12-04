import type { GameDriver } from '@platform/kit';

const 창 = '/CharSelectLocal UI Canvas/LeaderboardPanel';
const 맵이름주소 = `${창}/Header/MapName`;

const 탭주소 = [
  `${창}/Header/PlayerTabs/Tab1/Label`,
  `${창}/Header/PlayerTabs/Tab2/Label`,
  `${창}/Header/PlayerTabs/Tab3/Label`,
  `${창}/Header/PlayerTabs/Tab4/Label`,
  `${창}/MyRecordLabel`,
];

const 아래안내주소 = [`${창}/KeyGuide/Keyboard/TabLabel`, `${창}/KeyGuide/Keyboard/PageLabel`, `${창}/KeyGuide/Keyboard/CloseKey/CloseKey_Text`, `${창}/KeyGuide/Keyboard/CloseLabel`];

const 태그뗀 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();

export class 랭킹창 {
  static readonly 주소 = 'game:CharSelectLocal/CharSelectLocal UI Canvas/LeaderboardPanel';

  private constructor(private readonly game: GameDriver) {}

  static async 지금(game: GameDriver): Promise<랭킹창> {
    await game.waitFor(맵이름주소, { timeoutMs: 10_000 });
    return new 랭킹창(game);
  }

  async 열렸나(): Promise<boolean> {
    return (await this.game.find(맵이름주소)) !== null;
  }

  async 맵이름(): Promise<string> {
    return 태그뗀(await this.game.text(맵이름주소));
  }

  async 제목글(): Promise<string> {
    return 태그뗀(await this.game.text(`${창}/Header/Title`));
  }

  async 탭글(): Promise<string> {
    const 글들: string[] = [];
    for (const 주소 of 탭주소) 글들.push(태그뗀(await this.game.text(주소)));
    return 글들.join(' ');
  }

  async 본문안내글(): Promise<string> {
    return 태그뗀(await this.game.text(`${창}/States/Unavailable/Text`));
  }

  async 아래안내글(): Promise<string> {
    const 글들: string[] = [];
    for (const 주소 of 아래안내주소) 글들.push(태그뗀(await this.game.text(주소)));
    return 글들.join(' ');
  }

  async Esc로닫기(): Promise<boolean> {
    await this.game.key('Escape', { duration: 0.15 });
    return this.game.waitFor(맵이름주소, { gone: true, timeoutMs: 10_000 }).then(() => true, () => false);
  }
}
