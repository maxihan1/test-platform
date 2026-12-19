import type { GameDriver } from '@platform/kit';

import { 색떼기 } from '../components/hud-window.component.js';

const 자리 = (자리번호: number): string => `/CharacterSelectCanvas/PlayerSeats/PlayerSeat (${String(자리번호)})/AnimationContainer`;
const 준비버튼글 = '/CharacterSelectCanvas/ClassInfoBox/DecorativeFrame/Ready Btn/Text (TMP)';
const 시작안내 = '/CharacterSelectCanvas/SessionEndingSplash/Text (TMP)';
const 불러오는화면 = '/LoadingScreen';
const 불러오는글 = '/LoadingScreen/LoadingScreenPanel/Title Text (TMP)';
const 입장안내 = '/CharacterSelectCanvas/MessageWindow/Mask/MessageFeed/MessageSlot(Clone)/AnimatedMessageBox/Text (TMP)';

export class 로비화면 {
  static readonly 주소 = 'game:CharSelect';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<로비화면> {
    await game.waitFor('Ready Btn', { timeoutMs: 30_000 });
    return new 로비화면(game);
  }

  async 제목(): Promise<string> {
    return 색떼기(await this.game.text('TitleText (TMP)'));
  }

  async 접속인원글(): Promise<string> {
    return 색떼기(await this.game.text('/CharacterSelectCanvas/NumPlayersBox/Text (TMP)'));
  }

  async 정보상자인사(): Promise<string> {
    return 색떼기(await this.game.text('Player'));
  }

  async 정보상자안내(): Promise<string> {
    return 색떼기(await this.game.text('Class instr (TMP)'));
  }

  async 고른직업(): Promise<string | null> {
    const 글 = await this.game.find('CurrentClass (TMP)');
    return 글 === null ? null : 색떼기(글.text);
  }

  async 자리이름들(자리번호: number): Promise<string[]> {
    return (await this.game.findAll(`${자리(자리번호)}/PlayerName (TMP)`)).map((글) => 색떼기(글.text)).filter((글) => 글 !== '');
  }

  async 자리버튼켜짐(자리번호: number): Promise<boolean> {
    const 버튼 = await this.game.find(`${자리(자리번호)}/ClickInteract`);
    if (버튼 === null) throw new Error(`로비에서 ${String(자리번호)}번 영웅 자리 버튼을 못 찾았다`);
    return 버튼.interactable !== false;
  }

  async 준비버튼이름(): Promise<string> {
    return 색떼기(await this.game.text(준비버튼글));
  }

  async 준비버튼켜짐(): Promise<boolean> {
    const 버튼 = await this.game.find('Ready Btn');
    if (버튼 === null) throw new Error('로비에서 [준비!] 버튼을 못 찾았다');
    return 버튼.interactable !== false;
  }

  async 준비누르기(): Promise<void> {
    const 앞글 = await this.준비버튼이름();
    await this.game.click('Ready Btn');
    const 끝 = Date.now() + 5_000;
    while (Date.now() < 끝) {
      const 지금 = await this.game.find(준비버튼글);
      if (지금 === null || 색떼기(지금.text) !== 앞글) return;
      if ((await this.game.find(시작안내)) !== null) return;
    }
  }

  async 시작안내기다리기(한도초 = 10): Promise<string> {
    await this.game.waitFor(시작안내, { timeoutMs: 한도초 * 1000 });
    const 글 = await this.game.find(시작안내);
    if (글 === null) throw new Error('로비 시작 안내가 뜬 뒤 읽기 전에 사라졌다');
    return 색떼기(글.text).replace(/\s*\n\s*/g, ' ');
  }

  async 입장안내글들(): Promise<string[]> {
    return (await this.game.findAll(입장안내)).map((글) => 색떼기(글.text)).filter((글) => 글 !== '');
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

  async 자리누르기(자리번호: number): Promise<void> {
    await this.game.click(`${자리(자리번호)}/ClickInteract`);
  }

  async 자리바탕켜짐(자리번호: number): Promise<boolean> {
    return (await this.game.find(`${자리(자리번호)}/ActiveBkgnd`)) !== null;
  }

  async 자리체크보이나(자리번호: number): Promise<boolean> {
    return (await this.game.find(`${자리(자리번호)}/Checkmark`)) !== null;
  }

  async 자리빛보이나(자리번호: number): Promise<boolean> {
    return (await this.game.find(`${자리(자리번호)}/Glow`)) !== null;
  }

  async 불러오는중글(한도초 = 15): Promise<string> {
    const 끝 = Date.now() + 한도초 * 1000;
    let 투명도 = 0;
    while (Date.now() < 끝) {
      투명도 = Number(await this.game.get(불러오는화면, 'CanvasGroup.alpha'));
      if (투명도 > 0) return 색떼기(await this.game.text(불러오는글));
    }
    throw new Error(`불러오는 화면이 ${String(한도초)}초 안에 안 보였다 · 마지막 투명도 ${String(투명도)}`);
  }
}
