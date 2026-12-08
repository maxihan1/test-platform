import type { GameDriver } from '@platform/kit';

const 초대들 = '/Showcase HUD/Invite';
const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
type 사각 = [number, number, number, number];

export type 초대종류 = '파티 초대' | '친구 신청' | '길드 초대';

export class 초대창 {
  static readonly 주소 = 'game:CharSelect/Showcase HUD/Panel 파티 초대';

  private constructor(
    private readonly game: GameDriver,
    readonly 종류: 초대종류,
    readonly 패널: string,
  ) {}

  static async 수(game: GameDriver, 종류: 초대종류): Promise<number> {
    return (await game.findAll(`${초대들}/Panel ${종류}`)).length;
  }

  static async 떠있는종류(game: GameDriver): Promise<string[]> {
    return (await game.findAll(`${초대들}/*`))
      .map((x) => x.path.split('/').pop() ?? '')
      .filter((이름) => 이름.startsWith('Panel '))
      .map((이름) => 이름.slice('Panel '.length));
  }

  static async 뜰때까지(game: GameDriver, 종류: 초대종류, 한도ms = 15_000): Promise<초대창> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 패널들 = await game.findAll(`${초대들}/Panel ${종류}`);
      const 마지막 = 패널들[패널들.length - 1];
      if (마지막 !== undefined) return new 초대창(game, 종류, 마지막.path);
      if (Date.now() >= 끝) throw new Error(`[${종류}] 초대 창이 ${String(한도ms / 1000)}초 안에 안 떴다 · 떠 있는 초대 ${(await 초대창.떠있는종류(game)).join(' · ') || '없음'}`);
      await 쉬기(300);
    }
  }

  static async 떴나(game: GameDriver, 종류: 초대종류): Promise<boolean> {
    return (await 초대창.수(game, 종류)) > 0;
  }

  private async 글들(): Promise<string[]> {
    return (await this.game.findAll(`${this.패널}//Text`))
      .filter((x) => !x.path.slice(this.패널.length).includes('/Button '))
      .map((x) => 색떼기(x.text ?? ''));
  }

  async 제목(): Promise<string> {
    return (await this.글들())[0] ?? '';
  }

  async 문구(): Promise<string> {
    return (await this.글들())[1] ?? '';
  }

  async 버튼들(): Promise<string[]> {
    return (await this.game.findAll(`${this.패널}//*`))
      .map((x) => x.path.split('/').pop() ?? '')
      .filter((이름) => 이름.startsWith('Button '))
      .map((이름) => 이름.slice('Button '.length));
  }

  async 사각형(): Promise<{ 창: 사각; 화면: [number, number] }> {
    const 그 = await this.game.find(this.패널);
    if (그?.rect === undefined || 그.screen === undefined) throw new Error(`${this.패널} 의 화면 사각형을 못 읽었다`);
    return { 창: 그.rect, 화면: 그.screen };
  }

  async 수락(): Promise<void> {
    await this.game.click(`${this.패널}//Button 수락`);
  }

  async 거절(): Promise<void> {
    await this.game.click(`${this.패널}//Button 거절`);
  }

  async 닫힐때까지(한도ms = 5_000): Promise<boolean> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      if ((await this.game.find(this.패널)) === null) return true;
      if (Date.now() >= 끝) return false;
      await 쉬기(300);
    }
  }
}
