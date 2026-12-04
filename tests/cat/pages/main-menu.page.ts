import type { GameDriver } from '@platform/kit';

export type 메뉴버튼 = '빠른시작' | '튜토리얼' | '환경설정' | '게임종료';

const 버튼 = {
  빠른시작: { 개체: 'QuickStartBtn', 글: '/MainMenu UI Canvas/Buttons/QuickStartBtn/Text (TMP)' },
  튜토리얼: { 개체: 'SingleBtn', 글: '/MainMenu UI Canvas/Buttons/SingleBtn/Text (TMP)' },
  환경설정: { 개체: 'SettingBtn', 글: '/MainMenu UI Canvas/Buttons/SettingBtn/Text (TMP)' },
  게임종료: { 개체: 'ExitBtn', 글: '/MainMenu UI Canvas/Buttons/ExitBtn/Text (TMP)' },
} as const;

const 이름순서: 메뉴버튼[] = ['빠른시작', '튜토리얼', '환경설정', '게임종료'];
const 로딩팝업들 = ['/MainMenu UI Canvas/LoadingPopup', '/LoadingScreen/LoadingPopup'] as const;

const 안내 = {
  이동: '/MainMenu UI Canvas/Keyboard_Bot/Move/txt',
  선택키: '/MainMenu UI Canvas/Keyboard_Bot/Select/KeyText',
  선택: '/MainMenu UI Canvas/Keyboard_Bot/Select/txt',
  취소키: '/MainMenu UI Canvas/Keyboard_Bot/Cancel/KeyText',
  취소: '/MainMenu UI Canvas/Keyboard_Bot/Cancel/txt',
} as const;

export class 메인메뉴화면 {
  static readonly 주소 = 'game:MainMenu';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<메인메뉴화면> {
    await game.waitFor(버튼.빠른시작.개체);
    return new 메인메뉴화면(game);
  }

  static 지금(game: GameDriver): 메인메뉴화면 {
    return new 메인메뉴화면(game);
  }

  async 버튼보이나(이름: 메뉴버튼): Promise<boolean> {
    return (await this.game.find(버튼[이름].개체)) !== null;
  }

  async 버튼글(이름: 메뉴버튼): Promise<string> {
    return this.game.text(버튼[이름].글);
  }

  async 버튼글들(): Promise<string[]> {
    const 글들: string[] = [];
    for (const 이름 of 이름순서) 글들.push(await this.버튼글(이름));
    return 글들;
  }

  async 버전글(): Promise<string> {
    return this.game.text('Version');
  }

  async 아래안내글(): Promise<string> {
    const 이동 = await this.game.text(안내.이동);
    const 선택 = `${await this.game.text(안내.선택키)} ${await this.game.text(안내.선택)}`;
    const 취소 = `${await this.game.text(안내.취소키)} ${await this.game.text(안내.취소)}`;
    return [이동, 선택, 취소].join(' · ');
  }

  async 빠른시작누르기(): Promise<void> {
    await this.game.click(버튼.빠른시작.개체);
  }

  async 튜토리얼누르기(): Promise<void> {
    await this.game.click(버튼.튜토리얼.개체);
  }

  async 환경설정누르기(): Promise<void> {
    await this.game.click(버튼.환경설정.개체);
  }

  async 가이드열기키(): Promise<void> {
    await this.game.key('Q', { duration: 0.15 });
  }

  async 로딩팝업이뜨나(timeoutMs = 10_000): Promise<boolean> {
    const 끝 = Date.now() + timeoutMs;
    do {
      for (const 주소 of 로딩팝업들) {
        if (await this.game.waitFor(주소, { timeoutMs: 400 }).then(() => true, () => false)) return true;
      }
    } while (Date.now() < 끝);
    return false;
  }

  async 돌아왔나(timeoutMs = 60_000): Promise<boolean> {
    return this.game.waitFor(버튼.빠른시작.개체, { timeoutMs }).then(() => true, () => false);
  }
}
