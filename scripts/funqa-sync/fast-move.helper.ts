// fun QA 싱크 측정용 CAT 빠른 손동작 ① 이동 — 달리기 · 스태미나 · 이어지는 이동 · 판 읽기 공통(손동작 상태는 손상태 하나에 모은다)
import { 로딩가림이걷힐때까지, 쉬기, 위치, 장면이름 } from '../../tests/cat/helpers/move.helper.js';
import { 미리보기 } from '../../tests/cat/helpers/plant.helper.js';
import { 식물셋고르기, 캐릭터고르기, 캐릭터선택화면까지 } from '../../tests/cat/helpers/select.helper.js';
import { 맵골라들어가기 } from '../../tests/cat/helpers/stage.helper.js';
import type { GameDriver } from '@platform/kit';

// 파일 사이에 같이 쓰는 손동작 상태 — 달리는 중 · 스태미나 · 움직이는 중 · 심기 미리보기 거리 · 마지막 넘김 시각
export const 식물최대체력 = 5;
// 먹이누름ms — C 를 누른 뒤 이만큼 지나도 동작이 없으면 안 된 것으로 본다. 패드(4인)는 키우기가 1초쯤 눌러야 끝나 짧으면 떼면서 취소된다(FQS-F4-03)
export const 손상태 = { 달림: false, 기력: 10, 기력때: Date.now(), 움직임중: false, 미리보기거리: 0, 넘김때: 0, 웨이브: 0, 웨이브전체: 0, 다잡은때: 0, 마지막적봄: false, 먹이누름ms: 400 };



export type 점 = [number, number];
export type 식물줄 = { 주소: string; 종류: string; 레벨: number; 자리: 점; 유지: number };

export const 세계수 = '/Lumikantle';
export const 출현기 = "//*[@name='MonsterSpawner']";
export const 웨이브글 = "//*[@name='WaveText']";
// 결과 화면은 Victory · Defeat 둘이다(EndingUI.OnSetEndingUIs) — 켜진 쪽 글을 읽는다(findAll 은 inactive 를 안 주면 켜진 것만 준다). Def 만 읽어 이긴 판을 못 읽었다(real-out22)
export const 결과글 = '/BossRoomHudCanvas/EndingUIRoot/EndingUI/*/Txt';
export const 식물찾기 = "/PooledObjectsRoot/*/*[contains(@name,'_Level')]";
export const 고기찾기 = '/PooledObjectsRoot/MeatDrop/*';
export const 방향 = { UpArrow: [0, 1], DownArrow: [0, -1], RightArrow: [1, 0], LeftArrow: [-1, 0] } as const;
export type 방향키 = keyof typeof 방향;

export const 수 = async (game: GameDriver, 주소: string, 칸: string): Promise<number> => Number(await game.get(주소, 칸).catch(() => NaN));
export const 거리 = (a: 점, b: 점): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

export async function 판인가(game: GameDriver): Promise<boolean> {
  return (await 장면이름(game)).startsWith('BossRoom') && Number.isFinite(await 수(game, 세계수, 'Lumikantle.LumikantleHP.Value'));
}

export async function 결과읽기(game: GameDriver): Promise<string> {
  for (const x of ((await game.findAll(결과글).catch(() => [])) as { path: string }[])) {
    const 글 = (await game.text(x.path).catch(() => '')).replace(/<[^>]+>/g, '').trim();
    if (글 !== '') return 글;
  }
  return '';
}

export async function 캐릭터선택으로(game: GameDriver): Promise<void> {
  const 장 = await 장면이름(game);
  if (장 === 'CharSelectLocal' || 장 === 'MainMenu') return;
  const 끝남 = String(await game.get(세계수, 'Lumikantle.IsGameOver').catch(() => 'false')).toLowerCase() === 'true';
  if (!끝남 && (await 결과읽기(game)) === '') {
    await game.key('Escape');
    await game.waitFor('ToCharSelectBtn', { timeoutMs: 5_000 });
    await game.click('ToCharSelectBtn');
  }
  for (let i = 0; i < 12 && (await 장면이름(game)) !== 'CharSelectLocal'; i++) {
    if ((await 결과읽기(game)) !== '' || 끝남) await game.key('Return');
    await 쉬기(1500);
  }
  if ((await 장면이름(game)) !== 'CharSelectLocal') throw new Error(`판에서 캐릭터 선택으로 못 돌아갔다 (장면 ${await 장면이름(game)})`);
}

export async function 판열기(game: GameDriver, 맵: string, 캐릭터번호: number, 식물: string[]): Promise<string> {
  await 캐릭터선택으로(game);
  await 캐릭터선택화면까지(game);
  await 캐릭터고르기(game, 캐릭터번호);
  await 식물셋고르기(game, 식물);
  const 들어감 = await 맵골라들어가기(game, 맵);
  if (!들어감.들어감) throw new Error(`${맵} 에 못 들어갔다 — ${JSON.stringify(들어감)}`);
  await 로딩가림이걷힐때까지(game);
  return String(들어감.장면);
}

