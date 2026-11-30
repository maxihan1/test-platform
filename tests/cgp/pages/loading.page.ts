import type { GameDriver } from '@platform/kit';

const 자리들 = ['/LoadingScreen/LoadingPopup/Content', '/MainMenu UI Canvas/LoadingPopup/Content'];

export class 로딩창 {
  static readonly 주소 = 'game:*/LoadingScreen/LoadingPopup';

  constructor(private readonly game: GameDriver) {}

  async 켜진자리찾기(): Promise<string | null> {
    for (const 자리 of 자리들) {
      const 목록 = await this.game.findAll(자리).catch(() => []);
      if (목록.some((o) => o.active !== false)) return 자리;
    }
    return null;
  }

  async 떴나(한도 = 10_000): Promise<boolean> {
    const 끝 = Date.now() + 한도;
    for (;;) {
      if ((await this.켜진자리찾기()) !== null) return true;
      if (Date.now() >= 끝) return false;
      await new Promise<void>((r) => setTimeout(r, 50));
    }
  }

  async 글읽기(한도 = 10_000): Promise<string | null> {
    const 끝 = Date.now() + 한도;
    for (;;) {
      const 자리 = await this.켜진자리찾기();
      if (자리 !== null) {
        const 글 = await this.game.text(`${자리}/Text (1)`).catch(() => null);
        if (글 !== null) return 글;
      }
      if (Date.now() >= 끝) return null;
      await new Promise<void>((r) => setTimeout(r, 50));
    }
  }

  async 사라질때까지(한도 = 10_000): Promise<boolean> {
    const 끝 = Date.now() + 한도;
    for (;;) {
      if ((await this.켜진자리찾기()) === null) return true;
      if (Date.now() >= 끝) return false;
      await new Promise<void>((r) => setTimeout(r, 100));
    }
  }
}
