import type { GameDriver } from '@platform/kit';

import { 쉬기, 장면이름 } from '../helpers/move.helper.js';

const 창 = '/BossRoomHudCanvas/EndingUIRoot/EndingUI';
const 표 = `${창}/RivalryResult`;
const 제목 = `${창}/Def/Txt`;
const 받침대안내 = "//*[@name='CeremonyContinueGuide']";
const 캐릭터선택칸 = '/CharSelectLocal UI Canvas/Hud/Seats/CharSelectSeatPanel';

const 칸주소 = {
  '직접 처치': `${표}/Header/Cell_Direct/Label`,
  '식물 처치': `${표}/Header/Cell_Plant/Label`,
  '중간 보스': `${표}/Header/Cell_MiddleBoss/Label`,
  보스: `${표}/Header/Cell_Boss/Label`,
  총점: `${표}/Header/Cell_Total/Label`,
  '클리어 타임': `${표}/ClearTimeRow/Label`,
  '내 순위': 'MyRankLabel',
  '최고 기록': 'MyBestLabel',
} as const;

const 내줄주소 = {
  '직접 처치': `${표}/Row0/Cell_Direct/Value`,
  '식물 처치': `${표}/Row0/Cell_Plant/Value`,
  '중간 보스': `${표}/Row0/Cell_MiddleBoss/Value`,
  보스: `${표}/Row0/Cell_Boss/Value`,
  총점: `${표}/Row0/Cell_Total/Value`,
} as const;

export type 결과칸머리 = keyof typeof 칸주소;
export type 내줄칸 = keyof typeof 내줄주소;

const 태그뗀 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();

export class 결과창 {
  static readonly 주소 = 'game:*/BossRoomHudCanvas/EndingUIRoot/EndingUI';

  private constructor(private readonly game: GameDriver) {}

  static async 지금(game: GameDriver): Promise<결과창> {
    await game.waitFor(창, { timeoutMs: 30_000 });
    return new 결과창(game);
  }

  async 받침대안내보이나(): Promise<boolean> {
    return (await this.game.find(받침대안내)) !== null;
  }

  async 받침대안내글(): Promise<string> {
    const 키 = await this.game.text(`${받침대안내}//*[@name='Key']`);
    const 글 = await this.game.text(`${받침대안내}//*[@name='Label']`);
    return `${태그뗀(키)} ${태그뗀(글)}`;
  }

  async 결과창열기(한도초 = 10): Promise<boolean> {
    await this.game.key('Return', { duration: 0.15 });
    return this.제목이뜰때까지(한도초);
  }

  async 결과창까지(판끝한도초 = 180): Promise<boolean> {
    if (await this.제목이뜰때까지(1)) return true;
    const 끝 = Date.now() + 판끝한도초 * 1000;
    while (String(await this.game.get('/Lumikantle', 'Lumikantle.IsGameOver')).toLowerCase() !== 'true') {
      if (Date.now() >= 끝) return false;
      await 쉬기(1000);
    }
    await this.game.waitFor(받침대안내, { timeoutMs: 30_000 });
    return this.결과창열기(15);
  }

  async 제목이뜰때까지(한도초 = 10): Promise<boolean> {
    const 끝 = Date.now() + 한도초 * 1000;
    for (;;) {
      if ((await this.game.find(내줄주소.총점)) !== null && (await this.제목글()) !== '') return true;
      if (Date.now() >= 끝) return false;
      await 쉬기(300);
    }
  }

  async 제목글(): Promise<string> {
    return 태그뗀(await this.game.text(제목));
  }

  async 칸머리보이나(칸: 결과칸머리, 한도초 = 10): Promise<boolean> {
    return this.game.waitFor(칸주소[칸], { timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
  }

  async 칸머리글(칸: 결과칸머리): Promise<string> {
    return 태그뗀(await this.game.text(칸주소[칸]));
  }

  async 칸머리글들(): Promise<string> {
    const 글들: string[] = [];
    for (const 칸 of Object.keys(칸주소) as 결과칸머리[]) 글들.push(await this.칸머리글(칸));
    return 글들.join(' ');
  }

  async 내줄값(칸: 내줄칸): Promise<string> {
    return 태그뗀(await this.game.text(내줄주소[칸]));
  }

  async 클리어타임글(): Promise<string> {
    return 태그뗀(await this.game.text('ClearTimeText'));
  }

  async 내순위값(): Promise<string> {
    return 태그뗀(await this.game.text('MyRankValue'));
  }

  async 최고기록값(): Promise<string> {
    return 태그뗀(await this.game.text('MyBestValue'));
  }

  async 캐릭터선택으로넘기기(한도초 = 30): Promise<boolean> {
    const 끝 = Date.now() + 한도초 * 1000;
    while (Date.now() < 끝) {
      if ((await 장면이름(this.game)) !== 'CharSelectLocal') await this.game.key('Return', { duration: 0.15 });
      if (await this.game.waitFor(캐릭터선택칸, { timeoutMs: 8_000 }).then(() => true, () => false)) return true;
    }
    return false;
  }
}
