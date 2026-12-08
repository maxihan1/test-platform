import type { GameDriver } from '@platform/kit';

import { 장면기다리기 } from '../helpers/scene.helper.js';

const 캔버스 = '/CharacterSelectCanvas';
const 카드묶음 = `${캔버스}/PlayerSeats`;
const 카드 = (자리: number): string => `${카드묶음}/PlayerSeat (${String(자리)})/AnimationContainer`;
const 준비글주소 = `${캔버스}/ClassInfoBox/DecorativeFrame/Ready Btn/Text (TMP)`;
const 인원글주소 = `${캔버스}/NumPlayersBox/Text (TMP)`;
const 안내글들 = `${캔버스}/MessageWindow/Mask/MessageFeed/*/AnimatedMessageBox/Text (TMP)`;

const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export type 직업 = '탱커' | '궁수' | '마법사' | '도적';

export class 로비화면 {
  static readonly 주소 = 'game:CharSelect';
  static readonly 카드묶음 = 카드묶음;
  static readonly 자리: Record<직업, readonly [number, number]> = { 탱커: [0, 1], 궁수: [2, 3], 마법사: [4, 5], 도적: [6, 7] };

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<로비화면> {
    await 장면기다리기(game, ['CharSelect']);
    await game.waitFor('TitleText (TMP)', { timeoutMs: 10_000 });
    return new 로비화면(game);
  }

  static 스킬아이콘(번호: 1 | 2): string {
    return `AbilityIcon${String(번호)}`;
  }

  async 제목(): Promise<string> {
    return 색떼기(await this.game.text('TitleText (TMP)'));
  }

  async 카드수(): Promise<number> {
    return (await this.game.findAll(`${카드묶음}/*/AnimationContainer/ClickInteract`)).length;
  }

  async 카드고르기(자리: number): Promise<void> {
    await this.game.click(`${카드(자리)}/ClickInteract`);
    await this.game.waitFor('CurrentClass (TMP)', { timeoutMs: 5_000 });
  }

  async 카드직업읽기(자리: number): Promise<string> {
    await this.카드고르기(자리);
    return 색떼기(await this.game.text('CurrentClass (TMP)'));
  }

  async 카드눌림(자리: number): Promise<boolean> {
    const 찾음 = await this.game.find(`${카드(자리)}/ClickInteract`);
    if (찾음 === null) throw new Error(`[로비] ${String(자리)}번 카드 버튼이 없다`);
    return 찾음.interactable === true;
  }

  async 카드눌림기다리기(자리: number, 바람: boolean, 한도ms = 10_000): Promise<boolean> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.카드눌림(자리);
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.카드눌림(자리);
    }
    return 지금;
  }

  async 카드이름글(자리: number): Promise<string | null> {
    const 찾음 = await this.game.find(`${카드(자리)}/PlayerName (TMP)`);
    return 찾음 === null ? null : 색떼기(찾음.text ?? '');
  }

  async 카드이름글기다리기(자리: number, 든글: string, 한도ms = 10_000): Promise<string | null> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.카드이름글(자리);
    while (!(지금 ?? '').includes(든글) && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.카드이름글(자리);
    }
    return 지금;
  }

  async 환영글(): Promise<string> {
    return 색떼기(await this.game.text('Player'));
  }

  async P번호(): Promise<string | null> {
    return /P\d+/.exec(await this.환영글())?.[0] ?? null;
  }

  async P번호기다리기(바람: string, 한도ms = 10_000): Promise<string | null> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.P번호();
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.P번호();
    }
    return 지금;
  }

  async 직업안내글(): Promise<string | null> {
    const 찾음 = await this.game.find('Class instr (TMP)');
    return 찾음 === null ? null : 색떼기(찾음.text ?? '');
  }

  async 직업이름(): Promise<string | null> {
    const 찾음 = await this.game.find('CurrentClass (TMP)');
    return 찾음 === null ? null : 색떼기(찾음.text ?? '');
  }

  async 스킬아이콘있나(번호: 1 | 2): Promise<boolean> {
    return (await this.game.find(로비화면.스킬아이콘(번호))) !== null;
  }

  async 접속인원글(): Promise<string> {
    return 색떼기(await this.game.text(인원글주소));
  }

  async 접속인원글기다리기(바람: string, 한도ms = 15_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.접속인원글();
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.접속인원글();
    }
    return 지금;
  }

  async 준비글(): Promise<string> {
    return 색떼기(await this.game.text(준비글주소));
  }

  async 준비누르기(): Promise<void> {
    await this.game.click('Ready Btn');
  }

  async 준비글기다리기(바람: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.준비글();
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.준비글();
    }
    return 지금;
  }

  async 입장안내들(): Promise<string[]> {
    return (await this.game.findAll(안내글들)).map((x) => 색떼기(x.text ?? '')).filter((g) => g !== '');
  }

  async 입장안내기다리기(든글: string, 한도ms = 15_000): Promise<string | null> {
    const 끝 = Date.now() + 한도ms;
    while (Date.now() < 끝) {
      const 찾음 = (await this.입장안내들()).find((g) => g.includes(든글));
      if (찾음 !== undefined) return 찾음;
      await 쉬기(300);
    }
    return null;
  }
}