export async function 웨이브수(game: GameDriver): Promise<number> {
  const 글 = (await game.text(웨이브글).catch(() => '')).replace(/<[^>]+>/g, '');
  const m = 글.match(/(\d+)\s*\/\s*(\d+)/);
  // 한 번 못 읽으면 마지막으로 읽은 값 — NaN 을 주면 따라가기가 웨이브가 바뀐 줄 알고 다시 계산한다
  if (m !== null) [손상태.웨이브, 손상태.웨이브전체] = [Number(m[1]), Number(m[2])];
  return 손상태.웨이브;
}

export async function 식물들(game: GameDriver): Promise<식물줄[]> {
  const 모두 = (await game.findAll(식물찾기).catch(() => [])) as { path: string }[];
  const 줄: 식물줄[] = [];
  for (const p of 모두) {
    const 이름 = p.path.split('/').pop() ?? '';
    const m = 이름.match(/^(\w+)_Level(\d)\(Clone\)/);
    if (m === null) continue;
    const 자리 = await 위치(game, p.path).catch(() => null);
    if (자리 === null) continue;
    const 체력 = await 수(game, p.path, 'PlantStatus.CurHP.Value');
    const 최대 = 식물최대체력;
    줄.push({ 주소: p.path, 종류: m[1], 레벨: Number(m[2]), 자리, 유지: 최대 > 0 ? Math.max(0, Math.min(1, 체력 / 최대)) : 1 });
  }
  return 줄;
}

export async function 자리들(game: GameDriver, 주소들: string[]): Promise<점[]> {
  const 줄: 점[] = [];
  for (const a of 주소들) {
    const p = await 위치(game, a).catch(() => null);
    if (p !== null && Number.isFinite(p[0])) 줄.push(p);
  }
  return 줄;
}

export async function 눌러가기(game: GameDriver, 목표: 점, 가까이: number, 한도ms: number): Promise<boolean> {
  const 끝 = Date.now() + 한도ms;
  let 눌린: string[] = [];
  const 바꾸기 = async (새: string[]): Promise<void> => {
    for (const k of 눌린) if (!새.includes(k)) await game.keyUp(k);
    for (const k of 새) if (!눌린.includes(k)) await game.keyDown(k);
    눌린 = 새;
  };
  let 앞 = await 위치(game);
  let 움직인때 = Date.now();
  try {
    while (Date.now() < 끝) {
      const 자 = await 위치(game);
      const dx = 목표[0] - 자[0];
      const dz = 목표[1] - 자[1];
      if (Math.hypot(dx, dz) <= 가까이) return true;
      if (거리(자, 앞) > 0.05) { 앞 = 자; 움직인때 = Date.now(); }
      if (Date.now() - 움직인때 > 1000) return false;
      const 문턱 = Math.max(0.12, Math.hypot(dx, dz) * 0.35);
      const 키: string[] = [];
      if (dx > 문턱) 키.push('RightArrow');
      if (dx < -문턱) 키.push('LeftArrow');
      if (dz > 문턱) 키.push('UpArrow');
      if (dz < -문턱) 키.push('DownArrow');
      await 바꾸기(키);
    }
    return false;
  } finally {
    await 바꾸기([]);
  }
}

export async function 한쪽으로밀기(game: GameDriver, 키: 방향키, 목표: 점, 한도ms = 2500, 남김 = 0.15): Promise<boolean> {
  const [ux, uz] = 방향[키];
  const 끝 = Date.now() + 한도ms;
  await game.keyDown(키);
  try {
    while (Date.now() < 끝) {
      const 자 = await 위치(game);
      if ((목표[0] - 자[0]) * ux + (목표[1] - 자[1]) * uz <= 남김) return true;
    }
    return false;
  } finally {
    await game.keyUp(키);
  }
}

export async function 카드닫기(game: GameDriver): Promise<void> {
  if ((await 미리보기(game)) === null) return;
  await game.key('F', { duration: 0.1 });
  await game.waitFor("//*[contains(@name,'_Preview(Clone)')]", { gone: true, timeoutMs: 3_000 }).catch(() => undefined);
}

export async function 카드열기(game: GameDriver, 종류: string): Promise<string | null> {
  let 미 = await 미리보기(game);
  if (미 === null) {
    await game.key('X');
    for (let i = 0; i < 15 && (미 = await 미리보기(game)) === null; i++) await 쉬기(100);
  }
  for (let 번 = 0; 미 !== null && !미.includes(`/${종류}_Level_1_Preview`) && 번 < 4; 번++) {
    const 앞 = 미;
    await game.key('E');
    for (let i = 0; i < 20 && (미 = await 미리보기(game)) === 앞; i++) await 쉬기(80);
  }
  return 미 !== null && 미.includes(`/${종류}_Level_1_Preview`) ? 미 : null;
}


