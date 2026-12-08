import type { GameDriver } from '@platform/kit';

import { HUD부품 } from '../components/hud.component.js';

const 창 = '/Showcase HUD/Window 채팅';
const 패널 = `${창}/Panel 채팅`;
const 입력칸 = `${패널}/Input 메시지 입력 (100자)`;
const 줄글 = `${패널}/Scroll/Content/Row/Text`;
const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export type 채팅탭 = '전체' | '파티' | '길드';

export interface 채팅줄 {
  차례: number;
  주소: string;
  글: string;
  원문: string;
  머리색: string | null;
}

export class 채팅창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 채팅';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<채팅창> {
    if ((await game.find(창)) === null) await new HUD부품(game).채팅띠누르기();
    await game.waitFor(`${패널}/Button 보내기`, { timeoutMs: 10_000 });
    return new 채팅창(game);
  }

  static async 열렸나(game: GameDriver): Promise<boolean> {
    return (await game.find(창)) !== null;
  }

  async 닫기(): Promise<void> {
    await this.game.click(`${패널}/Button 닫기`);
    await this.game.waitFor(창, { gone: true, timeoutMs: 5_000 });
  }

  async 제목(): Promise<string> {
    return 색떼기((await this.game.text(`${패널}/TitleBar/Text`)) ?? '');
  }

  async 탭들(): Promise<string[]> {
    return (await this.game.findAll(`${패널}/*`))
      .map((x) => x.path.split('/').pop() ?? '')
      .filter((이름) => 이름.startsWith('Button ') && 이름 !== 'Button 닫기' && 이름 !== 'Button 보내기')
      .map((이름) => 이름.slice('Button '.length));
  }

  async 탭누르기(탭: 채팅탭): Promise<void> {
    await this.game.click(`${패널}/Button ${탭}`);
  }

  async 탭글색(탭: 채팅탭): Promise<number[]> {
    return (await this.game.get(`${패널}/Button ${탭}/Text`, 'TextMeshProUGUI.color')) as number[];
  }

  async 안내글(): Promise<string> {
    return 색떼기((await this.game.text(`${입력칸}/Text Area/Text[0]`)) ?? '');
  }

  async 입력칸글(): Promise<string> {
    return ((await this.game.text(`${입력칸}/Text Area/Text[1]`)) ?? '').replace(/​/g, '');
  }

  async 글넣기(글: string): Promise<string> {
    return (await this.game.type(입력칸, 글)).replace(/​/g, '');
  }

  async 보내기(): Promise<void> {
    await this.game.click(`${패널}/Button 보내기`);
  }

  async 글보내기(글: string): Promise<string> {
    const 넣은글 = await this.글넣기(글);
    await this.보내기();
    return 넣은글;
  }

  async 줄들(): Promise<채팅줄[]> {
    let 마지막: unknown;
    for (let 번 = 0; 번 < 4; 번++) {
      try {
        return (await this.game.findAll(줄글)).map((t, 차례) => {
          const 원문 = t.text ?? '';
          return { 차례, 주소: t.path, 글: 색떼기(원문), 원문, 머리색: /^<color=(#[0-9A-Fa-f]{6,8})>/.exec(원문)?.[1]?.toUpperCase() ?? null };
        });
      } catch (e) {
        마지막 = e;
        await 쉬기(300);
      }
    }
    throw new Error(`채팅 줄 읽기 실패: ${String(마지막)}`);
  }

  async 줄수(): Promise<number> {
    return (await this.줄들()).length;
  }

  async 줄기다리기(글: string, 한도ms = 10_000): Promise<채팅줄 | null> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 찾음 = (await this.줄들()).filter((줄) => 줄.글.includes(글)).pop();
      if (찾음 !== undefined) return 찾음;
      if (Date.now() >= 끝) return null;
      await 쉬기(300);
    }
  }

  async 줄수기다리기(앞줄수: number, 한도ms = 5_000): Promise<number> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 지금 = await this.줄수();
      if (지금 !== 앞줄수 || Date.now() >= 끝) return 지금;
      await 쉬기(300);
    }
  }

  async 줄글자색(줄: 채팅줄): Promise<number[]> {
    return (await this.game.get(줄.주소, 'TextMeshProUGUI.color')) as number[];
  }

  async 배치문제(): Promise<unknown[]> {
    return (await this.game.layout(창)).problems;
  }
}
