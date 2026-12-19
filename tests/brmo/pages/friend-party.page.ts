import type { GameDriver } from '@platform/kit';

import { HUD알림, HUD창, 색떼기 } from '../components/hud-window.component.js';

const 패널 = '/Showcase HUD/Window 친구 · 파티/Panel 친구 · 파티';
const 이름칸 = 'Input 캐릭터 이름';
const 이름칸안내 = `${패널}/Input 캐릭터 이름/Text Area/Text[0]`;
const 친구신청버튼 = 'Button 친구 신청';
const 파티초대버튼 = `${패널}/Button 파티 초대`;

export type 친구파티구역 = '받은 친구 신청' | '파티' | '친구' | '없음';

export interface 친구파티줄 {
  순번: number;
  구역: 친구파티구역;
  머리: boolean;
  원문: string;
  글: string;
}

const 줄순번 = (경로: string): number => {
  const 맞음 = /\/Row(?:\[(\d+)\])?\//.exec(경로);
  if (맞음 === null) throw new Error(`친구 · 파티 창 줄 경로에서 순번을 못 읽었다 · ${경로}`);
  return Number(맞음[1] ?? '0');
};

const 머리구역 = (글: string): 친구파티구역 | null => {
  if (글.startsWith('받은 친구 신청')) return '받은 친구 신청';
  if (글.startsWith('파티 ')) return '파티';
  if (/^친구 \d+명/.test(글)) return '친구';
  return null;
};

const 이름이같나 = (글: string, 이름: string): boolean => 글.replace(/^[★●]\s*/, '').split(/\s+/)[0] === 이름;

export class 친구파티창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 친구 · 파티';

  readonly 알림: HUD알림;

  private constructor(
    private readonly game: GameDriver,
    private readonly 창: HUD창,
  ) {
    this.알림 = new HUD알림(game);
  }

  static async 열기(game: GameDriver): Promise<친구파티창> {
    const 창 = new HUD창(game, '친구 · 파티');
    await 창.열기();
    await game.waitFor(이름칸, { timeoutMs: 10_000 });
    return new 친구파티창(game, 창);
  }

  async 닫기(): Promise<void> {
    await this.창.닫기();
  }

  async 제목(): Promise<string> {
    return this.창.제목();
  }

  async 이름칸안내글(): Promise<string> {
    return HUD창.글읽기(this.game, 이름칸안내);
  }

  async 이름넣기(이름: string): Promise<string> {
    return this.game.type(이름칸, 이름);
  }

  async 친구신청(이름: string): Promise<void> {
    await this.이름넣기(이름);
    await this.game.click(친구신청버튼);
  }

  async 파티초대(이름: string): Promise<void> {
    await this.이름넣기(이름);
    await this.game.click(파티초대버튼);
  }

  async 줄목록(): Promise<친구파티줄[]> {
    const 머리글 = await this.game.findAll(`${this.창.목록}/Row/Text`);
    const 이름글 = await this.game.findAll(`${this.창.목록}/Row/Label/Text`);
    const 줄들 = [
      ...머리글.map((t) => ({ 순번: 줄순번(t.path), 머리: true, 원문: t.text ?? '' })),
      ...이름글.map((t) => ({ 순번: 줄순번(t.path), 머리: false, 원문: t.text ?? '' })),
    ].sort((a, b) => a.순번 - b.순번);
    let 구역: 친구파티구역 = '없음';
    return 줄들.map((줄) => {
      const 글 = 색떼기(줄.원문);
      if (줄.머리) 구역 = 머리구역(글) ?? 구역;
      return { ...줄, 구역, 글 };
    });
  }

  async 줄원문들(): Promise<string[]> {
    return (await this.줄목록()).map((줄) => 줄.원문);
  }

  async 줄들(): Promise<string[]> {
    return (await this.줄목록()).map((줄) => 줄.글);
  }

  async 신청줄찾기(이름: string): Promise<친구파티줄 | null> {
    return this.이름줄찾기('받은 친구 신청', 이름);
  }

  async 파티원줄찾기(이름: string): Promise<친구파티줄 | null> {
    return this.이름줄찾기('파티', 이름);
  }

  async 친구줄찾기(이름: string): Promise<친구파티줄 | null> {
    return this.이름줄찾기('친구', 이름);
  }

  async 이름줄기다리기(구역: Exclude<친구파티구역, '없음'>, 이름: string, 한도초 = 15): Promise<친구파티줄> {
    const 끝 = Date.now() + 한도초 * 1000;
    let 본줄: string[] = [];
    for (;;) {
      const 줄들 = await this.줄목록();
      const 맞은줄 = 줄들.find((줄) => 줄.구역 === 구역 && !줄.머리 && 이름이같나(줄.글, 이름));
      if (맞은줄 !== undefined) return 맞은줄;
      본줄 = 줄들.map((줄) => 줄.글);
      if (Date.now() >= 끝) throw new Error(`친구 · 파티 창 ${구역} 구역에 ${이름} 줄이 ${String(한도초)}초 안에 안 떴다 · 본 줄: ${본줄.join(' / ')}`);
    }
  }

  async 줄단추글들(순번: number): Promise<string[]> {
    return (await this.game.findAll(`${this.창.줄(순번)}/*`)).map((x) => x.path).filter((x) => x.includes('/Button ')).map((x) => x.slice(x.lastIndexOf('/Button ') + 8));
  }

  async 받은신청수락(이름: string): Promise<void> {
    await this.줄단추누르기('받은 친구 신청', 이름, '수락');
  }

  async 받은신청거절(이름: string): Promise<void> {
    await this.줄단추누르기('받은 친구 신청', 이름, '거절');
  }

  async 친구삭제(이름: string): Promise<void> {
    await this.줄단추누르기('친구', 이름, '삭제');
  }

  async 친구파티초대(이름: string): Promise<void> {
    await this.줄단추누르기('친구', 이름, '파티 초대');
  }

  async 파티나가기줄(): Promise<number | null> {
    const 단추 = await this.game.findAll(`${this.창.목록}/Row/Button 파티 나가기`);
    const 하나 = 단추[0];
    if (단추.length > 1) throw new Error(`친구 · 파티 창에 [파티 나가기]가 ${String(단추.length)}개다`);
    return 하나 === undefined ? null : 줄순번(하나.path);
  }

  async 파티나가기버튼있나(): Promise<boolean> {
    return (await this.파티나가기줄()) !== null;
  }

  async 파티나가기(): Promise<void> {
    const 순번 = await this.파티나가기줄();
    if (순번 === null) throw new Error('친구 · 파티 창에 [파티 나가기]가 없다');
    await this.창.줄보이게(순번);
    await this.game.click(`${this.창.줄(순번)}/Button 파티 나가기`);
  }

  private async 이름줄찾기(구역: Exclude<친구파티구역, '없음'>, 이름: string): Promise<친구파티줄 | null> {
    return (await this.줄목록()).find((줄) => 줄.구역 === 구역 && !줄.머리 && 이름이같나(줄.글, 이름)) ?? null;
  }

  private async 줄단추누르기(구역: Exclude<친구파티구역, '없음'>, 이름: string, 단추: string): Promise<void> {
    const 줄 = await this.이름줄찾기(구역, 이름);
    if (줄 === null) throw new Error(`친구 · 파티 창 ${구역} 구역에 ${이름} 줄이 없다 · 본 줄: ${(await this.줄들()).join(' / ')}`);
    await this.창.줄보이게(줄.순번);
    await this.game.click(`${this.창.줄(줄.순번)}/Button ${단추}`);
  }
}
