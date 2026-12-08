import type { GameDriver } from '@platform/kit';

import { 안내창부품 } from '../components/popup.component.js';
import { 장면기다리기 } from '../helpers/scene.helper.js';

const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export class 로그인화면 {
  static readonly 주소 = 'game:MainMenu';
  static readonly 창 = '/Showcase Login/Panel 로그인';
  static readonly 아이디칸 = 'Input 아이디';
  static readonly 비밀번호칸 = 'Input 비밀번호';
  static readonly 시작버튼 = 'Button 게임 시작';
  static readonly 아래줄 = '/Showcase Login/Panel 로그인/Label/Text';
  static readonly 버전줄 = '/Showcase Login/Label/Text';
  static readonly 공지띠 = '/Showcase Login/NoticeBar/Bg/Text';

  readonly 안내창: 안내창부품;

  constructor(private readonly game: GameDriver) {
    this.안내창 = new 안내창부품(game);
  }

  static async 기다리기(game: GameDriver, 한도ms = 40_000): Promise<로그인화면> {
    await 장면기다리기(game, ['MainMenu'], 한도ms);
    await game.waitFor(로그인화면.시작버튼, { timeoutMs: 10_000 });
    return new 로그인화면(game);
  }

  async 떴나(): Promise<boolean> {
    return (await this.game.find(로그인화면.아이디칸)) !== null;
  }

  async 제목(): Promise<string> {
    return this.game.text(`${로그인화면.창}/TitleBar/Text`);
  }

  async 아이디안내글(): Promise<string> {
    return this.game.text(`${로그인화면.창}/Input 아이디/Text Area/Text[0]`);
  }

  async 비밀번호안내글(): Promise<string> {
    return this.game.text(`${로그인화면.창}/Input 비밀번호/Text Area/Text[0]`);
  }

  async 아이디칸글(): Promise<string> {
    return this.game.text(`${로그인화면.창}/Input 아이디/Text Area/Text[1]`);
  }

  async 비밀번호칸글(): Promise<string> {
    return this.game.text(`${로그인화면.창}/Input 비밀번호/Text Area/Text[1]`);
  }

  async 아이디넣기(글: string): Promise<string> {
    return this.game.type(로그인화면.아이디칸, 글);
  }

  async 비밀번호넣기(글: string): Promise<string> {
    return this.game.type(로그인화면.비밀번호칸, 글);
  }

  async 게임시작누르기(): Promise<void> {
    await this.game.click(로그인화면.시작버튼);
  }

  async 게임시작눌림(): Promise<boolean> {
    const 버튼 = await this.game.find(로그인화면.시작버튼);
    if (버튼 === null) throw new Error('로그인 화면에 [게임 시작] 버튼이 없다');
    return 버튼.interactable !== false;
  }

  async 게임시작눌림기다리기(바람: boolean, 한도ms = 10_000): Promise<boolean> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.게임시작눌림();
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(100);
      지금 = await this.게임시작눌림();
    }
    return 지금;
  }

  async 아래글(): Promise<string> {
    if ((await this.game.find(로그인화면.아래줄)) === null) return '';
    return 색떼기(await this.game.text(로그인화면.아래줄));
  }

  async 아래글색(): Promise<number[]> {
    return (await this.game.get(로그인화면.아래줄, 'TextMeshProUGUI.color')) as number[];
  }

  async 아래글기다리기(글: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.아래글();
    while (!지금.includes(글) && Date.now() < 끝) {
      await 쉬기(100);
      지금 = await this.아래글();
    }
    return 지금;
  }

  async 버전글(): Promise<string> {
    return this.game.text(로그인화면.버전줄);
  }

  async 공지띠원문(): Promise<string | null> {
    if ((await this.game.find(로그인화면.공지띠)) === null) return null;
    return this.game.text(로그인화면.공지띠);
  }

  async 공지띠글(): Promise<string | null> {
    const 원문 = await this.공지띠원문();
    return 원문 === null ? null : 색떼기(원문);
  }

  async 공지띠뜰때까지(글: string, 한도ms = 90_000): Promise<string | null> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.공지띠글();
    while ((지금 === null || !지금.includes(글)) && Date.now() < 끝) {
      await 쉬기(500);
      지금 = await this.공지띠글();
    }
    return 지금;
  }

  async 공지띠바뀔때까지(앞글: string, 한도ms = 20_000): Promise<string | null> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.공지띠글();
    while (지금 === 앞글 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.공지띠글();
    }
    return 지금;
  }
}
