import type { GameDriver } from '@platform/kit';

import { HUD부품 } from '../components/hud.component.js';

const 창 = '/Showcase HUD/Window 일일 퀘스트';
const 판 = `${창}/Panel 일일 퀘스트`;
const 목록 = `${판}/Scroll`;
const 줄이름글 = `${목록}/Content/*/Label[0]/Text`;

const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
type 사각형 = [number, number, number, number];

export type 받기상태 = '켜짐' | '꺼짐' | '없음';

export type 퀘스트줄 = {
  주소: string;
  이름: string;
  보상: string;
  진행: string;
  받기버튼: 받기상태;
  받음글: string | null;
};

export class 퀘스트창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 일일 퀘스트';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<퀘스트창> {
    if ((await game.find(창)) === null) await new HUD부품(game).메뉴열기('퀘스트', '일일 퀘스트');
    await game.waitFor(`${판}/TitleBar/Text`, { timeoutMs: 10_000 });
    return new 퀘스트창(game);
  }

  async 떴나(): Promise<boolean> {
    return (await this.game.find(창)) !== null;
  }

  async 제목(): Promise<string> {
    return 색떼기(await this.game.text(`${판}/TitleBar/Text`));
  }

  async 이름들(): Promise<string[]> {
    return (await this.game.findAll(줄이름글)).map((x) => 색떼기(x.text ?? ''));
  }

  async 줄들(): Promise<퀘스트줄[]> {
    const 답: 퀘스트줄[] = [];
    for (const 이름칸 of await this.game.findAll(줄이름글)) {
      const 주소 = 이름칸.path.replace(/\/Label\[0\]\/Text$/, '');
      const 받음칸 = await this.game.find(`${주소}/Label[3]/Text`);
      답.push({
        주소,
        이름: 색떼기(이름칸.text ?? ''),
        보상: 색떼기(await this.game.text(`${주소}/Label[1]/Text`)),
        진행: 색떼기(await this.game.text(`${주소}/Label[2]/Text`)),
        받기버튼: await this.받기버튼상태(주소),
        받음글: 받음칸 === null ? null : 색떼기(받음칸.text ?? ''),
      });
    }
    return 답;
  }

  async 줄(이름: string): Promise<퀘스트줄> {
    const 찾음 = (await this.줄들()).find((x) => x.이름 === 이름);
    if (찾음 === undefined) throw new Error(`[일일 퀘스트] 창에 ${이름} 줄이 없다`);
    return 찾음;
  }

  async 진행글(이름: string): Promise<string> {
    return (await this.줄(이름)).진행;
  }

  async 진행글기다리기(이름: string, 바람: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.진행글(이름);
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.진행글(이름);
    }
    return 지금;
  }

  async 받기버튼(이름: string): Promise<받기상태> {
    return this.받기버튼상태((await this.줄(이름)).주소);
  }

  async 받기버튼기다리기(이름: string, 바람: 받기상태, 한도ms = 10_000): Promise<받기상태> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.받기버튼(이름);
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.받기버튼(이름);
    }
    return 지금;
  }

  async 받음글(이름: string): Promise<string | null> {
    return (await this.줄(이름)).받음글;
  }

  async 받음글색(이름: string): Promise<number[] | null> {
    const 주소 = `${(await this.줄(이름)).주소}/Label[3]/Text`;
    if ((await this.game.find(주소)) === null) return null;
    const 색 = await this.game.get(주소, 'TextMeshProUGUI.color');
    if (!Array.isArray(색)) throw new Error(`[일일 퀘스트] ${이름} 받음 글 색이 [r,g,b,a] 가 아니다 · ${JSON.stringify(색)}`);
    return 색.map(Number);
  }

  async 보상받기(이름: string): Promise<void> {
    const 단추 = `${(await this.줄(이름)).주소}/Button 보상 받기`;
    await this.보이게(단추);
    await this.game.click(단추);
    await this.game.waitFor(단추, { gone: true, timeoutMs: 10_000 });
  }

  async 받음누르기(이름: string): Promise<void> {
    const 자리 = `${(await this.줄(이름)).주소}/Label[3]/Text`;
    await this.보이게(자리);
    await this.game.click(자리);
  }

  async 닫기(): Promise<void> {
    await this.game.click(`${판}/Button 닫기`);
    await this.game.waitFor(창, { gone: true, timeoutMs: 5_000 });
  }

  private async 받기버튼상태(줄주소: string): Promise<받기상태> {
    const 찾음 = await this.game.find(`${줄주소}/Button 보상 받기`);
    if (찾음 === null) return '없음';
    return 찾음.interactable === true ? '켜짐' : '꺼짐';
  }

  private async 보이게(대상: string): Promise<void> {
    for (let 번 = 0; 번 < 10; 번 += 1) {
      const 자리 = await this.자리(대상);
      if (자리 === '안') return;
      await this.game.scroll(자리 === '아래' ? -1 : 1, { at: 목록 });
      await 쉬기(200);
    }
    throw new Error(`[일일 퀘스트] 목록 안으로 안 들어왔다 · ${대상}`);
  }

  private async 자리(대상: string): Promise<'안' | '아래' | '위'> {
    const 대상칸 = (await this.game.find(대상))?.rect;
    const 목록칸 = (await this.game.find(목록))?.rect;
    if (대상칸 === undefined || 목록칸 === undefined) throw new Error(`[일일 퀘스트] 사각형을 못 읽었다 · ${대상}`);
    return 위아래(대상칸, 목록칸);
  }
}

function 위아래(안: 사각형, 밖: 사각형): '안' | '아래' | '위' {
  if (안[1] < 밖[1] - 1) return '아래';
  if (안[1] + 안[3] > 밖[1] + 밖[3] + 1) return '위';
  return '안';
}
