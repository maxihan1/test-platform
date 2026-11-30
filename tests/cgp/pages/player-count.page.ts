import type { GameDriver } from '@platform/kit';

import { 참가창 } from './join.page.js';

const 뿌리 = '/MainMenu UI Canvas/PlayerCountPanel';

type 장면드라이버 = GameDriver & { scenes(): Promise<{ active: string }> };

async function 될때까지(조건: () => Promise<boolean>, 한도: number): Promise<boolean> {
  const 끝 = Date.now() + 한도;
  for (;;) {
    if (await 조건()) return true;
    if (Date.now() >= 끝) return false;
    await new Promise<void>((r) => setTimeout(r, 200));
  }
}

export class 인원수선택창 {
  static readonly 주소 = 'game:MainMenu/MainMenu UI Canvas/PlayerCountPanel';

  constructor(private readonly game: GameDriver) {}

  async 열렸나(): Promise<boolean> {
    const 목록 = await this.game.findAll(뿌리).catch(() => []);
    return 목록.some((o) => {
      const [가로, 세로] = o.screen ?? [1920, 1080];
      const 안 = (값: number | undefined, 한계: number) => 값 === undefined || (값 >= 0 && 값 <= 한계);
      return o.active !== false && 안(o.x, 가로) && 안(o.y, 세로);
    });
  }

  async 열릴때까지(한도 = 10_000): Promise<boolean> {
    return 될때까지(() => this.열렸나(), 한도);
  }

  async 닫힐때까지(한도 = 10_000): Promise<boolean> {
    return 될때까지(async () => !(await this.열렸나()), 한도);
  }

  async 제목읽기(): Promise<string> {
    return this.game.text(`${뿌리}/Title`);
  }

  async 버튼글읽기(인원: 1 | 2 | 3 | 4): Promise<string> {
    return this.game.text(`${뿌리}/CountButtons/Count${인원}Btn/CountText`);
  }

  async 버튼글들읽기(): Promise<string[]> {
    const 글들: string[] = [];
    for (const 인원 of [1, 2, 3, 4] as const) 글들.push(await this.버튼글읽기(인원));
    return 글들;
  }

  async 인원선택하기(인원: 1 | 2 | 3 | 4, 한도 = 10_000): Promise<void> {
    await this.game.click(`Count${인원}Btn`);
    if (인원 === 1) {
      const 바뀜 = await 될때까지(async () => (await (this.game as 장면드라이버).scenes()).active !== 'MainMenu', 한도);
      if (!바뀜) throw new Error(`「1P」를 눌렀는데 ${한도 / 1000}초 안에 장면이 MainMenu 에서 바뀌지 않았습니다`);
      return;
    }
    if (!(await new 참가창(this.game).열릴때까지(한도))) throw new Error(`「${인원}P」를 눌렀는데 ${한도 / 1000}초 안에 참가 창이 뜨지 않았습니다`);
  }

  async 일피누르기(한도 = 10_000): Promise<void> {
    await this.인원선택하기(1, 한도);
  }

  async 이피누르기(한도 = 10_000): Promise<참가창> {
    await this.인원선택하기(2, 한도);
    return new 참가창(this.game);
  }

  async Esc누르기(): Promise<void> {
    await this.game.key('Escape');
  }

  async Esc로닫기(한도 = 10_000): Promise<void> {
    await this.game.key('Escape');
    if (!(await this.닫힐때까지(한도))) throw new Error(`Esc 를 눌렀는데 ${한도 / 1000}초 안에 「인원수 선택」 창이 닫히지 않았습니다`);
  }
}
