// 10판 확인을 셸과 떨어진 일꾼으로 돌린다 — 부른 명령은 일꾼을 띄우고 8분까지 기다리며 일꾼 로그를 이어 보이고, 안 끝났으면 3(같은 명령을 다시)으로 돌아간다 (도메인/게임 §3.10 「배운 것을 PRD · 테스트로」)
// 2026-11-29 사용자 「방법 1」 — 16116 첫 맵은 이기는 데 약 11분이 걸려, 셸 명령 10분 · 판 하나 420초 한도로는 이기기 케이스를 확인할 수 없었다(CGP-GS-001 보류)
// 일꾼은 부른 셸이 끝나도 남아 판을 끝까지 돈다. 이긴 판 수는 지금처럼 자료 폴더에 쌓이니(authoring-game-wins-log) 일꾼이 죽어도 다시 부르면 남은 판부터 돈다
import { spawn } from 'node:child_process';
import { closeSync, openSync, readFileSync, readSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** 일꾼으로 띄울 때 붙이는 깃발 — 이것이 있으면 판을 직접 돌리고 끝에 상태 파일에 끝 코드를 적는다 */
export const 일꾼깃발 = '--worker';
/** 한 번 부름이 일꾼을 기다리는 길이 — 셸 명령 최대 한도(10분) 안이다 */
export const 기다림ms = 8 * 60_000;
const 볼간격ms = 5_000;
const 머리 = '[10판]';

/** 자료 폴더의 일꾼 상태 — 작전은 부른 인자 그대로(JSON), 본은 부른 쪽이 이미 보인 로그 바이트 수 */
export interface 일꾼상태 { 작전: string; pid: number; 시작: string; 본: number; 끝?: { 코드: number } }
const 상태파일 = (자료: string): string => join(자료, 'game-wins-run.json');
export const 로그파일 = (자료: string): string => join(자료, 'game-wins-run.log');

export function 상태읽기(자료: string): 일꾼상태 | null {
  try {
    const v = JSON.parse(readFileSync(상태파일(자료), 'utf8')) as 일꾼상태;
    return typeof v.작전 === 'string' && typeof v.pid === 'number' ? v : null;
  } catch {
    return null;
  }
}
const 상태쓰기 = (자료: string, v: 일꾼상태): void => writeFileSync(상태파일(자료), JSON.stringify(v));

/** 일꾼이 끝에 부른다 — 상태 파일이 자기 것일 때만 끝 코드를 적는다(다른 부름이 새 일꾼을 띄웠으면 안 건드린다) */
export function 끝적기(자료: string, 코드: number, pid = process.pid): void {
  const v = 상태읽기(자료);
  if (v !== null && v.pid === pid) 상태쓰기(자료, { ...v, 끝: { 코드 } });
}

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
  /** 일꾼을 띄우고 pid 를 돌려준다 — 로그는 로그파일로 */
  띄우기: (인자: string[]) => number;
  살았나: (pid: number) => boolean;
  쉼: (ms: number) => Promise<void>;
  지금: () => number;
  찍기: (글: string) => void;
}

/**
 * 같은 작전의 일꾼이 돌고 있으면 기다리고, 끝났으면 결과를 보이고, 없으면 새로 띄운다. 돌려주는 코드는 10판 확인과 같다(0 다 이김 · 1 졌다 · 2 판을 안 셈 · 3 남음).
 * 다른 작전의 일꾼이 돌고 있으면 2 — 폰 하나에서 두 판을 같이 돌리지 않는다
 */
export async function 뒤에서돌리기(인자: string[], 자료: string, 손: 손잡이): Promise<number> {
  const 작전 = JSON.stringify(인자);
  let 상태 = 상태읽기(자료);
  if (상태 !== null && 상태.끝 === undefined && 상태.작전 !== 작전 && 손.살았나(상태.pid)) {
    손.찍기(`${머리} 다른 작전의 10판 확인이 아직 돈다(pid ${상태.pid} · ${상태.시작} 시작 · ${상태.작전}) — 그 확인이 끝난 뒤 부른다`);
    return 2;
  }
  if (상태 === null || 상태.작전 !== 작전 || (상태.끝 === undefined && !손.살았나(상태.pid))) {
    writeFileSync(로그파일(자료), '');
    상태 = { 작전, pid: 손.띄우기(인자), 시작: new Date(손.지금()).toISOString(), 본: 0 };
    상태쓰기(자료, 상태);
    손.찍기(`${머리} 셸과 떨어진 일꾼으로 판을 돌린다(pid ${상태.pid}) — 이 명령은 ${기다림ms / 60_000}분까지 기다리고, 안 끝났으면 3 으로 돌아간다. 같은 명령을 다시 부르면 이어서 기다린다`);
  }
  const 처음 = 손.지금();
  for (;;) {
    const 새 = 새로그(자료, 상태.본);
    if (새.글 !== '') 손.찍기(새.글.replace(/\n$/, ''));
    상태 = { ...(상태읽기(자료) ?? 상태), 본: 새.끝 };
    상태쓰기(자료, 상태);
    if (상태.끝 !== undefined) {
      rmSync(상태파일(자료), { force: true });
      return 상태.끝.코드;
    }
    if (!손.살았나(상태.pid)) {
      rmSync(상태파일(자료), { force: true });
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
        일꾼.unref();
        if (일꾼.pid === undefined) throw new Error('일꾼을 못 띄웠다');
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
