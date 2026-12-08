import type { GameDriver } from '@platform/kit';
import { 가림이걷힐때까지 } from '@platform/kit/parts';

import { HUD부품 } from '../components/hud.component.js';
import { 가림주소 } from '../helpers/scene.helper.js';
import { 감정막대 } from './emote.page.js';

const 캔버스 = '/BossRoomHudCanvas';
const 행동막대 = `${캔버스}/Hero Action Bar`;
const 초상화 = { 나: `${캔버스}/Party HUD/Hero HUD/Button`, 동료: `${캔버스}/Party HUD/Ally HUD 1/Button` } as const;
const 안내창 = 'HowToPlayPopupPanel';
const 안내확인 = 'Confirmation Button';
const 알림줄글 = `${캔버스}/MessageFeed/Mask/MessageFeed/*/AnimatedMessageBox/Text (TMP)`;
const 머리위이름글 = `${캔버스}/UIStateDisplay(Clone)/UIName/Text (TMP)`;
const 물약버튼 = '/Showcase HUD/Button ';
const 숫자주소 = { 적피해: '/Showcase HUD/DamageNumberEnemy[-1]/Text', 내피해: '/Showcase HUD/DamageNumberMine[-1]/Text', 회복: '/Showcase HUD/HealNumber[-1]/Text' } as const;
const 직업칸 = { 기본체력: 'ServerCharacter.m_CharacterClass.BaseHP.Value', 이동속도: 'ServerCharacter.m_CharacterClass.Speed' } as const;

const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const 단추 = (번호: number): string => `${행동막대}/Button${String(번호)}`;

export type 점 = [number, number, number];
export type 버튼줄 = { 번호: number; 글: string; 키: string };
export type 뜬숫자 = { 글: string; 색: number[] };
export type 배치문제 = Awaited<ReturnType<GameDriver['layout']>>['problems'];

export class 던전화면 {
  static readonly 주소 = 'game:BossRoom';
  static readonly 항아리 = '/PickUpPot(Clone)';

  readonly hud: HUD부품;
  readonly 감정막대: 감정막대;

  constructor(private readonly game: GameDriver) {
    this.hud = new HUD부품(game);
    this.감정막대 = new 감정막대(game);
  }

  static async 뜰때까지(game: GameDriver, 한도ms = 60_000): Promise<던전화면> {
    await game.waitFor(행동막대, { timeoutMs: 한도ms });
    await 가림이걷힐때까지(game, 가림주소);
    return new 던전화면(game);
  }

  async 조작안내뜰때까지(한도ms = 15_000): Promise<void> {
    await this.game.waitFor(안내확인, { timeoutMs: 한도ms });
  }

  async 조작안내제목(): Promise<string> {
    return 색떼기(await this.game.text(`//${안내창}//Title Text (TMP)`));
  }

  async 조작안내글들(): Promise<string[]> {
    return (await this.game.findAll(`//${안내창}//*`)).map((x) => 색떼기(x.text ?? '')).filter((g) => g !== '');
  }

  async 조작안내확인버튼있나(): Promise<boolean> {
    return (await this.game.find(안내확인)) !== null;
  }

  async 조작안내닫기(): Promise<void> {
    await this.game.click(안내확인);
    await this.game.waitFor(안내확인, { gone: true, timeoutMs: 5_000 });
  }

  async 내초상화보임(): Promise<{ 얼굴: boolean; 이름: boolean; 체력막대: boolean }> {
    const 있나 = async (주소: string): Promise<boolean> => (await this.game.find(주소)) !== null;
    return { 얼굴: await 있나('Hero Portrait'), 이름: await 있나('Hero Name (TMP)'), 체력막대: await 있나('Hero HP Slider') };
  }

  async 동료초상화보임(): Promise<{ 이름: boolean; 체력막대: boolean }> {
    return { 이름: (await this.game.find('Ally Name 1 (TMP)')) !== null, 체력막대: (await this.game.find('Ally HP Slider 1')) !== null };
  }

  async 초상화이름(누구: keyof typeof 초상화): Promise<string> {
    return 색떼기(await this.game.text(`${초상화[누구]}/${누구 === '나' ? 'Hero Name (TMP)' : 'Ally Name 1 (TMP)'}`));
  }

  async 초상화배치문제(): Promise<배치문제> {
    return (await this.game.layout(`${캔버스}/Party HUD`)).problems;
  }

  async 초상화누르기(누구: keyof typeof 초상화): Promise<number> {
    return this.눌러고르기(초상화[누구], false);
  }

