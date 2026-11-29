// 10판 확인 일꾼 — 띄우고 로그를 이어 보이고, 기다림이 다하면 3, 다시 부르면 이어서 기다리고, 끝 코드를 돌려준다 · 다른 작전이 돌면 2 · 끝 없이 죽으면 2 뒤 새로 띄운다
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { type 손잡이, 기다림ms, 끝적기, 뒤에서돌리기, 로그파일, 상태읽기, 일꾼수명ms } from './authoring-game-wins-bg.js';

const 지울곳: string[] = [];
afterEach(() => {
  for (const d of 지울곳.splice(0)) rmSync(d, { recursive: true, force: true });
});
const 새자료 = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'wins-bg-'));
  지울곳.push(d);
  return d;
};

/** 가짜 일꾼 — 쉴 때마다 시계를 밀고 차례로 로그 한 줄을 쓰며, 끝판이 되면 끝 코드를 적거나(코드) 죽는다(코드 null) */
function 가짜(자료: string, 끝판: number, 코드: number | null) {
  let [때, 다음pid, 쉰수] = [0, 100, 0];
  const 산것 = new Set<number>();
  const 띄움: string[][] = [];
  const 찍힘: string[] = [];
  const 손: 손잡이 = {
    띄우기: (인자) => (띄움.push(인자), 산것.add(다음pid), 다음pid++),
    살았나: (pid) => 산것.has(pid),
    쉼: async (ms) => {
      때 += ms;
      쉰수 += 1;
      const pid = 다음pid - 1;
      appendFileSync(로그파일(자료), `[10판] ${쉰수}판째 이김 · 60.0초\n`);
      if (쉰수 === 끝판) {
        if (코드 === null) 산것.delete(pid);
        else (끝적기(자료, 코드, pid), 산것.delete(pid));
      }
    },
    지금: () => 때,
    찍기: (글) => void 찍힘.push(글),
  };
  return { 손, 띄움, 찍힘, 다시: () => (쉰수 = 0) };
}
const 인자 = ['g', 'play', '한판', '["쉬움"]', '--max', '900'];

describe('10판 확인 일꾼', () => {
  it('일꾼을 띄워 로그를 이어 보이고, 기다림이 다하면 3 — 다시 부르면 새로 안 띄우고 이어서 기다려 끝 코드를 돌려준다', async () => {
    const 자료 = 새자료();
    const 판 = 가짜(자료, 120, 0);
    expect(await 뒤에서돌리기(인자, 자료, 판.손)).toBe(3);
    expect(판.띄움).toEqual([인자]);
    expect(판.찍힘[0]).toContain('셸과 떨어진 일꾼');
    expect(판.찍힘).toContain('[10판] 1판째 이김 · 60.0초');
    expect(판.찍힘.at(-1)).toContain('아직 돈다');
    const 쉰 = 기다림ms / 5_000;
    expect(await 뒤에서돌리기(인자, 자료, 판.손)).toBe(0);
    expect(판.띄움).toHaveLength(1);
    expect(판.찍힘.filter((x) => x === `[10판] ${쉰}판째 이김 · 60.0초`)).toHaveLength(1);
    expect(상태읽기(자료)).toBeNull();
  });

  it('다른 작전의 일꾼이 돌고 있으면 2 로 안 띄우고, 끝 코드 없이 죽은 일꾼은 2 를 알린 뒤 다시 부르면 새로 띄운다', async () => {
    const 자료 = 새자료();
    const 판 = 가짜(자료, 3, null);
    expect(await 뒤에서돌리기(인자, 자료, { ...판.손, 쉼: async () => undefined, 지금: (() => { let t = 0; return () => (t += 기다림ms); })() })).toBe(3);
    expect(await 뒤에서돌리기(['g', 'play', '다른판', '[]'], 자료, 판.손)).toBe(2);
    expect(판.찍힘.at(-1)).toContain('다른 작전의 10판 확인이 아직 돈다');
    expect(판.띄움).toHaveLength(1);
    expect(await 뒤에서돌리기(인자, 자료, 판.손)).toBe(2);
    expect(판.찍힘.at(-1)).toContain('끝 코드를 안 남기고 멈췄다');
    판.다시();
    expect(await 뒤에서돌리기(인자, 자료, 판.손)).toBe(2);
    expect(판.띄움).toHaveLength(2);
  });

  it('깃발 자리가 달라도 같은 작전으로 이어서 기다리고, 수명보다 오래된 pid 는 다른 프로세스로 보고 새로 띄운다(컨테이너를 다시 켜면 pid 가 겹친다)', async () => {
    const 자료 = 새자료();
    const 판 = 가짜(자료, 120, 0);
    expect(await 뒤에서돌리기(인자, 자료, 판.손)).toBe(3);
    expect(await 뒤에서돌리기(['g', 'play', '--max', '900', '한판', '["쉬움"]'], 자료, 판.손)).toBe(0);
    expect(판.띄움).toHaveLength(1);
    const 오래 = 가짜(자료, 2, 0);
    writeFileSync(join(자료, 'game-wins-run.json'), JSON.stringify({ 작전: 'x', pid: 99, 시작: new Date(-일꾼수명ms).toISOString() }));
    const 손 = { ...오래.손, 살았나: () => true };
    expect(await 뒤에서돌리기(인자, 자료, 손)).toBe(0);
    expect(오래.띄움).toHaveLength(1);
  });

  it('일꾼을 못 띄우면 2 로 알리고 끝 코드는 띄운 일꾼의 pid 것만 받는다', async () => {
    const 자료 = 새자료();
    const 판 = 가짜(자료, 2, 0);
    expect(await 뒤에서돌리기(인자, 자료, { ...판.손, 띄우기: () => { throw new Error('EACCES'); } })).toBe(2);
    expect(판.찍힘.at(-1)).toContain('일꾼을 못 띄웠다 — EACCES');
    끝적기(자료, 1, 4242);
    expect(await 뒤에서돌리기(인자, 자료, 판.손)).toBe(0);
  });
});
