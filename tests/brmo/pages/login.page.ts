import type { GameDriver } from '@platform/kit';

import { 색떼기 } from '../components/hud-window.component.js';

const 로그인창 = '/Showcase Login/Panel 로그인';
const 로그인공지바탕 = '/Showcase Login/NoticeBar/Bg';
const 로그인공지 = `${로그인공지바탕}/Text`;

export class 로그인화면 {
  static readonly 주소 = 'game:MainMenu';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<로그인화면> {
    await game.waitFor('Button 게임 시작', { timeoutMs: 30_000 });
    return new 로그인화면(game);
  }

  async 로그인창보이나(): Promise<boolean> {
    return (await this.game.find(로그인창)) !== null;
  }

  async 제목(): Promise<string> {
    return 색떼기(await this.game.text(`${로그인창}/TitleBar/Text`));
  }

  async 아이디안내글(): Promise<string> {
    return 색떼기(await this.game.text(`${로그인창}/Input 아이디/Text Area/Text[0]`));
  }

  async 비밀번호안내글(): Promise<string> {
    return 색떼기(await this.game.text(`${로그인창}/Input 비밀번호/Text Area/Text[0]`));
  }

  async 아이디넣기(아이디: string): Promise<string> {
    return this.game.type('Input 아이디', 아이디);
  }

  async 비밀번호넣기(비밀번호: string): Promise<string> {
    return this.game.type('Input 비밀번호', 비밀번호);
  }

  async 아이디칸값(): Promise<string> {
    return this.game.text('Input 아이디');
  }

  async 비밀번호칸값(): Promise<string> {
    return this.game.text('Input 비밀번호');
  }

  async 비밀번호칸보이는글(): Promise<string> {
    return this.game.text(`${로그인창}/Input 비밀번호/Text Area/Text[1]`);
  }

  async 게임시작누르기(): Promise<void> {
    await this.game.click('Button 게임 시작');
  }

  async 시도하기(아이디: string, 비밀번호: string): Promise<void> {
    await this.아이디넣기(아이디);
    await this.비밀번호넣기(비밀번호);
    await this.게임시작누르기();
  }

  async 게임시작켜짐(): Promise<boolean> {
    const 버튼 = await this.game.find('Button 게임 시작');
    if (버튼 === null) throw new Error('로그인 화면에서 [게임 시작] 버튼을 못 찾았다');
    return 버튼.interactable !== false;
  }

  async 상태줄글(): Promise<string> {
    return 색떼기(await this.game.text(`${로그인창}/Label/Text`));
  }

  async 상태줄원문(): Promise<string> {
    return this.game.text(`${로그인창}/Label/Text`);
  }

  async 버전글(): Promise<string> {
    return 색떼기(await this.game.text('/Showcase Login/Label/Text'));
  }

  async 오른쪽위버튼보이나(): Promise<{ 톱니바퀴: boolean; X: boolean }> {
    return {
      톱니바퀴: (await this.game.find('/SettingsPanelCanvas/Settings Button')) !== null,
      X: (await this.game.find('Quit Button')) !== null,
    };
  }

  async X누르고확인창글(): Promise<string> {
    await this.game.click('Quit Button');
    await this.game.waitFor('/SettingsPanelCanvas/QuitPanel/QuitLabel', { timeoutMs: 10_000 });
    return 색떼기(await this.game.text('/SettingsPanelCanvas/QuitPanel/QuitLabel'));
  }

  async 공지글(): Promise<string | null> {
    const 글 = await this.game.find(로그인공지);
    return 글 === null ? null : 색떼기(글.text);
  }

  async 공지원문(): Promise<string | null> {
    const 글 = await this.game.find(로그인공지);
    return 글 === null ? null : (글.text ?? '');
  }

  async 공지바탕색(): Promise<number[] | null> {
    if ((await this.game.find(로그인공지바탕)) === null) return null;
    const 값 = await this.game.get(로그인공지바탕, 'Image.color');
    if (!Array.isArray(값) || !값.every((v): v is number => typeof v === 'number')) throw new Error(`로그인 화면 공지 띠 바탕 Image.color 가 숫자 목록이 아니다 · ${JSON.stringify(값)}`);
    return 값;
  }
}
