import type { GameDriver } from '@platform/kit';

const 창뿌리 = '/BossRoomHudCanvas/PauseRootPanel/SettingPanel';
const 소리줄 = `${창뿌리}/Contents/GamePlayScroll/Viewport/Content/GamePlay/Sound/Contents`;
const 태그뗀 = (글: string): string => 글.replace(/<[^>]*>/g, '').trim();

export class 일시정지환경설정창 {
  static readonly 주소 = 'game:*/BossRoomHudCanvas/PauseRootPanel/SettingPanel';

  constructor(private readonly game: GameDriver) {}

  async 열릴때까지(한도ms = 10_000): Promise<void> {
    await this.game.waitFor(창뿌리, { timeoutMs: 한도ms });
  }

  떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(창뿌리, { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  private async 화면안인가(): Promise<boolean> {
    const 목록 = await this.game.findAll(창뿌리).catch(() => []);
    return 목록.some((o) => o.active !== false && (o.y === undefined || (o.y >= 0 && o.y <= (o.screen?.[1] ?? 1080))));
  }

  async 닫혔나(한도ms = 10_000): Promise<boolean> {
    const 끝 = Date.now() + 한도ms;
    while (await this.화면안인가()) {
      if (Date.now() >= 끝) return false;
      await new Promise<void>((r) => setTimeout(r, 200));
    }
    return true;
  }

  async 제목글(): Promise<string> {
    return 태그뗀(await this.game.text('Text (TMP) (1)'));
  }

  async 탭글(): Promise<string> {
    return 태그뗀(await this.game.text(`${창뿌리}/Subtitle/Language/txt`));
  }

  async 소리이름(항목: 'Master' | 'Bgm' | 'Sfx'): Promise<string> {
    return 태그뗀(await this.game.text(`${소리줄}/${항목}/Text[0]`));
  }

  async 소리값(항목: 'Master' | 'Bgm' | 'Sfx'): Promise<number> {
    return Number(태그뗀(await this.game.text(`${소리줄}/${항목}/Text[1]`)));
  }

  async 언어글(): Promise<string> {
    return 태그뗀(await this.game.text(`${창뿌리}/Contents/GamePlayScroll/Viewport/Content/GamePlay/Language/Contents/Bg/Text`));
  }

  async 랭킹등록글(): Promise<string> {
    return 태그뗀(await this.game.text(`${창뿌리}/Contents/GamePlayScroll/Viewport/Content/GamePlay/Account/Contents/Submit/Text`));
  }

  async 닫기(한도ms = 10_000): Promise<void> {
    for (let 번 = 0; 번 < 3; 번++) {
      await this.game.click('SettingExitBtn');
      if (await this.닫혔나(3_000)) return;
    }
    if (!(await this.닫혔나(한도ms))) throw new Error(`닫기 버튼을 눌렀는데 「환경설정」 창이 화면에서 내려가지 않았습니다 (${창뿌리})`);
  }
}
