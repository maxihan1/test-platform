import type { GameDriver } from '@platform/kit';

export type HUD창이름 = '가방' | '상점' | '일일 퀘스트' | '우편함' | '친구 · 파티' | '길드' | '채팅';

const 메뉴단추: Record<HUD창이름, string> = {
  가방: '/Showcase HUD/Menu/Button 가방',
  상점: '/Showcase HUD/Menu/Button 상점',
  '일일 퀘스트': '/Showcase HUD/Menu/Button 퀘스트',
  우편함: '/Showcase HUD/Menu/Button 우편',
  '친구 · 파티': '/Showcase HUD/Menu/Button 친구',
  길드: '/Showcase HUD/Menu/Button 길드',
  채팅: 'ChatStrip',
};

const 모든창: readonly HUD창이름[] = ['가방', '상점', '일일 퀘스트', '우편함', '친구 · 파티', '길드', '채팅'];

export const 색떼기 = (글: string | null | undefined): string => (글 ?? '').replace(/<[^>]+>/g, '').trim();

export class HUD창 {
  readonly 루트: string;
  readonly 패널: string;
  readonly 스크롤: string;
  readonly 목록: string;

  constructor(
    private readonly game: GameDriver,
    readonly 이름: HUD창이름,
    스크롤경로 = 'Scroll',
  ) {
    this.루트 = `/Showcase HUD/Window ${이름}`;
    this.패널 = `${this.루트}/Panel ${이름}`;
    this.스크롤 = `${this.패널}/${스크롤경로}`;
    this.목록 = `${this.스크롤}/Content`;
  }

  async 열렸나(): Promise<boolean> {
    return (await this.game.find(this.루트)) !== null;
  }

  async 열기(): Promise<void> {
    if (await this.열렸나()) return;
    await HUD창.모두닫기(this.game);
    await this.game.click(메뉴단추[this.이름]);
    await this.game.waitFor(`${this.패널}/Button 닫기`, { timeoutMs: 10_000 });
  }

  async 닫기(): Promise<void> {
    if (!(await this.열렸나())) return;
    await this.game.click(`${this.패널}/Button 닫기`);
    await this.game.waitFor(this.루트, { gone: true, timeoutMs: 5_000 });
  }

  async 제목(): Promise<string> {
    return 색떼기(await this.game.text(`${this.패널}/TitleBar/Text`));
  }

  async 메뉴단추만누르기(): Promise<void> {
    await this.game.click(메뉴단추[this.이름]);
  }

  async 바깥누르기(): Promise<void> {
    await this.game.click(`${this.루트}/Shade`, { at: [0.03, 0.5] });
  }

  줄(순번: number): string {
    return `${this.목록}/Row[${String(순번)}]`;
  }

  async 줄수(): Promise<number> {
    return (await this.game.findAll(`${this.목록}/Row`)).length;
  }

  async 줄보이게(순번: number): Promise<void> {
    for (let 번 = 0; 번 < 12; 번 += 1) {
      const 영역 = await this.game.find(this.스크롤);
      const 줄 = await this.game.find(this.줄(순번));
      if (영역?.rect === undefined) throw new Error(`${this.이름} 창 스크롤 영역을 못 찾았다`);
      if (줄?.rect === undefined) throw new Error(`${this.이름} 창 ${String(순번)}번 줄을 못 찾았다`);
      const [, 영역y, , 영역h] = 영역.rect;
      const [, 줄y, , 줄h] = 줄.rect;
      if (줄y >= 영역y && 줄y + 줄h <= 영역y + 영역h) return;
      const 보이는줄 = await this.보이는줄들(영역y, 영역h);
      const 아래 = 보이는줄.at(-1);
      const 위 = 보이는줄.at(0);
      if (아래 === undefined || 위 === undefined || 아래 === 위) throw new Error(`${this.이름} 창에 끌 수 있게 보이는 줄이 둘 이상 없다`);
      if (줄y < 영역y) await this.game.drag(아래, 위);
      else await this.game.drag(위, 아래);
    }
    throw new Error(`${this.이름} 창 ${String(순번)}번 줄을 12번 끌어도 영역 안으로 못 올렸다`);
  }

  private async 보이는줄들(영역y: number, 영역h: number): Promise<string[]> {
    const 줄들 = await this.game.findAll(`${this.목록}/Row`);
    return 줄들
      .filter((r) => r.rect !== undefined && r.rect[1] >= 영역y && r.rect[1] + r.rect[3] <= 영역y + 영역h)
      .sort((a, b) => (b.rect?.[1] ?? 0) - (a.rect?.[1] ?? 0))
      .map((r) => r.path);
  }

