// 10판 확인을 셸과 떨어진 일꾼으로 돌린다 — 부른 명령은 일꾼을 띄우고 8분까지 기다리며 일꾼 로그를 이어 보이고, 안 끝났으면 3(같은 명령을 다시)으로 돌아간다 (도메인/게임 §3.10 「배운 것을 PRD · 테스트로」)
// 2026-11-29 사용자 「방법 1」 — 16116 첫 맵은 이기는 데 약 11분이 걸려, 셸 명령 10분 · 판 하나 420초 한도로는 이기기 케이스를 확인할 수 없었다(CGP-GS-001 보류)
// 일꾼은 부른 셸이 끝나도 남아 판을 끝까지 돈다(잡기가 끝나기 전까지만 다음 판을 시작한다 · authoring-game-wins.ts). 이긴 판 수는 자료 폴더에 쌓이니 일꾼이 죽어도 다시 부르면 남은 판부터 돈다.
// 파일은 쓰는 쪽이 하나씩이다 — 상태(작전 · pid · 시작)와 본 로그 길이는 부른 쪽만, 끝 코드는 일꾼만 쓴다(같은 파일을 둘이 고쳐 끝 코드가 지워지지 않게) · 다 임시 파일에 써서 이름을 바꾼다
import { spawn } from 'node:child_process';
import { closeSync, openSync, readFileSync, readSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { 깃발읽기 } from './authoring-game-play-call.js';

/** 일꾼으로 띄울 때 붙이는 깃발 — 이것이 있으면 판을 직접 돌리고 끝에 끝 코드 파일을 쓴다 */
export const 일꾼깃발 = '--worker';
/** 한 번 부름이 일꾼을 기다리는 길이 — 셸 명령 최대 한도(10분) 안이다 */
export const 기다림ms = 8 * 60_000;
/** 일꾼이 살 수 있는 가장 긴 길이 — 잡기 30분 + 판 하나 30분 + 여유. 이보다 오래된 pid 는 다른 프로세스로 본다(컨테이너를 다시 켜면 pid 가 겹친다) */
export const 일꾼수명ms = 70 * 60_000;
const 볼간격ms = 5_000;
const 머리 = '[10판]';

/** 부른 쪽이 쓰는 일꾼 상태 — 작전은 읽은 인자(파일 · 함수 · 인자 · 판 하나 초) */
export interface 일꾼상태 { 작전: string; pid: number; 시작: string }
const 상태파일 = (자료: string): string => join(자료, 'game-wins-run.json');
const 끝파일 = (자료: string): string => join(자료, 'game-wins-run.done');
const 본파일 = (자료: string): string => join(자료, 'game-wins-run.seen');
export const 로그파일 = (자료: string): string => join(자료, 'game-wins-run.log');

const 쓰기 = (파일: string, 글: string): void => {
  writeFileSync(`${파일}.tmp`, 글);
  renameSync(`${파일}.tmp`, 파일);
};
const 읽기 = <T>(파일: string): T | null => {
  try {
    return JSON.parse(readFileSync(파일, 'utf8')) as T;
  } catch {
    return null;
  }
};

export function 상태읽기(자료: string): 일꾼상태 | null {
  const v = 읽기<일꾼상태>(상태파일(자료));
  return v !== null && typeof v.작전 === 'string' && typeof v.pid === 'number' ? v : null;
}

/** 일꾼이 끝에 부른다 — 자기 pid 와 함께 끝 코드를 적는다(부른 쪽은 상태의 pid 와 같은 것만 받는다) */
export function 끝적기(자료: string, 코드: number, pid = process.pid): void {
  쓰기(끝파일(자료), JSON.stringify({ pid, 코드 }));
}
const 끝읽기 = (자료: string, pid: number): number | null => {
  const v = 읽기<{ pid?: unknown; 코드?: unknown }>(끝파일(자료));
  return v !== null && v.pid === pid && typeof v.코드 === 'number' ? v.코드 : null;
};
const 치우기 = (자료: string): void => {
  for (const 파일 of [상태파일(자료), 끝파일(자료), 본파일(자료)]) rmSync(파일, { force: true });
};

/** 로그에서 본 뒤로 새로 쌓인 글 — 파일이 없으면 빈 글 */
function 새로그(자료: string, 본: number): { 글: string; 끝: number } {
  let fd: number;
  try {
    fd = openSync(로그파일(자료), 'r');
  } catch {
    return { 글: '', 끝: 본 };
  }
  try {
    const 조각: Buffer[] = [];
    const 통 = Buffer.alloc(64 * 1024);
    let 자리 = 본;
    for (let n = readSync(fd, 통, 0, 통.length, 자리); n > 0; n = readSync(fd, 통, 0, 통.length, 자리)) {
      조각.push(Buffer.from(통.subarray(0, n)));
      자리 += n;
    }
    return { 글: Buffer.concat(조각).toString('utf8'), 끝: 자리 };
  } finally {
    closeSync(fd);
  }
}

export interface 손잡이 {
  /** 일꾼을 띄우고 pid 를 돌려준다 — 로그는 로그파일로. 못 띄우면 던진다 */
  띄우기: (인자: string[]) => number;
  살았나: (pid: number) => boolean;
  쉼: (ms: number) => Promise<void>;
  지금: () => number;
  찍기: (글: string) => void;
}

/** 작전 열쇠 — 깃발 자리 · 순서가 달라도 같은 작전이다. 못 읽는 인자는 그대로 */
const 작전열쇠 = (인자: string[]): string => {
  const 깃발 = 깃발읽기(인자.filter((x) => x !== 일꾼깃발), 1800);
  return 깃발 === null ? JSON.stringify(인자) : JSON.stringify({ 남음: 깃발.남음, 초: 깃발.초 });
};

/**
 * 같은 작전의 일꾼이 돌고 있으면 기다리고, 끝났으면 결과를 보이고, 없으면 새로 띄운다. 돌려주는 코드는 10판 확인과 같다(0 다 이김 · 1 졌다 · 2 판을 안 셈 · 3 남음).
 * 다른 작전의 일꾼이 돌고 있으면 2 — 폰 하나에서 두 판을 같이 돌리지 않는다
 */
export async function 뒤에서돌리기(인자: string[], 자료: string, 손: 손잡이): Promise<number> {
  const 작전 = 작전열쇠(인자);
  const 살았다 = (s: 일꾼상태): boolean => 손.살았나(s.pid) && 손.지금() - Date.parse(s.시작) < 일꾼수명ms;
  let 상태 = 상태읽기(자료);
  if (상태 !== null && 상태.작전 !== 작전 && 끝읽기(자료, 상태.pid) === null && 살았다(상태)) {
    손.찍기(`${머리} 다른 작전의 10판 확인이 아직 돈다(pid ${상태.pid} · ${상태.시작} 시작 · ${상태.작전}) — 그 확인이 끝난 뒤 부른다`);
    return 2;
  }
  if (상태 === null || 상태.작전 !== 작전 || (끝읽기(자료, 상태.pid) === null && !살았다(상태))) {
    치우기(자료);
    writeFileSync(로그파일(자료), '');
    let pid: number;
    try {
      pid = 손.띄우기(인자);
    } catch (e) {
      손.찍기(`${머리} 일꾼을 못 띄웠다 — ${e instanceof Error ? e.message : String(e)}`);
      return 2;
    }
    상태 = { 작전, pid, 시작: new Date(손.지금()).toISOString() };
    쓰기(상태파일(자료), JSON.stringify(상태));
    손.찍기(`${머리} 셸과 떨어진 일꾼으로 판을 돌린다(pid ${pid}) — 이 명령은 ${기다림ms / 60_000}분까지 기다리고, 안 끝났으면 3 으로 돌아간다. 같은 명령을 다시 부르면 이어서 기다린다`);
  }
  let 본 = Number(읽기<number>(본파일(자료)) ?? 0);
  const 처음 = 손.지금();
  for (;;) {
    // 끝 코드를 먼저 읽고 로그를 보인다 — 끝 코드를 쓴 일꾼의 로그는 그 전에 다 쌓였다
    const 코드 = 끝읽기(자료, 상태.pid);
    const 새 = 새로그(자료, 본);
    if (새.글 !== '') 손.찍기(새.글.replace(/\n$/, ''));
    본 = 새.끝;
    쓰기(본파일(자료), String(본));
    if (코드 !== null) {
      치우기(자료);
      return 코드;
    }
    if (!살았다(상태)) {
      치우기(자료);
      손.찍기(`${머리} 일꾼이 끝 코드를 안 남기고 멈췄다 — 같은 명령을 다시 부르면 새 일꾼이 남은 판부터 돈다(이긴 판은 이어 센다) · 로그 ${로그파일(자료)}`);
      return 2;
    }
    if (손.지금() - 처음 >= 기다림ms) {
      손.찍기(`${머리} 아직 돈다 — 같은 명령을 다시 부른다(이어서 기다린다)`);
      return 3;
    }
    await 손.쉼(볼간격ms);
  }
}

/** 실제 일꾼 띄우기 — 지금 프로세스와 같은 node · 로더(tsx)로 이 스크립트를 일꾼 깃발과 함께 새 프로세스 묶음에서 돌린다 */
export function 기본손잡이(자료: string, 트리: string, 스크립트: string): 손잡이 {
  return {
    띄우기: (인자) => {
      const fd = openSync(로그파일(자료), 'a');
      try {
        const 일꾼 = spawn(process.execPath, [...process.execArgv, 스크립트, ...인자, 일꾼깃발], { cwd: 트리, env: process.env, detached: true, stdio: ['ignore', fd, fd] });
        // 못 띄우면 오류는 나중에 따로 온다 — 듣는 쪽이 없으면 부른 프로세스가 죽는다
        일꾼.on('error', () => undefined);
        if (일꾼.pid === undefined) throw new Error(`${process.execPath} 를 못 띄웠다`);
        일꾼.unref();
        return 일꾼.pid;
      } finally {
        closeSync(fd);
      }
    },
    살았나: (pid) => {
      try {
        process.kill(pid, 0);
        return true;
      } catch {
        return false;
      }
    },
    쉼: (ms) => new Promise((r) => setTimeout(r, ms)),
    지금: Date.now,
    찍기: (글) => console.log(글),
  };
}
