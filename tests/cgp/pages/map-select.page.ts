import type { GameDriver } from '@platform/kit';

import { 랭킹창 } from './ranking.page.js';

type 찾은것 = Awaited<ReturnType<GameDriver['findAll']>>[number];
type 장면읽는드라이버 = GameDriver & { scenes(): Promise<{ active: string }> };

export type 맵줄 = { 이름: string; 크기: string; 난이도: string };
export type 맵조작안내 = {
  이동키들: string[];
  이동: string;
  선택키: string;
  선택: string;
  취소키: string;
  취소: string;
  랭킹키: string;
  랭킹: string;
};

const 태그뗌 = (글: string): string => 글.replace(/<[^>]*>/g, '');
const 쉬기 = (ms: number): Promise<void> => new Promise((끝) => setTimeout(끝, ms));

const 뿌리경로 = '/CharSelectLocal UI Canvas/MapSelectOverlay';
const 고기숫자 = '/BossRoomHudCanvas/QuadrantHudRoot/QuadrantHud(Clone)/Block/MeatPill/Num';

export class 맵선택창 {
  static readonly 주소 = 'game:CharSelectLocal/CharSelectLocal UI Canvas/MapSelectOverlay';

  private static readonly 랭킹버튼 = `${뿌리경로}/LeaderboardButton`;
  private static readonly 랭킹버튼글 = `${뿌리경로}/LeaderboardButton/txt`;
  private static readonly 랭킹버튼키 = `${뿌리경로}/LeaderboardButton/Keyboard_R/KeyText`;
  private static readonly 안내 = {
    이동키Q: `${뿌리경로}/Keyboard_Bot/Map/Icons/Key_Q/KeyText`,
    이동키E: `${뿌리경로}/Keyboard_Bot/Map/Icons/Key_E/KeyText`,
    이동: `${뿌리경로}/Keyboard_Bot/Map/txt`,
    선택키: `${뿌리경로}/Keyboard_Bot/Select/Key_Enter/KeyText`,
    선택: `${뿌리경로}/Keyboard_Bot/Select/txt`,
    취소키: `${뿌리경로}/Keyboard_Bot/Cancel/Key_Esc/KeyText`,
    취소: `${뿌리경로}/Keyboard_Bot/Cancel/txt`,
    랭킹키: `${뿌리경로}/Keyboard_Bot/Ranking/Key_R/KeyText`,
    랭킹: `${뿌리경로}/Keyboard_Bot/Ranking/txt`,
  };

  constructor(private readonly game: GameDriver) {}

  private async 켜진것들(): Promise<찾은것[]> {
    const 모두 = await this.game.findAll('//*[@name=MapSelectOverlay]//*', { inactive: true });
    return 모두.filter((o) => o.active !== false);
  }

  private 제목줄(켜진: 찾은것[]): 찾은것 | undefined {
    return 켜진.find((o) => o.path.endsWith('/MapTitleText'));
  }

