import type { GameDriver } from '@platform/kit';
import { 가림이걷힐때까지 } from '@platform/kit/parts';

import { HUD부품 } from '../components/hud.component.js';
import { 가림주소 } from '../helpers/scene.helper.js';

const 캔버스 = '/PostGameUICanvas';
const 승리글 = `${캔버스}/Game Win Text (TMP) (1)`;
const 패배글 = `${캔버스}/Game Lost Text (TMP)`;
const 메뉴버튼 = `${캔버스}/MenuBtn`;
const 대기글 = `${캔버스}/WaitOnHost/Text (TMP)`;

const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();

export class 결과화면 {
  static readonly 주소 = 'game:PostGame';

  readonly hud: HUD부품;

  constructor(private readonly game: GameDriver) {
    this.hud = new HUD부품(game);
  }

  static async 뜰때까지(game: GameDriver, 한도ms = 30_000): Promise<{ 화면: 결과화면; 걸린ms: number }> {
    const 시작 = Date.now();
    await game.waitFor(메뉴버튼, { timeoutMs: 한도ms });
    const 걸린ms = Date.now() - 시작;
    await 가림이걷힐때까지(game, 가림주소);
    return { 화면: new 결과화면(game), 걸린ms };
  }

  async 결과글(): Promise<string> {
    if ((await this.game.find(승리글)) !== null) return 색떼기(await this.game.text(승리글));
    if ((await this.game.find(패배글)) !== null) return 색떼기(await this.game.text(패배글));
    throw new Error('[결과] 승리 글도 패배 글도 없다');
  }

  async 대기글(): Promise<string> {
    return 색떼기(await this.game.text(대기글)).replace(/\s+/g, ' ');
  }

  async 메뉴버튼글(): Promise<string> {
    return 색떼기(await this.game.text(`${메뉴버튼}/Text (TMP)`));
  }

  async 글들(): Promise<string[]> {
    return (await this.game.findAll(`${캔버스}//*`)).map((x) => 색떼기(x.text ?? '').replace(/\s+/g, ' ')).filter((g) => g !== '');
  }

  async 조명색(): Promise<number[]> {
    return (await this.game.get('Directional Light', 'Light.color')) as number[];
  }

  async 메인메뉴로누르기(한도ms = 40_000): Promise<void> {
    await this.game.click(메뉴버튼);
    await this.game.waitFor('Input 아이디', { timeoutMs: 한도ms });
    await 가림이걷힐때까지(this.game, 가림주소);
  }

  async 로비로돌아갈때까지(한도ms = 20_000): Promise<number> {
    const 시작 = Date.now();
    await this.game.waitFor('/CharacterSelectCanvas', { timeoutMs: 한도ms });
    const 걸린ms = Date.now() - 시작;
    await 가림이걷힐때까지(this.game, 가림주소);
    return 걸린ms;
  }
}