// 이어지는 이동 — 경로 점마다 키를 떼지 않고 8방향으로 조향한다. 남은 거리가 길면 Space 로 달리고 스태미나는 게임 규칙(달리며 움직이면 초당 1 감소 · 그 밖 초당 1 회복 · 최대 10)으로 추정한다
export const 눌림 = new Set<string>();
export const 팔방 = (dx: number, dz: number): string[] => {
  const 칸 = ((Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) % 8) + 8) % 8;
  return [['RightArrow'], ['RightArrow', 'UpArrow'], ['UpArrow'], ['LeftArrow', 'UpArrow'], ['LeftArrow'], ['LeftArrow', 'DownArrow'], ['DownArrow'], ['RightArrow', 'DownArrow']][칸]!;
};
export const 기력갱신 = (): void => {
  const 지금 = Date.now();
  const 초 = (지금 - 손상태.기력때) / 1000;
  손상태.기력때 = 지금;
  손상태.기력 = 손상태.달림 && 손상태.움직임중 ? Math.max(0, 손상태.기력 - 초) : Math.min(10, 손상태.기력 + 초);
};
export async function 키맞추기(game: GameDriver, 새: string[]): Promise<void> {
  for (const k of [...눌림]) if (!새.includes(k)) { await game.keyUp(k); 눌림.delete(k); }
  for (const k of 새) if (!눌림.has(k)) { await game.keyDown(k); 눌림.add(k); }
}
export async function 멈춤(game: GameDriver): Promise<void> {
  기력갱신();
  await 키맞추기(game, []);
  if (손상태.달림) { await game.keyUp('Space'); 손상태.달림 = false; }
  손상태.움직임중 = false;
}
export const 이동기록: { 목표: 점; 초: number; 거리: number; 닿음: boolean; 막힘: number }[] = [];
export const 심기기록: { 방식: string; 걷기초?: number; 카드초?: number; 맞춘초: number; 심은초: number; 총초: number; 어긋남: number }[] = [];
export const 근접기록: { 초: number; 때?: number; 자리?: 점; 안: number; 맞은수: number; 가까운: number; 번: number; 바라본곳?: string; 앞방향?: string }[] = [];
// 막혀도됨 — 막혔을 때 목표에서 이 거리 안이면 도착으로 친다(식물 자리로 걸으면 식물 몸체에 1.2~1.4 앞에서 막힌다 · 12-11 먹이 5번 실패)
export async function 이동(game: GameDriver, 목표: 점, 가까이: number, 한도ms = 8000, 막혀도됨 = 0): Promise<boolean> {
  const 시작 = Date.now();
  const 끝 = 시작 + 한도ms;
  const 처음 = await 위치(game);
  let [재본때, 재본거리] = [Date.now(), 거리(처음, 목표)];
  let 막힘 = 0;
  while (Date.now() < 끝) {
    const p = await 위치(game);
    const dx = 목표[0] - p[0];
    const dz = 목표[1] - p[1];
    const d = Math.hypot(dx, dz);
    if (d <= 가까이) { 이동기록.push({ 목표, 초: (Date.now() - 시작) / 1000, 거리: 거리(처음, 목표), 닿음: true, 막힘 }); return true; }
    if (Date.now() - 재본때 > 800) {
      if (재본거리 - d < 0.3) {
        막힘 += 1;
        if (d <= 막혀도됨) { 이동기록.push({ 목표, 초: (Date.now() - 시작) / 1000, 거리: 거리(처음, 목표), 닿음: true, 막힘 }); return true; }
        if (막힘 >= 3) break;
        // 벽에 비비면 옆으로 비켜 선다 — 진행 방향의 수직으로 0.25초
        await 키맞추기(game, 팔방(-dz * (막힘 % 2 ? 1 : -1), dx * (막힘 % 2 ? 1 : -1)));
        await 쉬기(250);
      }
      [재본때, 재본거리] = [Date.now(), d];
    }
    await 키맞추기(game, 팔방(dx, dz));
    기력갱신();
    손상태.움직임중 = true;
    // 목표 3 안에서는 달리지 않는다 — 루미(달리기 9)는 1.2 에서 멈추면 미끄러져 1.5 넘게 지나쳤다(12-11 실제 플레이 첫 심기)
    if (!손상태.달림 && d > 4 && 손상태.기력 >= 3) { await game.keyDown('Space'); 손상태.달림 = true; }
    else if (손상태.달림 && (손상태.기력 <= 0.1 || d < 3)) { await game.keyUp('Space'); 손상태.달림 = false; }
  }
  이동기록.push({ 목표, 초: (Date.now() - 시작) / 1000, 거리: 거리(처음, 목표), 닿음: false, 막힘 });
  return false;
}