  private async 켜진맵이름이될때까지(조건: (이름: string | null) => boolean, 한도ms: number): Promise<boolean> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      if (조건(await this.맵이름읽기())) return true;
      if (Date.now() >= 끝) return false;
      await 쉬기(150);
    }
  }

  async 떴나(한도ms = 10_000): Promise<boolean> {
    return this.켜진맵이름이될때까지((이름) => 이름 !== null, 한도ms);
  }

  async 열기(한도ms = 10_000): Promise<void> {
    if (!(await this.떴나(한도ms))) throw new Error(`맵 선택 창이 ${한도ms / 1000}초 안에 뜨지 않았습니다 (${맵선택창.주소})`);
  }

  async 닫혔나(한도ms = 10_000): Promise<boolean> {
    return this.켜진맵이름이될때까지((이름) => 이름 === null, 한도ms);
  }

  async 맵이름읽기(): Promise<string | null> {
    const 줄 = this.제목줄(await this.켜진것들());
    return 줄?.text === undefined ? null : 태그뗌(줄.text);
  }

  async 제목읽기(): Promise<string | null> {
    const 줄 = (await this.켜진것들()).find((o) => o.path.endsWith('/TitleText'));
    return 줄?.text === undefined ? null : 태그뗌(줄.text);
  }

  private async 맵칸글읽기(칸: 'Size' | 'Level'): Promise<string | null> {
    const 켜진 = await this.켜진것들();
    const 제목 = this.제목줄(켜진);
    if (!제목) return null;
    const 묶음 = 제목.path.replace(/\/MapTitleText$/, '');
    const 줄 = 켜진.find((o) => o.path === `${묶음}/${칸}/Text`);
    return 줄?.text === undefined ? null : 태그뗌(줄.text);
  }

  async 크기글읽기(): Promise<string | null> {
    return this.맵칸글읽기('Size');
  }

  async 난이도글읽기(): Promise<string | null> {
    return this.맵칸글읽기('Level');
  }

  async 지금맵읽기(): Promise<맵줄> {
    return { 이름: (await this.맵이름읽기()) ?? '', 크기: (await this.크기글읽기()) ?? '', 난이도: (await this.난이도글읽기()) ?? '' };
  }

  async 좌우버튼보이나(): Promise<boolean> {
    const 켜진 = await this.켜진것들();
    const 이름 = (끝: string) => 켜진.some((o) => o.path.endsWith(`/${끝}`) && o.interactable !== false);
    return 이름('L') && 이름('R');
  }

  private async 맵이바뀔때까지(앞: string | null, 한도ms: number): Promise<string | null> {
    await this.켜진맵이름이될때까지((이름) => 이름 !== null && 이름 !== 앞, 한도ms);
    return this.맵이름읽기();
  }

  async 다음맵으로(한도ms = 3_000): Promise<string | null> {
    const 앞 = await this.맵이름읽기();
    await this.game.key('E');
    return this.맵이바뀔때까지(앞, 한도ms);
  }

  async 앞맵으로(한도ms = 3_000): Promise<string | null> {
    const 앞 = await this.맵이름읽기();
    await this.game.key('Q');
    return this.맵이바뀔때까지(앞, 한도ms);
  }

  async 오른쪽버튼누르기(한도ms = 3_000): Promise<string | null> {
    return this.좌우버튼누르기('R', 한도ms);
  }

  async 왼쪽버튼누르기(한도ms = 3_000): Promise<string | null> {
    return this.좌우버튼누르기('L', 한도ms);
  }

  private async 좌우버튼누르기(끝: 'L' | 'R', 한도ms: number): Promise<string | null> {
    const 줄 = (await this.켜진것들()).find((o) => o.path.endsWith(`/${끝}`));
    if (!줄) throw new Error(`맵 선택 창에서 ${끝} 버튼을 찾지 못했습니다 (${맵선택창.주소})`);
    const 앞 = await this.맵이름읽기();
    await this.game.click(줄.path);
    return this.맵이바뀔때까지(앞, 한도ms);
  }

  async 맵차례읽기(번 = 10): Promise<맵줄[]> {
    const 줄들: 맵줄[] = [await this.지금맵읽기()];
    for (let i = 1; i < 번; i++) {
      await this.다음맵으로();
      줄들.push(await this.지금맵읽기());
    }
    return 줄들;
  }

  async 랭킹버튼글읽기(): Promise<string> {
    return this.game.text(맵선택창.랭킹버튼글);
  }

  async 랭킹버튼키읽기(): Promise<string> {
    return this.game.text(맵선택창.랭킹버튼키);
  }

  async 조작안내읽기(): Promise<맵조작안내> {
    const 읽기 = async (주소: string): Promise<string> => 태그뗌(await this.game.text(주소));
    return {
      이동키들: [await 읽기(맵선택창.안내.이동키Q), await 읽기(맵선택창.안내.이동키E)],
      이동: await 읽기(맵선택창.안내.이동),
      선택키: await 읽기(맵선택창.안내.선택키),
      선택: await 읽기(맵선택창.안내.선택),
      취소키: await 읽기(맵선택창.안내.취소키),
      취소: await 읽기(맵선택창.안내.취소),
      랭킹키: await 읽기(맵선택창.안내.랭킹키),
      랭킹: await 읽기(맵선택창.안내.랭킹),
    };
  }

  async 랭킹누르기(한도ms = 10_000): Promise<랭킹창> {
    await this.game.click(맵선택창.랭킹버튼);
    const 창 = new 랭킹창(this.game);
    await 창.열기(한도ms);
    return 창;
  }

  async Esc누르기(한도ms = 10_000): Promise<void> {
    await this.game.key('Escape');
    if (!(await this.닫혔나(한도ms))) throw new Error(`Esc 를 눌러도 맵 선택 창이 ${한도ms / 1000}초 안에 닫히지 않았습니다 (${맵선택창.주소})`);
  }

  async 들어가기(맵: string, 판한도ms = 90_000): Promise<void> {
    let 지금 = await this.맵이름읽기();
    for (let i = 0; i < 12 && 지금 !== 맵; i++) 지금 = await this.다음맵으로();
    if (지금 !== 맵) throw new Error(`맵 선택 창을 E 로 끝까지 넘겨도 「${맵}」 이 나오지 않았습니다 (마지막 「${지금 ?? ''}」)`);
    await this.game.key('Return');
    const 끝 = Date.now() + 판한도ms;
    for (;;) {
      if ((await (this.game as 장면읽는드라이버).scenes()).active !== 'CharSelectLocal') break;
      if (Date.now() >= 끝) throw new Error(`「${맵}」 에서 Enter 를 쳐도 장면이 ${판한도ms / 1000}초 안에 캐릭터 선택에서 바뀌지 않았습니다`);
      await 쉬기(300);
    }
    await this.game.waitFor(고기숫자, { timeoutMs: Math.max(1_000, 끝 - Date.now()) });
  }
}
