import type { GameDriver } from '@platform/kit';

import { HUD상단바, HUD알림, 색떼기 } from '../components/hud-window.component.js';

export type 행동단추순번 = 0 | 1 | 2 | 3;
export type 피해숫자주인 = '적' | '나';
export type 뜬숫자 = { 글: string; 주소: string };

const 행동막대 = '/BossRoomHudCanvas/Hero Action Bar';
const 안내창 = 'HowToPlayPopupPanel';
const 안내창제목글 = '/BossRoomHudCanvas/HowToPlayPopupPanel/Title Text (TMP)';
const 안내창확인버튼 = 'Confirmation Button';
const 내초상화버튼 = '/BossRoomHudCanvas/Party HUD/Hero HUD/Button';
const 동료초상화버튼 = '/BossRoomHudCanvas/Party HUD/Ally HUD 1/Button';
const 물약버튼 = '/Showcase HUD/Button ';
const 머리위이름글 = '/BossRoomHudCanvas/UIStateDisplay(Clone)/UIName/Text (TMP)';
const 모으기표시 = '/ChargeUpInput(Clone)';
const 말풍선글주소 = '/BossRoomHudCanvas/Tooltip/Text (TMP)';
const 안내창그림들 = ['Imp Image 1', 'Imp Image 2', 'Imp Image 3', 'Help BG Img'].map((이름) => `/BossRoomHudCanvas/HowToPlayPopupPanel/${이름}`);
const 고른표시 = 'fx_TargetReticule(Clone)';
const 피해숫자글: Record<피해숫자주인, string> = {
  적: '/Showcase HUD/DamageNumberEnemy/Text',
  나: '/Showcase HUD/DamageNumberMine/Text',
};

export class 던전화면 {
  static readonly 주소 = 'game:BossRoom';
  static readonly 임프 = '/Imp(Clone)';
  static readonly 보스임프 = '/ImpBoss(Clone)';
  static readonly 항아리 = '/PickUpPot(Clone)';

  readonly 알림: HUD알림;
  readonly 상단바: HUD상단바;

  private constructor(private readonly game: GameDriver) {
    this.알림 = new HUD알림(game);
    this.상단바 = new HUD상단바(game);
  }

  static async 열기(game: GameDriver): Promise<던전화면> {
    await game.waitFor(`${행동막대}/Button0`, { timeoutMs: 60_000 });
    return new 던전화면(game);
  }

  async 안내창떠있나(): Promise<boolean> {
    return (await this.game.find(안내창)) !== null;
  }

  async 안내창기다리기(한도초 = 20): Promise<void> {
    await this.game.waitFor(안내창확인버튼, { timeoutMs: 한도초 * 1000 });
  }

  async 안내창제목(): Promise<string> {
    return 색떼기(await this.game.text(안내창제목글));
  }

  async 안내창설명(번호: 1 | 2 | 3 | 4): Promise<string> {
    return 색떼기(await this.game.text(`Instr Text ${String(번호)} (TMP)`));
  }

  async 안내창설명들(): Promise<string[]> {
    const 답: string[] = [];
    for (const 번호 of [1, 2, 3, 4] as const) 답.push(await this.안내창설명(번호));
    return 답;
  }

  async 안내창단추번호글(): Promise<string> {
    return 색떼기(await this.game.text('Action Button Labels'));
  }

  async 안내창확인(): Promise<void> {
    await this.game.click(안내창확인버튼);
    await this.game.waitFor(안내창확인버튼, { gone: true, timeoutMs: 10_000 });
  }

  행동단추(순번: 행동단추순번): string {
    return `${행동막대}/Button${String(순번)}`;
  }

  async 행동단추보이나(순번: 행동단추순번): Promise<boolean> {
    return (await this.game.find(this.행동단추(순번))) !== null;
  }

  async 행동단추글(순번: 행동단추순번): Promise<string> {
    return 색떼기(await this.game.text(`${this.행동단추(순번)}/Text`));
  }

  async 행동단추키번호(순번: 행동단추순번): Promise<string> {
    return 색떼기(await this.game.text(`${this.행동단추(순번)}/Text (1)`));
  }

  async 보이는행동단추글들(): Promise<string[]> {
    return (await this.game.findAll(`${행동막대}/*/Text`)).map((t) => 색떼기(t.text));
  }

  async 행동단추켜짐(순번: 행동단추순번): Promise<boolean> {
    return (await this.game.get(this.행동단추(순번), 'UIHUDButton.interactable')) === true;
  }

  async 행동단추그림이름(순번: 행동단추순번): Promise<string> {
    return String(await this.game.get(this.행동단추(순번), 'Image.sprite.name'));
  }

