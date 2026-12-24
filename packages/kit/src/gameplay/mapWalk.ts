// 맵 걷기. 갈 수 있는 칸을 모두 걷고 가장자리를 밀어 보며 이상한 자리(끼임 · 떨어짐 · 맵 밖 · 닿지 못하는 칸과 물건)를 찾는다 (도메인/탐색적테스트 §3.18 "맵 점검")
// 한 걸음은 게임마다의 조작 도우미가 손으로 넘긴다(followWalk 와 같은 방식). 칸 상태는 부르는 쪽이 들고 있어, 도중에 끊겨도 걸은 칸이 남고 다시 부르면 이어 걷는다
import { type 걸음, type 맵상태, type 방향, 가까운칸, 가운데, 네방향, 다음걸음, 맵칸, 밀곳들, 밀러가기, 실패한도 } from './mapWalkGrid.js';
import { type 선자리, 글자, 땅, 멀기, 밖거리, 지켜보기 } from './mapWalkWatch.js';
import type { 점 } from './simInput.js';

export type { 선자리 };

/** 게임마다의 손. 조작 도우미가 만들어 돌려준다 */
export interface 맵걷기손 {
  /** 캐릭터의 지금 자리 [가로, 높이, 세로]. 읽지 못하면 null 이거나 던진다. 걷는 동안에도 계속 부른다 */
  자리(): Promise<선자리 | null>;
  /** 지금 장면 이름. 바뀌면 플레이가 종료된 것으로 본다 */
  장면(): Promise<string>;
  /** 그 자리까지 곧게 걷는다. 0.45 안에 들면 참, 막히거나 오래 걸리면 거짓. 어느 쪽이든 누른 키를 모두 뗀다 */
  걷기(p: 점): Promise<boolean>;
  /** 그 방향으로 `ms` 동안 이동 키를 누르고 뗀다. 오른쪽 · 왼쪽은 가로가, 위 · 아래는 세로가 늘고 주는 쪽이다 */
  밀기(방향: 방향, ms: number): Promise<void>;
  /** 줍거나 들어가야 하는 것들의 자리와, 거기서 얼마나 가까우면 줍거나 들어가지는지. 모르면 두지 않는다 */
  물건들?(): Promise<{ 이름: string; 자리: 점; 거리: number }[]>;
}

/** 완료. 다 걸었다 · 이어서. 시간이 되어 멈췄다 · 다시 입장. 맵에 다시 들어가 불러야 한다 · 게임 멈춤. 열린 창을 닫고 불러야 한다 */
export interface 맵걷기끝 { 끝: '완료' | '이어서' | '다시 입장' | '게임 멈춤'; 왜: string; 알림: string[] }

const 끼임누름_ms = 1_500;
const 끼임거리 = 0.05;
const 가장자리누름_ms = 500;
const 보는간격_ms = 100;
/** 맵 밖에서 이 안에 갈 수 있는 칸이 있으면 한 번 돌아가 본다 */
const 돌아갈거리 = 20;
const 빗나감한도 = 5;
/** 같은 칸에 다시 가기 전에 이만큼 지나야 한다. 갈 곳이 거기뿐이면 기다린다. 몬스터가 잠깐 막은 길 너머를 모두 닿지 못한 칸으로 적지 않게 한다 */
const 다시가기_ms = 15_000;
/** 가장자리 한 곳에 이만큼까지 가 본다 */
const 가장자리시도 = 3;

class 그만둠 extends Error {
  constructor(readonly 끝: '다시 입장' | '게임 멈춤', 왜: string) {
    super(왜);
  }
}
const 다시입장 = (왜: string): 그만둠 => new 그만둠('다시 입장', 왜);
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/**
 * 갈 수 있는 칸을 모두 걷고 가장자리를 밀어 본다. 상태를 그 자리에서 바꾼다. `그만` 이 참이면 다음 구간 앞에서 멈춘다. `멈췄나` 는 게임 시간이 멈춰 있나다(일시정지 창).
 * 떨어지거나 끼이거나 플레이가 종료되면 그 자리를 적고 돌려준다. 맵에 다시 들어가 같은 상태로 부르면 이어 걷는다. 손이 던진 것은 캐릭터가 그대로 있으면 도우미의 잘못이라 그대로 던진다
 */
