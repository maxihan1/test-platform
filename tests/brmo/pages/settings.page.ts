import type { GameDriver } from '@platform/kit';

import { 색떼기 } from '../components/hud-window.component.js';

export type 소리막대 = 'MasterVolume' | 'MusicVolume';

const 톱니바퀴 = '/SettingsPanelCanvas/Settings Button';
const 패널 = '/SettingsPanelCanvas/SettingsPanel';
const 화질버튼 = `${패널}/Settings Button`;
const 화질글 = `${화질버튼}/Text (TMP)`;

export class 설정창 {
  static readonly 주소 = 'game:*/SettingsPanelCanvas/SettingsPanel';

  private constructor(private readonly game: GameDriver) {}

  static async 열렸나(game: GameDriver): Promise<boolean> {
    return (await game.find('SettingsLabel')) !== null;
  }

  static async 열기(game: GameDriver): Promise<설정창> {
    if (!(await 설정창.열렸나(game))) {
      await game.click(톱니바퀴);
      await game.waitFor('SettingsLabel', { timeoutMs: 10_000 });
    }
    return new 설정창(game);
  }

  async 제목(): Promise<string> {
    return 색떼기(await this.game.text('SettingsLabel'));
  }

  async 소리막대이름들(): Promise<string[]> {
    const 이름들: string[] = [];
    for (const 막대 of ['MasterVolume', 'MusicVolume']) {
      const 글 = await this.game.find(`${패널}/${막대}/Label`);
      if (글 !== null) 이름들.push(색떼기(글.text));
    }
    return 이름들;
  }

  async 화질(): Promise<string> {
    return 색떼기(await this.game.text(화질글));
  }

  async 화질누르기(): Promise<string> {
    const 앞 = await this.화질();
    await this.game.click(화질버튼);
    const 끝 = Date.now() + 5_000;
    let 지금 = 앞;
    while (지금 === 앞 && Date.now() < 끝) 지금 = await this.화질();
    return 지금;
  }

  async 톱니바퀴로닫기(): Promise<void> {
    await this.game.click(톱니바퀴);
    await this.game.waitFor('SettingsLabel', { gone: true, timeoutMs: 10_000 });
  }

  async 닫기누르기(): Promise<void> {
    await this.game.click(`${패널}/Close Button`);
    await this.game.waitFor('SettingsLabel', { gone: true, timeoutMs: 10_000 });
  }

  async 소리막대값(막대: 소리막대): Promise<number> {
    return Number(await this.game.get(`${패널}/${막대}`, 'Slider.value'));
  }

  async 소리막대옮기기(막대: 소리막대, 비율: number): Promise<number> {
    const 앞 = await this.소리막대값(막대);
    await this.game.click(`${패널}/${막대}`, { at: [비율, 0.5] });
    const 끝 = Date.now() + 5_000;
    let 지금 = 앞;
    while (지금 === 앞 && Date.now() < 끝) 지금 = await this.소리막대값(막대);
    return 지금;
  }
}
