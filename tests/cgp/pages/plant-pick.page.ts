import type { GameDriver } from '@platform/kit';

type 찾은것 = Awaited<ReturnType<GameDriver['findAll']>>[number];

export type 식물카드 = {
  이름: string;
  태그: string[];
  막대글: Record<string, string>;
  켜진칸: { 데미지: number; 사거리: number; 공격속도: number };
  막대칸수: number;
};

const 붙여 = (글: string): string => 글.replace(/\s/g, '');
const 태그뗌 = (글: string): string => 글.replace(/<[^>]*>/g, '');
const 정규식글 = (글: string): string => 글.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const 쉬기 = (ms: number): Promise<void> => new Promise((끝) => setTimeout(끝, ms));

const 칸이름: Record<string, '데미지' | '사거리' | '공격속도'> = { Damage: '데미지', Range: '사거리', AttackSpeed: '공격속도' };

const 카드자리: Record<string, [number, number]> = {
  불꽃: [0, 0],
  쌍둥이꽃: [0, 1],
  눈버섯: [0, 2],
  독뿡이: [1, 0],
  아기별꽃: [1, 1],
};

export class 식물고르기창 {
  static readonly 주소 = 'game:CharSelectLocal/CharSelectLocal UI Canvas/Hud/Seats/CharSelectSeatPanel/PlantPickWindow';

  static readonly 식물들 = ['불 꽃', '쌍둥이 꽃', '눈 버섯', '독뿡이', '아기별꽃'];

  constructor(private readonly game: GameDriver) {}

  private async 켜진것들(): Promise<찾은것[]> {
    const 모두 = await this.game.findAll('//*[@name=PlantInfo]//*', { inactive: true });
    return 모두.filter((o) => o.active !== false);
  }

  private async 모두(): Promise<찾은것[]> {
    return this.game.findAll('//*[@name=PlantInfo]//*', { inactive: true });
  }

  private 카드뿌리(켜진: 찾은것[]): string | null {
    const 이름줄 = 켜진.find((o) => /PlantInfo\/[^/]+\/Text$/.test(o.path));
    return 이름줄 ? 이름줄.path.replace(/\/Text$/, '') : null;
  }

  async 지금카드이름(): Promise<string> {
    const 켜진 = await this.켜진것들();
    return 켜진.find((o) => /PlantInfo\/[^/]+\/Text$/.test(o.path))?.text ?? '';
  }

