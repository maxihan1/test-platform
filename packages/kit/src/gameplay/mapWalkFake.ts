// 맵 걷기 테스트가 같이 쓰는 가짜 게임. 글자로 그린 맵 위에서 키를 누른 만큼 캐릭터가 움직인다. 시계는 vitest 의 가짜 시계다 (테스트 전용)
import type { 맵걷기손, 선자리 } from './mapWalk.js';
import { type 맵상태, type 방향, 네방향, 맵상태만들기 } from './mapWalkGrid.js';
import type { 점 } from './simInput.js';

/**
 * 맵 글자. 위 줄이 세로가 큰 쪽이다.
 * `.` 바닥 · `#` 벽 · `o` 훑기는 갈 수 있다고 한 구멍 · `x` 훑기는 갈 수 있다고 한 벽 · `s` 들어가면 움직이지 못하는 곳 · `~` 훑기는 벽이라고 했는데 지나가지는 곳
 */
export function 가짜맵(줄들: readonly string[], o: { 시작?: 점; 속도?: number; 왕복_ms?: number; 원점?: readonly [number, number]; 바닥깊이?: number } = {}) {
  const { 속도 = 6, 왕복_ms = 36, 원점 = [0, 0], 바닥깊이 = 20 } = o;
  const 뒤집은 = [...줄들].reverse();
  const 칸들 = 뒤집은.flatMap((줄, j) => [...줄].map((글자, i) => ({ 글자, 칸: [i + 원점[0], j + 원점[1]] as [number, number] })));
  const 글자 = (x: number, z: number): string => 뒤집은[Math.floor(z) - 원점[1]]?.[Math.floor(x) - 원점[0]] ?? '#';
  const 첫 = 칸들.find((c) => c.글자 === '.')!.칸;
  const 시작 = o.시작 ?? [첫[0] + 0.5, 첫[1] + 0.5];
  const 것 = { 자리: [시작[0], 0, 시작[1]] as [number, number, number], 장면: '맵', 있다: true, 멈춤: false, 막은칸: null as string | null, 걸은거리: 0, 밟은: new Map<string, number>(), 걷기수: 0, 물건들: [] as { 이름: string; 자리: 점; 거리: number }[] };
  const 눌린 = new Set<방향>();
  let 앞때 = Date.now();
  let 앞칸 = '';
  let 낙하 = 0;
  const 흐르기 = (): void => {
    for (; 앞때 + 10 <= Date.now(); 앞때 += 10) {
      const [x, y, z] = 것.자리;
      const 여기 = 글자(x, z);
      // 떨어지는 동안에도 누른 키대로 옆으로 간다. 바닥 아래로 내려가면 벽에 걸리지 않는다
      if (여기 === 'o' || y < 0) {
        낙하 += 9.8 * 0.01;
        것.자리[1] = Math.max(-바닥깊이, y - 낙하 * 0.01);
      }
      if (여기 === 's' || 것.멈춤) continue;
      const [dx, dz] = 네방향.reduce(([a, b], [이름, i, j]) => (눌린.has(이름) ? [a + i, b + j] : [a, b]), [0, 0]);
      const 길이 = Math.hypot(dx, dz);
      if (길이 === 0) continue;
      const 갈까 = (a: number, b: number): boolean => 것.자리[1] < -0.5 || (!'#x'.includes(글자(a, b)) && 것.막은칸 !== `${String(Math.floor(a))},${String(Math.floor(b))}`);
      const [nx, nz] = [x + (dx / 길이) * 속도 * 0.01, z + (dz / 길이) * 속도 * 0.01];
      if (갈까(nx, z)) 것.자리[0] = nx;
      if (갈까(것.자리[0], nz)) 것.자리[2] = nz;
      것.걸은거리 += Math.hypot(것.자리[0] - x, 것.자리[2] - z);
      const 칸 = `${String(Math.floor(것.자리[0]))},${String(Math.floor(것.자리[2]))}`;
      if (칸 !== 앞칸) 것.밟은.set(칸, (것.밟은.get(칸) ?? 0) + 1);
      앞칸 = 칸;
    }
  };
  const 왕복 = async (): Promise<void> => {
    await new Promise((r) => setTimeout(r, 왕복_ms));
    흐르기();
  };
  const 누르기 = async (새: readonly 방향[]): Promise<void> => {
    for (const [이름] of 네방향) {
      if (눌린.has(이름) === 새.includes(이름)) continue;
      await 왕복();
      if (새.includes(이름)) 눌린.add(이름);
      else 눌린.delete(이름);
    }
  };
  const 자리 = async (): Promise<선자리 | null> => (await 왕복(), 것.있다 ? [...것.자리] : null);
  const 손: 맵걷기손 = {
    자리,
    장면: async () => (await 왕복(), 것.장면),
    물건들: async () => (await 왕복(), 것.물건들),
    걷기: async (p) => {
      것.걷기수 += 1;
      let 앞 = [NaN, NaN];
      let 움직인때 = Date.now();
      try {
        for (;;) {
          const 지금 = await 자리();
          if (지금 === null) throw new Error('캐릭터가 없다');
          const [dx, dz] = [p[0] - 지금[0], p[1] - 지금[2]];
          if (Math.hypot(dx, dz) <= 0.45) return true;
          if (!(Math.hypot(지금[0] - 앞[0]!, 지금[2] - 앞[1]!) <= 0.05)) [앞, 움직인때] = [[지금[0], 지금[2]], Date.now()];
          if (Date.now() - 움직인때 > 1_000) return false;
          const 턱 = Math.max(0.15, Math.hypot(dx, dz) * 0.35);
          await 누르기([...(dx > 턱 ? ['오른쪽' as const] : dx < -턱 ? ['왼쪽' as const] : []), ...(dz > 턱 ? ['위' as const] : dz < -턱 ? ['아래' as const] : [])]);
        }
      } finally {
        await 누르기([]);
      }
    },
    밀기: async (방향, ms) => {
      await 누르기([방향]);
      await new Promise((r) => setTimeout(r, ms));
      await 누르기([]);
    },
  };
  return {
    손, 것,
    상태: (이전?: (i: number, j: number) => number): 맵상태 => 맵상태만들기(칸들.filter((c) => '.oxs'.includes(c.글자)).map((c) => c.칸), 칸들.filter((c) => '#~'.includes(c.글자)).map((c) => c.칸), 이전),
    /** 맵에 다시 들어간다. 캐릭터가 처음 자리에 선다 */
    다시입장: (): void => {
      흐르기();
      눌린.clear();
      낙하 = 0;
      것.자리 = [시작[0], 0, 시작[1]];
      [것.있다, 것.장면] = [true, '맵'];
    },
  };
}