  async 행동단추누르기(순번: 행동단추순번): Promise<void> {
    await this.game.click(this.행동단추(순번));
  }

  async 공격(): Promise<void> {
    await this.행동단추누르기(0);
  }

  async 감정단추누르기(): Promise<void> {
    await this.행동단추누르기(3);
  }

  private async 캐릭터들(): Promise<string[]> {
    return (await this.game.findAll("//*[contains(@name,'PlayerAvatar')]")).map((x) => x.path).filter((p) => /^\/PlayerAvatar\d+$/.test(p));
  }

  private async 캐릭터이름(주소: string): Promise<string> {
    const 값 = await this.game.get(주소, 'NetworkNameState.Name.Value');
    return typeof 값 === 'string' ? 값 : JSON.stringify(값);
  }

  async 내캐릭터주소(): Promise<string> {
    const 들 = await this.캐릭터들();
    const 하나 = 들[0];
    if (들.length === 1 && 하나 !== undefined) return 하나;
    const 내이름 = await this.내초상화이름();
    for (const 주소 of 들) if ((await this.캐릭터이름(주소)).includes(내이름)) return 주소;
    throw new Error(`내 캐릭터를 이름 ${내이름} 으로 못 찾았다 · 찾은 것 ${들.join(', ') || '없음'}`);
  }

  async 동료캐릭터주소(): Promise<string> {
    const 나 = await this.내캐릭터주소();
    const 동료 = (await this.캐릭터들()).filter((주소) => 주소 !== 나);
    const 하나 = 동료[0];
    if (동료.length !== 1 || 하나 === undefined) throw new Error(`동료 캐릭터가 하나가 아니다 · ${동료.join(', ') || '없음'}`);
    return 하나;
  }

  async 내생존상태(): Promise<string> {
    const 값 = await this.game.get(await this.내캐릭터주소(), 'NetworkLifeState.LifeState.Value');
    return typeof 값 === 'number' ? (['Alive', 'Fainted', 'Dead'][값] ?? String(값)) : String(값);
  }

  async 고른대상번호(): Promise<number> {
    return Number(await this.game.get(await this.내캐릭터주소(), 'ServerCharacter.TargetId.Value'));
  }

  async 고른표시뜰때까지(대상: string, 한도초 = 5): Promise<boolean> {
    return this.game.waitFor(`${대상}//${고른표시}`, { timeoutMs: 한도초 * 1000 }).then(
      () => true,
      () => false,
    );
  }

  async 말풍선글(): Promise<string | null> {
    const 글 = await this.game.find(말풍선글주소);
    return 글 === null ? null : 색떼기(글.text);
  }

  async 말풍선뜰때까지(한도초 = 3): Promise<boolean> {
    return this.game.waitFor(말풍선글주소, { timeoutMs: 한도초 * 1000 }).then(
      () => true,
      () => false,
    );
  }

  async 말풍선뜬초(한도초 = 3): Promise<number | null> {
    const 시작 = Date.now();
    while (Date.now() - 시작 < 한도초 * 1000) if ((await this.game.find(말풍선글주소)) !== null) return (Date.now() - 시작) / 1000;
    return null;
  }

  async 말풍선사라질때까지(한도초 = 3): Promise<boolean> {
    return this.game.waitFor(말풍선글주소, { gone: true, timeoutMs: 한도초 * 1000 }).then(
      () => true,
      () => false,
    );
  }

  async 안내창그림이름들(): Promise<string[]> {
    const 이름들: string[] = [];
    for (const 주소 of 안내창그림들) if ((await this.game.find(주소)) !== null) 이름들.push(String(await this.game.get(주소, 'Image.sprite.name')));
    return 이름들;
  }

  private async 눌러보기(대상: string): Promise<string> {
    const 몸 = (await this.game.findAll(`${대상}/*`))[0]?.path;
    let 마지막오류 = '';
    for (const 누르기 of [() => this.game.click(대상), ...(몸 === undefined ? [] : [() => this.game.click(몸, { at: [0.5, 0.5] })])]) {
      try {
        await 누르기();
        return '';
      } catch (오류) {
        마지막오류 = 오류 instanceof Error ? 오류.message : String(오류);
      }
    }
    return 마지막오류;
  }

  async 대상고르기(대상: string, 한도초 = 15): Promise<number> {
    const 앞 = await this.고른대상번호();
    const 한도 = Date.now() + 한도초 * 1000;
    let 마지막오류 = '';
    while (Date.now() < 한도) {
      마지막오류 = await this.눌러보기(대상);
      if (마지막오류 !== '') continue;
      const 끝 = Date.now() + 2_000;
      while (Date.now() < 끝) {
        const 지금 = await this.고른대상번호();
        if (지금 !== 0 && 지금 !== 앞) return 지금;
      }
    }
    throw new Error(`${대상} 을 눌러도 대상으로 안 골라졌다 · 고른 번호 ${String(앞)} 그대로${마지막오류 === '' ? '' : ` · 마지막 누르기 오류: ${마지막오류}`}`);
  }