  async 적고르기(주소: string): Promise<number> {
    return this.눌러고르기(주소, true);
  }

  async 항아리고르기(): Promise<number> {
    return this.눌러고르기(던전화면.항아리, true);
  }

  async 적들(이름 = 'Imp'): Promise<string[]> {
    return (await this.game.findAll(`//*[contains(@name,'${이름}')]`)).map((x) => x.path).filter((p) => /^\/[A-Za-z]*Imp[A-Za-z]*\(Clone\)(\[\d+\])?$/.test(p));
  }

  async 고른표시있나(): Promise<boolean> {
    return (await this.game.findAll("//*[contains(@name,'fx_TargetReticule')]")).length > 0;
  }

  async 행동버튼있나(번호: number): Promise<boolean> {
    return (await this.game.find(단추(번호))) !== null;
  }

  async 행동버튼들(): Promise<버튼줄[]> {
    const 줄: 버튼줄[] = [];
    for (let 번호 = 0; 번호 < 4; 번호 += 1) {
      if (!(await this.행동버튼있나(번호))) continue;
      줄.push({ 번호, 글: 색떼기(await this.game.text(`${단추(번호)}/Text`)), 키: 색떼기(await this.game.text(`${단추(번호)}/Text (1)`)) });
    }
    return 줄;
  }

  async 행동버튼눌림(번호: number): Promise<boolean> {
    return (await this.game.get(단추(번호), 'UIHUDButton.interactable')) === true;
  }

  async 행동버튼누르기(번호: number): Promise<void> {
    await this.game.click(단추(번호));
  }

  async 풀린뒤누르기(번호: number, 한도ms = 5_000): Promise<void> {
    await this.game.waitForValue(단추(번호), 'UIHUDButton.interactable', true, { timeoutMs: 한도ms });
    await this.game.click(단추(번호));
  }

  async 눌러둔채효과보기(번호: number, 효과: string, 한도ms = 3_000): Promise<boolean> {
    const 손가락 = await this.game.touchDown(단추(번호));
    try {
      return await this.효과뜰때까지(효과, 한도ms);
    } finally {
      await this.game.touchUp(손가락);
    }
  }

