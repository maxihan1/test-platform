import type { GameDriver } from '@platform/kit';

import { 게임가이드창 } from './menu-guide.page.js';
import { 환경설정창 } from './menu-setting.page.js';
import { 인원수선택창 } from './player-count.page.js';

const 캔버스 = '/MainMenu UI Canvas';
const 버튼글 = {
  빠른시작: `${캔버스}/Buttons/QuickStartBtn/Text (TMP)`,
  튜토리얼: `${캔버스}/Buttons/SingleBtn/Text (TMP)`,
  환경설정: `${캔버스}/Buttons/SettingBtn/Text (TMP)`,
  게임종료: `${캔버스}/Buttons/ExitBtn/Text (TMP)`,
} as const;

export type 메뉴버튼 = keyof typeof 버튼글;

export type 조작안내 = { 이동: string; 선택키: string; 선택: string; 취소키: string; 취소: string };

type 장면드라이버 = GameDriver & { scenes(): Promise<{ active: string }> };

export class 메인메뉴화면 {
  static readonly 주소 = 'game:MainMenu';

  constructor(private readonly game: GameDriver) {}

  private async 켜졌나(주소: string): Promise<boolean> {
    const 목록 = await this.game.findAll(주소).catch(() => []);
    return 목록.some((o) => o.active !== false);
  }

  async 열기(한도 = 10_000): Promise<void> {
    await this.game.waitFor('QuickStartBtn', { timeoutMs: 한도 });
  }

  async 메인메뉴인가(한도 = 10_000): Promise<boolean> {
    return this.game.waitFor('QuickStartBtn', { timeoutMs: 한도 }).then(
      () => true,
      () => false,
    );
  }

  async 장면읽기(): Promise<string> {
    return (await (this.game as 장면드라이버).scenes()).active;
  }

  async 장면이바뀔때까지(한도 = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도;
    for (;;) {
      const 장면 = await this.장면읽기();
      if (장면 !== 'MainMenu') return 장면;
      if (Date.now() >= 끝) throw new Error(`${한도 / 1000}초 안에 장면이 MainMenu 에서 바뀌지 않았습니다`);
      await new Promise<void>((r) => setTimeout(r, 100));
    }
  }

  async 버튼글읽기(버튼: 메뉴버튼): Promise<string> {
    return this.game.text(버튼글[버튼]);
  }

  async 버튼글들읽기(): Promise<string[]> {
    const 글들: string[] = [];
    for (const 버튼 of Object.keys(버튼글) as 메뉴버튼[]) 글들.push(await this.버튼글읽기(버튼));
    return 글들;
  }

  async Q글읽기(): Promise<string> {
    return this.game.text(`${캔버스}/Btn_GameGuide/Keyboard/Text`);
  }

  async 판번호읽기(): Promise<string> {
    return this.game.text('Version');
  }

  async 조작안내읽기(): Promise<조작안내> {
    return {
      이동: await this.game.text(`${캔버스}/Keyboard_Bot/Move/txt`),
      선택키: await this.game.text(`${캔버스}/Keyboard_Bot/Select/KeyText`),
      선택: await this.game.text(`${캔버스}/Keyboard_Bot/Select/txt`),
      취소키: await this.game.text(`${캔버스}/Keyboard_Bot/Cancel/KeyText`),
      취소: await this.game.text(`${캔버스}/Keyboard_Bot/Cancel/txt`),
    };
  }

  async 조작안내글들읽기(): Promise<string[]> {
    const 안내 = await this.조작안내읽기();
    return [안내.이동, `${안내.선택키} ${안내.선택}`, `${안내.취소키} ${안내.취소}`];
  }

  async 패드조작안내읽기(): Promise<string[]> {
    return [
      await this.game.text(`${캔버스}/Gamepad_Bot/Nintendo_L/txt`),
      await this.game.text(`${캔버스}/Gamepad_Bot/Nintendo_A/txt`),
      await this.game.text(`${캔버스}/Gamepad_Bot/Nintendo_B/txt`),
    ];
  }

  async 아래안내그림읽기(): Promise<'키보드' | '패드' | '없음' | '둘다'> {
    const 키보드 = await this.켜졌나(`${캔버스}/Keyboard_Bot`);
    const 패드 = await this.켜졌나(`${캔버스}/Gamepad_Bot`);
    if (키보드 && 패드) return '둘다';
    return 키보드 ? '키보드' : 패드 ? '패드' : '없음';
  }

  async 가이드버튼그림읽기(): Promise<'키보드' | '패드' | '없음' | '둘다'> {
    const 키보드 = await this.켜졌나(`${캔버스}/Btn_GameGuide/Keyboard`);
    const 패드 = await this.켜졌나(`${캔버스}/Btn_GameGuide/Nintendo`);
    if (키보드 && 패드) return '둘다';
    return 키보드 ? '키보드' : 패드 ? '패드' : '없음';
  }

  async 아래안내그림될때까지(그림: '키보드' | '패드', 한도 = 10_000): Promise<void> {
    const 끝 = Date.now() + 한도;
    for (;;) {
      if ((await this.아래안내그림읽기()) === 그림) return;
      if (Date.now() >= 끝) throw new Error(`${한도 / 1000}초 안에 아래 조작 안내 그림이 「${그림}」이 되지 않았습니다`);
      await new Promise<void>((r) => setTimeout(r, 100));
    }
  }

  async 패드종류읽기(): Promise<string> {
    return (await this.game.pad()).type;
  }

  async 패드로아래누르기(): Promise<void> {
    await this.game.key('Pad.Down');
  }

  async 키보드로오른쪽누르기(): Promise<void> {
    await this.game.key('RightArrow');
  }

  async 빠른시작누르기(한도 = 10_000): Promise<인원수선택창> {
    await this.game.click('QuickStartBtn');
    const 창 = new 인원수선택창(this.game);
    if (!(await 창.열릴때까지(한도))) throw new Error(`「빠른시작」을 눌렀는데 ${한도 / 1000}초 안에 「인원수 선택」 창이 뜨지 않았습니다`);
    return 창;
  }

  async 튜토리얼누르기(): Promise<void> {
    await this.game.click('SingleBtn');
  }

  async 환경설정누르기(한도 = 10_000): Promise<환경설정창> {
    await this.game.click('SettingBtn');
    const 창 = new 환경설정창(this.game);
    if (!(await 창.열릴때까지(한도))) throw new Error(`「환경설정」을 눌렀는데 ${한도 / 1000}초 안에 「환경설정」 창이 뜨지 않았습니다`);
    return 창;
  }

  async Q누르기(한도 = 10_000): Promise<게임가이드창> {
    await this.game.click('Btn_GameGuide');
    const 창 = new 게임가이드창(this.game);
    if (!(await 창.열릴때까지(한도))) throw new Error(`「Q」를 눌렀는데 ${한도 / 1000}초 안에 게임 가이드 창이 뜨지 않았습니다`);
    return 창;
  }
}
