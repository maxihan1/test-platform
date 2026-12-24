// 맵 걷기. 갈 수 있는 칸을 모두 걷고 가장자리를 밀어 보며 이상한 자리(끼임 · 떨어짐 · 맵 밖 · 닿지 못하는 칸과 물건)를 찾는다 (도메인/탐색적테스트 §3.18 "맵 점검")
// 한 걸음은 게임마다의 조작 도우미가 손으로 넘긴다(followWalk 와 같은 방식). 칸 상태는 부르는 쪽이 들고 있어, 도중에 끊겨도 걸은 칸이 남고 다시 부르면 이어 걷는다
import { type 걸음, type 맵상태, type 방향, type 이상종류, 가까운칸, 가운데, 갈수있나, 네방향, 다음걸음, 맵칸, 밀곳들, 밀러가기, 실패한도, 칸찾기 } from './mapWalkGrid.js';
import type { 점 } from './simInput.js';

/** 자리 하나. [가로, 높이, 세로] */
export type 선자리 = readonly [number, number, number];

/** 게임마다의 손. 조작 도우미가 만들어 돌려준다 */
export interface 맵걷기손 {
  /** 캐릭터의 지금 자리 [가로, 높이, 세로]. 읽지 못하면 null 이거나 던진다. 걷는 동안에도 계속 부른다 */
  자리(): Promise<선자리 | null>;
  /** 지금 장면 이름. 바뀌면 플레이가 종료된 것으로 본다 */
  장면(): Promise<string>;
  /** 그 자리까지 곧게 걷는다. 0.3 안에 들면 참, 막히거나 오래 걸리면 거짓. 어느 쪽이든 누른 키를 모두 뗀다 */
  걷기(p: 점): Promise<boolean>;
  /** 그 방향으로 `ms` 동안 이동 키를 누르고 뗀다. 오른쪽 · 왼쪽은 가로가, 위 · 아래는 세로가 늘고 주는 쪽이다 */
  밀기(방향: 방향, ms: number): Promise<void>;
  /** 줍거나 들어가야 하는 것들의 자리와, 거기서 얼마나 가까우면 줍거나 들어가지는지. 모르면 두지 않는다 */
  물건들?(): Promise<{ 이름: string; 자리: 점; 거리: number }[]>;
}

/** 완료. 다 걸었다 · 이어서. 시간이 되어 멈췄다 · 다시 입장. 맵에 다시 들어가 불러야 한다 */
export interface 맵걷기끝 { 끝: '완료' | '이어서' | '다시 입장'; 왜: string; 알림: string[] }

const 끼임누름_ms = 1_500;
const 끼임거리 = 0.05;
const 떨어짐높이 = 2;
const 밖거리 = 1;
const 가장자리누름_ms = 500;
const 보는간격_ms = 100;
/** 두 번 읽은 자리가 이보다 멀면 걸은 것이 아니라 옮겨진 것이다. 사이를 걸은 칸으로 채우지 않는다 */
const 이음한도 = 5;
/** 맵 밖에서 이 안에 갈 수 있는 칸이 있으면 한 번 돌아가 본다 */
const 돌아갈거리 = 20;
const 빗나감한도 = 5;

class 다시입장 extends Error {}
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const 땅 = (p: 선자리): 점 => [p[0], p[2]];
const 멀기 = (a: 점, b: 점): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const 글자 = (n: number): string => String(Math.round(n * 100) / 100);

