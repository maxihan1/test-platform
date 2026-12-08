import type { GameDriver } from '@platform/kit';

export class 안내창부품 {
  static readonly 루트 = '/PopupPanel(Clone)';

  constructor(private readonly game: GameDriver) {}

  async 떴나(): Promise<boolean> {
    return (await this.game.find(`${안내창부품.루트}/Confirm Button`)) !== null;
  }

  async 뜰때까지(한도ms = 30_000): Promise<boolean> {
    await this.game.waitFor(`${안내창부품.루트}/Confirm Button`, { timeoutMs: 한도ms });
    return true;
  }

  async 제목(): Promise<string> {
    return (await this.game.text(`${안내창부품.루트}/TitleText`)) ?? '';
  }

  async 본문(): Promise<string> {
    return (await this.game.text(`${안내창부품.루트}/MainText`)) ?? '';
  }

  async 버튼들(): Promise<string[]> {
    return (await this.game.findAll(`${안내창부품.루트}/*`)).filter((x) => /Button/.test(x.path)).map((x) => x.path.split('/').pop() ?? '');
  }

  async 확인(): Promise<void> {
    await this.game.click(`${안내창부품.루트}/Confirm Button`);
    await this.game.waitFor(`${안내창부품.루트}/Confirm Button`, { gone: true, timeoutMs: 5_000 });
  }

  async 확인누르기(): Promise<void> {
    await this.game.click(`${안내창부품.루트}/Confirm Button`);
  }
}