  static async 글읽기(game: GameDriver, 주소: string, 한도초 = 5): Promise<string> {
    const 끝 = Date.now() + 한도초 * 1000;
    let 본수 = 0;
    for (;;) {
      const 찾은것 = await game.findAll(주소);
      본수 = 찾은것.length;
      const 하나 = 찾은것[0];
      if (본수 === 1 && 하나 !== undefined) return 색떼기(하나.text);
      if (Date.now() >= 끝) throw new Error(`${주소} 를 ${String(한도초)}초 동안 하나로 못 읽었다 · 맞은 수 ${String(본수)}`);
    }
  }

  static async 모두닫기(game: GameDriver): Promise<void> {
    for (const 이름 of 모든창) await new HUD창(game, 이름).닫기();
  }
}

export class HUD알림 {
  constructor(private readonly game: GameDriver) {}

  async 알림글들(): Promise<string[]> {
    return (await this.game.findAll('/Showcase HUD/Toasts/*/Text')).map((t) => 색떼기(t.text)).filter((x) => x !== '');
  }

  async 알림원문들(): Promise<string[]> {
    return (await this.game.findAll('/Showcase HUD/Toasts/*/Text')).map((t) => t.text ?? '').filter((x) => x !== '');
  }

  async 알림자리(): Promise<[number, number, number, number] | null> {
    const 띠 = (await this.game.findAll('/Showcase HUD/Toasts/*'))[0];
    return 띠?.rect ?? null;
  }

  async 알림바탕색(): Promise<number[] | null> {
    const 띠 = (await this.game.findAll('/Showcase HUD/Toasts/*'))[0];
    return 띠 === undefined ? null : ((await this.game.get(띠.path, 'Image.color')) as number[]);
  }

  async 큰알림원문(): Promise<string | null> {
    const 글 = (await this.game.findAll('/Showcase HUD/Label/Text')).at(-1);
    return 글 === undefined ? null : (글.text ?? '');
  }

  async 큰알림(): Promise<string | null> {
    const 원문 = await this.큰알림원문();
    return 원문 === null ? null : 색떼기(원문);
  }
}

export class HUD상단바 {
  static readonly 레벨이름 = '/Showcase HUD/PlayerBar/Label[0]/Text';
  static readonly 골드 = '/Showcase HUD/PlayerBar/Label[1]/Text';
  static readonly 경험치글 = '/Showcase HUD/PlayerBar/Bar/Text';
  static readonly 경험치채움 = '/Showcase HUD/PlayerBar/Bar/Fill';
  static readonly 공지 = '/Showcase HUD/NoticeBar/Bg/Text';
  static readonly 채팅띠 = '/Showcase HUD/ChatStrip/Text';

  constructor(private readonly game: GameDriver) {}

  async 레벨이름원문(): Promise<string> {
    return (await this.game.text(HUD상단바.레벨이름)) ?? '';
  }

  async 레벨이름글(): Promise<string> {
    return 색떼기(await this.레벨이름원문());
  }

  async 레벨(): Promise<number> {
    const 맞음 = /Lv\.(\d+)/.exec(await this.레벨이름글());
    if (맞음?.[1] === undefined) throw new Error(`상단 바 레벨 글을 못 읽었다 · ${await this.레벨이름글()}`);
    return Number(맞음[1]);
  }

  async 골드글(): Promise<string> {
    return HUD창.글읽기(this.game, HUD상단바.골드);
  }

  async 골드(): Promise<number> {
    const 글 = await this.골드글();
    const 맞음 = /(-?\d+)/.exec(글.replace(/,/g, ''));
    if (맞음?.[1] === undefined) throw new Error(`상단 바 골드 글을 못 읽었다 · ${글}`);
    return Number(맞음[1]);
  }

  async 경험치글(): Promise<string> {
    return HUD창.글읽기(this.game, HUD상단바.경험치글);
  }

  async 경험치채움비율(): Promise<number> {
    return Number(await this.game.get(HUD상단바.경험치채움, 'Image.fillAmount'));
  }

  async 메뉴단추글(이름: '가방' | '상점' | '퀘스트' | '우편' | '친구' | '길드'): Promise<string> {
    return 색떼기(await this.game.text(`/Showcase HUD/Menu/Button ${이름}/Text`));
  }

  async 메뉴단추원문(이름: '가방' | '상점' | '퀘스트' | '우편' | '친구' | '길드'): Promise<string> {
    return (await this.game.text(`/Showcase HUD/Menu/Button ${이름}/Text`)) ?? '';
  }

  async 보이나(): Promise<boolean> {
    return (await this.game.find('/Showcase HUD/PlayerBar')) !== null;
  }

  async 크기(): Promise<[number, number, number, number] | null> {
    return (await this.game.find('/Showcase HUD/PlayerBar'))?.rect ?? null;
  }