/** 읽은 자리마다 걸은 칸을 적고, 떨어졌거나 맵 밖으로 나갔는지 본다 */
function 지켜보기(s: 맵상태) {
  let 지나온: 선자리[] = [];
  let 안쪽: 점 | null = null;
  let 밖 = false;
  let 떨어짐 = false;

  const 피하기 = (칸: number): void => void (칸 >= 0 && !s.위험.includes(칸) && s.위험.push(칸));
  const 적기 = (종류: 이상종류, 자리: 점, 글: string, 칸 = 칸찾기(s, 자리)): void => {
    if (종류 !== '닿지 못하는 물건' && 종류 !== '닿지 못하는 칸') 피하기(칸);
    if (s.이상들.some((x) => x.종류 === 종류 && x.칸 === 칸 && (칸 >= 0 || 멀기(x.자리, 자리) < 1))) return;
    s.이상들.push({ 종류, 자리: [Number(글자(자리[0])), Number(글자(자리[1]))], 칸, 글 });
  };
  const 표시 = (p: 점): void => {
    const k = 칸찾기(s, p);
    if (k < 0 || (s.칸[k] !== 맵칸.남음 && s.칸[k] !== 맵칸.못닿음)) return;
    s.칸[k] = 맵칸.걸음;
    delete s.실패[k];
    s.이상들 = s.이상들.filter((x) => x.종류 !== '닿지 못하는 칸' || x.칸 !== k);
  };
  return {
    적기, 피하기,
    떨어졌나: () => 떨어짐,
    보기: (p: 선자리): void => {
      const 앞 = 지나온.at(-1);
      const 지금 = 땅(p);
      if (앞 !== undefined && 멀기(땅(앞), 지금) > 이음한도) 지나온 = [];
      else if (앞 !== undefined) {
        // 읽는 사이에 지나간 칸을 두 자리를 이은 선으로 채운다
        const n = Math.ceil(멀기(땅(앞), 지금) * 4);
        for (let i = 1; i < n; i += 1) 표시([앞[0] + ((p[0] - 앞[0]) * i) / n, 앞[2] + ((p[2] - 앞[2]) * i) / n]);
      }
      표시(지금);
      지나온 = [...지나온.filter((x) => 멀기(땅(x), 지금) <= 1).slice(-50), p];
      // 높이가 같으면 나중 것이다. 떨어지기 직전의 자리를 적는다
      const 높은 = 지나온.reduce((a, b) => (b[1] >= a[1] ? b : a));
      if (!떨어짐 && 높은[1] - p[1] > 떨어짐높이) {
        적기('떨어짐', 땅(높은), `높이가 ${글자(높은[1])} 에서 ${글자(p[1])} 로 내려갔다`);
        피하기(칸찾기(s, 지금));
        떨어짐 = true;
      }
      if (갈수있나(s.칸[칸찾기(s, 지금)])) [안쪽, 밖] = [지금, false];
      else if (!밖 && 안쪽 !== null && 가까운칸(s, 지금, 밖거리) === null) {
        밖 = true;
        적기('맵 밖 이동', 안쪽, `여기서 나가 (${글자(지금[0])}, ${글자(지금[1])}) 까지 갔다`);
      }
    },
  };
}

/**
 * 갈 수 있는 칸을 모두 걷고 가장자리를 밀어 본다. 상태를 그 자리에서 바꾼다. `그만` 이 참이면 다음 구간 앞에서 멈춘다.
 * 떨어지거나 끼이거나 플레이가 종료되면 그 자리를 적고 돌려준다. 맵에 다시 들어가 같은 상태로 부르면 이어 걷는다. 손이 던진 것은 캐릭터가 그대로 있으면 도우미의 잘못이라 그대로 던진다
 */
