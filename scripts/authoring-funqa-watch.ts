// fun QA 규칙 확인 측정의 값 변경 기록 — 판 함수가 알려 준 거점 HP · 남은 적 경로에 CLI watch 를 걸고, 변경된 값을 서버 시계 줄로 옮긴다 (도메인/게임-플레이 "게임 규칙 배우기" 2 · 결정 51)

/** [주소, 칸 경로] — control-cli get · watch 에 그대로 넘기는 두 글 */
export type 경로 = readonly [string, string];
/** 판 함수가 손동작과 같이 돌려주는 지켜볼 곳 — 지킬것은 거점 HP, 남은적은 판에 남은 적 수 */
export interface 지켜볼것 { 지킬것: 경로; 남은적?: 경로 }
/** 기록묶음 상태들과 같은 줄 — [서버 epoch ms, 거점 HP | null, 남은 적 | null]. watch 줄은 변경된 칸 하나만 값이 있다 */
export type 상태줄 = [number, number | null, number | null];

const 경로인가 = (v: unknown): v is 경로 => Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'string' && x.trim() !== '' && x.length <= 300);

/** 판 함수가 돌려준 손동작의 지켜볼것 — 없거나 형태가 틀리면 null 이고, 그때는 지금처럼 상태를 읽을 때만 남긴다 */
export function 지켜볼것읽기(손: unknown): 지켜볼것 | null {
  const v = typeof 손 === 'object' && 손 !== null ? (손 as { 지켜볼것?: unknown }).지켜볼것 : undefined;
  if (typeof v !== 'object' || v === null) return null;
  const { 지킬것, 남은적 } = v as Record<string, unknown>;
  if (!경로인가(지킬것) || !(남은적 === undefined || 경로인가(남은적))) return null;
  return { 지킬것, ...(남은적 === undefined ? {} : { 남은적 }) };
}

interface 변경 { seq: number; occurredAt: string; target?: string; prop: string; value: unknown }
interface 지켜볼게임 { watch(주소: string, 칸: string): Promise<unknown>; changes(since?: number): Promise<{ changes: 변경[] }> }
type 칸 = keyof 지켜볼것;
const 까닭 = (e: unknown): string => (e instanceof Error ? e.message : String(e));
/** changes 를 다시 부르는 최소 간격 — 상태 읽기마다 부르면 PC 왕복이 두 배가 된다. SDK 는 변경을 500건까지 들고 있다 */
export const 모으기간격ms = 1000;

/** 모으기 — 상태를 읽을 때마다 부른다(간격 안이면 건너뛴다). 끝 — 플레이가 끝나면 남은 변경을 모으고 모으기가 틀린 이유를 알린다. 줄들 — 서버 시계로 옮긴 변경 줄 */
export interface 변경기록들 { 모으기(마지막?: boolean): Promise<void>; 끝(알림: (글: string) => void): Promise<void>; 줄들(): 상태줄[] }

/** 판 함수가 돌려준 손동작의 지켜볼것에 watch 를 건다. 지켜볼것이 없거나 걸지 못하면 null 이다(걸지 못한 이유는 알린다) */
export async function 지켜보기(game: unknown, 손: unknown, 알림: (글: string) => void): Promise<변경기록들 | null> {
  const 볼 = 지켜볼것읽기(손);
  if (볼 === null) return null;
  const r = await 변경기록(game, 볼);
  if (typeof r === 'string') 알림(`watch 없이 상태를 읽을 때만 남긴다: ${r}`);
  return typeof r === 'string' ? null : r;
}

/**
 * watch 를 걸고 changes 를 모아 둔다. 변경 시각은 PC 시계(occurredAt)라, 모은 때(서버 시계)와의 차이 가운데 가장 작은 값을 시차로 쓴다.
 * 걸지 못하면 그 이유 글. ponytail: 시차는 모으기 간격만큼 늦게 어림될 수 있다(변경이 잦을수록 줄어든다). PC 시각을 주는 SDK 명령이 생기면 그것으로 한다
 */
export async function 변경기록(game: unknown, 볼: 지켜볼것, 지금: () => number = Date.now): Promise<변경기록들 | string> {
  const g = game as Partial<지켜볼게임> | null;
  if (typeof g?.watch !== 'function' || typeof g.changes !== 'function') return '이 게임 연결에는 watch · changes 가 없다';
  const 곳들 = Object.entries(볼) as [칸, 경로][];
  const 처음: 상태줄[] = [];
  try {
    for (const [k, [주소, 칸경로]] of 곳들) {
      const v = Number(await g.watch(주소, 칸경로));
      if (Number.isFinite(v)) 처음.push(k === '지킬것' ? [지금(), v, null] : [지금(), null, v]);
    }
  } catch (e) {
    return `watch 를 걸지 못했다: ${까닭(e)}`;
  }
  const 모은: { pc: number; 모은때: number; 칸: 칸; 값: number }[] = [];
  let 앞seq = 0;
  let 앞때 = -Infinity;
  let 문제: string | null = null;
  const 어느칸 = (c: 변경): 칸 | undefined => 곳들.find(([, [주소, 칸경로]]) => c.prop === 칸경로 && (c.target === undefined || c.target === 주소))?.[0];
  const 기록들: 변경기록들 = {
    async 모으기(마지막 = false) {
      const t = 지금();
      if (!마지막 && t - 앞때 < 모으기간격ms) return;
      앞때 = t;
      // 모으기가 틀려도 플레이는 이어 간다 — 그 사이 변경은 상태를 읽은 줄이 메운다. 이유는 문제() 로 알림에 남긴다
      const r = await g.changes!(앞seq).catch((e: unknown) => ((문제 ??= `changes 를 읽지 못했다: ${까닭(e)}`), null));
      if (r === null || !Array.isArray(r.changes)) return;
      const 모은때 = 지금();
      for (const c of r.changes) {
        앞seq = Math.max(앞seq, c.seq);
        const k = 어느칸(c);
        const [값, pc] = [Number(c.value), Date.parse(c.occurredAt)];
        if (k !== undefined && Number.isFinite(값) && Number.isFinite(pc)) 모은.push({ pc, 모은때, 칸: k, 값 });
      }
    },
    줄들() {
      if (모은.length === 0) return [...처음];
      const 시차 = Math.min(...모은.map((x) => x.모은때 - x.pc));
      return [...처음, ...모은.map((x): 상태줄 => (x.칸 === '지킬것' ? [x.pc + 시차, x.값, null] : [x.pc + 시차, null, x.값]))];
    },
    async 끝(알림) {
      await 기록들.모으기(true);
      if (문제 !== null) 알림(문제);
    },
  };
  return 기록들;
}
