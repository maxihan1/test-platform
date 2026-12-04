import type { GameDriver } from '@platform/kit';

import { 쉬기 } from '../helpers/move.helper.js';

export type 참가자리 = 1 | 2;
export type 패드버튼 = 'LB' | 'RB';

const 창 = '/MainMenu UI Canvas/ControllerRegistrationPanel/Window';
const 안내 = `${창}/HintChip`;
const 자리 = {
  1: { 그림: `${창}/Slot1/Registered/Controller`, 완료글: `${창}/Slot1/Registered/Done/Text` },
  2: { 그림: `${창}/Slot2/Registered/Controller`, 완료글: `${창}/Slot2/Registered/Done/Text` },
} as const;
const 패드그림 = {
  LB: `${안내}/Xbox_LR/LB`,
  RB: `${안내}/Xbox_LR/RB`,
} as const;
const 자리들: 참가자리[] = [1, 2];
const 키보드안내칸 = new Set(['Text', 'KeyboardText', 'Keyboard_QE']);

export class 참가창 {
  static readonly 주소 = 'game:MainMenu/MainMenu UI Canvas/ControllerRegistrationPanel';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<참가창> {
    await game.click('QuickStartBtn');
    await game.waitFor('Count2Btn');
    await game.click('Count2Btn');
    await game.waitFor(창);
    return new 참가창(game);
  }

  static async 지금(game: GameDriver): Promise<참가창> {
    await game.waitFor(창);
    return new 참가창(game);
  }

  async 제목글(): Promise<string> {
    return this.game.text(`${창}/Title/Text`);
  }

  async 눌러서참가자리수(): Promise<number> {
    const 찾은 = await this.game.findAll("//*[@name='Empty']/*[@name='Text']");
    return 찾은.filter((개체) => 개체.path.startsWith(`${창}/`) && 개체.text === '눌러서 참가').length;
  }

  async 참가수글(): Promise<string> {
    return this.game.text(`${창}/WaitingText`);
  }

  async 참가수글이될때까지(글: string, timeoutMs = 10_000): Promise<boolean> {
    return this.game.waitFor(`${창}/WaitingText`, { text: 글, timeoutMs }).then(() => true, () => false);
  }

  async 뒤로안내글(): Promise<string> {
    return `${await this.game.text(`${창}/BackGuide/Keyboard_Esc/KeyText`)} ${await this.game.text(`${창}/BackGuide/Text`)}`;
  }

  async 컨트롤러안내글(): Promise<string> {
    return this.game.text(`${안내}/Text`);
  }

  async 키보드안내글(): Promise<string> {
    return this.game.text(`${안내}/KeyboardText`);
  }

  async 키보드그림보이나(): Promise<boolean> {
    return (await this.game.find(`${안내}/Keyboard_QE`)) !== null;
  }

  async 키보드그림글(): Promise<string> {
    const 앞 = await this.game.text(`${안내}/Keyboard_QE/Key_Q/KeyText`);
    const 뒤 = await this.game.text(`${안내}/Keyboard_QE/Key_E/KeyText`);
    return `${앞} + ${뒤}`;
  }

  async 패드버튼그림이름(버튼: 패드버튼): Promise<string> {
    return String(await this.game.get(패드그림[버튼], 'Image.sprite'));
  }

  async 패드버튼그림보이나(한도초 = 5): Promise<boolean> {
    const 끝 = Date.now() + 한도초 * 1000;
    for (;;) {
      for (const 묶음 of await this.game.findAll(`${안내}/*`)) {
        if (키보드안내칸.has(묶음.path.split('/').pop() ?? '')) continue;
        if ((await this.game.findAll(`${묶음.path}/*`)).length > 0) return true;
      }
      if (Date.now() >= 끝) return false;
      await 쉬기(300);
    }
  }

  async 자리컨트롤러그림이름(번호: 참가자리): Promise<string> {
    return String(await this.game.get(자리[번호].그림, 'Image.sprite'));
  }

  async 키보드로참가(): Promise<void> {
    await this.game.key('Q+E', { duration: 0.2 });
  }

  async 패드로참가(): Promise<void> {
    await this.game.key('Pad.L+Pad.R', { duration: 0.2 });
  }

  async 참가완료가뜰때까지(번호: 참가자리, timeoutMs = 10_000): Promise<boolean> {
    return this.game.waitFor(자리[번호].완료글, { text: '참가 완료', timeoutMs }).then(() => true, () => false);
  }

  async 참가완료글(번호: 참가자리): Promise<string> {
    return this.game.text(자리[번호].완료글);
  }

  async 참가완료글들(): Promise<string[]> {
    const 글들: string[] = [];
    for (const 번호 of 자리들) 글들.push(await this.참가완료글(번호));
    return 글들;
  }

  async 출발안내가뜨나(timeoutMs = 10_000): Promise<boolean> {
    return this.game.waitFor(`${창}/ProceedGuide/Row/Text`, { timeoutMs }).then(() => true, () => false);
  }

  async 출발안내글(): Promise<string> {
    return this.game.text(`${창}/ProceedGuide/Row/Text`);
  }

  async 일피로출발(): Promise<void> {
    await this.game.key('Return', { duration: 0.15 });
  }
}
