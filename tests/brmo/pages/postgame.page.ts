import type { GameDriver } from '@platform/kit';

import { 색떼기 } from '../components/hud-window.component.js';

export class 결과화면 {
  static readonly 주소 = 'game:PostGame';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver, 한도초 = 30): Promise<결과화면> {
    await game.waitFor('MenuBtn', { timeoutMs: 한도초 * 1000 });
    return new 결과화면(game);
  }

  async 결과글(): Promise<string | null> {
    const 이김 = await this.game.find('Game Win Text (TMP) (1)');
    if (이김 !== null) return 색떼기(이김.text);
    const 짐 = await this.game.find('Game Lost Text (TMP)');
    return 짐 === null ? null : 색떼기(짐.text);
  }

  async 안내글(): Promise<string> {
    return 색떼기(await this.game.text('/PostGameUICanvas/WaitOnHost/Text (TMP)')).replace(/\s*\n\s*/g, ' ');
  }

  async 메인메뉴로버튼글(): Promise<string> {
    return 색떼기(await this.game.text('/PostGameUICanvas/MenuBtn/Text (TMP)'));
  }

  async 보이는글들(): Promise<string[]> {
    return (await this.game.findAll('/PostGameUICanvas//*')).map((글) => 색떼기(글.text).replace(/\s*\n\s*/g, ' ')).filter((글) => 글 !== '');
  }

  async 조명색(): Promise<number[]> {
    const 값 = await this.game.get('Directional Light', 'Light.color');
    if (!Array.isArray(값) || !값.every((v): v is number => typeof v === 'number')) throw new Error(`결과 화면 Directional Light 의 Light.color 가 숫자 목록이 아니다 · ${JSON.stringify(값)}`);
    return 값;
  }
}
