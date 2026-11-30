import type { GameDriver } from '@platform/kit';

async function 로딩이걷힐때까지(game: GameDriver, 한도ms = 30_000): Promise<void> {
  const 끝 = Date.now() + 한도ms;
  while (Date.now() < 끝) {
    const 가림 = await game.get('/LoadingScreen', 'CanvasGroup.blocksRaycasts').catch(() => false);
    if (String(가림) !== 'true') return;
    await new Promise<void>((r) => setTimeout(r, 200));
  }
}

type 찾은것 = Awaited<ReturnType<GameDriver['findAll']>>[number];
type 장면읽는드라이버 = GameDriver & { scenes(): Promise<{ active: string }> };
type 점 = [number, number];
type 울타리이름 = '북쪽' | '서쪽';
type 울타리값 = '켜짐' | '꺼짐' | '없음';

const 진행자 = '/TutorialDirector';
const 카드 = 'Card';
const 카드제목 = 'Title';
const 카드본문 = 'Body';
const 카드키 = '/TutorialHudCanvas/HudGuide/Card/CardSlot/Key/Text';
const 카드다음 = '/TutorialHudCanvas/HudGuide/Card/CardSlot/Text';
const 과제글 = 'TutorialMessageText';
const 키안내칸수 = 3;
const 고기글 = '/BossRoomHudCanvas/QuadrantHudRoot/QuadrantHud(Clone)/Block/MeatPill/Num';
const 처치글 = '/BossRoomHudCanvas/QuadrantHudRoot/QuadrantHud(Clone)/Block/KillPill/Num';
const 웨이브글 = '//*[@name=WaveText]';
const 남은악마글 = '//*[@name=LeftMonsterText]';
const 세계수 = '/Lumikantle';
const 승리글 = '/BossRoomHudCanvas/EndingUIRoot/EndingUI/Victory/Txt';
const 패배글 = '/BossRoomHudCanvas/EndingUIRoot/EndingUI/Def/Txt';
const 일시정지창 = '/BossRoomHudCanvas/PauseRootPanel/PauseWindow';
const 울타리주소: Record<울타리이름, string> = { 북쪽: 'TutorialFence_N', 서쪽: 'TutorialFence_W' };
const 길뿌리 = '/MonsterPath_bossroom3';
const 출현기 = `${길뿌리}/MonsterSpawner`;
const 보스이름 = 'Tutorial_MonsterGhostBig_boss';
const 설치불가문구 = '설치할 수 없습니다';

const 태그떼기 = (글: string) => 글.replace(/<[^>]*>/g, '').trim();
const 숫자 = (글: string) => Number((태그떼기(글).match(/-?\d+(\.\d+)?/) ?? ['NaN'])[0]);
const 사이 = (ms: number) => new Promise<void>((끝) => setTimeout(끝, ms));

function 좌표(값: unknown): 점 {
  if (Array.isArray(값)) return [Number(값[0]), Number(값[2])];
  if (typeof 값 === 'string') {
    const 수 = 값.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    return [수[0], 수[2]];
  }
  if (값 && typeof 값 === 'object') {
    const o = 값 as Record<string, number>;
    return [Number(o.x), Number(o.z)];
  }
  throw new Error(`위치 꼴을 모름: ${JSON.stringify(값)}`);
}

export class 튜토리얼화면 {
  static readonly 주소 = 'game:Tutorial';

  private constructor(private readonly game: GameDriver) {}

  static async 열기(game: GameDriver, 한도ms = 30_000): Promise<튜토리얼화면> {
    await game.waitFor(진행자, { timeoutMs: 한도ms });
    await 로딩이걷힐때까지(game, 한도ms);
    return new 튜토리얼화면(game);
  }

  static 잡기(game: GameDriver): 튜토리얼화면 {
    return new 튜토리얼화면(game);
  }

