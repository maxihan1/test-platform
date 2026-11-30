import type { GameDriver } from '@platform/kit';

import { 일시정지가이드창 } from './pause-guide.page.js';
import { 일시정지환경설정창 } from './pause-setting.page.js';

async function 로딩이걷힐때까지(game: GameDriver, 한도ms = 30_000): Promise<void> {
  const 끝 = Date.now() + 한도ms;
  while (Date.now() < 끝) {
    const 가림 = await game.get('/LoadingScreen', 'CanvasGroup.blocksRaycasts').catch(() => false);
    if (String(가림) !== 'true') return;
    await new Promise<void>((r) => setTimeout(r, 200));
  }
}

const 창뿌리 = '/BossRoomHudCanvas/PauseRootPanel/PauseWindow';
const 단추줄 = `${창뿌리}/ButtonsLayout`;

const 단추주소: Record<string, string> = {
  돌아가기: `${단추줄}/ToReturnBtn`,
  '게임 가이드': `${단추줄}/ToGuideBtn`,
  환경설정: `${단추줄}/ToSettingBtn`,
  로비: `${단추줄}/ToCharSelectBtn`,
  메인메뉴: `${단추줄}/ToMainBtn`,
};

export type 일시정지단추 = '돌아가기' | '게임 가이드' | '환경설정' | '로비' | '메인메뉴';

export class 일시정지창 {
  static readonly 주소 = 'game:*/BossRoomHudCanvas/PauseRootPanel/PauseWindow';

  constructor(private readonly game: GameDriver) {}

  async 열기(한도ms = 10_000): Promise<void> {
    await this.game.key('Escape');
    await this.game.waitFor(창뿌리, { timeoutMs: 한도ms });
  }

  떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(창뿌리, { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  닫혔나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(창뿌리, { gone: true, timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async Esc로닫기(한도ms = 10_000): Promise<void> {
    await this.game.key('Escape');
    await this.game.waitFor(창뿌리, { gone: true, timeoutMs: 한도ms });
  }

  private 주소(이름: string): string {
    const 주소 = 단추주소[이름];
    if (!주소) throw new Error(`일시정지 창에 「${이름}」 단추 주소가 없습니다`);
    return 주소;
  }

  async 단추있나(이름: string): Promise<boolean> {
    return (await this.game.find(this.주소(이름))) !== null;
  }

  async 단추글(이름: string): Promise<string> {
    return (await this.game.text(`${this.주소(이름)}/Text (TMP)`)).trim();
  }

  async 보이는단추글들(): Promise<string[]> {
    const 글들: string[] = [];
    for (const 이름 of Object.keys(단추주소)) {
      if (await this.단추있나(이름)) 글들.push(await this.단추글(이름));
    }
    return 글들;
  }

  async 누르기(이름: string): Promise<void> {
    await 로딩이걷힐때까지(this.game);
    await this.game.click(this.주소(이름));
  }

  async 게임가이드열기(): Promise<일시정지가이드창> {
    await this.누르기('게임 가이드');
    const 창 = new 일시정지가이드창(this.game);
    await 창.열릴때까지();
    return 창;
  }

  async 환경설정열기(): Promise<일시정지환경설정창> {
    await this.누르기('환경설정');
    const 창 = new 일시정지환경설정창(this.game);
    await 창.열릴때까지();
    return 창;
  }

  async 조작안내(): Promise<{ 이동: string; 선택키: string; 선택글: string; 취소키: string; 취소글: string }> {
    const 줄 = `${창뿌리}/Keyboard_Bot`;
    return {
      이동: (await this.game.text(`${줄}/Move/txt`)).trim(),
      선택키: (await this.game.text(`${줄}/Select/KeyText`)).trim(),
      선택글: (await this.game.text(`${줄}/Select/txt`)).trim(),
      취소키: (await this.game.text(`${줄}/Cancel/KeyText`)).trim(),
      취소글: (await this.game.text(`${줄}/Cancel/txt`)).trim(),
    };
  }

  async 조작안내글들(): Promise<string[]> {
    const 안내 = await this.조작안내();
    return [안내.이동, `${안내.선택키} ${안내.선택글}`, `${안내.취소키} ${안내.취소글}`];
  }
}
