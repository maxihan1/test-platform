import type { GameDriver } from '@platform/kit';

const 감정버튼 = '/BossRoomHudCanvas/Hero Action Bar/Button3';
const 막대 = '/BossRoomHudCanvas/Hero Emote Bar';

const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();

export type 감정 = 'CHEER' | 'DANCE' | 'WAVE' | 'SIT';

const 감정순서: readonly 감정[] = ['CHEER', 'DANCE', 'WAVE', 'SIT'];

export class 감정막대 {
  static readonly 주소 = 'game:BossRoom/BossRoomHudCanvas/Hero Emote Bar';

  constructor(private readonly game: GameDriver) {}

  async 열렸나(): Promise<boolean> {
    return (await this.game.find(막대)) !== null;
  }

  async 감정버튼누르기(): Promise<void> {
    await this.game.click(감정버튼);
  }

  async 열기(): Promise<void> {
    await this.game.click(감정버튼);
    await this.game.waitFor(막대, { timeoutMs: 5_000 });
  }

  async 닫기(): Promise<void> {
    await this.game.click(감정버튼);
    await this.game.waitFor(막대, { gone: true, timeoutMs: 5_000 });
  }

  async 단추들(): Promise<{ 글: string; 키: string }[]> {
    const 줄: { 글: string; 키: string }[] = [];
    for (let i = 0; i < 감정순서.length; i += 1) {
      const 단추 = `${막대}/Button${String(i)}`;
      줄.push({ 글: 색떼기(await this.game.text(`${단추}/Text`)), 키: 색떼기(await this.game.text(`${단추}/Text (1)`)) });
    }
    return 줄;
  }

  async 감정누르기(이름: 감정): Promise<void> {
    await this.game.click(`${막대}/Button${String(감정순서.indexOf(이름))}`);
  }
}
