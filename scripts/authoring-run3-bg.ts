// 폰 · PC 돌려 보기를 뒤에 띄우고 7분 30초씩 기다리는 껍데기 — 케이스 한도(윈도우 PC 10분 · 프로시저는 케이스 수만큼)가 명령 한 번 한도(10분)를 넘어도 끝까지 돈다 (도메인/작성 §3.6 「돌려 보기 명령」)
// 앱 crawl(authoring-app-crawl `돌기`)과 같은 「3 이면 다시」 형태다. 끝나면 뒤에서 돈 출력을 그대로 찍고 그 끝 코드를 돌려준다
// Bash 의 run_in_background 로 기다리지 않는 이유 — 기다리는 동안 자식 출력이 없어 에이전트의 응답 없음 제한(20분 · authoring-progress 자식제한)에 끊긴다(2026-11-30 실측)
import { execFileSync, spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** 뒤에 띄운 돌려 보기의 자리 — 기록 자리(AUTHORING_GATE3_DIR) 안에 게임 · 앱마다 하나 */
export const 뒤자리 = (결과폴더: string, 이름: string) => {
  const 폴더 = join(결과폴더, `bg-${이름}`);
  return { 폴더, pid: join(폴더, 'pid'), 끝: join(폴더, 'exit'), 로그: join(폴더, 'log'), 열쇠: join(폴더, 'key') };
};

/**
 * 띄운 sh 가 아직 도나 — 번호만 보지 않고 명령 줄에 끝 파일 경로(sh 의 $0)가 있는지 본다. 꺼진 뒤 같은 번호를 다른 프로세스가 물려받으면
 * 「아직 돈다」가 끝나지 않고, 맥에서 끌 때 남의 묶음을 끈다(code-review)
 */
export const 우리것인가 = (pid: number, 끝: string): boolean => {
  if (!Number.isInteger(pid) || pid <= 1) return false;
  try {
    return execFileSync('ps', ['-o', 'args=', '-p', String(pid)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).includes(끝);
  } catch {
    return false;
  }
};

const 글 = (파일: string) => (existsSync(파일) ? readFileSync(파일, 'utf8').trimEnd() : '');

export interface 기다림판 {
  기다림_ms: number;
  쉬기: (ms: number) => Promise<void>;
}
const 기본판: 기다림판 = { 기다림_ms: 7.5 * 60_000, 쉬기: (ms) => new Promise((r) => setTimeout(r, ms)) };

/**
 * 한 번 부를 때 — 끝났으면 출력과 끝 코드, 안 띄웠으면 `명령` 을 뒤에 띄우고, 돌면 기다린다. 끝을 본 자리는 지워 다음 부름이 새로 띄운다
 * (어디까지 돌았나는 기록이 안다 — 다시 띄우면 남은 것만 돈다). 도중에 꺼졌으면(크레딧 → 구독으로 바꿀 때 에이전트가 자식 프로세스를 다 끈다) 3 이다.
 * 진행말은 아직 돌 때 뒤에 띄운 때부터 지금까지를 알리는 글이다(지금까지 난 Fail). 없으면 안 붙인다
 */
export async function 뒤돌기(결과폴더: string, 이름: string, 열쇠: string, 명령: readonly string[], 머리: string, 띄움: { env?: NodeJS.ProcessEnv; cwd?: string } = {}, 판: 기다림판 = 기본판, 진행말: (부터: number) => string | null = () => null): Promise<number> {
  const 자리 = 뒤자리(결과폴더, 이름);
  // 다른 폴더로 부르면 앞 것의 결과를 이번 것으로 돌려주지 않는다 — 앞 것을 먼저 받게 한다(같은 폰에서 둘이 같이 돌지도 않는다)
  const 앞열쇠 = 글(자리.열쇠);
  if (existsSync(자리.pid) && 앞열쇠 !== 열쇠) {
    console.error(`${머리} 앞에 부른 ${앞열쇠 || '다른 것'} 돌려 보기를 아직 안 받았다 — 그 명령을 다시 불러 끝까지 받은 뒤 부른다`);
    return 2;
  }
  const 끝봄 = (): number | null => {
    if (!existsSync(자리.끝)) return null;
    const 코드 = Number(글(자리.끝));
    const 낸것 = 글(자리.로그);
    if (낸것 !== '') console.log(낸것);
    rmSync(자리.폴더, { recursive: true, force: true });
    // 4 는 준비 실패다(authoring-run3-prep-hold). 2 로 바꾸면 디바이스 문제로 읽혀 다시 할당한다
    return Number.isInteger(코드) && 코드 >= 0 && 코드 <= 4 ? 코드 : 2;
  };
  const 이미 = 끝봄();
  if (이미 !== null) return 이미;
  if (!existsSync(자리.pid)) {
    mkdirSync(자리.폴더, { recursive: true });
    const 로그 = openSync(자리.로그, 'w');
    // sh 가 끝 코드를 파일로 남긴다 — 다음 부름은 이 명령의 자식이 아니라 코드를 못 받는다. setsid 로 띄워 이 명령이 끝나도 산다
    const 몸 = spawn('sh', ['-c', '"$@"; echo $? > "$0.tmp" && mv "$0.tmp" "$0"', 자리.끝, ...명령], { detached: true, stdio: ['ignore', 로그, 로그], ...띄움 });
    closeSync(로그);
    if (몸.pid === undefined) {
      rmSync(자리.폴더, { recursive: true, force: true });
      console.error(`${머리} 뒤에 못 띄웠다`);
      return 2;
    }
    몸.unref();
    writeFileSync(자리.열쇠, 열쇠);
    writeFileSync(자리.pid, String(몸.pid));
    console.log(`${머리} 뒤에 띄웠다 — 끝날 때까지 폰 · PC 와 CLI 세션을 건드리지 않는다`);
  }
  const pid = Number(글(자리.pid));
  const 시작 = Date.now();
  while (Date.now() - 시작 < 판.기다림_ms) {
    const 끝 = 끝봄();
    if (끝 !== null) return 끝;
    if (!우리것인가(pid, 자리.끝)) {
      // 끝 파일을 쓰기 직전에 꺼졌을 수도 있다 — 한 번 더 본다
      const 다시 = 끝봄();
      if (다시 !== null) return 다시;
      const 마지막 = 글(자리.로그).split('\n').slice(-5).join('\n');
      rmSync(자리.폴더, { recursive: true, force: true });
      console.log(`${머리} 뒤에서 돌던 것이 도중에 꺼졌다 — 같은 명령을 다시 부르면 남은 것만 다시 띄운다\n${마지막}`);
      return 3;
    }
    await 판.쉬기(2_000);
  }
  const 마지막 = 글(자리.로그).split('\n').at(-1) ?? '';
  const 진행 = 진행말(statSync(자리.pid).mtimeMs);
  console.log(`${머리} 아직 돈다(케이스 한도까지 기다린다) — 같은 명령을 다시 부른다. 그동안 폰 · PC 와 CLI 세션을 건드리지 않는다${마지막 === '' ? '' : `. 마지막 줄: ${마지막}`}${진행 === null ? '' : `\n${진행}`}`);
  return 3;
}

/**
 * 에이전트가 작성 끝에 부른다 — 자식 uid 를 따로 두지 않은 맥(자식거두기가 아무것도 안 끈다)에서 뒤에 띄운 돌려 보기가 폰을 놓은 뒤에도 누르지 않게.
 * 서버(자식 uid)에서는 부르지 않는다 — 자식이 쓴 pid 파일로 root 가 남의 프로세스를 끌 수 있다
 */
export function 뒤돌기끄기(결과폴더: string): void {
  for (const 이름 of ['게임', '앱']) {
    const 자리 = 뒤자리(결과폴더, 이름);
    const pid = Number(글(자리.pid));
    if (!우리것인가(pid, 자리.끝)) continue;
    try {
      // setsid 로 띄워 pid 가 묶음 번호다 — 묶음째 끈다(sh 와 그 아래 Playwright)
      process.kill(-pid, 'SIGKILL');
    } catch {
      // 이미 꺼졌다
    }
  }
}
