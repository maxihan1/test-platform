import type { GameDriver } from '@platform/kit';

const 창뿌리 = '/BossRoomHudCanvas/EndingUIRoot/EndingUI';
const 진글자리 = `${창뿌리}/Def/Txt`;
const 이긴글자리 = `${창뿌리}/Victory/Txt`;
const 결과줄 = `${창뿌리}/RivalryResult`;
const 끝안내자리 = '//*[@name=CeremonyContinueGuide]';
const 끝연출뿌리 = '/RivalryCeremony(Clone)';
const 캐릭터선택뿌리 = '/CharSelectLocal UI Canvas';

const 칸들 = ['Cell_Direct', 'Cell_Plant', 'Cell_MiddleBoss', 'Cell_Boss', 'Cell_Total'];
const 태그뗀 = (글: string): string => 글.replace(/<[^>]*>/g, '').trim();

export type 결과칸 = '직접 처치' | '식물 처치' | '중간 보스' | '보스' | '총점';

const 칸순서: 결과칸[] = ['직접 처치', '식물 처치', '중간 보스', '보스', '총점'];

export class 결과창 {
  static readonly 주소 = 'game:BossRoom3/BossRoomHudCanvas/EndingUIRoot/EndingUI';

  constructor(private readonly game: GameDriver) {}

  끝연출떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(끝안내자리, { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 끝연출계속안내글(): Promise<string> {
    const 안내 = await this.game.find(끝안내자리);
    if (안내 === null) throw new Error('끝 연출 「Enter 계속」 안내가 떠 있지 않습니다');
    const 키 = (await this.game.text(`${안내.path}/Key`)).trim();
    const 글 = (await this.game.text(`${안내.path}/Label`)).trim();
    return `${키} ${글}`;
  }

  async 끝연출받침대있나(번호 = 0): Promise<boolean> {
    return (await this.game.find(`${끝연출뿌리}/Stage/Pillars/Pillar${번호}`)) !== null;
  }

  async 끝연출점수들(): Promise<string[]> {
    const 모두 = await this.game.findAll('//*[@name=ScoreLabel]');
    const 글들: string[] = [];
    for (const o of 모두) {
      if (o.active === false) continue;
      const 글 = 태그뗀(await this.game.text(o.path));
      if (글 !== '') 글들.push(글);
    }
    return 글들;
  }

  async 끝연출등수들(): Promise<string[]> {
    const 모두 = await this.game.findAll('//*[@name=RankLabel]');
    const 글들: string[] = [];
    for (const o of 모두) {
      if (o.active === false) continue;
      const 글 = 태그뗀(await this.game.text(o.path));
      if (글 !== '') 글들.push(글);
    }
    return 글들;
  }

  async 받침대등수(번호: number): Promise<string | null> {
    const 찾음 = (await this.game.findAll('//*[@name=RankLabel]')).find((o) => o.active !== false && o.path.includes(`/Pillar${번호}/`));
    if (!찾음) return null;
    return 태그뗀(await this.game.text(찾음.path));
  }

  async 결과글(): Promise<string> {
    for (const 주소 of [진글자리, 이긴글자리]) {
      const 글 = 태그뗀(await this.game.text(주소).catch(() => ''));
      if (글 !== '') return 글;
    }
    return '';
  }

  결과창떴나(한도ms = 10_000): Promise<boolean> {
    return Promise.any([
      this.game.waitFor(진글자리, { text: '패 배', timeoutMs: 한도ms }),
      this.game.waitFor(이긴글자리, { text: '승 리', timeoutMs: 한도ms }),
    ]).then(() => true, () => false);
  }

  async 끝연출에서엔터(한도ms = 20_000): Promise<void> {
    if (await this.결과창떴나(500)) return;
    await this.끝연출떴나(30_000);
    const 끝 = Date.now() + 한도ms;
    while (!(await this.결과창떴나(1_500))) {
      if (Date.now() >= 끝) throw new Error(`끝 연출에서 Enter 를 쳐도 결과 창이 ${한도ms}ms 안에 뜨지 않았습니다`);
      await this.game.key('Return');
    }
  }

  async 칸이름들(): Promise<string[]> {
    const 글들: string[] = [];
    for (const 칸 of 칸들) 글들.push((await this.game.text(`${결과줄}/Header/${칸}/Label`)).trim());
    return 글들;
  }

  async 칸값(칸: 결과칸, 줄 = 0): Promise<string> {
    const 자리 = 칸들[칸순서.indexOf(칸)];
    return (await this.game.text(`${결과줄}/Row${줄}/${자리}/Value`)).trim();
  }

  async 칸값들(줄 = 0): Promise<string[]> {
    const 글들: string[] = [];
    for (const 칸 of 칸순서) 글들.push(await this.칸값(칸, 줄));
    return 글들;
  }

  async 클리어타임칸이름(): Promise<string> {
    return (await this.game.text(`${결과줄}/ClearTimeRow/Label`)).trim();
  }

  async 클리어타임글(): Promise<string> {
    return (await this.game.text('ClearTimeText')).trim();
  }

  async 클리어타임초(): Promise<number> {
    const 글 = (await this.클리어타임글()).match(/^(\d+):(\d+(\.\d+)?)$/);
    if (!글) return NaN;
    return Number(글[1]) * 60 + Number(글[2]);
  }

  async 내순위칸이름(): Promise<string> {
    return (await this.game.text('MyRankLabel')).trim();
  }

  async 내순위값(): Promise<string> {
    return (await this.game.text('MyRankValue')).trim();
  }

  async 최고기록칸이름(): Promise<string> {
    return (await this.game.text('MyBestLabel')).trim();
  }

  async 최고기록값(): Promise<string> {
    return (await this.game.text('MyBestValue')).trim();
  }

  async 계속안내글(): Promise<string> {
    const 키 = (await this.game.text(`${결과줄}/ContinueGuide/Key`)).trim();
    const 글 = (await this.game.text(`${결과줄}/ContinueGuide/Label`)).trim();
    return `${키} ${글}`;
  }

  async 엔터누르기(): Promise<void> {
    await this.game.key('Return');
  }

  async 캐릭터선택으로(한도ms = 30_000): Promise<void> {
    if (!(await this.결과창떴나(500))) await this.끝연출에서엔터();
    await this.game.key('Return');
    await this.game.waitFor(캐릭터선택뿌리, { timeoutMs: 한도ms });
  }
}