  async 열렸나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(진행자, { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 장면(): Promise<string> {
    return (await (this.game as 장면읽는드라이버).scenes()).active;
  }

  async 과제이름(): Promise<string> {
    return String(await this.game.get(진행자, 'TutorialDirector.m_Step').catch(() => '?'));
  }

  async 때(): Promise<string> {
    return String(await this.game.get(진행자, 'TutorialDirector.m_Phase').catch(() => '?'));
  }

  async 지금단계(): Promise<{ 과제: string; 때: string }> {
    return { 과제: await this.과제이름(), 때: await this.때() };
  }

  async 과제가바뀔때까지(앞과제: string, 한도ms = 15_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 지금 = await this.과제이름();
      if (지금 !== 앞과제 && 지금 !== '?') return 지금;
      if (Date.now() >= 끝) throw new Error(`튜토리얼 과제가 ${한도ms / 1000}초 안에 「${앞과제}」에서 바뀌지 않았습니다`);
      await 사이(250);
    }
  }

  async 카드떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(카드, { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 카드닫혔나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(카드, { gone: true, timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 카드제목(): Promise<string> {
    return 태그떼기(await this.game.text(카드제목).catch(() => ''));
  }

  async 카드본문(): Promise<string> {
    return 태그떼기(await this.game.text(카드본문).catch(() => ''));
  }

  async 카드키글(): Promise<string> {
    return 태그떼기(await this.game.text(카드키).catch(() => ''));
  }

  async 카드다음글(): Promise<string> {
    return 태그떼기(await this.game.text(카드다음).catch(() => ''));
  }

  async 카드제목이바뀔때까지(앞제목: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 지금 = await this.카드제목();
      if (지금 !== '' && 지금 !== 앞제목) return 지금;
      if (Date.now() >= 끝) throw new Error(`튜토리얼 카드 제목이 ${한도ms / 1000}초 안에 「${앞제목}」에서 바뀌지 않았습니다`);
      await 사이(250);
    }
  }

  async 카드넘기기(): Promise<void> {
    await this.game.key('Return');
  }

  async 카드넘기고바뀔때까지(한도ms = 10_000): Promise<string> {
    const 앞 = await this.카드제목();
    await this.카드넘기기();
    return this.카드제목이바뀔때까지(앞, 한도ms);
  }

  async 과제글읽기(): Promise<string> {
    return 태그떼기(await this.game.text(과제글).catch(() => ''));
  }

  async 과제글떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(과제글, { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 과제글이바뀔때까지(앞글: string, 한도ms = 10_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 지금 = await this.과제글읽기();
      if (지금 !== '' && 지금 !== 앞글) return 지금;
      if (Date.now() >= 끝) throw new Error(`튜토리얼 과제 글이 ${한도ms / 1000}초 안에 「${앞글}」에서 바뀌지 않았습니다`);
      await 사이(250);
    }
  }

  async 키안내글들(): Promise<{ 칸: number; 키: string; 글: string }[]> {
    const 목록: { 칸: number; 키: string; 글: string }[] = [];
    for (let 칸 = 0; 칸 < 키안내칸수; 칸++) {
      const 키 = 태그떼기(await this.game.text(`/TutorialHudCanvas/KeyGuide/Slot${칸}/Key/Text`).catch(() => ''));
      const 글 = 태그떼기(await this.game.text(`/TutorialHudCanvas/KeyGuide/Slot${칸}/Text`).catch(() => ''));
      if (키 !== '' || 글 !== '') 목록.push({ 칸, 키, 글 });
    }
    return 목록;
  }

  async 키안내글떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor('/TutorialHudCanvas/KeyGuide/Slot0/Text', { timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 고기(): Promise<number> {
    return 숫자(await this.game.text(고기글).catch(() => ''));
  }

  async 처치(): Promise<number> {
    return 숫자(await this.game.text(처치글).catch(() => ''));
  }

  async 웨이브글읽기(): Promise<string> {
    return 태그떼기(await this.game.text(웨이브글).catch(() => '?'));
  }

  async 남은악마글읽기(): Promise<string> {
    return 태그떼기(await this.game.text(남은악마글).catch(() => '?'));
  }

  async 세계수체력(): Promise<number> {
    return Number(await this.game.get(세계수, 'Lumikantle.LumikantleHP.Value').catch(() => NaN));
  }

  async 세계수체력이될때까지(값: number, 한도ms = 120_000): Promise<void> {
    await this.game.waitForValue(세계수, 'Lumikantle.LumikantleHP.Value', 값, { timeoutMs: 한도ms });
  }

  async 심긴식물들(): Promise<{ 주소: string; 종류: string; 레벨: number }[]> {
    const 모두 = await this.game.findAll("//*[contains(@name,'_Level')]").catch(() => [] as 찾은것[]);
    const 목록: { 주소: string; 종류: string; 레벨: number }[] = [];
    for (const o of 모두) {
      const m = o.path.match(/\/PooledObjectsRoot\/(\w+)_Level(\d)\/\1_Level\2\(Clone\)(\[\d+\])?$/);
      if (m) 목록.push({ 주소: o.path, 종류: m[1], 레벨: Number(m[2]) });
    }
    return 목록;
  }

  async 식물체력비율(주소: string): Promise<number> {
    const 지금 = Number(await this.game.get(주소, 'PlantStatus.CurHP.Value').catch(() => NaN));
    const 최대 = Number(await this.game.get(주소, 'PlantStatus.MaxHP').catch(() => NaN));
    return 지금 / 최대;
  }

  async 첫식물체력비율(): Promise<number> {
    const 첫 = (await this.심긴식물들())[0];
    return 첫 === undefined ? NaN : this.식물체력비율(첫.주소);
  }

  async 울타리상태(이름: 울타리이름): Promise<울타리값> {
    const 모두 = await this.game.findAll(`//*[@name=${울타리주소[이름]}]`, { inactive: true }).catch(() => [] as 찾은것[]);
    if (모두.length === 0) return '없음';
    return 모두.some((o) => o.active !== false) ? '켜짐' : '꺼짐';
  }

  async 울타리켜졌나(): Promise<boolean> {
    return (await this.울타리상태('북쪽')) === '켜짐' && (await this.울타리상태('서쪽')) === '켜짐';
  }

  async 설치불가안내들(): Promise<string[]> {
    const 모두 = await this.game.findAll(`//*[contains(@text,'${설치불가문구}')]`).catch(() => [] as 찾은것[]);
    return 모두.filter((o) => o.active !== false).map((o) => 태그떼기(o.text ?? ''));
  }

  async 설치불가안내뜨나(한도ms = 3_000): Promise<boolean> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      if ((await this.설치불가안내들()).length > 0) return true;
      if (Date.now() >= 끝) return false;
      await 사이(100);
    }
  }

  async 승리글읽기(): Promise<string> {
    return 태그떼기(await this.game.text(승리글).catch(() => ''));
  }

  async 패배글읽기(): Promise<string> {
    return 태그떼기(await this.game.text(패배글).catch(() => ''));
  }

  async 승리떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(승리글, { text: '승 리', timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 패배떴나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(패배글, { text: '패 배', timeoutMs: 한도ms }).then(() => true, () => false);
  }

  async 길수(): Promise<number> {
    return Number(await this.game.get(출현기, 'MonsterSpawner.LaneCount').catch(() => NaN));
  }

  async 고정길번호(): Promise<number> {
    return Number(await this.game.get(출현기, 'MonsterSpawner.FixedSpawnLane').catch(() => NaN));
  }

  async 출현지점들(): Promise<점[]> {
    const 모두 = await this.game.findAll(`${길뿌리}//*`).catch(() => [] as 찾은것[]);
    const 자리들: 점[] = [];
    for (const o of 모두.filter((p) => p.path.includes('/MonsterSpawner/'))) {
      const 값 = await this.game.get(o.path, 'Transform.position').catch(() => null);
      if (값 !== null) 자리들.push(좌표(값));
    }
    return 자리들;
  }

  async 길점들(): Promise<Record<string, 점[]>> {
    const 모두 = await this.game.findAll(`${길뿌리}//*`).catch(() => [] as 찾은것[]);
    const 길: Record<string, 점[]> = {};
    for (const o of 모두) {
      const m = (o.path.split('/').pop() ?? '').match(/^WayPoint(\d+)_/);
      if (m === null) continue;
      const 값 = await this.game.get(o.path, 'Transform.position').catch(() => null);
      if (값 !== null) (길[`길${m[1]}`] ??= []).push(좌표(값));
    }
    return 길;
  }

  async 악마자리들(): Promise<{ 주소: string; x: number; z: number }[]> {
    const 모두 = [...(await this.game.findAll("//*[contains(@name,'Monster')]").catch(() => [] as 찾은것[])), ...(await this.game.findAll("//*[contains(@name,'Boss')]").catch(() => [] as 찾은것[]))];
    const 목록: { 주소: string; x: number; z: number }[] = [];
    for (const o of 모두) {
      if (!/(Monster\w*|_Boss\w*|MiddleBoss\w*)\(Clone\)(\[\d+\])?$/.test(o.path) || /Effect/.test(o.path)) continue;
      const 값 = await this.game.get(o.path, 'Transform.position').catch(() => null);
      if (값 === null) continue;
      const [x, z] = 좌표(값);
      목록.push({ 주소: o.path, x, z });
    }
    return 목록;
  }

  async 보스찾기(): Promise<string | null> {
    const 모두 = await this.game.findAll(`//*[contains(@name,'${보스이름}')]`).catch(() => [] as 찾은것[]);
    return 모두.find((o) => new RegExp(`${보스이름}\\(Clone\\)(\\[\\d+\\])?$`).test(o.path))?.path ?? null;
  }

  async 보스나올때까지(한도ms = 120_000): Promise<string> {
    const 끝 = Date.now() + 한도ms;
    for (;;) {
      const 곳 = await this.보스찾기();
      if (곳 !== null) return 곳;
      if (Date.now() >= 끝) throw new Error(`튜토리얼 보스 ${보스이름} 이 ${한도ms / 1000}초 안에 나오지 않았습니다`);
      await 사이(300);
    }
  }

  async 보스기절읽기(보스주소: string): Promise<boolean | null> {
    const 값 = String(await this.game.get(보스주소, 'MonsterAI.IsStunned').catch(() => '?'));
    return 값 === 'true' ? true : 값 === 'false' ? false : null;
  }

  async 보스체력읽기(보스주소: string): Promise<number> {
    return Number(await this.game.get(보스주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
  }

  async 일시정지열기(한도ms = 10_000): Promise<void> {
    await this.game.key('Escape');
    await this.game.waitFor(일시정지창, { timeoutMs: 한도ms });
  }

  async 일시정지열렸나(한도ms = 10_000): Promise<boolean> {
    return this.game.waitFor(일시정지창, { timeoutMs: 한도ms }).then(() => true, () => false);
  }
}
