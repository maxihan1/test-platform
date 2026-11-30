import type { GameDriver } from '@platform/kit';

import { 일시정지창 } from './pause.page.js';

export async function 로딩이걷힐때까지(game: GameDriver, 한도ms = 30_000): Promise<void> {
  const 끝 = Date.now() + 한도ms;
  while (Date.now() < 끝) {
    const 가림 = await game.get('/LoadingScreen', 'CanvasGroup.blocksRaycasts').catch(() => false);
    if (String(가림) !== 'true') return;
    await new Promise<void>((r) => setTimeout(r, 200));
  }
}

const 고기숫자 = '/BossRoomHudCanvas/QuadrantHudRoot/QuadrantHud(Clone)/Block/MeatPill/Num';
const 처치숫자 = '/BossRoomHudCanvas/QuadrantHudRoot/QuadrantHud(Clone)/Block/KillPill/Num';
const 남은시간글자리 = '//*[@name=LeftTimeText]';
const 남은악마글자리 = '//*[@name=LeftMonsterText]';
const 웨이브글자리 = '//*[@name=WaveText]';
const 시작문구자리 = '//*[@name=StartMessageText]';
const 알림초자리 = '//*[@name=WaveAlarmSecondsText]';
const 알림글자리 = '//*[@name=WaveAlarmText]';
const 폭탄쿨타임자리 = '/WorldUIRoot/PersonalWorldHud(Clone)/BombIcon/BombLock/BombCoolText';
const 설치불가안내자리 = '//*[@name=AlarmText]';
const 미리보기무늬 = "//*[contains(@name,'_Preview(Clone)')]";
const 세계수주소 = '/Lumikantle';
const 판관리자주소 = '/BossroomManager';
const 고양이기본주소 = '/Player(Clone)';

const 식물한글이름: Record<string, string> = {
  Blaster: '쌍둥이 꽃',
  Mushroom: '눈 버섯',
  Poisoner: '독뿡이',
  RedFlower: '불꽃',
  Sniper: '아기별꽃',
};

export type 심긴식물정보 = { 주소: string; 종류: string; 레벨: number; x: number; z: number };
export type 악마정보 = { 주소: string; x: number; z: number };

const 태그뗀 = (글: string): string => 글.replace(/<[^>]*>/g, '').trim();
const 수로 = (글: string): number => Number((태그뗀(글).match(/-?\d+(\.\d+)?/) ?? ['NaN'])[0]);

function 좌표(값: unknown): [number, number] {
  if (Array.isArray(값)) return [Number(값[0]), Number(값[2])];
  if (typeof 값 === 'string') {
    const 수 = 값.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    return [수[0], 수[2]];
  }
  if (값 && typeof 값 === 'object') {
    const o = 값 as Record<string, number>;
    return [Number(o.x), Number(o.z)];
  }
  throw new Error(`위치 꼴을 모릅니다: ${JSON.stringify(값)}`);
}

export class 스테이지화면 {
  static readonly 주소 = 'game:BossRoom3';

  constructor(private readonly game: GameDriver) {}

  async 열릴때까지(한도ms = 30_000): Promise<void> {
    await this.game.waitFor(고기숫자, { timeoutMs: 한도ms });
    const 끝 = Date.now() + 한도ms;
    while (!Number.isFinite(수로(await this.game.text(고기숫자).catch(() => '')))) {
      if (Date.now() >= 끝) throw new Error(`판 HUD 고기 숫자가 ${한도ms}ms 안에 읽히지 않았습니다`);
    }
    await 로딩이걷힐때까지(this.game, 한도ms);
  }

