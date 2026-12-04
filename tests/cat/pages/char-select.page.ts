import type { GameDriver } from '@platform/kit';

import { 로딩가림이걷힐때까지, 쉬기 } from '../helpers/move.helper.js';
import { 고르기창식물, 식물고르기창열림, 캐릭터번호, 캐릭터선택화면까지, 칸식물 as 칸든식물 } from '../helpers/select.helper.js';

const 자리 = '/CharSelectLocal UI Canvas/Hud/Seats/CharSelectSeatPanel';
const 아래안내 = '/CharSelectLocal UI Canvas/Hud/Keyboard_Bot';
const 고르기창 = `${자리}/PlantPickWindow`;
const 고른식물정보 = `${고르기창}/PlantInfo/*`;

const 아래안내주소 = [
  `${아래안내}/Change/Key_Q/KeyText`,
  `${아래안내}/Change/Key_E/KeyText`,
  `${아래안내}/Change/txt`,
  `${아래안내}/Move/txt`,
  `${아래안내}/Detail/Key_Tab/KeyText`,
  `${아래안내}/Detail/txt`,
  `${아래안내}/Select/Key_Enter/KeyText`,
  `${아래안내}/Select/txt`,
  `${아래안내}/Cancel/Key_Esc/KeyText`,
  `${아래안내}/Cancel/txt`,
];

const 방향키 = { 위: 'UpArrow', 아래: 'DownArrow', 왼쪽: 'LeftArrow', 오른쪽: 'RightArrow' } as const;

export type 방향 = keyof typeof 방향키;

const 태그뗀 = (글: string): string => 글.replace(/<[^>]+>/g, '');

export class 캐릭터선택화면 {
  static readonly 주소 = 'game:CharSelectLocal';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver): Promise<캐릭터선택화면> {
    await 캐릭터선택화면까지(game);
    return new 캐릭터선택화면(game);
  }

  static async 지금(game: GameDriver): Promise<캐릭터선택화면> {
    const 끝 = Date.now() + 30_000;
    while ((await game.findAll(자리)).length === 0) {
      if (Date.now() >= 끝) throw new Error("[캐릭터 선택] 자리가 30초 안에 뜨지 않았다");
      await 쉬기(500);
    }
    await 로딩가림이걷힐때까지(game);
    return new 캐릭터선택화면(game);
  }

  async 아래안내글(): Promise<string> {
    const 글들: string[] = [];
    for (const 주소 of 아래안내주소) 글들.push(태그뗀(await this.game.text(주소)));
    return 글들.join(' ');
  }

  async 식물안내글(): Promise<string> {
    return 태그뗀(await this.game.text(`${자리}/Plants/Text`));
  }

  async 준비안내글(): Promise<string> {
    const 키 = await this.game.text(`${자리}/ReadyFocus/IdleContent/Key_Enter/KeyText`);
    const 글 = await this.game.text(`${자리}/ReadyFocus/IdleContent/Text`);
    return `${태그뗀(키)} ${태그뗀(글)}`;
  }

  async 준비안내보이나(): Promise<boolean> {
    return (await this.game.find(`${자리}/ReadyFocus/IdleContent/Text`)) !== null;
  }

  async 식물칸수(): Promise<number> {
    const 자식 = await this.game.findAll(`${자리}/Plants/*`);
    return 자식.filter((c) => /^\d+$/.test(c.path.split('/').pop() ?? '')).length;
  }

  async 칸식물(칸: number): Promise<string | null> {
    return 칸든식물(this.game, 칸);
  }

  async 칸이비었나(칸: number): Promise<boolean> {
    return (await this.game.find(`${자리}/Plants/${칸}/EmptyIcon`)) !== null;
  }

  async 자리수(): Promise<number> {
    return (await this.game.findAll(자리)).length;
  }

  async 캐릭터번호읽기(): Promise<number> {
    return 캐릭터번호(this.game);
  }

  async 다음캐릭터(): Promise<void> {
    await this.눌러('E');
  }

  async 이전캐릭터(): Promise<void> {
    await this.눌러('Q');
  }

  async 옮기기(방향이름: 방향): Promise<void> {
    await this.눌러(방향키[방향이름]);
  }

  async 선택하기(): Promise<void> {
    await this.눌러('Return');
  }

  async 캐릭터정하기(): Promise<void> {
    for (let i = 0; i < 3 && (await this.game.find(`${자리}/Plants`)) === null; i++) {
      await this.눌러('Return');
      await this.game.waitFor(`${자리}/Plants`, { timeoutMs: 4_000 }).then(() => true, () => false);
    }
  }

  async 취소하기(): Promise<void> {
    await this.눌러('Escape');
  }

  async 고르기창열렸나(): Promise<boolean> {
    return 식물고르기창열림(this.game);
  }

  async 고르기창열릴때까지(한도초 = 10): Promise<boolean> {
    return this.game.waitFor(`${고르기창}/PlantInfo`, { timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
  }

  async 고르기창식물이름(): Promise<string> {
    return 고르기창식물(this.game);
  }

  async 고르기창태그글들(): Promise<string[]> {
    const 첫째 = await this.game.text(`${고른식물정보}/Tag/Tag (1)/Text`);
    const 둘째 = await this.game.text(`${고른식물정보}/Tag/Tag (2)/Text`);
    return [태그뗀(첫째), 태그뗀(둘째)];
  }

  async 고르기창데미지글(): Promise<string> {
    return 태그뗀(await this.game.text(`${고른식물정보}/status/Damage`));
  }

  async 고르기창사거리글(): Promise<string> {
    return 태그뗀(await this.game.text(`${고른식물정보}/status/Range`));
  }

  async 고르기창공격속도글(): Promise<string> {
    return 태그뗀(await this.game.text(`${고른식물정보}/status/AttackSpeed`));
  }

  private async 눌러(키: string): Promise<void> {
    await this.game.key(키, { duration: 0.15 });
    await 쉬기(400);
  }
}
