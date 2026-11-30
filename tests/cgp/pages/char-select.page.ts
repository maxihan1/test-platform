import type { GameDriver } from '@platform/kit';

import { 맵선택창 } from './map-select.page.js';
import { 식물고르기창 } from './plant-pick.page.js';
import { 로딩이걷힐때까지 } from './stage.page.js';

type 찾은것 = Awaited<ReturnType<GameDriver['findAll']>>[number];
type 장면읽는드라이버 = GameDriver & { scenes(): Promise<{ active: string }> };

export type 칸상태 = { 커서: number; 칸: string[]; 칸줄보임: boolean };
export type 캐릭터선택조작안내 = {
  바꿈키들: string[];
  바꿈: string;
  이동: string;
  자세히키: string;
  자세히: string;
  선택키: string;
  선택: string;
  취소키: string;
  취소: string;
};

const 붙여 = (글: string): string => 글.replace(/\s/g, '');
const 태그뗌 = (글: string): string => 글.replace(/<[^>]*>/g, '');
const 쉬기 = (ms: number): Promise<void> => new Promise((끝) => setTimeout(끝, ms));

const 칸그림: Record<string, string> = { Fire: '불 꽃', Twin: '쌍둥이 꽃', Slow: '눈 버섯', Poison: '독뿡이', Sniper: '아기별꽃' };

const 캔버스 = '/CharSelectLocal UI Canvas';
const 칸패널 = `${캔버스}/Hud/Seats/CharSelectSeatPanel`;
const 안내줄 = `${캔버스}/Hud/Keyboard_Bot`;

export class 캐릭터선택화면 {
  static readonly 주소 = 'game:CharSelectLocal';

  static readonly 고양이들 = ['루미', '캣피', '보보'];

  private static readonly 식물안내 = `${칸패널}/Plants/Text`;
  private static readonly 준비 = `${칸패널}/ReadyFocus/IdleContent/Text`;
  private static readonly 준비끝 = `${칸패널}/ReadyFocus/DoneContent/Text`;
  private static readonly 고양이이름 = '//*[@name=nametext]';
  private static readonly 조작 = {
    바꿈키Q: `${안내줄}/Change/Key_Q/KeyText`,
    바꿈키E: `${안내줄}/Change/Key_E/KeyText`,
    바꿈: `${안내줄}/Change/txt`,
    이동: `${안내줄}/Move/txt`,
    자세히키: `${안내줄}/Detail/Key_Tab/KeyText`,
    자세히: `${안내줄}/Detail/txt`,
    선택키: `${안내줄}/Select/Key_Enter/KeyText`,
    선택: `${안내줄}/Select/txt`,
    취소키: `${안내줄}/Cancel/Key_Esc/KeyText`,
    취소: `${안내줄}/Cancel/txt`,
  };

  constructor(private readonly game: GameDriver) {}

  async 열기(한도ms = 10_000): Promise<void> {
    await this.game.waitFor(캐릭터선택화면.조작.바꿈, { timeoutMs: 한도ms });
    await 로딩이걷힐때까지(this.game, 한도ms);
  }

  async 장면읽기(): Promise<string> {
    return (await (this.game as 장면읽는드라이버).scenes()).active;
  }

  async 조작안내읽기(): Promise<캐릭터선택조작안내> {
    const 읽기 = async (주소: string): Promise<string> => 태그뗌(await this.game.text(주소));
    const 줄 = 캐릭터선택화면.조작;
    return {
      바꿈키들: [await 읽기(줄.바꿈키Q), await 읽기(줄.바꿈키E)],
      바꿈: await 읽기(줄.바꿈),
      이동: await 읽기(줄.이동),
      자세히키: await 읽기(줄.자세히키),
      자세히: await 읽기(줄.자세히),
      선택키: await 읽기(줄.선택키),
      선택: await 읽기(줄.선택),
      취소키: await 읽기(줄.취소키),
      취소: await 읽기(줄.취소),
    };
  }

