import type { GameDriver } from '@platform/kit';

import { 캐릭터선택화면 } from './char-select.page.js';

type 장면읽는드라이버 = GameDriver & { scenes(): Promise<{ active: string }> };

const 쉬기 = (ms: number): Promise<void> => new Promise((끝) => setTimeout(끝, ms));

export class 알림창 {
  static readonly 주소 = 'game:CharSelectLocal/CharSelectLocal UI Canvas/popup';

  private static readonly 뿌리 = '/CharSelectLocal UI Canvas/popup';
  private static readonly 제목 = '/CharSelectLocal UI Canvas/popup/Title/text';
  private static readonly 안내 = '//*[@name=popup]//*[@name=content]';
  private static readonly 취소버튼 = '/CharSelectLocal UI Canvas/popup/Btn/Cancel';
  private static readonly 취소글 = '/CharSelectLocal UI Canvas/popup/Btn/Cancel/text';
  private static readonly 확인버튼 = '/CharSelectLocal UI Canvas/popup/Btn/Confirm';
  private static readonly 확인글 = '/CharSelectLocal UI Canvas/popup/Btn/Confirm/text';

  constructor(private readonly game: GameDriver) {}

  async 떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(알림창.뿌리, { timeoutMs: 한도ms }).then(
      () => true,
      () => false,
    );
  }

  async 닫혔나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(알림창.뿌리, { gone: true, timeoutMs: 한도ms }).then(
      () => true,
      () => false,
    );
  }

  async 열기(한도ms = 10_000): Promise<void> {
    await this.game.waitFor(알림창.뿌리, { timeoutMs: 한도ms });
  }

  async 띄우기(Esc최대번 = 5, 한번당한도ms = 2_500): Promise<void> {
    for (let i = 0; i < Esc최대번; i++) {
      if (await this.떴나(i === 0 ? 300 : 한번당한도ms)) return;
      await this.game.key('Escape');
      if (await this.떴나(한번당한도ms)) return;
    }
    throw new Error(`Esc 를 ${Esc최대번}번 눌러도 알림 창이 뜨지 않았습니다 (${알림창.주소})`);
  }

  async 제목읽기(): Promise<string> {
    return this.game.text(알림창.제목);
  }

  async 안내글읽기(): Promise<string> {
    return this.game.text(알림창.안내);
  }

  async 취소글읽기(): Promise<string> {
    return this.game.text(알림창.취소글);
  }

  async 확인글읽기(): Promise<string> {
    return this.game.text(알림창.확인글);
  }

  async 취소보이나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(알림창.취소버튼, { timeoutMs: 한도ms }).then(
      () => true,
      () => false,
    );
  }

  async 확인보이나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(알림창.확인버튼, { timeoutMs: 한도ms }).then(
      () => true,
      () => false,
    );
  }

  async 취소누르기(한도ms = 10_000): Promise<캐릭터선택화면> {
    await this.game.click(알림창.취소버튼);
    if (!(await this.닫혔나(한도ms))) throw new Error(`「취소」를 눌러도 알림 창이 ${한도ms / 1000}초 안에 닫히지 않았습니다 (${알림창.주소})`);
    const 화면 = new 캐릭터선택화면(this.game);
    await 화면.열기(한도ms);
    return 화면;
  }

  async 확인누르기(한도ms = 15_000): Promise<void> {
    await this.game.click(알림창.확인버튼);
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      if ((await (this.game as 장면읽는드라이버).scenes()).active === 'MainMenu') return;
      if (Date.now() >= 끝) throw new Error(`「확인」을 눌러도 장면이 ${한도ms / 1000}초 안에 MainMenu 로 바뀌지 않았습니다 (${알림창.주소})`);
      await 쉬기(200);
    }
  }
}
