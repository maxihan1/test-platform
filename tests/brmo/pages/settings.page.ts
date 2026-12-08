import type { GameDriver } from '@platform/kit';

const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export type 사각형 = [number, number, number, number];

export class 설정창 {
  static readonly 주소 = 'game:*/SettingsPanelCanvas/SettingsPanel';
  static readonly 창 = '/SettingsPanelCanvas/SettingsPanel';
  static readonly 톱니 = '/SettingsPanelCanvas/Settings Button';
  static readonly 화질버튼 = '/SettingsPanelCanvas/SettingsPanel/Settings Button';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<설정창> {
    await game.click(설정창.톱니);
    await game.waitFor(설정창.창, { timeoutMs: 10_000 });
    return new 설정창(game);
  }

  static async 열렸나(game: GameDriver): Promise<boolean> {
    return (await game.find(설정창.창)) !== null;
  }

  static async 톱니자리(game: GameDriver): Promise<사각형 | null> {
    return (await game.find(설정창.톱니))?.rect ?? null;
  }

  async 제목(): Promise<string> {
    return (await this.game.text('SettingsLabel')).trim();
  }

  async 소리막대이름들(): Promise<string[]> {
    return [await this.game.text(`${설정창.창}/MasterVolume/Label`), await this.game.text(`${설정창.창}/MusicVolume/Label`)];
  }

  async 화질글(): Promise<string> {
    return (await this.game.text(`${설정창.화질버튼}/Text (TMP)`)).trim();
  }

  async 화질바꾸기(): Promise<string> {
    const 앞 = await this.화질글();
    await this.game.click(설정창.화질버튼);
    const 끝 = Date.now() + 5_000;
    let 지금 = await this.화질글();
    while (지금 === 앞 && Date.now() < 끝) {
      await 쉬기(100);
      지금 = await this.화질글();
    }
    return 지금;
  }

  async 닫기(): Promise<void> {
    await this.game.click(`${설정창.창}/Close Button`);
    await this.game.waitFor(설정창.창, { gone: true, timeoutMs: 5_000 });
  }

  async 톱니로닫기(): Promise<void> {
    await this.game.click(설정창.톱니);
    await this.game.waitFor(설정창.창, { gone: true, timeoutMs: 5_000 });
  }
}
