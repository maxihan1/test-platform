import type { GameDriver } from '@platform/kit';

import { HUD부품 } from '../components/hud.component.js';

const 창 = '/Showcase HUD/Window 친구 · 파티';
const 패널 = `${창}/Panel 친구 · 파티`;
const 이름칸 = `${패널}/Input 캐릭터 이름`;
const 스크롤 = `${패널}/Scroll`;
const 내용 = `${스크롤}/Content`;
const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
type 사각 = [number, number, number, number];

export type 친구줄버튼 = '파티 초대' | '삭제';

export interface 목록줄 {
  차례: number;
  주소: string;
  글: string;
  원문: string;
  버튼들: string[];
  점색: string | null;
}

export interface 목록구역 {
  받은신청머리: string | null;
  받은신청줄들: 목록줄[];
  파티머리: string | null;
  파티원줄들: 목록줄[];
  파티나가기: boolean;
  친구머리: string | null;
  친구줄들: 목록줄[];
}

export class 친구파티창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 친구 · 파티';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<친구파티창> {
    if ((await game.find(창)) === null) await new HUD부품(game).메뉴열기('친구', '친구 · 파티');
    await game.waitFor(`${패널}/Button 닫기`, { timeoutMs: 10_000 });
    return new 친구파티창(game);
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

  async 이름칸안내글(): Promise<string> {
    return 색떼기((await this.game.text(`${이름칸}/Text Area/Text[0]`)) ?? '');
  }

  async 이름넣기(이름: string): Promise<string> {
    return (await this.game.type(이름칸, 이름)).replace(/​/g, '');
  }

  async 친구신청누르기(): Promise<void> {
    await this.game.click(`${패널}/Button 친구 신청`);
  }

  async 친구신청(이름: string): Promise<void> {
    await this.이름넣기(이름);
    await this.친구신청누르기();
  }

  async 파티초대누르기(): Promise<void> {
    await this.game.click(`${패널}/Button 파티 초대`);
  }

  async 파티초대(이름: string): Promise<void> {
    await this.이름넣기(이름);
    await this.파티초대누르기();
  }

  private async 줄하나(차례: number, 줄주소: string): Promise<목록줄> {
    const 아래 = await this.game.findAll(`${줄주소}//*`);
    const 원문 = 아래
      .filter((x) => x.path.endsWith('/Text') && !x.path.slice(줄주소.length).includes('/Button '))
      .map((x) => x.text ?? '')
      .join('\n');
    const 버튼들 = 아래
      .map((x) => x.path.split('/').pop() ?? '')
      .filter((이름) => 이름.startsWith('Button '))
      .map((이름) => 이름.slice('Button '.length));
    const 점색 = /<color=(#[0-9A-Fa-f]{6,8})>\s*●/.exec(원문)?.[1]?.toUpperCase() ?? null;
    return { 차례, 주소: 줄주소, 글: 색떼기(원문), 원문, 버튼들, 점색 };
  }

  async 줄들(): Promise<목록줄[]> {
    let 마지막: unknown;
    for (let 번 = 0; 번 < 4; 번++) {
      try {
        const 줄들 = await this.game.findAll(`${내용}/Row`);
        const 결과: 목록줄[] = [];
        for (const [차례, 줄] of 줄들.entries()) 결과.push(await this.줄하나(차례, 줄.path));
        return 결과;
      } catch (e) {
        마지막 = e;
        await 쉬기(300);
      }
    }
    throw new Error(`친구 · 파티 목록 읽기 실패: ${String(마지막)}`);
  }

  async 구역(): Promise<목록구역> {
    const 줄들 = await this.줄들();
    const 머리차례 = (앞글: string): number => 줄들.findIndex((줄) => 줄.버튼들.length === 0 && 줄.글.startsWith(앞글));
    const 신청 = 머리차례('받은 친구 신청');
    const 파티 = 머리차례('파티');
    const 친구 = 머리차례('친구 ');
    const 사이 = (앞: number, 뒤: number): 목록줄[] => (앞 < 0 ? [] : 줄들.slice(앞 + 1, 뒤 < 0 ? undefined : 뒤));
    const 파티구간 = 사이(파티, 친구);
    return {
      받은신청머리: 신청 < 0 ? null : (줄들[신청]?.글 ?? null),
      받은신청줄들: 사이(신청, 파티 >= 0 ? 파티 : 친구),
      파티머리: 파티 < 0 ? null : (줄들[파티]?.글 ?? null),
      파티원줄들: 파티구간.filter((줄) => 줄.글 !== '' && !줄.버튼들.includes('파티 나가기')),
      파티나가기: await this.파티나가기있나(),
      친구머리: 친구 < 0 ? null : (줄들[친구]?.글 ?? null),
      친구줄들: 사이(친구, -1),
    };
  }

  async 구역기다리기(됐나: (구역: 목록구역) => boolean, 한도ms = 10_000): Promise<목록구역> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 지금 = await this.구역();
      if (됐나(지금) || Date.now() >= 끝) return 지금;
      await 쉬기(500);
    }
  }

  async 줄글자색(줄: 목록줄): Promise<number[]> {
    const 글 = (await this.game.findAll(`${줄.주소}//Text`)).find((x) => !x.path.slice(줄.주소.length).includes('/Button '));
    if (글 === undefined) throw new Error(`${줄.주소} 에 글이 없다`);
    return (await this.game.get(글.path, 'TextMeshProUGUI.color')) as number[];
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
    throw new Error(`친구 · 파티 줄 ${줄주소} 을 스크롤 영역 안으로 못 올렸다`);
  }

  async 친구줄누르기(이름: string, 버튼: 친구줄버튼): Promise<void> {
    const 줄 = (await this.구역()).친구줄들.find((그) => 그.글.includes(이름));
    if (줄 === undefined) throw new Error(`친구 목록에 ${이름} 줄이 없다`);
    await this.줄보이게(줄.주소);
    await this.game.click(`${줄.주소}//Button ${버튼}`);
  }

  async 파티나가기있나(): Promise<boolean> {
    return (await this.game.find(`${내용}//Button 파티 나가기`)) !== null;
  }

  async 파티나가기(): Promise<void> {
    const 버튼 = await this.game.find(`${내용}//Button 파티 나가기`);
    if (버튼 === null) throw new Error('친구 · 파티 창에 [파티 나가기] 가 없다');
    await this.줄보이게(버튼.path);
    await this.game.click(버튼.path);
  }

  async 배치문제(): Promise<unknown[]> {
    return (await this.game.layout(창)).problems;
  }
}
