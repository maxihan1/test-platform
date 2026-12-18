// 기능 그래프의 배치 계산 검사 — 묶음이 겹치지 않게 자리를 찾고, 펼친 묶음이 옆으로 나가고, 같은 입력이면 같은 그림이 나오는지 본다
import { describe, expect, it } from 'vitest';

import { 글폭, 끝까지, 다시온도, 멈춤온도, 상자, 식히기, 점맞추기, 처음온도, 테두리, 한걸음, 화면맞춤 } from './prdGraphForce.js';

const 묶음들 = (수: number) => Array.from({ length: 수 }, (_, i) => ({ id: `f:묶음 ${String(i)}`, 라벨폭: 60 + (i % 5) * 14 }));
const 겹친짝 = (점들: ReturnType<typeof 점맞추기>): number => {
  const 상자들 = [...점들.values()].map((p) => 상자(p));
  let 수 = 0;
  for (let i = 0; i < 상자들.length; i += 1) {
    for (let j = i + 1; j < 상자들.length; j += 1) {
      const [a, b] = [상자들[i]!, 상자들[j]!];
      if (Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0)) 수 += 1;
    }
  }
  return 수;
};

describe('기능 그래프 — 배치 계산', () => {
  it('처음에는 묶음을 가운데 곁에 조금씩 떼어 둔다 — 같은 자리면 미는 방향이 없다', () => {
    const 점들 = 점맞추기(new Map(), 묶음들(40));
    const 자리들 = [...점들.values()].map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    expect(new Set(자리들).size).toBe(40);
    for (const p of 점들.values()) expect(Math.hypot(p.x, p.y)).toBeLessThan(80);
  });

  it('자리가 잡히면 묶음과 라벨이 서로 안 가리고 가운데 마디도 안 가린다', () => {
    const 점들 = 점맞추기(new Map(), 묶음들(40));
    끝까지(점들, 처음온도);
    expect(겹친짝(점들)).toBe(0);
    for (const p of 점들.values()) {
      const b = 상자(p);
      expect(b.x0 > 22 || b.x1 < -22 || b.y0 > 22 || b.y1 < -22).toBe(true);
    }
  });

  it('라벨은 가운데 반대쪽에 둔다 — 가운데로 가는 선을 안 가린다', () => {
    const 점들 = 점맞추기(new Map(), 묶음들(12));
    끝까지(점들, 처음온도);
    for (const p of 점들.values()) if (Math.abs(p.x) > 12) expect(p.왼쪽).toBe(p.x < 0);
  });

  it('한 걸음에 조금씩만 간다 — 한두 장면에 끝까지 튀면 움직임이 안 보인다', () => {
    const 점들 = 점맞추기(new Map(), 묶음들(40));
    const 앞 = new Map([...점들].map(([id, p]) => [id, { x: p.x, y: p.y }]));
    한걸음(점들, 처음온도);
    for (const p of 점들.values()) expect(Math.hypot(p.x - 앞.get(p.id)!.x, p.y - 앞.get(p.id)!.y)).toBeLessThanOrEqual(14.001);
  });

  it('약 150걸음에 식는다', () => {
    let [온도, 걸음] = [처음온도, 0];
    for (; 온도 >= 멈춤온도; 온도 = 식히기(온도)) 걸음 += 1;
    expect(걸음).toBeGreaterThanOrEqual(149);
    expect(걸음).toBeLessThanOrEqual(151);
  });

  it('남은 묶음은 자리를 그대로 두고 라벨 폭만 새로 받는다', () => {
    const 점들 = 점맞추기(new Map(), 묶음들(10));
    끝까지(점들, 처음온도);
    const 다음 = 점맞추기(점들, [{ id: 'f:묶음 3', 라벨폭: 200 }, { id: 'f:신규', 라벨폭: 50 }]);
    expect([...다음.keys()]).toEqual(['f:묶음 3', 'f:신규']);
    expect([다음.get('f:묶음 3')!.x, 다음.get('f:묶음 3')!.y, 다음.get('f:묶음 3')!.라벨폭]).toEqual([점들.get('f:묶음 3')!.x, 점들.get('f:묶음 3')!.y, 200]);
  });

  it('펼친 묶음은 접힌 묶음들의 옆으로 나가고 딸린 줄 자리만큼 이웃이 물러난다', () => {
    const 점들 = 점맞추기(new Map(), 묶음들(30));
    끝까지(점들, 처음온도);
    const 펼친 = 점들.get('f:묶음 4')!;
    Object.assign(펼친, { 덩이폭: 380, 덩이높이: 400, 왼쪽: false });
    끝까지(점들, 다시온도);
    const 접힌끝 = Math.max(...[...점들.values()].filter((p) => p.덩이폭 === 0).map((p) => p.x));
    expect(펼친.x).toBeGreaterThan(접힌끝);
    // 고리 높이의 가운데 가까이에 선다 — 딸린 줄이 위아래로 고르게 뻗는다
    expect(Math.abs(펼친.y)).toBeLessThan(120);
    expect(겹친짝(점들)).toBe(0);
    // 펼친 묶음의 네모는 바깥쪽으로 딸린 줄 폭만큼, 위아래로 그 높이만큼이다
    const b = 상자(펼친);
    expect([Math.round(b.x1 - 펼친.x), Math.round(b.y1 - b.y0)]).toEqual([380, 400]);
  });

  it('여럿을 펼쳐도 끝내 다 떨어진다', () => {
    const 점들 = 점맞추기(new Map(), 묶음들(20));
    끝까지(점들, 처음온도);
    [...점들.values()].forEach((p, i) => Object.assign(p, { 덩이폭: 380, 덩이높이: 200 + (i % 4) * 150, 왼쪽: i % 2 === 0 }));
    끝까지(점들, 다시온도);
    expect(겹친짝(점들)).toBe(0);
  });

  it('같은 입력이면 같은 자리다 — 열 때마다 그림이 달라지지 않는다', () => {
    const 한번 = () => {
      const 점들 = 점맞추기(new Map(), 묶음들(25));
      끝까지(점들, 처음온도);
      return [...점들.values()].map((p) => [p.x, p.y]);
    };
    expect(한번()).toEqual(한번());
  });

  it('테두리는 가운데 마디와 묶음의 네모를 다 담는다', () => {
    expect(테두리(new Map())).toEqual({ x0: -22, y0: -22, x1: 22, y1: 22 });
    const 점들 = 점맞추기(new Map(), 묶음들(8));
    끝까지(점들, 처음온도);
    const 끝 = 테두리(점들);
    for (const p of 점들.values()) {
      const b = 상자(p);
      expect(b.x0 >= 끝.x0 && b.x1 <= 끝.x1 && b.y0 >= 끝.y0 && b.y1 <= 끝.y1).toBe(true);
    }
  });

  describe('화면 맞춤', () => {
    const 펼친그림 = () => {
      const 점들 = 점맞추기(new Map(), 묶음들(20));
      끝까지(점들, 처음온도);
      Object.assign(점들.get('f:묶음 2')!, { 덩이폭: 380, 덩이높이: 1400, 왼쪽: false });
      Object.assign(점들.get('f:묶음 7')!, { 덩이폭: 380, 덩이높이: 300, 왼쪽: true });
      끝까지(점들, 다시온도);
      return 점들;
    };

    it('초점이 없으면 전체를 담고 실제 크기보다 키우지 않는다', () => {
      const 점들 = 점맞추기(new Map(), 묶음들(4));
      끝까지(점들, 처음온도);
      expect(화면맞춤(점들, null, 4000, 3000).k).toBe(1);
      const 그림 = 펼친그림();
      const { x, y, k } = 화면맞춤(그림, null, 1000, 620);
      // 범례 자리(위 64px)와 가장자리 여백 안에 다 든다
      const 끝 = 테두리(그림);
      expect(k).toBeLessThan(0.75);
      expect([x + k * 끝.x0, x + k * 끝.x1].map(Math.round)).toEqual([expect.any(Number), expect.any(Number)]);
      expect(x + k * 끝.x0).toBeGreaterThanOrEqual(36 - 0.01);
      expect(x + k * 끝.x1).toBeLessThanOrEqual(1000 - 36 + 0.01);
      expect(y + k * 끝.y0).toBeGreaterThanOrEqual(64 - 0.01);
      expect(y + k * 끝.y1).toBeLessThanOrEqual(620 - 36 + 0.01);
    });

    it('방금 펼친 묶음에 맞출 때는 0.75배보다 작게 줄이지 않는다 — 라벨을 읽을 수 있어야 한다', () => {
      expect(화면맞춤(펼친그림(), 'f:묶음 2', 1000, 620).k).toBe(0.75);
    });

    it('방금 펼친 묶음과 접힌 묶음들만 담는다 — 먼저 펼쳐 둔 묶음은 범위에서 뺀다', () => {
      const 그림 = 펼친그림();
      const 먼저펼친 = 그림.get('f:묶음 2')!;
      // 먼저 펼쳐 둔 큰 묶음을 멀리 보내도 맞춤이 그대로다
      const 앞 = 화면맞춤(그림, 'f:묶음 7', 1400, 900);
      먼저펼친.x += 5000;
      expect(화면맞춤(그림, 'f:묶음 7', 1400, 900)).toEqual(앞);
    });

    it('초점이 접힌 묶음이거나 없는 묶음이면 전체에 맞춘다', () => {
      const 그림 = 펼친그림();
      const 전체 = 화면맞춤(그림, null, 1000, 620);
      expect(화면맞춤(그림, 'f:묶음 3', 1000, 620)).toEqual(전체);
      expect(화면맞춤(그림, 'f:다른 애플리케이션의 묶음', 1000, 620)).toEqual(전체);
    });
  });

  it('라벨 폭은 한글을 글자 크기만큼, 영문 · 숫자를 절반 남짓으로 어림한다', () => {
    expect(글폭('로그인', 12)).toBe(36);
    expect(글폭('REQ', 10)).toBeCloseTo(17.4, 5);
  });
});