  열렸나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(고기숫자, { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 일시정지열기(): Promise<일시정지창> {
    const 창 = new 일시정지창(this.game);
    await 창.열기();
    return 창;
  }

  async 시작문구뜰때까지(한도ms = 10_000): Promise<string> {
    await this.game.waitFor(시작문구자리, { timeoutMs: 한도ms });
    return 태그뗀(await this.game.text(시작문구자리));
  }

  async 시작문구(): Promise<string | null> {
    if ((await this.game.find(시작문구자리)) === null) return null;
    return 태그뗀(await this.game.text(시작문구자리));
  }

  async 남은시간글(): Promise<string> {
    return 태그뗀(await this.game.text(남은시간글자리));
  }

  async 카운트다운남은초(): Promise<number> {
    return 수로(await this.game.text(남은시간글자리));
  }

  카운트다운알림떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(알림글자리, { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 카운트다운알림글(): Promise<string> {
    return 태그뗀(await this.game.text(알림글자리));
  }

  async 카운트다운알림초글(): Promise<string> {
    return 태그뗀(await this.game.text(알림초자리));
  }

  async 웨이브글(): Promise<string> {
    return 태그뗀(await this.game.text(웨이브글자리));
  }

  async 웨이브(): Promise<{ 지금: number; 전체: number }> {
    const [지금, 전체] = (await this.웨이브글()).split('/').map(Number);
    return { 지금, 전체 };
  }

  async 남은악마글(): Promise<string> {
    return 태그뗀(await this.game.text(남은악마글자리));
  }

  async 남은악마수(): Promise<number> {
    return 수로(await this.game.text(남은악마글자리));
  }

  async 처치수(): Promise<number> {
    return 수로(await this.game.text(처치숫자));
  }

  async 고기(): Promise<number> {
    return 수로(await this.game.text(고기숫자));
  }

  async 폭탄쿨타임글(): Promise<string | null> {
    if ((await this.game.find(폭탄쿨타임자리)) === null) return null;
    return 태그뗀(await this.game.text(폭탄쿨타임자리));
  }

  폭탄쿨타임떴나(한도ms = 3_000): Promise<boolean> {
    return this.game.waitFor(폭탄쿨타임자리, { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 세계수체력(): Promise<number> {
    return Number(await this.game.get(세계수주소, 'Lumikantle.LumikantleHP.Value'));
  }

  async 졌나(): Promise<boolean> {
    return String(await this.game.get(세계수주소, 'Lumikantle.IsGameOver')) === 'true';
  }

  async 판시간ms(): Promise<number> {
    return Number(await this.game.get(판관리자주소, 'BossroomManager.m_ClearTimeMs'));
  }

  설치불가안내떴나(한도ms = 3_000): Promise<boolean> {
    return this.game.waitFor(설치불가안내자리, { text: '설치할 수 없습니다', timeoutMs: 한도ms }).then(() => true, () => false);
  }

  설치불가안내사라졌나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(설치불가안내자리, { gone: true, timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 설치불가안내글(): Promise<string | null> {
    const 찾음 = (await this.game.findAll(설치불가안내자리)).find((o) => o.active !== false);
    if (!찾음) return null;
    return 태그뗀(await this.game.text(찾음.path));
  }

  private async 미리보기주소(): Promise<string | null> {
    const 모두 = await this.game.findAll(미리보기무늬);
    return 모두.find((o) => o.active !== false)?.path ?? null;
  }

  미리보기떴나(한도ms = 3_000): Promise<boolean> {
    return this.game.waitFor(미리보기무늬, { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 카드종류(): Promise<string | null> {
    const 주소 = await this.미리보기주소();
    if (주소 === null) return null;
    return (주소.split('/').pop() ?? '').replace(/_Level_1_Preview\(Clone\)(\[\d+\])?$/, '');
  }

  async 카드이름(): Promise<string | null> {
    const 종류 = await this.카드종류();
    if (종류 === null) return null;
    return 식물한글이름[종류] ?? 종류;
  }

  async 미리보기칸(칸: 'IsPlantable' | 'IsPositionFree' | 'HasEnoughMeat' | 'IsArroundLumikantle'): Promise<string | null> {
    const 주소 = await this.미리보기주소();
    if (주소 === null) return null;
    return String(await this.game.get(주소, `PlantPreview.${칸}`));
  }

  async 고양이자리(고양이 = 고양이기본주소): Promise<[number, number]> {
    return 좌표(await this.game.get(고양이, 'Transform.position'));
  }

  async 고양이값(칸: string, 고양이 = 고양이기본주소): Promise<unknown> {
    return this.game.get(고양이, `PlayerStatus.Data.${칸}`);
  }

  async 고양이종류(고양이 = 고양이기본주소): Promise<string> {
    return String(await this.game.get(고양이, 'PlayerStatus.Data.name'));
  }

  async 내고기(고양이 = 고양이기본주소): Promise<number> {
    return Number(await this.game.get(고양이, 'PlayerStatus.MeatNum.Value'));
  }

  async 먹인고기합(고양이 = 고양이기본주소): Promise<number> {
    return Number(await this.game.get(고양이, 'PlayerStatus.GrowthFeedCount'));
  }

  async 스태미나(고양이 = 고양이기본주소): Promise<number> {
    return Number(await this.game.get(고양이, 'PlayerMovement.CurStamina'));
  }

  async 폭탄쿨타임값(고양이 = 고양이기본주소): Promise<number> {
    return Number(await this.game.get(고양이, 'PlayerStatus.BombCoolTime'));
  }

  async 심긴식물들(): Promise<심긴식물정보[]> {
    const 모두 = await this.game.findAll("//*[contains(@name,'_Level')]");
    const 목록: 심긴식물정보[] = [];
    for (const o of 모두) {
      const m = o.path.match(/\/PooledObjectsRoot\/(\w+)_Level(\d)\/\1_Level\2\(Clone\)(\[\d+\])?$/);
      if (!m) continue;
      const [x, z] = 좌표(await this.game.get(o.path, 'Transform.position'));
      목록.push({ 주소: o.path, 종류: m[1], 레벨: Number(m[2]), x, z });
    }
    return 목록;
  }

  async 식물체력(식물주소: string): Promise<{ 지금: number; 최대: number; 비율: number }> {
    const 지금 = Number(await this.game.get(식물주소, 'PlantStatus.CurHP.Value'));
    const 최대 = Number(await this.game.get(식물주소, 'PlantStatus.MaxHP'));
    return { 지금, 최대, 비율: 지금 / 최대 };
  }

  async 식물먹인고기(식물주소: string): Promise<number> {
    return Number(await this.game.get(식물주소, 'PlantStatus.MeatNum.Value'));
  }

  async 악마들(): Promise<악마정보[]> {
    const 모두 = [...(await this.game.findAll("//*[contains(@name,'Monster')]")), ...(await this.game.findAll("//*[contains(@name,'Boss')]"))];
    const 목록: 악마정보[] = [];
    for (const o of 모두) {
      if (!/(Monster\w*|_Boss\w*|MiddleBoss\w*)\(Clone\)(\[\d+\])?$/.test(o.path) || /Effect/.test(o.path)) continue;
      const [x, z] = 좌표(await this.game.get(o.path, 'Transform.position'));
      목록.push({ 주소: o.path, x, z });
    }
    return 목록;
  }

  async 악마체력(악마주소: string): Promise<number> {
    return Number(await this.game.get(악마주소, 'MonsterNetworkHP.HP.Value'));
  }

  async 악마기절했나(악마주소: string): Promise<boolean> {
    return String(await this.game.get(악마주소, 'MonsterAI.IsStunned')) === 'true';
  }

  async 바닥고기자리들(): Promise<[number, number][]> {
    const 모두 = await this.game.findAll("//*[contains(@name,'MeatDrop(Clone)')]");
    const 자리들: [number, number][] = [];
    for (const o of 모두) 자리들.push(좌표(await this.game.get(o.path, 'Transform.position')));
    return 자리들;
  }
}
