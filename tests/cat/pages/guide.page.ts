import type { GameDriver } from '@platform/kit';

export type 장번호 = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const 책 = '/MainMenu UI Canvas/GuideBook';
const 목차줄 = ['Row01Label', 'Row02Label', 'Row03Label', 'Row04Label', 'Row05Label', 'Row06Label', 'Row07Label'] as const;
const 탭 = { 1: 'Tab01', 2: 'Tab02', 3: 'Tab03', 4: 'Tab04', 5: 'Tab05', 6: 'Tab06', 7: 'Tab07' } as const;
const 장 = {
  1: `${책}/Chapter01`,
  2: `${책}/Chapter02`,
  3: `${책}/Chapter03`,
  4: `${책}/Chapter04`,
  5: `${책}/Chapter05`,
  6: `${책}/Chapter06`,
  7: `${책}/Chapter07`,
} as const;
const 안내 = {
  이동: 'LegendMoveLabel',
  쪽넘기기: 'LegendPageLabel',
  펼치기키: `${책}/TocLegend/LegendKeyboard/LegendOpen/LegendOpenIcon/KeyText`,
  펼치기: 'LegendOpenLabel',
  닫기키: `${책}/TocLegend/LegendKeyboard/LegendClose/LegendCloseIcon/KeyText`,
  닫기: 'LegendCloseLabel',
} as const;

export class 게임가이드창 {
  static readonly 주소 = 'game:MainMenu/MainMenu UI Canvas/GuideBook';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<게임가이드창> {
    await game.key('Q', { duration: 0.15 });
    return 게임가이드창.지금(game);
  }

  static async 지금(game: GameDriver): Promise<게임가이드창> {
    await game.waitFor(책);
    await game.waitFor('TocRibbonText');
    return new 게임가이드창(game);
  }

  async 목차제목글(): Promise<string> {
    return this.game.text('TocRibbonText');
  }

  async 목차글(): Promise<string> {
    const 글들: string[] = [];
    for (const 줄 of 목차줄) 글들.push(await this.game.text(줄));
    return 글들.join(' · ');
  }

  async 아래안내글(): Promise<string> {
    const 이동 = await this.game.text(안내.이동);
    const 쪽 = await this.game.text(안내.쪽넘기기);
    const 펼치기 = `${await this.game.text(안내.펼치기키)} ${await this.game.text(안내.펼치기)}`;
    const 닫기 = `${await this.game.text(안내.닫기키)} ${await this.game.text(안내.닫기)}`;
    return [이동, 쪽, 펼치기, 닫기].join(' · ');
  }

  async 탭누르기(번호: 장번호): Promise<void> {
    await this.game.click(탭[번호]);
  }

  async 장보이나(번호: 장번호): Promise<boolean> {
    return (await this.game.find(장[번호])) !== null;
  }

  async 장이뜰때까지(번호: 장번호, timeoutMs = 10_000): Promise<boolean> {
    return this.game.waitFor(장[번호], { timeoutMs }).then(() => true, () => false);
  }

  async 목차로돌아가기(): Promise<void> {
    await this.game.key('Escape', { duration: 0.15 });
  }

  async 목차로돌아왔나(timeoutMs = 5_000): Promise<boolean> {
    return this.game.waitFor('TocRibbonText', { timeoutMs }).then(() => true, () => false);
  }

  async 닫기(): Promise<void> {
    await this.game.key('Escape', { duration: 0.15 });
  }

  async 닫힐때까지(timeoutMs = 10_000): Promise<boolean> {
    return this.game.waitFor(책, { gone: true, timeoutMs }).then(() => true, () => false);
  }
}
