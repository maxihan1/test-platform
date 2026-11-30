import type { GameDriver } from '@platform/kit';

const 창뿌리 = '/BossRoomHudCanvas/PauseRootPanel/GuideBook';
const 줄번호 = ['01', '02', '03', '04', '05', '06', '07'];

export class 일시정지가이드창 {
  static readonly 주소 = 'game:*/BossRoomHudCanvas/PauseRootPanel/GuideBook';

  constructor(private readonly game: GameDriver) {}

  async 열릴때까지(한도ms = 10_000): Promise<void> {
    await this.game.waitFor(창뿌리, { timeoutMs: 한도ms });
  }

  떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(창뿌리, { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  닫혔나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(창뿌리, { gone: true, timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 목차제목(): Promise<string> {
    return (await this.game.text('TocRibbonText')).trim();
  }

  async 목차글들(): Promise<string[]> {
    const 글들: string[] = [];
    for (const 번호 of 줄번호) 글들.push((await this.game.text(`Row${번호}Label`)).trim());
    return 글들;
  }

  async 미리보기제목(): Promise<string> {
    return (await this.game.text('PreviewTitle')).trim();
  }

  async 아래안내글들(): Promise<string[]> {
    const 이름들 = ['LegendMoveLabel', 'LegendPageLabel', 'LegendOpenLabel', 'LegendCloseLabel'];
    const 글들: string[] = [];
    for (const 이름 of 이름들) 글들.push((await this.game.text(이름)).trim());
    return 글들;
  }

  async 장열기(번호: number): Promise<void> {
    const 칸 = 줄번호[번호 - 1];
    if (!칸) throw new Error(`게임 가이드에 ${번호}장이 없습니다`);
    await this.game.click(`Tab${칸}`);
    await this.game.waitFor(`${창뿌리}/Chapter${칸}`);
  }

  async 닫기(한도ms = 10_000): Promise<void> {
    await this.game.key('Escape');
    await this.game.waitFor(창뿌리, { gone: true, timeoutMs: 한도ms });
  }
}