  private async 카드이름이될때까지(조건: (이름: string) => boolean, 한도ms: number): Promise<boolean> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      if (조건(await this.지금카드이름())) return true;
      if (Date.now() >= 끝) return false;
      await 쉬기(150);
    }
  }

  async 열렸나(한도ms = 10_000): Promise<boolean> {
    return this.카드이름이될때까지((이름) => 이름 !== '', 한도ms);
  }

  async 닫혔나(한도ms = 10_000): Promise<boolean> {
    return this.카드이름이될때까지((이름) => 이름 === '', 한도ms);
  }

  async 열기(한도ms = 10_000): Promise<void> {
    if (!(await this.열렸나(한도ms))) throw new Error(`식물 고르기 창의 카드가 ${한도ms / 1000}초 안에 뜨지 않았습니다 (${식물고르기창.주소})`);
  }

  async 지금카드태그(): Promise<string[]> {
    const 켜진 = await this.켜진것들();
    const 뿌리 = this.카드뿌리(켜진);
    if (뿌리 === null) return [];
    return 켜진
      .filter((o) => o.path.startsWith(`${뿌리}/Tag/`) && o.path.endsWith('/Text') && o.text)
      .map((o) => 태그뗌(o.text ?? ''));
  }

  async 지금카드막대글(): Promise<Record<string, string>> {
    const 켜진 = await this.켜진것들();
    const 뿌리 = this.카드뿌리(켜진);
    const 글: Record<string, string> = {};
    if (뿌리 === null) return 글;
    for (const o of 켜진) {
      const m = new RegExp(`^${정규식글(뿌리)}/status/(Damage|Range|AttackSpeed)$`).exec(o.path);
      if (m && o.text) 글[칸이름[m[1] as string] as string] = 태그뗌(o.text);
    }
    return 글;
  }

  async 켜진칸수(): Promise<{ 데미지: number; 사거리: number; 공격속도: number }> {
    const 켜진 = await this.켜진것들();
    const 뿌리 = this.카드뿌리(켜진);
    const 셈 = (칸: string): number => (뿌리 === null ? 0 : 켜진.filter((o) => o.path.startsWith(`${뿌리}/status/${칸}/bar/`) && o.path.endsWith('/full')).length);
    return { 데미지: 셈('Damage'), 사거리: 셈('Range'), 공격속도: 셈('AttackSpeed') };
  }

  async 막대칸수(): Promise<number> {
    const 모두 = await this.모두();
    const 켜진 = 모두.filter((o) => o.active !== false);
    const 뿌리 = this.카드뿌리(켜진);
    if (뿌리 === null) return 0;
    const 칸들 = new Set<string>();
    for (const o of 모두) {
      const m = new RegExp(`^${정규식글(뿌리)}/status/Damage/bar/([^/]+)`).exec(o.path);
      if (m) 칸들.add(m[1] as string);
    }
    return 칸들.size;
  }

  async 지금카드(): Promise<식물카드> {
    return {
      이름: await this.지금카드이름(),
      태그: await this.지금카드태그(),
      막대글: await this.지금카드막대글(),
      켜진칸: await this.켜진칸수(),
      막대칸수: await this.막대칸수(),
    };
  }

  async 넘기기(키: 'RightArrow' | 'LeftArrow' | 'DownArrow' | 'UpArrow', 한도ms = 2_000): Promise<string> {
    const 앞 = await this.지금카드이름();
    await this.game.key(키);
    await this.카드이름이될때까지((이름) => 이름 !== 앞, 한도ms);
    return this.지금카드이름();
  }

  async 식물로가기(식물: string): Promise<string> {
    const 목표 = 붙여(식물);
    const 목표자리 = 카드자리[목표];
    if (!목표자리) throw new Error(`모르는 식물 「${식물}」 — ${식물고르기창.식물들.join(' · ')} 중 하나여야 합니다`);
    let 지금 = await this.지금카드이름();
    for (let i = 0; i < 10 && 붙여(지금) !== 목표; i++) {
      const 자리 = 카드자리[붙여(지금)];
      if (!자리) throw new Error(`식물 고르기 창 카드 「${지금}」 의 자리를 모릅니다`);
      const [줄, 칸] = 자리;
      const [목표줄, 목표칸] = 목표자리;
      let 키: 'RightArrow' | 'LeftArrow' | 'DownArrow' | 'UpArrow';
      if (줄 === 목표줄) 키 = 목표칸 > 칸 ? 'RightArrow' : 'LeftArrow';
      else if (목표줄 > 줄) 키 = 칸 === 목표칸 ? 'DownArrow' : 칸 < 목표칸 ? 'RightArrow' : 'LeftArrow';
      else 키 = 'UpArrow';
      지금 = await this.넘기기(키);
    }
    return 지금;
  }

  async 식물다섯읽기(): Promise<식물카드[]> {
    await this.식물로가기('불 꽃');
    const 카드들: 식물카드[] = [await this.지금카드()];
    for (const 키 of ['RightArrow', 'RightArrow', 'DownArrow', 'LeftArrow'] as const) {
      await this.넘기기(키);
      카드들.push(await this.지금카드());
    }
    return 카드들;
  }

  async 고르기(한도ms = 10_000): Promise<void> {
    await this.game.key('Return');
    if (!(await this.닫혔나(한도ms))) throw new Error(`식물을 고른 뒤 고르기 창이 ${한도ms / 1000}초 안에 닫히지 않았습니다 (${식물고르기창.주소})`);
  }

  async Esc누르기(한도ms = 10_000): Promise<void> {
    await this.game.key('Escape');
    if (!(await this.닫혔나(한도ms))) throw new Error(`Esc 를 눌러도 고르기 창이 ${한도ms / 1000}초 안에 닫히지 않았습니다 (${식물고르기창.주소})`);
  }
}
