import type { GameDriver } from '@platform/kit';

import { HUD부품 } from '../components/hud.component.js';

const 창 = '/Showcase HUD/Window 우편함';
const 패널 = `${창}/Panel 우편함`;
const 스크롤 = `${패널}/Scroll`;
const 내용 = `${스크롤}/Content`;
const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
type 사각 = [number, number, number, number];

export interface 우편줄 {
  차례: number;
  주소: string;
  제목: string;
  제목원문: string;
  보낸이: string;
  첨부: string;
  첨부글주소: string;
  안읽음: boolean;
  버튼들: string[];
}

export class 우편함창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 우편함';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<우편함창> {
    if ((await game.find(창)) === null) await new HUD부품(game).메뉴열기('우편', '우편함');
    await game.waitFor(`${패널}/Button 닫기`, { timeoutMs: 10_000 });
    return new 우편함창(game);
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
    throw new Error(`우편함 ${무엇} 읽기 실패: ${String(마지막)}`);
  }

  private async 줄글들(줄주소: string): Promise<{ 주소: string; 원문: string }[]> {
    return (await this.game.findAll(`${줄주소}//Text`))
      .filter((t) => !t.path.slice(줄주소.length).includes('/Button '))
      .map((t) => ({ 주소: t.path, 원문: t.text ?? '' }));
  }

  private async 줄버튼들(줄주소: string): Promise<string[]> {
    return (await this.game.findAll(`${줄주소}//*`))
      .map((x) => x.path.split('/').pop() ?? '')
      .filter((이름) => 이름.startsWith('Button '))
      .map((이름) => 이름.slice('Button '.length));
  }

  async 빈상태글(): Promise<string | null> {
    return this.다시읽기('빈 상태 글', async () => {
      const 줄들 = await this.game.findAll(`${내용}/Row`);
      if (줄들.length !== 1) return null;
      const 줄주소 = 줄들[0]?.path ?? '';
      const 글들 = await this.줄글들(줄주소);
      if (글들.length !== 1 || (await this.줄버튼들(줄주소)).length > 0) return null;
      return 색떼기(글들[0]?.원문 ?? '');
    });
  }

  async 우편줄들(): Promise<우편줄[]> {
    return this.다시읽기('우편 줄', async () => {
      const 줄들 = await this.game.findAll(`${내용}/Row`);
      const 결과: 우편줄[] = [];
      for (const [차례, 줄] of 줄들.entries()) {
        const 글들 = await this.줄글들(줄.path);
        if (글들.length < 3) continue;
        const 제목원문 = 글들[0]?.원문 ?? '';
        결과.push({
          차례,
          주소: 줄.path,
          제목: 색떼기(제목원문).replace(/^●\s*/, ''),
          제목원문,
          보낸이: 색떼기(글들[1]?.원문 ?? ''),
          첨부: 색떼기(글들[2]?.원문 ?? ''),
          첨부글주소: 글들[2]?.주소 ?? '',
          안읽음: 색떼기(제목원문).startsWith('●'),
          버튼들: await this.줄버튼들(줄.path),
        });
      }
      return 결과;
    });
  }

  async 줄찾기(제목: string): Promise<우편줄 | null> {
    return (await this.우편줄들()).find((줄) => 줄.제목.includes(제목)) ?? null;
  }

  async 줄기다리기(제목: string, 한도ms = 15_000): Promise<우편줄 | null> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 줄 = await this.줄찾기(제목);
      if (줄 !== null || Date.now() >= 끝) return 줄;
      await 쉬기(500);
    }
  }

  async 줄사라질때까지(제목: string, 한도ms = 10_000): Promise<boolean> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      if ((await this.줄찾기(제목)) === null) return true;
      if (Date.now() >= 끝) return false;
      await 쉬기(500);
    }
  }

  async 첨부바뀔때까지(제목: string, 앞첨부: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 지금 = (await this.줄찾기(제목))?.첨부 ?? '';
      if (지금 !== 앞첨부 || Date.now() >= 끝) return 지금;
      await 쉬기(400);
    }
  }

  async 점색(제목: string): Promise<string | null> {
    const 줄 = await this.줄찾기(제목);
    if (줄 === null) return null;
    return /<color=(#[0-9A-Fa-f]{6,8})>\s*●/.exec(줄.제목원문)?.[1]?.toUpperCase() ?? null;
  }

  async 첨부글색(제목: string): Promise<number[]> {
    const 줄 = await this.줄찾기(제목);
    if (줄 === null) throw new Error(`우편함에 "${제목}" 줄이 없다`);
    return (await this.game.get(줄.첨부글주소, 'TextMeshProUGUI.color')) as number[];
  }

  private async 사각형(주소: string): Promise<사각> {
    const 그 = await this.game.find(주소);
    if (그?.rect === undefined) throw new Error(`${주소} 의 화면 사각형을 못 읽었다`);
    return 그.rect;
  }

  private async 줄보이게(줄주소: string): Promise<void> {
    for (let 번 = 0; 번 < 12; 번++) {
      const [, 틀y, , 틀h] = await this.사각형(스크롤);
      const [, 줄y, , 줄h] = await this.사각형(줄주소);
      if (줄y < 틀y) await this.game.scroll(-1, { at: 스크롤 });
      else if (줄y + 줄h > 틀y + 틀h) await this.game.scroll(1, { at: 스크롤 });
      else return;
      await 쉬기(300);
    }
    throw new Error(`우편 줄 ${줄주소} 을 스크롤 영역 안으로 못 올렸다`);
  }

  private async 줄주소(제목: string): Promise<string> {
    const 줄 = await this.줄찾기(제목);
    if (줄 === null) throw new Error(`우편함에 "${제목}" 줄이 없다`);
    await this.줄보이게(줄.주소);
    return 줄.주소;
  }

  async 받기(제목: string): Promise<void> {
    await this.game.click(`${await this.줄주소(제목)}/Button 받기`);
  }

  async 빠르게두번받기(제목: string): Promise<number> {
    const 버튼 = `${await this.줄주소(제목)}/Button 받기`;
    const 결과 = await Promise.allSettled([this.game.click(버튼), this.game.click(버튼)]);
    const 눌림 = 결과.filter((r) => r.status === 'fulfilled').length;
    if (눌림 === 0) throw new Error(`"${제목}" 줄 [받기] 를 한 번도 못 눌렀다: ${String((결과[0] as PromiseRejectedResult).reason)}`);
    return 눌림;
  }

  async 삭제(제목: string): Promise<void> {
    await this.game.click(`${await this.줄주소(제목)}//Button 삭제`);
  }

  async 모두받기(): Promise<void> {
    await this.game.click(`${패널}/Button 모두 받기`);
  }

  async 모두받기자리(): Promise<{ 버튼: 사각; 창: 사각 }> {
    return { 버튼: await this.사각형(`${패널}/Button 모두 받기`), 창: await this.사각형(패널) };
  }

  async 배치문제(): Promise<unknown[]> {
    return (await this.game.layout(창)).problems;
  }
}