export async function 맵걷기(손: 맵걷기손, s: 맵상태, 그만: () => boolean, 멈췄나: () => Promise<boolean> = async () => false): Promise<맵걷기끝> {
  const 본 = 지켜보기(s);
  const 알림: string[] = [];
  let 빗나감 = 0;
  let 첫장면 = '';
  const 실패때 = new Map<number, number>();

  const 읽기 = async (): Promise<선자리> => {
    for (let n = 0; n < 3; n += 1) {
      const p = await 손.자리().catch(() => null);
      if (p !== null && p.length === 3 && p.every(Number.isFinite)) return p;
      await 쉬기(300);
    }
    throw 다시입장('캐릭터의 자리를 읽지 못했다. 플레이가 종료되었거나 게임이 꺼졌다');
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
    // 도우미가 읽지 못한 것을 다른 글자로 줄 수 있다. 한 번 다르다고 믿지 않는다
    for (let n = 0; n < 3; n += 1) {
      if (n > 0) await 쉬기(300);
      지금 = await 손.장면();
      if (지금 === 첫장면) return;
    }
    throw 다시입장(`장면이 ${첫장면} 에서 ${지금} 로 변경되었다. 플레이가 종료되었다`);
  };
  const 멈춤보기 = async (): Promise<void> => {
    if (await 멈췄나()) throw new 그만둠('게임 멈춤', '게임 시간이 멈춰 있다');
  };
  /** 지금 서 있는 칸. 벽에 붙어 옆 칸으로 조금 넘어가 있으면 가까운 칸이다 */
  const 지금칸 = async (): Promise<number> => {
    for (let 다시 = false; ; 다시 = true) {
      const p = await 읽기();
      본.보기(p);
      const 가까운 = 가까운칸(s, 땅(p), 밖거리);
      if (가까운 !== null) return 가까운.칸;
      const 먼 = 다시 ? null : 가까운칸(s, 땅(p), 돌아갈거리);
      if (먼 === null) throw 다시입장(`캐릭터가 (${글자(p[0])}, ${글자(p[2])}) 에 있다. 이 맵의 갈 수 있는 칸이 아니다. 다른 맵에 들어갔으면 맵 키를 확인한다`);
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
    throw 다시입장(`(${글자(처음[0])}, ${글자(처음[2])}) 에 끼어서 움직이지 못한다`);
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
      실패때.set(k, Date.now());
      s.실패[k] = (s.실패[k] ?? 0) + 1;
      if (s.실패[k] >= 실패한도) 못닿음적기(k, `${String(실패한도)}번 걸어도 닿지 못했다`);
    }
  };
  /** 방금 실패한 칸이면 시간이 지나기를 기다린다. 다른 갈 곳이 있으면 `다음걸음` 이 거기부터 준다 */
  const 다시갈때까지 = async (w: 걸음): Promise<void> => {
    const 때 = Math.max(0, ...(w.묶음 ?? w.칸들).map((k) => 실패때.get(k) ?? 0)) + 다시가기_ms;
    while (Date.now() < 때 && !그만()) await 쉬기(Math.min(1_000, 때 - Date.now()));
  };
  const 떨어졌으면 = (): void => {
    if (본.떨어졌나()) throw 다시입장('떨어졌다. 떨어진 자리를 적었다');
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
      await 다시갈때까지(w);
      if (그만()) return false;
      const 닿음 = await 가기(w);
      const 끝칸 = w.칸들.at(-1)!;
      // 손이 못 닿았다고 해도 끝 칸을 밟았으면 됐다
      if (!본.떨어졌나() && ((닿음 && 그만()) || s.칸[끝칸] !== 맵칸.남음)) {
        빗나감 = 0;
        continue;
      }
      if (닿음 && !본.떨어졌나() && (빗나감 += 1) >= 빗나감한도) throw new Error(`걷기가 닿았다고 했는데 캐릭터가 그 칸에 없는 일이 ${String(빗나감한도)}번 이어졌다. 걷기는 0.45 안에 들어야 참을 돌려준다`);
      if (!닿음) 빗나감 = 0;
      // 플레이가 종료되었거나 창이 열려 못 간 것을 그 칸의 잘못으로 적지 않는다
      if (!닿음 && !본.떨어졌나()) await 장면보기(), await 멈춤보기();
      실패적기(w, 땅(await 읽기()));
      떨어졌으면();
      if (!닿음) await 끼임보기();
      떨어졌으면();
    }
    return true;
  };
  const 가장자리밀기 = async (): Promise<boolean> => {
    const 막힌수 = (x: number): number => s.막힌가장자리[x] ?? 0;
    const 안민곳 = (): number[] => 밀곳들(s).filter((x) => !s.민곳.includes(x));
    // 가다가 막힌 곳은 나머지를 다 밀어 본 뒤에 다시 간다
    for (let 번 = 0; 번 < 가장자리시도; 번 += 1) {
      const 남은 = new Set(안민곳().filter((x) => 막힌수(x) <= 번));
      while (남은.size > 0) {
        if (그만()) return false;
        await 장면보기();
        const w = 밀러가기(s, await 지금칸(), 남은);
        if (w === null) break;
        const 닿음 = await 가기(w);
        const 여기 = 네방향.map(([방향], d) => ({ 방향, x: w.칸들.at(-1)! * 4 + d })).filter(({ x }) => 남은.delete(x));
        // 가다가 떨어진 것도 센다. 세지 않으면 구멍 옆을 지나야 하는 가장자리 하나 때문에 끝없이 다시 입장한다
        if (본.떨어졌나()) for (const { x } of 여기) s.막힌가장자리[x] = 막힌수(x) + 1;
        떨어졌으면();
        if (닿음 && 그만()) return false;
        await 장면보기();
        await 멈춤보기();
        if (!닿음) {
          for (const { x } of 여기) s.막힌가장자리[x] = 막힌수(x) + 1;
          await 끼임보기();
          떨어졌으면();
          continue;
        }
        for (const { 방향, x } of 여기) {
          await 하며보기(손.밀기(방향, 가장자리누름_ms));
          s.민곳.push(x);
          떨어졌으면();
        }
      }
    }
    const 못민 = 안민곳().length;
    if (못민 > 0) 알림.push(`가장자리 ${String(못민)}곳은 가는 길이 막혀 바깥으로 눌러 보지 못했다`);
    return true;
  };

  try {
    await 지금칸();
    // 두 번 이어 같게 읽힌 것을 이 맵의 장면으로 본다
    for (let 앞 = await 손.장면(); 첫장면 === ''; ) {
      const 지금 = await 손.장면();
      if (지금 === 앞) 첫장면 = 지금;
      else [앞] = [지금, await 쉬기(300)];
    }
    await 물건보기();
    const 다했나 = (await 걷기모두()) && (await 가장자리밀기());
    await 물건보기();
    return 다했나 ? { 끝: '완료', 왜: '갈 수 있는 칸을 모두 걷고 가장자리를 밀어 봤다', 알림 } : { 끝: '이어서', 왜: '한 번에 부르는 시간이 다 되었다', 알림 };
  } catch (e) {
    if (e instanceof 그만둠) return { 끝: e.끝, 왜: e.message, 알림 };
    throw e;
  }
}
