import type { GameDriver } from '@platform/kit';

import { 로딩가림이걷힐때까지 } from '../helpers/move.helper.js';

const 창 = '/BossRoomHudCanvas/PauseRootPanel/PauseWindow';
const 버튼칸 = `${창}/ButtonsLayout`;
const 안내칸 = `${창}/Keyboard_Bot`;
const 가이드창 = '/BossRoomHudCanvas/PauseRootPanel/GuideBook';
const 환경설정창 = '/BossRoomHudCanvas/PauseRootPanel/SettingPanel';

const 버튼 = {
  돌아가기: 'ToReturnBtn',
  게임가이드: 'ToGuideBtn',
  환경설정: 'ToSettingBtn',
  로비: 'ToCharSelectBtn',
  메인메뉴: 'ToMainBtn',
} as const;

export type 멈춤창버튼 = keyof typeof 버튼;

const 태그뗀 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();

export class 멈춤창 {
  static readonly 주소 = 'game:*/BossRoomHudCanvas/PauseRootPanel/PauseWindow';

  private constructor(private readonly game: GameDriver) {}

  static async 지금(game: GameDriver): Promise<멈춤창> {
    await game.waitFor(창, { timeoutMs: 10_000 });
    return new 멈춤창(game);
  }

  static 붙기(game: GameDriver): 멈춤창 {
    return new 멈춤창(game);
  }

  async 열렸나(): Promise<boolean> {
    return (await this.game.find(창)) !== null;
  }

  async 열릴때까지(한도초 = 10): Promise<boolean> {
    return this.game.waitFor(창, { timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
  }

  async 닫힐때까지(한도초 = 10): Promise<boolean> {
    return this.game.waitFor(창, { gone: true, timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
  }

  async 버튼글들(): Promise<string> {
    const 글들: string[] = [];
    for (const 이름 of Object.values(버튼)) 글들.push(태그뗀(await this.game.text(`${버튼칸}/${이름}/Text (TMP)`)));
    return 글들.join(' ');
  }

  async 버튼글(이름: 멈춤창버튼): Promise<string> {
    return 태그뗀(await this.game.text(`${버튼칸}/${버튼[이름]}/Text (TMP)`));
  }

  async 안내글(): Promise<string> {
    const 글 = async (경로: string): Promise<string> => 태그뗀(await this.game.text(`${안내칸}/${경로}`));
    const 선택 = `${await 글('Select/KeyText')} ${await 글('Select/txt')}`;
    const 취소 = `${await 글('Cancel/KeyText')} ${await 글('Cancel/txt')}`;
    return [선택, 취소].join(' · ');
  }

  async 이동안내글(): Promise<string> {
    return 태그뗀(await this.game.text(`${안내칸}/Move/txt`));
  }

  async 누르기(이름: 멈춤창버튼): Promise<void> {
    await 로딩가림이걷힐때까지(this.game);
    await this.game.click(버튼[이름]);
  }

  async 돌아가기누르기(): Promise<boolean> {
    await this.누르기('돌아가기');
    return this.닫힐때까지();
  }

  async 취소키로닫기(): Promise<boolean> {
    await this.game.key('Escape', { duration: 0.15 });
    return this.닫힐때까지();
  }

  async 환경설정창이떴나(): Promise<boolean> {
    return (await this.game.find(환경설정창)) !== null;
  }

  async 환경설정창이뜰때까지(한도초 = 10): Promise<boolean> {
    return this.game.waitFor(환경설정창, { timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
  }

  async 가이드창이뜰때까지(한도초 = 10): Promise<boolean> {
    return this.game.waitFor(가이드창, { timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
  }

  async 가이드창닫기(한도초 = 10): Promise<void> {
    await this.game.key('Escape', { duration: 0.15 });
    try {
      await this.game.waitFor(가이드창, { gone: true, timeoutMs: 한도초 * 1000 });
      await this.game.waitFor(창, { timeoutMs: 한도초 * 1000 });
    } catch (오류) {
      throw new Error(`판 안 게임 가이드 창이 Esc 로 닫혀 [멈춤] 창으로 돌아오지 않았다: ${String(오류)}`);
    }
  }
}