  async 식물안내보이나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(캐릭터선택화면.식물안내, { timeoutMs: 한도ms }).then(
      () => true,
      () => false,
    );
  }

  async 식물안내글읽기(): Promise<string> {
    return 태그뗌(await this.game.text(캐릭터선택화면.식물안내));
  }

  async 식물칸단계로(Enter최대번 = 4, 한번당한도ms = 2_500): Promise<void> {
    for (let i = 0; i < Enter최대번; i++) {
      if (await this.식물안내보이나(i === 0 ? 500 : 한번당한도ms)) return;
      await this.game.key('Return');
      if (await this.식물안내보이나(한번당한도ms)) return;
    }
    throw new Error(`Enter 를 ${Enter최대번}번 눌러도 식물 칸 단계로 넘어가지 않았습니다 (${캐릭터선택화면.주소})`);
  }

  async 색고르기단계로(Esc최대번 = 3, 한번당한도ms = 2_500): Promise<void> {
    for (let i = 0; i < Esc최대번; i++) {
      if (!(await this.식물안내보이나(300))) return;
      await this.game.key('Escape');
      await this.game.waitFor(캐릭터선택화면.식물안내, { gone: true, timeoutMs: 한번당한도ms }).catch(() => undefined);
    }
    if (await this.식물안내보이나(300)) throw new Error(`Esc 를 ${Esc최대번}번 눌러도 색 고르기 단계로 돌아가지 않았습니다 (${캐릭터선택화면.주소})`);
  }

  private async 켜진모두(): Promise<찾은것[]> {
    const 모두 = await this.game.findAll('//*[@name=Plants]//*', { inactive: true });
    return 모두.filter((o) => o.active !== false);
  }

  async 칸상태읽기(): Promise<칸상태> {
    let 커서 = -1;
    const 칸 = ['', '', ''];
    let 칸줄보임 = false;
    for (const o of await this.켜진모두()) {
      if (/\/Plants\/Bg$/.test(o.path)) 칸줄보임 = true;
      const m = /CharSelectSeatPanel(?:\[0\])?\/Plants\/(\d)\/([A-Za-z_]+)$/.exec(o.path);
      if (!m) continue;
      const 번 = Number(m[1]) - 1;
      if (m[2] === 'Select_Arrow') 커서 = 번;
      else if (칸그림[m[2] as string]) 칸[번] = 칸그림[m[2] as string] as string;
    }
    return { 커서, 칸, 칸줄보임 };
  }

  async 칸셋읽기(): Promise<string[]> {
    return (await this.칸상태읽기()).칸;
  }

  async 칸식물읽기(번호: number): Promise<string> {
    return (await this.칸셋읽기())[번호 - 1] ?? '';
  }

  async 칸셋보이나(한도ms = 10_000): Promise<boolean> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 줄 = await this.켜진모두();
      if ([1, 2, 3].every((n) => 줄.some((o) => new RegExp(`/Plants/${n}$`).test(o.path)))) return true;
      if (Date.now() >= 끝) return false;
      await 쉬기(200);
    }
  }

  private async 상태가바뀔때까지(앞: 칸상태, 한도ms: number): Promise<void> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 지금 = await this.칸상태읽기();
      if (지금.커서 !== 앞.커서 || 지금.칸.join('|') !== 앞.칸.join('|')) return;
      if (Date.now() >= 끝) return;
      await 쉬기(100);
    }
  }

  async 칸고르기(번호: number): Promise<void> {
    if (번호 < 1 || 번호 > 3) throw new Error(`식물 칸 번호는 1~3 이어야 합니다 (받은 값 ${번호})`);
    await this.식물칸단계로();
    const 목표 = 번호 - 1;
    for (let i = 0; i < 8; i++) {
      const 지금 = await this.칸상태읽기();
      if (지금.커서 === 목표) return;
      const 키 = 지금.커서 < 0 ? (지금.칸줄보임 ? 'UpArrow' : 'Return') : 목표 > 지금.커서 ? 'RightArrow' : 'LeftArrow';
      await this.game.key(키);
      await this.상태가바뀔때까지(지금, 1_500);
    }
    throw new Error(`식물 칸 ${번호} 로 커서를 옮기지 못했습니다 (${캐릭터선택화면.주소})`);
  }

  async 칸에서Enter누르기(한도ms = 10_000): Promise<식물고르기창> {
    await this.game.key('Return');
    const 창 = new 식물고르기창(this.game);
    await 창.열기(한도ms);
    return 창;
  }

  async 칸열기(번호: number, 한도ms = 10_000): Promise<식물고르기창> {
    await this.칸고르기(번호);
    return this.칸에서Enter누르기(한도ms);
  }

  async 칸에식물고르기(번호: number, 식물: string): Promise<void> {
    const 창 = await this.칸열기(번호);
    const 도착 = await 창.식물로가기(식물);
    if (붙여(도착) !== 붙여(식물)) throw new Error(`식물 고르기 창에서 「${식물}」 까지 가지 못했습니다 (마지막 카드 「${도착}」)`);
    await 창.고르기();
  }

  async 칸셋채우기(식물들: string[]): Promise<string[]> {
    if (식물들.length !== 3) throw new Error(`식물 칸은 셋이라 식물 셋을 넘겨야 합니다 (받은 수 ${식물들.length})`);
    if (new Set(식물들.map(붙여)).size !== 3) throw new Error(`식물 셋이 서로 달라야 합니다 (받은 값 ${식물들.join(' · ')})`);
    await this.식물칸단계로();
    for (let 차례 = 0; 차례 < 3; 차례++) {
      for (let 번호 = 1; 번호 <= 3; 번호++) {
        const 지금 = await this.칸식물읽기(번호);
        if (붙여(지금) !== 붙여(식물들[번호 - 1] as string)) await this.칸에식물고르기(번호, 식물들[번호 - 1] as string);
      }
      const 칸 = await this.칸셋읽기();
      if (칸.every((글, i) => 붙여(글) === 붙여(식물들[i] as string))) return 칸;
    }
    throw new Error(`식물 칸을 ${식물들.join(' · ')} 로 채우지 못했습니다 (지금 ${(await this.칸셋읽기()).join(' · ')})`);
  }

  async 준비떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(캐릭터선택화면.준비, { text: '준비', timeoutMs: 한도ms }).then(
      () => true,
      () => false,
    );
  }

  async 준비글읽기(): Promise<string> {
    return 태그뗌(await this.game.text(캐릭터선택화면.준비));
  }

  async 준비끝글읽기(): Promise<string> {
    return 태그뗌(await this.game.text(캐릭터선택화면.준비끝));
  }

  async 준비로내려가기(한도ms = 3_000): Promise<void> {
    const 앞 = await this.칸상태읽기();
    if (앞.커서 < 0) return;
    await this.game.key('DownArrow');
    const 끝 = Date.now() + 한도ms;
    while ((await this.칸상태읽기()).커서 >= 0) {
      if (Date.now() >= 끝) throw new Error(`↓ 를 눌러도 커서가 식물 칸에서 「준비」로 내려가지 않았습니다 (${캐릭터선택화면.주소})`);
      await 쉬기(100);
    }
  }

  async 준비누르기(한도ms = 10_000): Promise<맵선택창> {
    await this.준비로내려가기();
    await this.game.key('Return');
    const 창 = new 맵선택창(this.game);
    await 창.열기(한도ms);
    return 창;
  }

  async Esc누르기(): Promise<void> {
    await this.game.key('Escape');
  }

  private async 고양이이름찾기(): Promise<string | null> {
    const 줄 = (await this.game.findAll(캐릭터선택화면.고양이이름, { inactive: true })).find((o) => o.active !== false);
    return 줄?.text === undefined ? null : 태그뗌(줄.text).trim();
  }

  private async 고양이이름이될때까지(조건: (이름: string | null) => boolean, 한도ms: number): Promise<boolean> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      if (조건(await this.고양이이름찾기())) return true;
      if (Date.now() >= 끝) return false;
      await 쉬기(150);
    }
  }

  private async 자세히열기(): Promise<void> {
    await this.색고르기단계로();
    for (let i = 0; i < 3; i++) {
      if ((await this.고양이이름찾기()) !== null) return;
      await this.game.key('Tab');
      if (await this.고양이이름이될때까지((이름) => 이름 !== null, 2_500)) return;
    }
    throw new Error(`Tab 을 눌러도 자세히 창이 뜨지 않았습니다 (${캐릭터선택화면.주소})`);
  }

  private async 자세히닫기(): Promise<void> {
    if ((await this.고양이이름찾기()) === null) return;
    await this.game.key('Tab');
    await this.고양이이름이될때까지((이름) => 이름 === null, 2_500);
  }

  async 지금고양이이름(): Promise<string> {
    await this.자세히열기();
    const 이름 = (await this.고양이이름찾기()) ?? '';
    await this.자세히닫기();
    return 이름;
  }

  async 고양이고르기(이름: string): Promise<string> {
    if (!캐릭터선택화면.고양이들.includes(이름)) throw new Error(`모르는 고양이 「${이름}」 — ${캐릭터선택화면.고양이들.join(' · ')} 중 하나여야 합니다`);
    await this.자세히열기();
    let 지금 = await this.고양이이름찾기();
    for (let i = 0; i < 4 && 지금 !== 이름; i++) {
      const 앞 = 지금;
      await this.game.key('E');
      await this.고양이이름이될때까지((글) => 글 !== null && 글 !== 앞, 2_500);
      지금 = await this.고양이이름찾기();
    }
    await this.자세히닫기();
    if (지금 !== 이름) throw new Error(`E 로 넘겨도 고양이가 「${이름}」 이 되지 않았습니다 (마지막 「${지금 ?? ''}」)`);
    return 지금;
  }
}