  async 골드원문(): Promise<string> {
    return (await this.game.text(HUD상단바.골드)) ?? '';
  }

  async 재화글들(): Promise<string[]> {
    return (await this.game.findAll('/Showcase HUD/PlayerBar//Text')).map((t) => 색떼기(t.text)).filter((x) => x !== '');
  }

  async 메뉴단추글들(): Promise<string[]> {
    const 단추들 = (await this.game.findAll('/Showcase HUD/Menu/*')).filter((x) => x.path.includes('/Button '));
    단추들.sort((a, b) => (a.rect?.[0] ?? 0) - (b.rect?.[0] ?? 0) || (b.rect?.[1] ?? 0) - (a.rect?.[1] ?? 0));
    return 단추들.map((x) => 색떼기(x.text ?? x.path.slice(x.path.lastIndexOf('/Button ') + 8)));
  }

  async 메뉴자리(): Promise<[number, number, number, number] | null> {
    return (await this.game.find('/Showcase HUD/Menu'))?.rect ?? null;
  }

  async 채팅띠자리(): Promise<[number, number, number, number] | null> {
    return (await this.game.find('/Showcase HUD/ChatStrip'))?.rect ?? null;
  }

  async 화면크기(): Promise<[number, number] | null> {
    return (await this.game.find('/Showcase HUD/PlayerBar'))?.screen ?? null;
  }

  async 공지원문(): Promise<string | null> {
    const 글 = await this.game.find(HUD상단바.공지);
    return 글 === null ? null : (글.text ?? '');
  }

  async 공지바탕색(): Promise<number[] | null> {
    if ((await this.game.find('/Showcase HUD/NoticeBar/Bg')) === null) return null;
    return (await this.game.get('/Showcase HUD/NoticeBar/Bg', 'Image.color')) as number[];
  }

  async 공지줄수(): Promise<number> {
    return (await this.game.findAll(HUD상단바.공지)).length;
  }

  async 공지글(): Promise<string | null> {
    const 글 = await this.game.find(HUD상단바.공지);
    return 글 === null ? null : 색떼기(글.text);
  }

  async 채팅띠글(): Promise<string> {
    return (await this.game.text(HUD상단바.채팅띠)) ?? '';
  }
}

export class 초대창 {
  static readonly 루트 = '/Showcase HUD/Invite';

  constructor(private readonly game: GameDriver) {}

  static async 떠있나(game: GameDriver): Promise<boolean> {
    return (await game.findAll(`${초대창.루트}/Shade`)).length > 0;
  }

  static async 패널수(game: GameDriver): Promise<number> {
    return (await game.findAll(`${초대창.루트}/*`)).filter((x) => x.path.includes('/Panel ')).length;
  }

  static async 뜰때까지(game: GameDriver, 종류: '친구 신청' | '파티 초대' | '길드 초대', 한도초 = 15): Promise<초대창> {
    const 끝 = Date.now() + 한도초 * 1000;
    while ((await game.findAll(`${초대창.루트}/Panel ${종류}/Button 수락`)).length === 0) {
      if (Date.now() >= 끝) throw new Error(`${종류} 창이 ${String(한도초)}초 안에 뜨지 않았습니다`);
    }
    return new 초대창(game);
  }

  private async 패널(): Promise<string> {
    const 하나 = (await this.game.findAll(`${초대창.루트}/*`)).map((x) => x.path).find((x) => x.includes('/Panel '));
    if (하나 === undefined) throw new Error('초대 창 패널이 없다');
    return 하나;
  }

  async 제목(): Promise<string> {
    return HUD창.글읽기(this.game, `${await this.패널()}/TitleBar/Text`);
  }

  async 본문(): Promise<string> {
    return HUD창.글읽기(this.game, `${await this.패널()}/Label/Text`);
  }

  async 단추글들(): Promise<string[]> {
    const 패널 = await this.패널();
    return (await this.game.findAll(`${패널}/*`)).filter((x) => x.path.includes('/Button ')).map((x) => x.path.slice(x.path.lastIndexOf('/Button ') + 8));
  }

  async 수락(): Promise<void> {
    await this.누르고닫힘기다리기('수락');
  }

  async 거절(): Promise<void> {
    await this.누르고닫힘기다리기('거절');
  }

  private async 누르고닫힘기다리기(단추: '수락' | '거절'): Promise<void> {
    const 앞 = await 초대창.패널수(this.game);
    await this.game.click(`${await this.패널()}/Button ${단추}`);
    const 끝 = Date.now() + 5_000;
    while ((await 초대창.패널수(this.game)) >= 앞) {
      if (Date.now() >= 끝) throw new Error(`초대 창 [${단추}] 뒤 5초 안에 창이 닫히지 않았습니다`);
    }
  }
}
