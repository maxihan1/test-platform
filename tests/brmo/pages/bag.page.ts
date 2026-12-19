import type { GameDriver } from '@platform/kit';

import { HUD창, 색떼기 } from '../components/hud-window.component.js';

export type 장착칸이름 = '무기' | '갑옷' | '장신구';
export type 가방줄 = { 이름글: string; 이름: string; 개수: number | null; 설명: string };
export type 장착칸글 = { 이름: string; 설명: string | null; 단추들: string[] };

const 개수꼬리 = /\s+x(\d+)$/;
const 색만 = (원문: string): string | null => /<color=(#[0-9A-Fa-f]{6})>/.exec(원문)?.[1]?.toUpperCase() ?? null;

export class 가방창 {
  static readonly 주소 = 'game:*/Showcase HUD/Window 가방';

  private readonly 창: HUD창;
  private readonly 장착칸들: string;

  private constructor(private readonly game: GameDriver) {
    this.창 = new HUD창(game, '가방');
    this.장착칸들 = `${this.창.패널}/Gear`;
  }

  static async 열기(game: GameDriver): Promise<가방창> {
    const 가방 = new 가방창(game);
    await 가방.창.열기();
    await game.waitFor(`${가방.장착칸들}/Label/Text`, { timeoutMs: 10_000 });
    return 가방;
  }

  async 닫기(): Promise<void> {
    await this.창.닫기();
  }

  async 제목(): Promise<string> {
    return this.창.제목();
  }

  async 장착중머리글(): Promise<string> {
    return 색떼기(await this.한글읽기(`${this.창.패널}/Label[0]/Text`));
  }

  async 능력줄글(): Promise<string> {
    return 색떼기(await this.한글읽기(`${this.장착칸들}/Label/Text`));
  }

  async 장착칸머리들(): Promise<string[]> {
    const 칸들: 장착칸이름[] = ['무기', '갑옷', '장신구'];
    const 머리들: string[] = [];
    for (const 칸 of 칸들) 머리들.push(색떼기(await this.한글읽기(`${this.장착칸들}/${칸}/Label[0]/Text`)));
    return 머리들;
  }

  async 장착칸(칸: 장착칸이름): Promise<장착칸글> {
    const 자리 = `${this.장착칸들}/${칸}`;
    const 설명 = await this.있으면읽기(`${자리}/Label[2]/Text`);
    return {
      이름: 색떼기(await this.한글읽기(`${자리}/Label[1]/Text`)),
      설명: 설명 === null ? null : 색떼기(설명),
      단추들: await this.단추이름들(자리),
    };
  }

  async 해제(칸: 장착칸이름): Promise<void> {
    await this.game.click(`${this.장착칸들}/${칸}/Button 해제`);
  }

  async 줄수(): Promise<number> {
    return this.창.줄수();
  }

  async 줄이름글들(): Promise<string[]> {
    const 수 = await this.창.줄수();
    const 글들: string[] = [];
    for (let 순번 = 0; 순번 < 수; 순번 += 1) 글들.push(색떼기(await this.한글읽기(`${this.창.줄(순번)}/Label[0]/Text`)));
    return 글들;
  }

  async 줄이름들(): Promise<string[]> {
    return (await this.줄이름글들()).map((글) => 글.replace(개수꼬리, ''));
  }

  async 줄순번들(이름: string): Promise<number[]> {
    const 이름들 = await this.줄이름들();
    return 이름들.flatMap((줄이름, 순번) => (줄이름 === 이름 ? [순번] : []));
  }

  async 줄찾기(이름: string, 몇째 = 0): Promise<number> {
    const 순번들 = await this.줄순번들(이름);
    const 순번 = 순번들[몇째];
    if (순번 === undefined) throw new Error(`가방 창에 "${이름}" 줄이 ${String(몇째 + 1)}개 이상 없다 · 찾은 줄 ${String(순번들.length)}개`);
    return 순번;
  }

  async 줄글(이름: string, 몇째 = 0): Promise<가방줄> {
    const 줄 = this.창.줄(await this.줄찾기(이름, 몇째));
    const 이름글 = 색떼기(await this.한글읽기(`${줄}/Label[0]/Text`));
    const 꼬리 = 개수꼬리.exec(이름글);
    return {
      이름글,
      이름: 이름글.replace(개수꼬리, ''),
      개수: 꼬리?.[1] === undefined ? null : Number(꼬리[1]),
      설명: 색떼기(await this.한글읽기(`${줄}/Label[1]/Text`)),
    };
  }

  async 이름색(이름: string, 몇째 = 0): Promise<string | null> {
    return 색만(await this.한글읽기(`${this.창.줄(await this.줄찾기(이름, 몇째))}/Label[0]/Text`));
  }

  async 줄단추들(이름: string, 몇째 = 0): Promise<string[]> {
    return this.단추이름들(this.창.줄(await this.줄찾기(이름, 몇째)));
  }

  async 판매단추글(이름: string, 몇째 = 0): Promise<string> {
    const 판매 = (await this.줄단추들(이름, 몇째)).find((단추) => 단추.startsWith('판매'));
    if (판매 === undefined) throw new Error(`가방 창 "${이름}" 줄에 판매 단추가 없다`);
    return 판매;
  }

  async 장착(이름: string, 몇째 = 0): Promise<void> {
    await this.줄단추누르기(이름, 몇째, (단추) => 단추 === '장착');
  }

  async 사용(이름: string, 몇째 = 0): Promise<void> {
    await this.줄단추누르기(이름, 몇째, (단추) => 단추 === '사용');
  }

  async 판매(이름: string, 몇째 = 0): Promise<void> {
    await this.줄단추누르기(이름, 몇째, (단추) => 단추.startsWith('판매'));
  }

  private async 줄단추누르기(이름: string, 몇째: number, 맞나: (단추: string) => boolean): Promise<void> {
    const 순번 = await this.줄찾기(이름, 몇째);
    await this.창.줄보이게(순번);
    const 줄 = this.창.줄(순번);
    const 단추들 = await this.단추이름들(줄);
    const 단추 = 단추들.find(맞나);
    if (단추 === undefined) throw new Error(`가방 창 "${이름}" 줄에 누를 단추가 없다 · 있는 단추 ${단추들.join(', ') || '없음'}`);
    await this.game.click(`${줄}/Button ${단추}`);
  }

  private async 단추이름들(부모: string): Promise<string[]> {
    return (await this.game.findAll(`${부모}/*`))
      .map((찾음) => /\/Button ([^/]+)$/.exec(찾음.path)?.[1])
      .filter((이름): 이름 is string => 이름 !== undefined);
  }

  private async 있으면읽기(주소: string, 한도ms = 5_000): Promise<string | null> {
    const 끝 = Date.now() + 한도ms;
    do {
      const 찾음 = await this.game.findAll(주소);
      if (찾음.length === 0) return null;
      if (찾음.length === 1) return 찾음[0]?.text ?? '';
    } while (Date.now() < 끝);
    throw new Error(`가방 창 ${주소} 글이 ${String(한도ms)}ms 동안 여럿 맞았다`);
  }

  private async 한글읽기(주소: string, 한도ms = 5_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 맞은수 = 0;
    do {
      const 찾음 = await this.game.findAll(주소);
      맞은수 = 찾음.length;
      if (맞은수 === 1) return 찾음[0]?.text ?? '';
    } while (Date.now() < 끝);
    throw new Error(`가방 창 ${주소} 글을 ${String(한도ms)}ms 동안 하나로 못 읽었다 · 마지막에 ${String(맞은수)}개 맞음`);
  }

  async 두번판매(이름: string, 몇째 = 0): Promise<void> {
    const 순번 = await this.줄찾기(이름, 몇째);
    await this.창.줄보이게(순번);
    const 줄 = this.창.줄(순번);
    const 단추 = (await this.단추이름들(줄)).find((이름글) => 이름글.startsWith('판매'));
    if (단추 === undefined) throw new Error(`가방 창 "${이름}" 줄에 판매 단추가 없다`);
    await this.game.click(`${줄}/Button ${단추}`, { count: 2 });
  }

  async 설명글색(이름: string, 몇째 = 0): Promise<string | null> {
    const 주소 = `${this.창.줄(await this.줄찾기(이름, 몇째))}/Label[1]/Text`;
    const 태그색 = 색만(await this.한글읽기(주소));
    if (태그색 !== null) return 태그색;
    const 값 = await this.game.get(주소, 'TextMeshProUGUI.color');
    if (!Array.isArray(값) || !값.every((v): v is number => typeof v === 'number')) throw new Error(`가방 창 "${이름}" 설명 글 TextMeshProUGUI.color 가 숫자 목록이 아니다 · ${JSON.stringify(값)}`);
    return `#${값.slice(0, 3).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  }
}