  async 효과뜰때까지(효과: string, 한도ms = 5_000): Promise<boolean> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      if ((await this.game.findAll(`//*[contains(@name,'${효과}')]`)).length > 0) return true;
      if (Date.now() >= 끝) return false;
      await 쉬기(150);
    }
  }

  async 물약글(): Promise<string> {
    return 색떼기(await this.game.text(`${물약버튼}/Text`));
  }

  async 물약수(): Promise<number> {
    const 글 = await this.물약글();
    const 수 = /\d+/.exec(글)?.[0];
    if (수 === undefined) throw new Error(`[던전] 물약 버튼 글에 수가 없다: "${글}"`);
    return Number(수);
  }

  async 물약누르기(): Promise<void> {
    await this.game.click(물약버튼);
  }

  async 내캐릭터(): Promise<string> {
    const 들 = (await this.game.findAll("//*[contains(@name,'PlayerAvatar')]")).map((x) => x.path).filter((p) => /^\/PlayerAvatar\d+$/.test(p));
    if (들.length !== 1 || 들[0] === undefined) throw new Error(`[던전] 플레이어 캐릭터가 ${String(들.length)}명이라 내 캐릭터를 가를 수 없다: ${들.join(', ')}`);
    return 들[0];
  }

  async 체력(주소?: string): Promise<number> {
    return Number(await this.game.get(주소 ?? (await this.내캐릭터()), 'NetworkHealthState.HitPoints.Value'));
  }

  async 자리(주소?: string): Promise<점> {
    return (await this.game.get(주소 ?? (await this.내캐릭터()), 'Transform.position')) as 점;
  }

  async 내생존상태(): Promise<string> {
    return String(await this.game.get(await this.내캐릭터(), 'NetworkLifeState.LifeState.Value'));
  }

  async 내대상번호(): Promise<number> {
    return Number(await this.game.get(await this.내캐릭터(), 'ServerCharacter.TargetId.Value'));
  }

  async 든물건번호(): Promise<number> {
    return Number(await this.game.get(await this.내캐릭터(), 'ServerCharacter.HeldNetworkObject.Value'));
  }

  async 내직업값(칸: keyof typeof 직업칸): Promise<number> {
    return Number(await this.game.get(await this.내캐릭터(), 직업칸[칸]));
  }

  async 내체력바뀔때까지(앞: number, 한도ms = 15_000): Promise<number> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.체력();
    while (지금 === 앞) {
      if (Date.now() >= 끝) throw new Error(`[던전] ${String(한도ms)}ms 동안 내 체력이 ${String(앞)} 그대로다`);
      await 쉬기(200);
      지금 = await this.체력();
    }
    return 지금;
  }

  async 쓰러질때까지(한도ms = 30_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.내생존상태();
    while (지금 === 'Alive') {
      if (Date.now() >= 끝) throw new Error(`[던전] ${String(한도ms)}ms 동안 쓰러지지 않았다 · 체력 ${String(await this.체력())}`);
      await 쉬기(300);
      지금 = await this.내생존상태();
    }
    return 지금;
  }

  async 들기(한도ms = 5_000): Promise<number> {
    await this.풀린뒤누르기(0);
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.든물건번호();
    while (지금 === 0) {
      if (Date.now() >= 끝) throw new Error(`[던전] [공격] 버튼을 누르고 ${String(한도ms)}ms 동안 든 물건이 없다`);
      await 쉬기(200);
      지금 = await this.든물건번호();
    }
    return 지금;
  }

  async 머리위이름들(): Promise<string[]> {
    return (await this.game.findAll(머리위이름글)).map((x) => 색떼기(x.text ?? '')).filter((g) => g !== '');
  }

  async 숫자기다리기(종류: keyof typeof 숫자주소, 한도ms = 5_000): Promise<뜬숫자 | null> {
    const 주소 = 숫자주소[종류];
    const 끝 = Date.now() + 한도ms;
    while (Date.now() < 끝) {
      if ((await this.game.find(주소)) !== null) {
        try {
          return { 글: 색떼기(await this.game.text(주소)), 색: (await this.game.get(주소, 'TextMeshProUGUI.color')) as number[] };
        } catch (e) {
          if ((await this.game.find(주소)) !== null) throw e;
        }
      }
      await 쉬기(100);
    }
    return null;
  }

  async 숫자사라질때까지(종류: keyof typeof 숫자주소, 한도ms = 5_000): Promise<number> {
    const 시작 = Date.now();
    while ((await this.game.find(숫자주소[종류])) !== null) {
      if (Date.now() - 시작 >= 한도ms) throw new Error(`[던전] ${String(한도ms)}ms 동안 ${종류} 숫자가 안 사라졌다`);
      await 쉬기(50);
    }
    return Date.now() - 시작;
  }

  async 알림줄들(): Promise<string[]> {
    return (await this.game.findAll(알림줄글)).map((x) => 색떼기(x.text ?? '')).filter((g) => g !== '');
  }

  async 알림줄기다리기(글: string, 한도ms = 10_000): Promise<string | null> {
    const 끝 = Date.now() + 한도ms;
    while (Date.now() < 끝) {
      const 찾음 = (await this.알림줄들()).find((g) => g.includes(글));
      if (찾음 !== undefined) return 찾음;
      await 쉬기(250);
    }
    return null;
  }

  async 알림줄모으기(한도ms: number): Promise<string[]> {
    const 끝 = Date.now() + 한도ms;
    const 본글: string[] = [];
    while (Date.now() < 끝) {
      for (const 글 of await this.알림줄들()) if (!본글.includes(글)) 본글.push(글);
      await 쉬기(250);
    }
    return 본글;
  }

  private async 눌러고르기(주소: string, 월드: boolean): Promise<number> {
    const 앞 = await this.내대상번호();
    const 자리들: ([number, number] | undefined)[] = 월드 ? [undefined, [0.5, 0.9], [0.2, 0.6], [0.8, 0.6]] : [undefined];
    for (const at of 자리들) {
      await this.game.click(주소, at === undefined ? {} : { at });
      const 바뀜 = await this.대상바뀔때까지(앞, 2_000);
      if (바뀜 !== null) return 바뀜;
    }
    throw new Error(`[던전] ${주소} 를 눌러도 고른 대상이 안 바뀌었다 · 앞 ${String(앞)} · 지금 ${String(await this.내대상번호())}`);
  }

  private async 대상바뀔때까지(앞: number, 한도ms: number): Promise<number | null> {
    const 끝 = Date.now() + 한도ms;
    while (Date.now() < 끝) {
      const 지금 = await this.내대상번호();
      if (지금 !== 0 && 지금 !== 앞) return 지금;
      await 쉬기(150);
    }
    return null;
  }
}
