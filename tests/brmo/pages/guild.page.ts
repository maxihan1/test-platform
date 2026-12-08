import type { GameDriver } from '@platform/kit';

import { HUD부품 } from '../components/hud.component.js';

const 창 = '/Showcase HUD/Window 길드';
const 패널 = `${창}/Panel 길드`;
const 내용 = `${패널}/Content`;
const 이름칸 = `${내용}/Input 길드 이름 (2~12자)`;
const 만들기버튼 = `${내용}/Button 만들기 · 500G`;
const 초대칸 = `${패널}//Input 초대할 캐릭터 이름`;
const 초대버튼 = `${패널}//Button 초대`;
const 탈퇴버튼 = `${패널}//Button 길드 탈퇴`;
const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
type 사각 = [number, number, number, number];

export interface 길드원줄 {
  차례: number;
  주소: string;
  글: string;
  원문: string;
  길드장: boolean;
  점색: string | null;
  버튼들: string[];
}

export class 길드창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 길드';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<길드창> {
    if ((await game.find(창)) === null) await new HUD부품(game).메뉴열기('길드', '길드');
    await game.waitFor(`${패널}/Button 닫기`, { timeoutMs: 10_000 });
    return new 길드창(game);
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

  private async 다시읽기<T>(무엇: string, 읽기: () => Promise<T>): Promise<T> {
    let 마지막: unknown;
    for (let 번 = 0; 번 < 4; 번++) {
      try {
        return await 읽기();
      } catch (e) {
        마지막 = e;
        await 쉬기(300);
      }
    }
    throw new Error(`길드 창 ${무엇} 읽기 실패: ${String(마지막)}`);
  }

  async 위쪽글(): Promise<string | null> {
    return this.다시읽기('위쪽 글', async () => {
      const 글 = (await this.game.findAll(`${내용}//Text`)).find((x) => {
        const 뒤 = x.path.slice(내용.length);
        return !뒤.includes('/Input ') && !뒤.includes('/Button ') && !뒤.includes('/Row');
      });
      return 글 === undefined ? null : (글.text ?? '').replace(/<[^>]+>/g, '');
    });
  }

  async 위쪽글기다리기(바뀌기전: string | null, 한도ms = 10_000): Promise<string | null> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 지금 = await this.위쪽글();
      if (지금 !== 바뀌기전 || Date.now() >= 끝) return 지금;
      await 쉬기(400);
    }
  }

  async 이름칸있나(): Promise<boolean> {
    return (await this.game.find(이름칸)) !== null;
  }

  async 이름칸안내글(): Promise<string> {
    return 색떼기((await this.game.text(`${이름칸}/Text Area/Text[0]`)) ?? '');
  }

  async 이름넣기(이름: string): Promise<string> {
    return (await this.game.type(이름칸, 이름)).replace(/​/g, '');
  }

  async 만들기누르기(): Promise<void> {
    await this.game.click(만들기버튼);
  }

  async 만들기(이름: string): Promise<string> {
    const 넣은글 = await this.이름넣기(이름);
    await this.만들기누르기();
    return 넣은글;
  }

  async 빠르게두번만들기(): Promise<number> {
    const 결과 = await Promise.allSettled([this.game.click(만들기버튼), this.game.click(만들기버튼)]);
    const 눌림 = 결과.filter((r) => r.status === 'fulfilled').length;
    if (눌림 === 0) throw new Error(`[만들기 · 500G] 를 한 번도 못 눌렀다: ${String((결과[0] as PromiseRejectedResult).reason)}`);
    return 눌림;
  }

  async 초대칸있나(): Promise<boolean> {
    return (await this.game.find(초대칸)) !== null && (await this.game.find(초대버튼)) !== null;
  }

  async 초대칸안내글(): Promise<string> {
    return 색떼기((await this.game.text(`${초대칸}/Text Area/Text[0]`)) ?? '');
  }

  async 초대넣기(이름: string): Promise<string> {
    return (await this.game.type(초대칸, 이름)).replace(/​/g, '');
  }

  async 초대누르기(): Promise<void> {
    await this.game.click(초대버튼);
  }

  async 초대(이름: string): Promise<void> {
    await this.초대넣기(이름);
    await this.초대누르기();
  }

  async 길드원줄들(): Promise<길드원줄[]> {
    return this.다시읽기('길드원 줄', async () => {
      const 줄들 = await this.game.findAll(`${내용}//Row`);
      const 결과: 길드원줄[] = [];
      for (const [차례, 줄] of 줄들.entries()) {
        const 아래 = await this.game.findAll(`${줄.path}//*`);
        const 원문 = 아래
          .filter((x) => x.path.endsWith('/Text') && !x.path.slice(줄.path.length).includes('/Button '))
          .map((x) => x.text ?? '')
          .join('\n');
        결과.push({
          차례,
          주소: 줄.path,
          글: 색떼기(원문),
          원문,
          길드장: 색떼기(원문).includes('[길드장]'),
          점색: /<color=(#[0-9A-Fa-f]{6,8})>\s*●/.exec(원문)?.[1]?.toUpperCase() ?? null,
          버튼들: 아래
            .map((x) => x.path.split('/').pop() ?? '')
            .filter((이름) => 이름.startsWith('Button '))
            .map((이름) => 이름.slice('Button '.length)),
        });
      }
      return 결과;
    });
  }

  async 길드원기다리기(됐나: (줄들: 길드원줄[]) => boolean, 한도ms = 10_000): Promise<길드원줄[]> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 지금 = await this.길드원줄들();
      if (됐나(지금) || Date.now() >= 끝) return 지금;
      await 쉬기(500);
    }
  }

  private async 사각형(주소: string): Promise<사각> {
    const 그 = await this.game.find(주소);
    if (그?.rect === undefined) throw new Error(`${주소} 의 화면 사각형을 못 읽었다`);
    return 그.rect;
  }

  private async 줄보이게(줄주소: string): Promise<void> {
    const 자리 = 줄주소.lastIndexOf('/Scroll/');
    if (자리 < 0) return;
    const 스크롤 = 줄주소.slice(0, 자리 + '/Scroll'.length);
    for (let 번 = 0; 번 < 12; 번++) {
      const [, 틀y, , 틀h] = await this.사각형(스크롤);
      const [, 줄y, , 줄h] = await this.사각형(줄주소);
      if (줄y < 틀y) await this.game.scroll(-1, { at: 스크롤 });
      else if (줄y + 줄h > 틀y + 틀h) await this.game.scroll(1, { at: 스크롤 });
      else return;
      await 쉬기(300);
    }
    throw new Error(`길드원 줄 ${줄주소} 을 스크롤 영역 안으로 못 올렸다`);
  }

  async 추방(이름: string): Promise<void> {
    const 줄 = (await this.길드원줄들()).find((그) => 그.글.includes(이름));
    if (줄 === undefined) throw new Error(`길드원 목록에 ${이름} 줄이 없다`);
    await this.줄보이게(줄.주소);
    await this.game.click(`${줄.주소}//Button 추방`);
  }

  async 탈퇴있나(): Promise<boolean> {
    return (await this.game.find(탈퇴버튼)) !== null;
  }

  async 탈퇴(): Promise<void> {
    await this.game.click(탈퇴버튼);
  }

  async 탈퇴자리(): Promise<{ 버튼: 사각; 창: 사각 }> {
    return { 버튼: await this.사각형(탈퇴버튼), 창: await this.사각형(패널) };
  }

  async 배치문제(): Promise<unknown[]> {
    return (await this.game.layout(창)).problems;
  }
}
