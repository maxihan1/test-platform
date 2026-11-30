import type { GameDriver } from '@platform/kit';

const 뿌리 = '/MainMenu UI Canvas/SettingPanel';
const 곳 = `${뿌리}/Contents/GamePlayScroll/Viewport/Content/GamePlay`;
const 기록등록토글 = `${곳}/Account/Contents/Submit/Toggle`;
const 지금언어글 = `${곳}/Language/Contents/Bg/Text`;

const 막대칸 = { 마스터볼륨: 'Master', 배경음악: 'Bgm', 효과음: 'Sfx' } as const;

export type 소리막대 = keyof typeof 막대칸;

async function 될때까지(조건: () => Promise<boolean>, 한도: number): Promise<boolean> {
  const 끝 = Date.now() + 한도;
  for (;;) {
    if (await 조건()) return true;
    if (Date.now() >= 끝) return false;
    await new Promise<void>((r) => setTimeout(r, 200));
  }
}

const 태그뗀글 = (글: string): string => 글.replace(/<[^>]+>/g, '');

export class 환경설정창 {
  static readonly 주소 = 'game:MainMenu/MainMenu UI Canvas/SettingPanel';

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
    return this.game.text('Text (TMP) (1)');
  }

  async 소리묶음제목읽기(): Promise<string> {
    return this.game.text(`${곳}/Sound/Title/Text`);
  }

  async 소리막대글읽기(막대: 소리막대): Promise<string> {
    return 태그뗀글(await this.game.text(`${곳}/Sound/Contents/${막대칸[막대]}/Text[0]`));
  }

  async 소리막대글들읽기(): Promise<string[]> {
    const 글들: string[] = [];
    for (const 막대 of Object.keys(막대칸) as 소리막대[]) 글들.push(await this.소리막대글읽기(막대));
    return 글들;
  }

  async 소리값읽기(막대: 소리막대): Promise<number> {
    const 글 = await this.game.text(`${곳}/Sound/Contents/${막대칸[막대]}/Text[1]`);
    return Number(태그뗀글(글).trim());
  }

  async 소리값들읽기(): Promise<{ 마스터볼륨: number; 배경음악: number; 효과음: number }> {
    return { 마스터볼륨: await this.소리값읽기('마스터볼륨'), 배경음악: await this.소리값읽기('배경음악'), 효과음: await this.소리값읽기('효과음') };
  }

  async 온라인랭킹묶음제목읽기(): Promise<string> {
    return this.game.text(`${곳}/Account/Title/Text`);
  }

  async 기록등록글읽기(): Promise<string> {
    return 태그뗀글(await this.game.text(`${곳}/Account/Contents/Submit/Text`));
  }

  async 기록등록켜짐읽기(): Promise<boolean> {
    const 값 = await this.game.get(기록등록토글, 'Toggle.isOn');
    return String(값).toLowerCase() === 'true';
  }

  async 기록등록칸으로가기(): Promise<void> {
    for (let 번 = 0; 번 < 4; 번++) await this.game.key('DownArrow');
  }

  async Enter누르기(): Promise<void> {
    await this.game.key('Return');
  }

  async 기록등록바꾸기(한도 = 10_000): Promise<boolean> {
    const 앞 = await this.기록등록켜짐읽기();
    await this.game.key('Return');
    const 바뀜 = await 될때까지(async () => (await this.기록등록켜짐읽기()) === !앞, 한도);
    if (!바뀜) throw new Error(`Enter 를 눌렀는데 ${한도 / 1000}초 안에 「온라인 랭킹에 기록 등록」이 ${앞 ? '꺼짐' : '켜짐'}으로 바뀌지 않았습니다`);
    return !앞;
  }

  async 언어제목읽기(): Promise<string> {
    return this.game.text(`${곳}/Language/Title/Text`);
  }

  async 지금언어읽기(): Promise<string> {
    return this.game.text(지금언어글);
  }

  async 언어바꾸기(방향: '왼쪽' | '오른쪽' = '오른쪽', 한도 = 10_000): Promise<{ 앞: string; 뒤: string }> {
    const 앞 = await this.지금언어읽기();
    await this.game.click(방향 === '왼쪽' ? 'Btn_L' : 'Btn_R');
    let 뒤 = 앞;
    const 바뀜 = await 될때까지(async () => {
      뒤 = await this.지금언어읽기();
      return 뒤 !== 앞;
    }, 한도);
    if (!바뀜) throw new Error(`언어 ${방향} 버튼을 눌렀는데 ${한도 / 1000}초 안에 지금 언어 「${앞}」이 바뀌지 않았습니다`);
    return { 앞, 뒤 };
  }

  async 닫기(한도 = 10_000): Promise<void> {
    await this.열릴때까지(3_000);
    for (let 번 = 0; 번 < 3; 번++) {
      await this.game.click('SettingExitBtn');
      if (await this.닫힐때까지(3_000)) return;
    }
    if (!(await this.닫힐때까지(한도))) throw new Error(`닫기 버튼을 눌렀는데 ${한도 / 1000}초 안에 「환경설정」 창이 닫히지 않았습니다`);
  }

  async Esc로닫기(한도 = 10_000): Promise<void> {
    await this.game.key('Escape');
    if (!(await this.닫힐때까지(한도))) throw new Error(`Esc 를 눌렀는데 ${한도 / 1000}초 안에 「환경설정」 창이 닫히지 않았습니다`);
  }
}