  async 대상다시고르기(대상: string, 한도초 = 3): Promise<number> {
    const 한도 = Date.now() + 15_000;
    while ((await this.눌러보기(대상)) !== '' && Date.now() < 한도);
    const 끝 = Date.now() + 한도초 * 1000;
    let 번호 = await this.고른대상번호();
    while (번호 === 0 && Date.now() < 끝) 번호 = await this.고른대상번호();
    return 번호;
  }

  async 대상공격(대상: string): Promise<void> {
    await this.대상고르기(대상);
    await this.공격();
  }

  async 대상스킬(대상: string, 순번: 1 | 2): Promise<void> {
    await this.대상고르기(대상);
    await this.행동단추누르기(순번);
  }

  async 대상체력(대상: string): Promise<number> {
    return Number(await this.game.get(대상, 'NetworkHealthState.HitPoints.Value'));
  }

  async 모으기스킬바로떼기(순번: 1 | 2 = 1): Promise<void> {
    const 손가락 = await this.game.touchDown(this.행동단추(순번));
    try {
      await this.game.waitFor(모으기표시, { timeoutMs: 5_000 });
    } finally {
      await this.game.touchUp(손가락);
    }
  }

  async 모으기스킬눌러두기(순번: 1 | 2 = 1): Promise<number> {
    const 손가락 = await this.game.touchDown(this.행동단추(순번));
    try {
      await this.game.waitFor(모으기표시, { timeoutMs: 5_000 });
    } catch (오류) {
      await this.game.touchUp(손가락);
      throw 오류;
    }
    return 손가락;
  }

  async 행동단추눌러두기(순번: 행동단추순번): Promise<number> {
    return this.game.touchDown(this.행동단추(순번));
  }

  async 손떼기(손가락: number): Promise<void> {
    await this.game.touchUp(손가락);
  }

  async 내초상화이름(): Promise<string> {
    return 색떼기(await this.game.text(`${내초상화버튼}/Hero Name (TMP)`));
  }

  async 내초상화누르기(): Promise<void> {
    await this.game.click(내초상화버튼);
  }

  async 내체력막대값(): Promise<number> {
    return Number(await this.game.get('Hero HP Slider', 'Slider.value'));
  }

  async 내체력막대최대값(): Promise<number> {
    return Number(await this.game.get('Hero HP Slider', 'Slider.maxValue'));
  }

  async 동료초상화보이나(): Promise<boolean> {
    return (await this.game.find(동료초상화버튼)) !== null;
  }

  async 동료초상화이름(): Promise<string> {
    return 색떼기(await this.game.text(`${동료초상화버튼}/Ally Name 1 (TMP)`));
  }

  async 동료초상화누르기(): Promise<void> {
    await this.game.click(동료초상화버튼);
  }

  async 머리위이름들(): Promise<string[]> {
    return (await this.game.findAll(머리위이름글)).map((t) => 색떼기(t.text)).filter((글) => 글 !== '');
  }

  async 물약버튼글(): Promise<string> {
    return 색떼기(await this.game.text(`${물약버튼}/Text`));
  }

  async 물약누르기(): Promise<void> {
    await this.game.click(물약버튼);
  }

  async 뜬피해숫자(주인: 피해숫자주인, 한도초 = 5): Promise<뜬숫자 | null> {
    const 끝 = Date.now() + 한도초 * 1000;
    while (Date.now() < 끝) {
      const 맞은글 = (await this.game.findAll(피해숫자글[주인])).find((t) => 색떼기(t.text) !== '');
      if (맞은글 !== undefined) return { 글: 색떼기(맞은글.text), 주소: 맞은글.path };
    }
    return null;
  }

  async 대상공격하고피해숫자(대상: string, 한도초 = 5): Promise<뜬숫자 | null> {
    await this.대상고르기(대상);
    await this.공격();
    return this.뜬피해숫자('적', 한도초);
  }

  async 사라질때까지(주소: string, 한도초 = 5): Promise<void> {
    await this.game.waitFor(주소, { gone: true, timeoutMs: 한도초 * 1000 });
  }

  async 배치문제(): Promise<Awaited<ReturnType<GameDriver['layout']>>['problems']> {
    return (await this.game.layout('/BossRoomHudCanvas')).problems;
  }
}
