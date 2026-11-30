import type { GameDriver } from '@platform/kit';

const 뿌리 = '/MainMenu UI Canvas/ControllerRegistrationPanel';
const 창 = `${뿌리}/Window`;

async function 될때까지(조건: () => Promise<boolean>, 한도: number): Promise<boolean> {
  const 끝 = Date.now() + 한도;
  for (;;) {
    if (await 조건()) return true;
    if (Date.now() >= 끝) return false;
    await new Promise<void>((r) => setTimeout(r, 200));
  }
}

export class 참가창 {
  static readonly 주소 = 'game:MainMenu/MainMenu UI Canvas/ControllerRegistrationPanel';

  constructor(private readonly game: GameDriver) {}

  async 열렸나(): Promise<boolean> {
    const 목록 = await this.game.findAll(뿌리).catch(() => []);
    return 목록.some((o) => {
      const [가로, 세로] = o.screen ?? [1920, 1080];
      const 안 = (값: number | undefined, 한계: number) => 값 === undefined || (값 >= 0 && 값 <= 한계);
      return o.active !== false && 안(o.x, 가로) && 안(o.y, 세로);
    });
  }

  async 열릴때까지(한도 = 10_000): Promise<boolean> {
    return 될때까지(() => this.열렸나(), 한도);
  }

  async 닫힐때까지(한도 = 10_000): Promise<boolean> {
    return 될때까지(async () => !(await this.열렸나()), 한도);
  }

  async 제목읽기(): Promise<string> {
    return this.game.text(`${창}/Title/Text`);
  }

  async 컨트롤러안내읽기(): Promise<string> {
    return this.game.text(`${창}/HintChip/Text`);
  }

  async 키보드안내읽기(): Promise<string> {
    return this.game.text('KeyboardText');
  }

  async 키보드안내키읽기(): Promise<string[]> {
    return [await this.game.text(`${창}/HintChip/Keyboard_QE/Key_Q/KeyText`), await this.game.text(`${창}/HintChip/Keyboard_QE/Key_E/KeyText`)];
  }

  async 눌러서참가칸글들읽기(): Promise<string[]> {
    const 글들: string[] = [];
    for (const 칸 of [1, 2, 3, 4]) {
      const 목록 = await this.game.findAll(`${창}/Slot${칸}/Empty/Text`).catch(() => []);
      for (const o of 목록) if (o.active !== false) 글들.push(await this.game.text(o.path));
    }
    return 글들;
  }

  async 뒤로안내읽기(): Promise<string> {
    const 키 = await this.game.text(`${창}/BackGuide/Keyboard_Esc/KeyText`);
    const 글 = await this.game.text(`${창}/BackGuide/Text`);
    return `${키} ${글}`;
  }

  async 모인수글읽기(): Promise<string> {
    return this.game.text('WaitingText');
  }

  async 글전부읽기(): Promise<{ 제목: string; 컨트롤러안내: string; 키보드안내: string; 눌러서참가칸들: string[]; 뒤로안내: string; 모인수: string }> {
    return {
      제목: await this.제목읽기(),
      컨트롤러안내: await this.컨트롤러안내읽기(),
      키보드안내: await this.키보드안내읽기(),
      눌러서참가칸들: await this.눌러서참가칸글들읽기(),
      뒤로안내: await this.뒤로안내읽기(),
      모인수: await this.모인수글읽기(),
    };
  }

  async Esc누르기(): Promise<void> {
    await this.game.key('Escape');
  }

  async Esc로돌아가기(한도 = 10_000): Promise<void> {
    await this.game.key('Escape');
    if (!(await this.닫힐때까지(한도))) throw new Error(`Esc 를 눌렀는데 ${한도 / 1000}초 안에 참가 창이 닫히지 않았습니다`);
  }
}
