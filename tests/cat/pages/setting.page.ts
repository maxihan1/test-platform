import type { GameDriver } from '@platform/kit';

import { 쉬기 } from '../helpers/move.helper.js';

export type 볼륨줄 = '마스터 볼륨' | '배경 음악' | '효과음';
export type 설정줄 = 볼륨줄 | '언어' | '온라인 랭킹 기록 등록';

const 패널 = '/MainMenu UI Canvas/SettingPanel';
const 내용 = `${패널}/Contents/GamePlayScroll/Viewport/Content/GamePlay`;
const 소리 = `${내용}/Sound/Contents`;

const 줄글 = {
  '마스터 볼륨': `${소리}/Master/Text[0]`,
  '배경 음악': `${소리}/Bgm/Text[0]`,
  효과음: `${소리}/Sfx/Text[0]`,
  언어: `${내용}/Language/Title/Text`,
  '온라인 랭킹 기록 등록': `${내용}/Account/Contents/Submit/Text`,
} as const;

const 볼륨값 = {
  '마스터 볼륨': `${소리}/Master/Text[1]`,
  '배경 음악': `${소리}/Bgm/Text[1]`,
  효과음: `${소리}/Sfx/Text[1]`,
} as const;

const 태그 = /<[^>]*>/g;

export class 환경설정창 {
  static readonly 주소 = 'game:MainMenu/MainMenu UI Canvas/SettingPanel';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<환경설정창> {
    await game.click('SettingBtn');
    const 창 = new 환경설정창(game);
    if (!(await 창.열릴때까지())) throw new Error('환경설정 창이 열리지 않았다: SettingPanel 이 화면 안으로 오지 않음');
    return 창;
  }

  static 지금(game: GameDriver): 환경설정창 {
    return new 환경설정창(game);
  }

  async 열려있나(): Promise<boolean> {
    const 창 = await this.game.find(패널);
    if (창 === null) return false;
    const 높이 = 창.screen?.[1];
    const 가운데 = 창.rect !== undefined ? 창.rect[1] + 창.rect[3] / 2 : 창.y;
    if (가운데 === undefined) return false;
    return 가운데 > 0 && (높이 === undefined || 가운데 < 높이);
  }

  async 열릴때까지(timeoutMs = 10_000): Promise<boolean> {
    const 끝 = Date.now() + timeoutMs;
    for (;;) {
      if (await this.열려있나()) return true;
      if (Date.now() >= 끝) return false;
    }
  }

  async 열어두기(timeoutMs = 10_000): Promise<boolean> {
    if (!(await this.열려있나())) await this.game.click('SettingBtn');
    return this.열릴때까지(timeoutMs);
  }

  async 닫힐때까지(timeoutMs = 10_000): Promise<boolean> {
    const 끝 = Date.now() + timeoutMs;
    for (;;) {
      if (!(await this.열려있나())) return true;
      if (Date.now() >= 끝) return false;
    }
  }

  async 줄보이나(줄: 설정줄): Promise<boolean> {
    if (!(await this.열려있나())) return false;
    return (await this.game.find(줄글[줄])) !== null;
  }

  async 토글보이나(): Promise<boolean> {
    if (!(await this.열려있나())) return false;
    return (await this.game.find('Toggle')) !== null;
  }

  async 줄이름(줄: 설정줄): Promise<string> {
    return (await this.game.text(줄글[줄])).replace(태그, '');
  }

  async 볼륨글(줄: 볼륨줄): Promise<string> {
    return this.game.text(볼륨값[줄]);
  }

  async 볼륨이바뀔때까지(줄: 볼륨줄, 앞: string, timeoutMs = 5_000): Promise<string> {
    const 끝 = Date.now() + timeoutMs;
    for (;;) {
      const 지금 = await this.볼륨글(줄);
      if (지금 !== 앞 || Date.now() >= 끝) return 지금;
    }
  }

  async 배경음악줄로옮기기(): Promise<void> {
    await this.game.key('DownArrow', { duration: 0.15 });
    await 쉬기(300);
  }

  async 왼쪽누르기(): Promise<void> {
    await this.game.key('LeftArrow', { duration: 0.15 });
    await 쉬기(300);
  }

  async 오른쪽누르기(): Promise<void> {
    await this.game.key('RightArrow', { duration: 0.15 });
    await 쉬기(300);
  }

  async 닫기(): Promise<void> {
    await this.game.key('Escape', { duration: 0.15 });
  }
}
