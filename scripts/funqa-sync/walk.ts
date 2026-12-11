// fun QA 싱크 — 실제 플레이(real.ts)와 시뮬(sim-stages.ts)이 함께 쓰는 걷는 길 · 거리. 같은 길로 재야 측정 걷기 속도와 시뮬 이동 시간이 맞는다(FQS-F2-01)
import { type 격자자료 } from '@platform/kit/parts';
import { type 점, 격자읽기, 곧게펴기, 길내기, 설수있나 } from '@platform/kit/gameplay';

/** 막힌 칸을 한 칸 부풀린 격자 — 길이 장애물 모서리를 스치면 캐릭터 몸이 걸린다 */
export function 부풀리기(g0: 격자자료): 격자자료 {
  const { 너비, 높이, 칸 } = g0;
  const 새 = 칸.split('');
  for (let j = 0; j < 높이; j++) for (let i = 0; i < 너비; i++) {
    if (칸[j * 너비 + i] !== '2') continue;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = i + di, b = j + dj;
      if (a >= 0 && b >= 0 && a < 너비 && b < 높이 && 새[b * 너비 + a] === '1') 새[b * 너비 + a] = '2';
    }
  }
  return { ...g0, 칸: 새.join('') };
}

/**
 * 걷는 길 · 거리 — 부푼 격자 길을 쓰고, 부푼 길이 없거나 원래 격자 길보다 3 넘게 길면 원래 격자 길(부푼 격자가 1스테이지 세계수 옆 통로 z 36~38 을 막는다).
 * 거리는 실제로 걷는 편 길(곧게펴기) 길이이고, 두 격자 모두 길이 없으면 Infinity(시뮬 걷는거리 약속 · 못 가는 고기는 후보에서 빠진다).
 * 같은 (출발, 도착)을 0.5 단위로 묶어 저장한다 — 다시 계산 시뮬이 수천 번 부른다.
 */
export function 격자걷기(g0: 격자자료) {
  const g = 격자읽기(부풀리기(g0));
  const g원 = 격자읽기(g0);
  const 저장 = new Map<string, { 점들: 점[] | null; 길이: number }>();
  const 구하기 = (a: 점, c: 점) => {
    const k = `${Math.round(a[0] * 2)},${Math.round(a[1] * 2)}>${Math.round(c[0] * 2)},${Math.round(c[1] * 2)}`;
    let v = 저장.get(k);
    if (v === undefined) {
      const r = 길내기(g, a, c) as { 점들?: 점[]; 길이?: number };
      const r0 = 길내기(g원, a, c) as { 점들?: 점[]; 길이?: number };
      const 점들 = r.점들 && !(r0.점들 && (r.길이 ?? 0) > (r0.길이 ?? 0) + 3) ? (곧게펴기(g, r.점들) as 점[]) : r0.점들 ? (곧게펴기(g원, r0.점들) as 점[]) : null;
      const 줄 = 점들 === null ? null : [a, ...점들, c];
      v = { 점들, 길이: 줄 === null ? Infinity : 줄.slice(1).reduce((합, p, i) => 합 + Math.hypot(p[0] - 줄[i]![0], p[1] - 줄[i]![1]), 0) };
      저장.set(k, v);
    }
    return v;
  };
  const 길 = (a: 점, c: 점): 점[] | null => 구하기(a, c).점들;
  const 걷기 = Object.assign((a: 점, c: 점): number => 구하기(a, c).길이, { 설수: (p: 점) => 설수있나(g원, p), 길: (a: 점, c: 점) => 길(a, c)?.slice(1, -1) ?? null });
  return { 길, 걷기 };
}
