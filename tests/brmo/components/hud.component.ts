import type { GameDriver } from '@platform/kit';

const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export type 메뉴 = '가방' | '상점' | '퀘스트' | '우편' | '친구' | '길드';

export class HUD부품 {
  static readonly 상단바 = '/Showcase HUD/PlayerBar';
  static readonly 메뉴줄 = '/Showcase HUD/Menu';
  static readonly 채팅띠 = 'ChatStrip';
  static readonly 알림글 = '/Showcase HUD/Toasts/*/Text';
  static readonly 공지띠 = '/Showcase HUD/NoticeBar';

  constructor(private readonly game: GameDriver) {}

  async 떴나(): Promise<boolean> {
    return (await this.game.find(HUD부품.상단바)) !== null;
  }

  async 이름줄(): Promise<string> {
    return 색떼기((await this.game.text(`${HUD부품.상단바}/Label[0]/Text`)) ?? '');
  }

  async 이름줄원문(): Promise<string> {
    return (await this.game.text(`${HUD부품.상단바}/Label[0]/Text`)) ?? '';
  }

  async 골드글(): Promise<string> {
    return 색떼기((await this.game.text(`${HUD부품.상단바}/Label[1]/Text`)) ?? '');
  }

  async 골드글기다리기(바람: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.골드글();
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.골드글();
    }
    return 지금;
  }

  async 경험치글(): Promise<string> {
    return 색떼기((await this.game.text(`${HUD부품.상단바}/Bar/Text`)) ?? '');
  }

  async 경험치막대(): Promise<number> {
    return Number(await this.game.get(`${HUD부품.상단바}/Bar/Fill`, 'Image.fillAmount'));
  }

  async 메뉴열기(이름: 메뉴, 창이름: string): Promise<void> {
    await this.game.click(`${HUD부품.메뉴줄}/Button ${이름}`);
    await this.game.waitFor(`/Showcase HUD/Window ${창이름}`, { timeoutMs: 10_000 });
  }

  async 메뉴글(이름: 메뉴): Promise<string> {
    return 색떼기((await this.game.text(`${HUD부품.메뉴줄}/Button ${이름}/Text`)) ?? '');
  }

  async 메뉴글원문(이름: 메뉴): Promise<string> {
    return (await this.game.text(`${HUD부품.메뉴줄}/Button ${이름}/Text`)) ?? '';
  }

  async 채팅띠줄(): Promise<string[]> {
    return ((await this.game.text(`${HUD부품.채팅띠}/Text`)) ?? '').split('\n').map(색떼기).filter((g) => g !== '');
  }

  async 채팅띠누르기(): Promise<void> {
    await this.game.click(HUD부품.채팅띠);
    await this.game.waitFor('/Showcase HUD/Window 채팅', { timeoutMs: 10_000 });
  }

  async 알림들(): Promise<string[]> {
    return (await this.game.findAll(HUD부품.알림글)).map((t) => 색떼기(t.text ?? '')).filter((g) => g !== '');
  }

  async 알림기다리기(글: string, 한도ms = 10_000): Promise<string | null> {
    const 끝 = Date.now() + 한도ms;
    while (Date.now() < 끝) {
      const 찾음 = (await this.알림들()).find((g) => g.includes(글));
      if (찾음 !== undefined) return 찾음;
      await 쉬기(250);
    }
    return null;
  }

  async 알림모으기(한도ms: number, 그칠글?: string): Promise<string[]> {
    const 끝 = Date.now() + 한도ms;
    const 본글: string[] = [];
    while (Date.now() < 끝) {
      for (const 글 of await this.알림들()) if (!본글.includes(글)) 본글.push(글);
      if (그칠글 !== undefined && 본글.some((g) => g.includes(그칠글))) break;
      await 쉬기(250);
    }
    return 본글;
  }

  async 공지띠글(): Promise<string | null> {
    if ((await this.game.find(`${HUD부품.공지띠}/Bg/Text`)) === null) return null;
    return 색떼기((await this.game.text(`${HUD부품.공지띠}/Bg/Text`)) ?? '');
  }

  async 메뉴글들(): Promise<string[]> {
    const 들 = await this.game.findAll(`${HUD부품.메뉴줄}/*/Text`);
    return 들.sort((a, b) => (a.rect?.[0] ?? 0) - (b.rect?.[0] ?? 0)).map((t) => 색떼기(t.text ?? ''));
  }

  async 메뉴자리들(): Promise<{ 이름: string; 사각형: number[] | null }[]> {
    const 들 = await this.game.findAll(`${HUD부품.메뉴줄}/*/Text`);
    return 들.map((t) => ({ 이름: 색떼기(t.text ?? ''), 사각형: t.rect ?? null }));
  }

  async 사각형(대상: '상단바' | '메뉴줄' | '채팅띠'): Promise<number[] | null> {
    return (await this.game.find(HUD부품[대상]))?.rect ?? null;
  }

  async 메뉴누르기(이름: 메뉴): Promise<void> {
    await this.game.click(`${HUD부품.메뉴줄}/Button ${이름}`);
  }

  async 레벨글색(): Promise<string | null> {
    return /<color=(#[0-9A-Fa-f]{6})>Lv\./.exec(await this.이름줄원문())?.[1]?.toUpperCase() ?? null;
  }

  async 골드글색(): Promise<number[]> {
    return (await this.game.get(`${HUD부품.상단바}/Label[1]/Text`, 'TextMeshProUGUI.color')) as number[];
  }

  async 골드글바뀔때까지(앞: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.골드글();
    while (지금 === 앞 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.골드글();
    }
    return 지금;
  }

  async 경험치글바뀔때까지(앞: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.경험치글();
    while (지금 === 앞 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.경험치글();
    }
    return 지금;
  }

  async 알림자리들(): Promise<{ 글: string; 사각형: number[] | null }[]> {
    return (await this.game.findAll(HUD부품.알림글)).map((t) => ({ 글: 색떼기(t.text ?? ''), 사각형: t.rect ?? null }));
  }

  async 알림사라질때까지(글: string, 한도ms = 15_000): Promise<number | null> {
    const 시작 = Date.now();
    while (Date.now() - 시작 < 한도ms) {
      if (!(await this.알림들()).some((g) => g.includes(글))) return Date.now() - 시작;
      await 쉬기(200);
    }
    return null;
  }

  async 골드수(): Promise<number> {
    const 글 = await this.골드글();
    const m = /(\d+)\s*G/.exec(글);
    if (m?.[1] === undefined) throw new Error(`상단 바 골드 글을 못 읽었다: ${글}`);
    return Number(m[1]);
  }

  async 골드수기다리기(바람: number, 한도ms = 10_000): Promise<number> {
    const 끝 = Date.now() + 한도ms;
    let 지금 = await this.골드수();
    while (지금 !== 바람 && Date.now() < 끝) {
      await 쉬기(300);
      지금 = await this.골드수();
    }
    return 지금;
  }
}
