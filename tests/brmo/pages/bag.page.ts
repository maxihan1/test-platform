import type { GameDriver } from '@platform/kit';

import { HUD부품 } from '../components/hud.component.js';

const 창 = '/Showcase HUD/Window 가방';
const 판 = `${창}/Panel 가방`;
const 장비 = `${판}/Gear`;
const 목록 = `${판}/Scroll`;
const 줄이름글 = `${목록}/Content/*/Label[0]/Text`;

const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 첫색 = (글: string): string | null => /<color=(#[0-9A-Fa-f]{6})>/.exec(글)?.[1]?.toUpperCase() ?? null;
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
type 사각형 = [number, number, number, number];

export type 장착칸 = '무기' | '갑옷' | '장신구';

export type 가방줄 = {
  주소: string;
  이름: string;
  이름색: string | null;
  묶음수: number | null;
  설명: string;
  버튼들: string[];
};

export class 가방창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 가방';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<가방창> {
    if ((await game.find(창)) === null) await new HUD부품(game).메뉴열기('가방', '가방');
    await game.waitFor(`${판}/TitleBar/Text`, { timeoutMs: 10_000 });
    return new 가방창(game);
  }

  async 떴나(): Promise<boolean> {
    return (await this.game.find(창)) !== null;
  }

  async 제목(): Promise<string> {
    return 색떼기(await this.game.text(`${판}/TitleBar/Text`));
  }

  async 장착중글(): Promise<string> {
    return 색떼기(await this.game.text(`${판}/Label[0]/Text`));
  }

  async 목록글(): Promise<string> {
    return 색떼기(await this.game.text(`${판}/Label[1]/Text`));
  }

  async 칸이름들(): Promise<string[]> {
    return (await this.game.findAll(`${장비}/*/Label[0]/Text`)).map((x) => 색떼기(x.text ?? ''));
  }

  async 칸아이템(칸: 장착칸): Promise<string> {
    return 색떼기(await this.game.text(`${장비}/${칸}/Label[1]/Text`));
  }

  async 칸아이템색(칸: 장착칸): Promise<string | null> {
    return 첫색(await this.game.text(`${장비}/${칸}/Label[1]/Text`));
  }

  async 칸설명(칸: 장착칸): Promise<string | null> {
    const 찾음 = await this.game.find(`${장비}/${칸}/Label[2]/Text`);
    return 찾음 === null ? null : 색떼기(찾음.text ?? '');
  }

  async 칸아이템기다리기(칸: 장착칸, 바람: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.칸아이템(칸);
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.칸아이템(칸);
    }
    return 지금;
  }

  async 해제버튼있나(칸: 장착칸): Promise<boolean> {
    return (await this.game.find(`${장비}/${칸}/Button 해제`)) !== null;
  }

  async 해제(칸: 장착칸): Promise<void> {
    const 단추 = `${장비}/${칸}/Button 해제`;
    await this.game.click(단추);
    await this.game.waitFor(단추, { gone: true, timeoutMs: 10_000 });
  }

  async 능력줄(): Promise<string> {
    return 색떼기(await this.game.text(`${장비}/Label/Text`));
  }

  async 능력줄기다리기(바람: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.능력줄();
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.능력줄();
    }
    return 지금;
  }

  async 줄들(): Promise<가방줄[]> {
    const 답: 가방줄[] = [];
    for (const 이름칸 of await this.game.findAll(줄이름글)) {
      const 주소 = 이름칸.path.replace(/\/Label\[0\]\/Text$/, '');
      const 원문 = 이름칸.text ?? '';
      const 맨글 = 색떼기(원문);
      const 묶음 = /\sx(\d+)$/.exec(맨글);
      const 설명칸 = await this.game.find(`${주소}/Label[1]/Text`);
      const 버튼들 = (await this.game.findAll(`${주소}/*`))
        .map((x) => x.path.split('/').pop() ?? '')
        .filter((이름) => 이름.startsWith('Button '))
        .map((이름) => 이름.slice('Button '.length));
      답.push({
        주소,
        이름: 맨글.replace(/\s*x\d+$/, ''),
        이름색: 첫색(원문),
        묶음수: 묶음 === null ? null : Number(묶음[1]),
        설명: 색떼기(설명칸?.text ?? ''),
        버튼들,
      });
    }
    return 답;
  }

  async 줄수(): Promise<number> {
    return (await this.game.findAll(줄이름글)).length;
  }

  async 이름줄들(이름: string): Promise<가방줄[]> {
    return (await this.줄들()).filter((줄) => 줄.이름 === 이름);
  }

  async 개수(이름: string): Promise<number> {
    return (await this.이름줄들(이름)).reduce((합, 줄) => 합 + (줄.묶음수 ?? 1), 0);
  }

  async 개수기다리기(이름: string, 바람: number, 한도ms = 10_000): Promise<number> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.개수(이름);
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.개수(이름);
    }
    return 지금;
  }

  async 판매버튼글(이름: string, 몇째 = 0): Promise<string | null> {
    const 줄 = await this.줄(이름, 몇째);
    const 판매 = 줄.버튼들.find((b) => b.startsWith('판매'));
    return 판매 === undefined ? null : 색떼기(await this.game.text(`${줄.주소}/Button ${판매}/Text`));
  }

  async 장착(이름: string, 몇째 = 0): Promise<void> {
    const 앞 = await this.개수(이름);
    await this.줄버튼누르기(이름, '장착', 몇째);
    await this.개수기다리기(이름, 앞 - 1);
  }

  async 판매(이름: string, 몇째 = 0): Promise<void> {
    const 앞 = await this.개수(이름);
    await this.줄버튼누르기(이름, '판매', 몇째);
    await this.개수기다리기(이름, 앞 - 1);
  }

  async 빠르게두번판매(이름: string, 몇째 = 0): Promise<{ 보냄: number; 오류: string[] }> {
    const 단추 = await this.줄보이게(이름, '판매', 몇째);
    const 결과 = await Promise.allSettled([this.game.click(단추), this.game.click(단추)]);
    return {
      보냄: 결과.filter((r) => r.status === 'fulfilled').length,
      오류: 결과.flatMap((r) => (r.status === 'rejected' ? [String(r.reason).slice(0, 200)] : [])),
    };
  }

  async 사용(이름: string, 몇째 = 0): Promise<void> {
    await this.줄버튼누르기(이름, '사용', 몇째);
  }

  async 닫기(): Promise<void> {
    await this.game.click(`${판}/Button 닫기`);
    await this.game.waitFor(창, { gone: true, timeoutMs: 5_000 });
  }

  private async 줄(이름: string, 몇째: number): Promise<가방줄> {
    const 줄 = (await this.이름줄들(이름))[몇째];
    if (줄 === undefined) throw new Error(`[가방] 창에 ${이름} ${String(몇째 + 1)}번째 줄이 없다`);
    return 줄;
  }

  private async 줄버튼누르기(이름: string, 버튼앞: string, 몇째: number): Promise<void> {
    await this.game.click(await this.줄보이게(이름, 버튼앞, 몇째));
  }

  private async 줄보이게(이름: string, 버튼앞: string, 몇째: number): Promise<string> {
    const 줄 = await this.줄(이름, 몇째);
    const 버튼 = 줄.버튼들.find((b) => b.startsWith(버튼앞));
    if (버튼 === undefined) throw new Error(`[가방] ${이름} 줄에 ${버튼앞} 버튼이 없다 · 있는 버튼 ${줄.버튼들.join(', ')}`);
    const 단추 = `${줄.주소}/Button ${버튼}`;
    for (let 번 = 0; 번 < 40; 번 += 1) {
      const 자리 = await this.자리(단추);
      if (자리 === '안') return 단추;
      await this.game.scroll(자리 === '아래' ? -1 : 1, { at: 목록 });
      await 쉬기(200);
    }
    throw new Error(`[가방] ${이름} 줄 ${버튼앞} 버튼이 목록 안으로 안 들어왔다`);
  }

  private async 자리(단추: string): Promise<'안' | '아래' | '위'> {
    const 버튼칸 = (await this.game.find(단추))?.rect;
    const 목록칸 = (await this.game.find(목록))?.rect;
    if (버튼칸 === undefined || 목록칸 === undefined) throw new Error(`[가방] 사각형을 못 읽었다 · ${단추}`);
    return 위아래(버튼칸, 목록칸);
  }
}

function 위아래(안: 사각형, 밖: 사각형): '안' | '아래' | '위' {
  if (안[1] < 밖[1] - 1) return '아래';
  if (안[1] + 안[3] > 밖[1] + 밖[3] + 1) return '위';
  return '안';
}
