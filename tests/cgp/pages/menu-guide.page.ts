import type { GameDriver } from '@platform/kit';

const 뿌리 = '/MainMenu UI Canvas/GuideBook';

const 장표식 = ['C01LeftTitle', 'C02PTitle', 'C03LeftTitle', 'C04LeftTitle', 'C05LeftTitle', 'C07LeftTitle', 'C09LeftTitle'] as const;

const 기본조작줄 = [
  { 동작: 'C02PLRow1Label', 키들: [] },
  { 동작: 'C02PLRow2Label', 키들: ['C02PLRow2Kb_Text'] },
  { 동작: 'C02PLRow3Label', 키들: ['C02PLRow3Kb_Text'] },
  { 동작: 'C02PLRow4Label', 키들: ['C02PLRow4Kb_Text'] },
  { 동작: 'C02PLRow5Label', 키들: ['C02PLRow5Kb_Text'] },
  { 동작: 'C02PLRow6Label', 키들: ['C02PLRow6Kb_Text'] },
  { 동작: 'C02PLRow7Label', 키들: ['C02PLRow7Kb_Text'] },
  { 동작: 'C02PRRow1Label', 키들: ['C02PRRow1Kb_Text', 'C02PRRow1Kb2_Text'] },
  { 동작: 'C02PRRow2Label', 키들: ['C02PRRow2Kb'] },
  { 동작: 'C02PRRow3Label', 키들: ['C02PRRow3Kb_Text'] },
  { 동작: 'C02PRRow4Label', 키들: ['C02PRRow4Kb_Text'] },
  { 동작: 'C02PRRow5Label', 키들: ['C02PRRow5Kb_Text'] },
  { 동작: 'C02PRRow6Label', 키들: ['C02PRRow6Kb_Text'] },
] as const;

export type 장번호 = 1 | 2 | 3 | 4 | 5 | 6 | 7;

async function 될때까지(조건: () => Promise<boolean>, 한도: number): Promise<boolean> {
  const 끝 = Date.now() + 한도;
  for (;;) {
    if (await 조건()) return true;
    if (Date.now() >= 끝) return false;
    await new Promise<void>((r) => setTimeout(r, 200));
  }
}

export class 게임가이드창 {
  static readonly 주소 = 'game:MainMenu/MainMenu UI Canvas/GuideBook';

  constructor(private readonly game: GameDriver) {}

  private async 화면안에있나(주소: string): Promise<boolean> {
    const 목록 = await this.game.findAll(주소).catch(() => []);
    return 목록.some((o) => {
      const [가로, 세로] = o.screen ?? [1920, 1080];
      const 안 = (값: number | undefined, 한계: number) => 값 === undefined || (값 >= 0 && 값 <= 한계);
      return o.active !== false && 안(o.x, 가로) && 안(o.y, 세로);
    });
  }

  async 열렸나(): Promise<boolean> {
    return this.화면안에있나(뿌리);
  }

  async 열릴때까지(한도 = 10_000): Promise<boolean> {
    return 될때까지(() => this.열렸나(), 한도);
  }

  async 닫힐때까지(한도 = 10_000): Promise<boolean> {
    return 될때까지(async () => !(await this.열렸나()), 한도);
  }

  async 목차제목읽기(): Promise<string> {
    return this.game.text('TocRibbonText');
  }

  async 목차장이름읽기(번호: 장번호): Promise<string> {
    return this.game.text(`Row0${번호}Label`);
  }

  async 목차장이름들읽기(): Promise<string[]> {
    const 이름들: string[] = [];
    for (const 번호 of [1, 2, 3, 4, 5, 6, 7] as const) 이름들.push(await this.목차장이름읽기(번호));
    return 이름들;
  }

  async 목차보이나(): Promise<boolean> {
    return this.화면안에있나('TocRibbonText');
  }

  async 장열렸나(번호: 장번호): Promise<boolean> {
    return this.화면안에있나(장표식[번호 - 1]);
  }

  async 장열릴때까지(번호: 장번호, 한도 = 10_000): Promise<boolean> {
    return 될때까지(() => this.장열렸나(번호), 한도);
  }

  async 열린장찾기(): Promise<장번호 | null> {
    for (const 번호 of [1, 2, 3, 4, 5, 6, 7] as const) if (await this.장열렸나(번호)) return 번호;
    return null;
  }

  async 장제목읽기(번호: 장번호): Promise<string> {
    return this.game.text(장표식[번호 - 1]);
  }

  async 탭누르기(번호: 장번호, 한도 = 10_000): Promise<void> {
    await this.game.click(`Tab0${번호}`);
    if (!(await this.장열릴때까지(번호, 한도))) throw new Error(`위쪽 탭 ${번호} 을 눌렀는데 ${한도 / 1000}초 안에 그 장이 열리지 않았습니다`);
  }

  async 목차탭누르기(한도 = 10_000): Promise<void> {
    await this.game.click('TabHome');
    if (!(await 될때까지(() => this.목차보이나(), 한도))) throw new Error(`목차 탭을 눌렀는데 ${한도 / 1000}초 안에 목차가 보이지 않았습니다`);
  }

  async 기본조작키글읽기(): Promise<{ 동작: string; 키: string }[]> {
    const 줄들: { 동작: string; 키: string }[] = [];
    for (const 줄 of 기본조작줄) {
      const 키들: string[] = [];
      for (const 키주소 of 줄.키들) 키들.push(await this.game.text(키주소));
      줄들.push({ 동작: await this.game.text(줄.동작), 키: 키들.join(' ') });
    }
    return 줄들;
  }

  async 기본조작글들읽기(): Promise<string[]> {
    return (await this.기본조작키글읽기()).map((줄) => (줄.키 === '' ? 줄.동작 : `${줄.동작} ${줄.키}`));
  }

  async 장아래안내읽기(한도 = 10_000): Promise<{ 쪽넘기기: string; 목차키: string; 목차로: string }> {
    const 안내 = `${뿌리}/ChapterLegend/ChapterLegendKeyboard`;
    await this.game.waitFor(`${안내}/LegendPage/LegendPageLabel`, { timeoutMs: 한도 });
    return {
      쪽넘기기: await this.game.text(`${안내}/LegendPage/LegendPageLabel`),
      목차키: await this.game.text(`${안내}/LegendBack//*[@name=KeyText]`),
      목차로: await this.game.text(`${안내}/LegendBack//*[@name=LegendBackLabel]`),
    };
  }

  async Esc누르기(): Promise<void> {
    await this.game.key('Escape');
  }

  async Esc로닫기(한도 = 10_000): Promise<void> {
    for (let 번 = 0; 번 < 3; 번++) {
      await this.game.key('Escape');
      if (await this.닫힐때까지(Math.min(한도, 2_000))) return;
    }
    throw new Error('Esc 를 세 번 눌렀는데 게임 가이드 창이 닫히지 않았습니다');
  }
}
