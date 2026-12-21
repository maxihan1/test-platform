import type { GameDriver } from '@platform/kit';

import { HUD알림, HUD창, 색떼기 } from '../components/hud-window.component.js';

const 패널 = '/Showcase HUD/Window 길드/Panel 길드';
const 머리글주소 = `${패널}/Content/Label/Text`;
const 이름칸 = `${패널}/Content/Input 길드 이름 (2~12자)`;
const 이름칸안내 = `${패널}/Content/Input 길드 이름 (2~12자)/Text Area/Text[0]`;
const 만들기버튼 = `${패널}/Content/Button 만들기 · 500G`;
const 초대칸 = 'Input 초대할 캐릭터 이름';
const 초대칸안내 = `${패널}/Content/Input 초대할 캐릭터 이름/Text Area/Text[0]`;
const 초대버튼 = 'Button 초대';
const 탈퇴버튼 = 'Button 길드 탈퇴';

export interface 길드원줄 {
  순번: number;
  원문: string;
  글: string;
}

const 줄순번 = (경로: string): number => {
  const 맞음 = /\/Row(?:\[(\d+)\])?\//.exec(경로);
  if (맞음 === null) throw new Error(`길드 창 줄 경로에서 순번을 못 읽었다 · ${경로}`);
  return Number(맞음[1] ?? '0');
};

export class 길드창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 길드';

  readonly 알림: HUD알림;

  private constructor(
    private readonly game: GameDriver,
    private readonly 창: HUD창,
  ) {
    this.알림 = new HUD알림(game);
  }

  static async 열기(game: GameDriver): Promise<길드창> {
    const 창 = new HUD창(game, '길드', 'Content/Scroll');
    await 창.열기();
    await game.waitFor(머리글주소, { timeoutMs: 10_000 });
    return new 길드창(game, 창);
  }

  async 닫기(): Promise<void> {
    await this.창.닫기();
  }

  async 제목(): Promise<string> {
    return this.창.제목();
  }

  async 머리글(): Promise<string> {
    return HUD창.글읽기(this.game, 머리글주소);
  }

  async 길드있음(한도초 = 10): Promise<boolean> {
    const 끝 = Date.now() + 한도초 * 1000;
    let 마지막 = '탈퇴 버튼 · 이름 칸 둘 다 없음';
    while (Date.now() < 끝) {
      try {
        if ((await this.game.find(탈퇴버튼)) !== null) return true;
        if ((await this.game.find(이름칸)) !== null) return false;
      } catch (오류) {
        마지막 = 오류 instanceof Error ? 오류.message : String(오류);
      }
    }
    throw new Error(`길드 창이 길드 있음 · 없음 화면 어느 쪽도 ${String(한도초)}초 안에 안 그려졌다 · 마지막: ${마지막}`);
  }

  async 이름칸안내글(): Promise<string> {
    return HUD창.글읽기(this.game, 이름칸안내);
  }

  async 이름넣기(이름: string): Promise<string> {
    return this.game.type(이름칸, 이름);
  }

  async 만들기누르기(): Promise<void> {
    await this.game.click(만들기버튼);
  }

  async 만들기(이름: string): Promise<string> {
    const 들어간이름 = await this.이름넣기(이름);
    await this.만들기누르기();
    return 들어간이름;
  }

  async 초대칸있나(): Promise<boolean> {
    return (await this.game.find(초대칸)) !== null;
  }

  async 초대칸안내글(): Promise<string> {
    return HUD창.글읽기(this.game, 초대칸안내);
  }

  async 초대(이름: string): Promise<void> {
    await this.game.type(초대칸, 이름);
    await this.game.click(초대버튼);
  }

  async 탈퇴버튼있나(): Promise<boolean> {
    return (await this.game.find(탈퇴버튼)) !== null;
  }

  async 탈퇴누르기(): Promise<void> {
    await this.game.click(탈퇴버튼);
  }

  async 길드원줄목록(): Promise<길드원줄[]> {
    return (await this.game.findAll(`${this.창.목록}/Row/Label/Text`))
      .map((t) => ({ 순번: 줄순번(t.path), 원문: t.text ?? '', 글: 색떼기(t.text) }))
      .filter((줄) => 줄.글 !== '')
      .sort((a, b) => a.순번 - b.순번);
  }

  async 길드원줄원문들(): Promise<string[]> {
    return (await this.길드원줄목록()).map((줄) => 줄.원문);
  }

  async 길드원줄들(): Promise<string[]> {
    return (await this.길드원줄목록()).map((줄) => 줄.글);
  }

  async 길드원줄찾기(이름: string): Promise<길드원줄 | null> {
    return (await this.길드원줄목록()).find((줄) => 줄.글.replace(/^●\s*/, '').replace(/^\[길드장\]\s*/, '').split(/\s+/)[0] === 이름) ?? null;
  }

  async 줄단추글들(순번: number): Promise<string[]> {
    return (await this.game.findAll(`${this.창.줄(순번)}/*`)).map((x) => x.path).filter((x) => x.includes('/Button ')).map((x) => x.slice(x.lastIndexOf('/Button ') + 8));
  }

  async 추방(이름: string): Promise<void> {
    const 줄 = await this.길드원줄찾기(이름);
    if (줄 === null) throw new Error(`길드 창 길드원 목록에 ${이름} 줄이 없다 · 본 줄: ${(await this.길드원줄들()).join(' / ')}`);
    await this.창.줄보이게(줄.순번);
    await this.game.click(`${this.창.줄(줄.순번)}/Button 추방`);
  }

  async 두번만들기(이름: string): Promise<string> {
    const 들어간이름 = await this.이름넣기(이름);
    await this.game.click(만들기버튼, { count: 2 });
    return 들어간이름;
  }
}
