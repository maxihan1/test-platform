import type { GameDriver } from '@platform/kit';

import { 주소 as 판값주소 } from '../helpers/fight.helper.js';
import { 로딩가림이걷힐때까지, 쉬기 } from '../helpers/move.helper.js';

import { 멈춤창 } from './pause.page.js';

const 웨이브 = '/BossRoomHudCanvas/WaveRoot/Wave';
const 몰려오는표시 = `${웨이브}/L/Bg/Green/Red`;
const 미니맵 = '/MinimapCanvas/MinimapRoot/Minimap';
const 식물머리 = '/WorldUIRoot/WorldHudCanvas(Clone)/PlantUICanvas/PlantUIRoot/PlantUI(Clone)/Pivot/Texts';
const 피해숫자 = "//*[@name='DamageText']";

const 태그뗀 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 그림이름 = (값: unknown): string => String(값).replace(/\s*\(UnityEngine\.Sprite\)$/, '');

export class 판화면 {
  static readonly 주소 = 'game:*/BossRoomHudCanvas';

  private constructor(private readonly game: GameDriver) {}

  static async 지금(game: GameDriver): Promise<판화면> {
    await game.waitFor('/BossRoomHudCanvas', { timeoutMs: 30_000 });
    await 로딩가림이걷힐때까지(game);
    return new 판화면(game);
  }

  async 웨이브글(): Promise<string> {
    return 태그뗀(await this.game.text('WaveText'));
  }

  async 남은시간글(): Promise<string> {
    return 태그뗀(await this.game.text('LeftTimeText'));
  }

  async 남은악마글(): Promise<string> {
    return 태그뗀(await this.game.text('LeftMonsterText'));
  }

  async 몰려오는중(): Promise<boolean> {
    return (await this.game.find(몰려오는표시)) !== null;
  }

  async 몰려오는중이될때까지(한도초 = 60): Promise<boolean> {
    return this.game.waitFor(몰려오는표시, { timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
  }

  async 웨이브가바뀔때까지(앞웨이브글: string, 한도초 = 60): Promise<boolean> {
    const 끝 = Date.now() + 한도초 * 1000;
    for (;;) {
      if ((await this.웨이브글()) !== 앞웨이브글) return true;
      if (Date.now() >= 끝) return false;
      await 쉬기(200);
    }
  }

  async 세계수체력(): Promise<number> {
    const 값 = Number(await this.game.get(판값주소.세계수, 'Lumikantle.LumikantleHP.Value'));
    if (Number.isNaN(값)) throw new Error('세계수 체력을 숫자로 못 읽었다');
    return 값;
  }

  async 고기글(): Promise<string> {
    return 태그뗀(await this.game.text(판값주소.고기글));
  }

  async 처치글(): Promise<string> {
    return 태그뗀(await this.game.text(판값주소.처치글));
  }

  async 폭탄쿨글(): Promise<string> {
    return 태그뗀(await this.game.text('BombCoolText'));
  }

  async 미니맵내아이콘그림(): Promise<string> {
    return 그림이름(await this.game.get(`${미니맵}/PlayerMinimapIcon(Clone)/Mask/Image`, 'Image.sprite'));
  }

  async 미니맵악마아이콘그림들(): Promise<string[]> {
    const 줄 = await this.game.findAll(`${미니맵}/MinimapIcon(Clone)/Image`);
    const 그림들: string[] = [];
    for (const 아이콘 of 줄) 그림들.push(그림이름(await this.game.get(아이콘.path, 'Image.sprite')));
    return 그림들;
  }

  async 식물머리레벨글(): Promise<string> {
    return 태그뗀(await this.game.text(`${식물머리}/LevelText`));
  }

  async 식물머리먹은고기글(): Promise<string> {
    return 태그뗀(await this.game.text(`${식물머리}/MeatText`));
  }

  async 피해숫자글들(): Promise<string[]> {
    const 줄 = await this.game.findAll(피해숫자);
    const 글들: string[] = [];
    for (const 숫자 of 줄) 글들.push(태그뗀(await this.game.text(숫자.path)));
    return 글들;
  }

  async 멈춤창열기(): Promise<멈춤창> {
    await this.game.key('Escape', { duration: 0.15 });
    return 멈춤창.지금(this.game);
  }

  async 판이끝났나(): Promise<boolean> {
    return String(await this.game.get(판값주소.세계수, 'Lumikantle.IsGameOver')).toLowerCase() === 'true';
  }

  async 판이끝날때까지(한도초 = 180): Promise<boolean> {
    return this.game.waitForValue(판값주소.세계수, 'Lumikantle.IsGameOver', true, { timeoutMs: 한도초 * 1000 }).then(() => true, () => false);
  }
}
