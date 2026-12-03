// 시간 상한까지 기다린 뒤 null · false 만 반환하는 도우미 경고 (tpx-cases game-control.md §3 · 2026-12-03 16139)
import { describe, expect, it } from 'vitest';

import { 품질경고 } from './authoring-check-smell.js';
import { 빈손시간초과자리 } from './authoring-check-smell-wait.js';

const 파일 = (경로: string, 글: string) => ({ 경로, 글 });

const 빈손도우미 = `export async function 대상이올때까지(game: GameDriver, 한도초 = 60): Promise<string | null> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 주소 = (await game.findAll('/Pool/Walker')).find((x) => x.length > 0);
    if (주소 !== undefined) return 주소;
    if (Date.now() >= 끝) return null;
    await 쉬기(200);
  }
}
`;

describe('품질경고 · 빈손 시간 초과', () => {
  it('시간 상한 반복이 끝나면 null 만 반환하는 도우미를 경고한다', () => {
    const r = 품질경고([파일('tests/x/helpers/wait.helper.ts', 빈손도우미)], [파일('tests/x/helpers/wait.helper.ts', 빈손도우미), 파일('tests/x/a.spec.ts', "import { 대상이올때까지 } from './helpers/wait.helper.js';")], new Map(), true);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatch(/^tests\/x\/helpers\/wait\.helper\.ts:6 시간 초과 때 빈 값만 반환/);
  });

  it('게임이 아니면 경고하지 않는다', () => {
    const r = 품질경고([파일('tests/x/helpers/wait.helper.ts', 빈손도우미)], [파일('tests/x/helpers/wait.helper.ts', 빈손도우미), 파일('tests/x/a.spec.ts', "import { 대상이올때까지 } from './helpers/wait.helper.js';")], new Map());
    expect(r).toEqual([]);
  });

  it('기준 글에 이미 있던 곳은 경고하지 않는다', () => {
    const r = 품질경고([파일('tests/x/helpers/wait.helper.ts', 빈손도우미)], [파일('tests/x/helpers/wait.helper.ts', 빈손도우미), 파일('tests/x/a.spec.ts', "import { 대상이올때까지 } from './helpers/wait.helper.js';")], new Map([['tests/x/helpers/wait.helper.ts', 빈손도우미]]), true);
    expect(r).toEqual([]);
  });
});

describe('빈손시간초과자리', () => {
  it('반복 안 시각 if 의 null · false · undefined · 빈 return, 블록 끝 빈 반환을 짚는다', () => {
    const 글 = `async function 가() {
  const 끝 = Date.now() + 1000;
  while (true) {
    if (Date.now() >= 끝) return false;
  }
}
async function 나() {
  for (;;) {
    if (조건 || performance.now() > 끝) { 기록('넘음'); return undefined; }
  }
}
async function 다() {
  do {
    if (Date.now() > 끝) return;
  } while (true);
}
`;
    expect(빈손시간초과자리(글)).toEqual([4, 9, 14]);
  });

  it('시각을 조건으로 도는 반복 바로 뒤의 빈 반환을 짚는다', () => {
    const 글 = `async function 가() {
  const 끝 = Date.now() + 3000;
  while (Date.now() < 끝) {
    if (await 됐나()) return true;
  }
  return false;
}
`;
    expect(빈손시간초과자리(글)).toEqual([6]);
  });

  it('안에서 시각 if 로 break 하는 반복 뒤 빈 반환과 case 안 반복 뒤 빈 반환을 짚는다', () => {
    const 글 = `async function 가() {
  for (const x of 목록) {
    if (Date.now() > 끝) break;
  }
  return null;
}
async function 나(m) {
  switch (m) {
    case 'a':
      while (Date.now() < 끝) {}
      return false;
  }
}
`;
    expect(빈손시간초과자리(글)).toEqual([5, 11]);
  });

  it('몸통에서 시각을 다른 데 쓰기만 하는 반복 뒤의 빈 반환은 짚지 않는다', () => {
    const 글 = `async function 가() {
  for (const x of 목록) {
    기록(x, Date.now());
  }
  return null;
}
`;
    expect(빈손시간초과자리(글)).toEqual([]);
  });

  it('마지막 본 값을 싣고 던지거나 값을 반환하면 짚지 않는다', () => {
    const 글 = `async function 가() {
  let 가장가까움 = Infinity;
  for (;;) {
    if (Date.now() >= 끝) throw new Error(\`가장 가까운 거리 \${가장가까움}\`);
  }
}
async function 나() {
  while (Date.now() < 끝) {
    값 = await 읽기();
  }
  return 값;
}
async function 다() {
  for (;;) {
    if (Date.now() >= 끝) return { 찾음: false, 가장가까움 };
  }
}
`;
    expect(빈손시간초과자리(글)).toEqual([]);
  });

  it('시각을 안 보는 반복과 반복 밖 시각 if 는 짚지 않는다', () => {
    const 글 = `async function 가() {
  for (const x of 목록) {
    if (x === null) return null;
  }
  return null;
}
async function 나() {
  if (Date.now() > 끝) return false;
  for (const x of 목록) {
    const f = () => { if (Date.now() > 끝) return null; };
  }
}
`;
    expect(빈손시간초과자리(글)).toEqual([]);
  });
});