export async function 맵걷기(손: 맵걷기손, s: 맵상태, 그만: () => boolean): Promise<맵걷기끝> {
  const 본 = 지켜보기(s);
  const 알림: string[] = [];
  let 빗나감 = 0;

  const 읽기 = async (): Promise<선자리> => {
    for (let n = 0; n < 3; n += 1) {
      const p = await 손.자리().catch(() => null);
      if (p !== null && p.length === 3 && p.every(Number.isFinite)) return p;
      await 쉬기(300);
    }
    throw new 다시입장('캐릭터의 자리를 읽지 못했다. 플레이가 종료되었거나 게임이 꺼졌다');
  };
  /** 손이 일하는 동안 자리를 계속 읽는다 */
  const 하며보기 = async <T>(일: Promise<T>, 볼때: (p: 선자리) => void = () => undefined): Promise<T> => {
    let 하는중 = true;
    const 결과 = 일.then((값) => ({ 값 }), (오류: unknown) => ({ 오류 })).finally(() => (하는중 = false));
    while (하는중) {
      const p = await 손.자리().catch(() => null);
      if (p !== null && p.length === 3 && p.every(Number.isFinite)) 본.보기(p), 볼때(p);
      await Promise.race([결과, 쉬기(보는간격_ms)]);
    }
    const r = await 결과;
    const p = await 읽기();
    본.보기(p);
    볼때(p);
    if ('오류' in r) throw r.오류;
    return r.값;
  };
  const 장면보기 = async (): Promise<void> => {
    let 지금 = '';
    for (let n = 0; n < 3; n += 1) {
      if (n > 0) await 쉬기(300);
      지금 = await 손.장면();
      if (s.장면 === undefined || 지금 === s.장면) return;
    }
    throw new 다시입장(`장면이 ${s.장면!} 에서 ${지금} 로 변경되었다. 플레이가 종료되었다`);
  };
  /** 지금 서 있는 칸. 벽에 붙어 옆 칸으로 조금 넘어가 있으면 가까운 칸이다 */
  const 지금칸 = async (): Promise<number> => {
    for (let 다시 = false; ; 다시 = true) {
      const p = await 읽기();
      본.보기(p);
      const 가까운 = 가까운칸(s, 땅(p), 밖거리);
      if (가까운 !== null) return 가까운.칸;
      const 먼 = 다시 ? null : 가까운칸(s, 땅(p), 돌아갈거리);
      if (먼 === null) throw new 다시입장(`캐릭터가 (${글자(p[0])}, ${글자(p[2])}) 에 있다. 이 맵의 갈 수 있는 칸이 아니다. 다른 맵에 들어갔으면 맵 키를 확인한다`);
      await 하며보기(손.걷기(가운데(s, 먼.칸)));
    }
  };
  /** 다음 칸으로 가지 못했을 때만 잰다. 칸마다 재면 가장 작은 맵도 158분이 걸린다 */
  const 끼임보기 = async (): Promise<void> => {
    const 처음 = await 읽기();
    let 움직임 = 0;
    for (const [방향] of 네방향) {
      await 하며보기(손.밀기(방향, 끼임누름_ms), (p) => (움직임 = Math.max(움직임, Math.hypot(p[0] - 처음[0], p[1] - 처음[1], p[2] - 처음[2]))));
      if (움직임 > 끼임거리) return;
    }
    본.적기('끼임', 땅(처음), '네 방향 키를 1.5초씩 눌러도 움직이지 않는다');
    throw new 다시입장(`(${글자(처음[0])}, ${글자(처음[2])}) 에 끼어서 움직이지 못한다`);
  };
  /** 구간 하나. 끝 칸에 닿았으면 참이다 */
  const 가기 = async (w: 걸음): Promise<boolean> => {
    for (const p of w.점들) {
      if (!(await 하며보기(손.걷기(p)))) return false;
      if (본.떨어졌나()) return false;
      if (그만()) return true;
    }
    return true;
  };
  const 못닿음적기 = (k: number, 글: string): void => {
    s.칸[k] = 맵칸.못닿음;
    본.적기('닿지 못하는 칸', 가운데(s, k), 글, k);
  };
  const 실패적기 = (w: 걸음, 여기: 점): void => {
    const 남은 = (k: number): boolean => s.칸[k] === 맵칸.남음;
    const 막힌 = w.묶음 ?? w.칸들.filter(남은).slice(0, 1);
    // 이미 걸은 칸을 지나다 막혔으면 다음에는 그 앞 칸을 피해 간다
    const 거리들 = w.칸들.map((k) => 멀기(가운데(s, k), 여기));
    const 앞칸 = w.칸들[거리들.indexOf(Math.min(...거리들)) + 1];
    if (앞칸 !== undefined && !남은(앞칸)) 본.피하기(앞칸);
    for (const k of 막힌.filter(남은)) {
      s.실패[k] = (s.실패[k] ?? 0) + 1;
      if (s.실패[k] >= 실패한도) 못닿음적기(k, `${String(실패한도)}번 걸어도 닿지 못했다`);
    }
  };
  const 떨어졌으면 = (): void => {
    if (본.떨어졌나()) throw new 다시입장('떨어졌다. 떨어진 자리를 적었다');
  };
  const 물건보기 = async (): Promise<void> => {
    try {
      for (const x of (await 손.물건들?.()) ?? []) if (가까운칸(s, x.자리, x.거리) === null) 본.적기('닿지 못하는 물건', x.자리, `${x.이름}. ${글자(x.거리)} 안에 갈 수 있는 칸이 없다`);
    } catch (e) {
      알림.push(`물건의 자리를 읽지 못했다: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  const 걷기모두 = async (): Promise<boolean> => {
    while (s.칸.includes(맵칸.남음)) {
      if (그만()) return false;
      await 장면보기();
      const w = 다음걸음(s, await 지금칸());
      if (w === null) {
        s.칸.forEach((v, k) => v === 맵칸.남음 && 못닿음적기(k, '걸어온 칸에서 이어진 길이 없다'));
        break;
      }
      const 닿음 = await 가기(w);
      const 끝칸 = w.칸들.at(-1)!;
      // 손이 못 닿았다고 해도 끝 칸을 밟았으면 됐다
      if (!본.떨어졌나() && ((닿음 && 그만()) || s.칸[끝칸] !== 맵칸.남음)) {
        빗나감 = 0;
        continue;
      }
      if (닿음 && !본.떨어졌나() && (빗나감 += 1) >= 빗나감한도) throw new Error(`걷기가 닿았다고 했는데 캐릭터가 그 칸에 없는 일이 ${String(빗나감한도)}번 이어졌다. 걷기는 0.3 안에 들어야 참을 돌려준다`);
      if (!닿음) 빗나감 = 0;
      실패적기(w, 땅(await 읽기()));
      떨어졌으면();
      if (!닿음) await 끼임보기();
      떨어졌으면();
    }
    return true;
  };
  const 가장자리밀기 = async (): Promise<boolean> => {
    const 남은 = new Set(밀곳들(s).filter((x) => !s.민곳.includes(x)));
    while (남은.size > 0) {
      if (그만()) return false;
      await 장면보기();
      const w = 밀러가기(s, await 지금칸(), 남은);
      if (w === null) break;
      const 닿음 = await 가기(w);
      떨어졌으면();
      if (닿음 && 그만()) return false;
      for (const [d, [방향]] of 네방향.entries()) {
        const x = w.칸들.at(-1)! * 4 + d;
        if (!남은.delete(x)) continue;
        // 가다가 막힌 곳은 넘어간다. 걸은 칸이라 이상한 자리로 적지 않는다
        if (닿음) await 하며보기(손.밀기(방향, 가장자리누름_ms));
        s.민곳.push(x);
        떨어졌으면();
      }
    }
    return true;
  };

  try {
    await 지금칸();
    s.장면 ??= await 손.장면();
    await 물건보기();
    const 다했나 = (await 걷기모두()) && (await 가장자리밀기());
    await 물건보기();
    return 다했나 ? { 끝: '완료', 왜: '갈 수 있는 칸을 모두 걷고 가장자리를 밀어 봤다', 알림 } : { 끝: '이어서', 왜: '한 번에 부르는 시간이 다 되었다', 알림 };
  } catch (e) {
    if (e instanceof 다시입장) return { 끝: '다시 입장', 왜: e.message, 알림 };
    throw e;
  }
}
