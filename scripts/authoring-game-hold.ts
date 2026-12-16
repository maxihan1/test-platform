// 게임 작성 AI 가 단계마다 디바이스를 할당하는 명령 — 작성에 쓸 디바이스를 선택했으면 주 디바이스(맨 처음 선택한 것)부터 할당한다 (작성 §3.6 "★ 멀티 디바이스" "주 디바이스와 서브 디바이스" · AFX-F10-01 3-2)
// 게임은 단계마다 할당 · 반납한다. 주가 다른 실행에 쓰이는 중이면 10분 기다린 뒤 다음 디바이스로 간다. 바로 넘어가면 단계마다 주가 달라져 Fail 누적 · 다시 보기의 기준이 흔들렸다(MDA #16248)
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { 고른폰들, 주기다림_ms } from './authoring-phone-farm.js';
import { 사건적기 } from './authoring-phone-plan.js';
import { 대기더하기 } from './authoring-test-fix-budget.js';

/** control-cli(v0.25.0~)가 사용 시작을 VISION 이 409 로 거절했을 때(다른 일이 쓰는 중 · 예약 · 끊김 등) 주는 종료 코드. 아무것도 할당하지 않았다 */
export const 사용중거절 = 3;

type 할당환경 = { AUTHORING_DEVICES?: string | undefined; PLATFORM_DEVICE_UDID?: string | undefined; AUTHORING_GATE3_DIR?: string | undefined };

/** 주를 기다리는 자리 — 한 번 부를 때 90초까지만 기다려 AI 셸 명령의 기본 제한 시간(2분) 안에 끝난다. 처음 거절 시각은 작업 폴더 파일로 부름을 넘어 센다 */
export interface 기다림 {
  폴더: string;
  지금: () => number;
  쉬기: (ms: number) => void;
}
const 한번기다림_ms = 90_000;
const 다시봄_ms = 15_000;
// 부름 사이가 이보다 길면 앞 단계가 남긴 기록이다 — AI 는 3 을 받으면 바로 다시 부른다. 옛 기록으로 다음 단계의 기다림이 짧아지지 않게
const 끊긴부름_ms = 3 * 60_000;
const 기다림파일 = (폴더: string) => join(폴더, '.control-cli', 'main-wait');
/** 처음 거절 시각 — 기록("<처음 거절> <마지막 부름>")의 마지막 부름이 3분 안이면 그 기록의 것, 아니면 지금 */
const 처음거절 = (파일: string, 지금: number): number => {
  try {
    const [시작, 마지막] = readFileSync(파일, 'utf8').trim().split(' ').map(Number);
    return 시작 !== undefined && 마지막 !== undefined && 시작 <= 지금 && 지금 - 마지막 < 끊긴부름_ms ? 시작 : 지금;
  } catch {
    return 지금;
  }
};
const 기본기다림 = (): 기다림 => ({ 폴더: process.cwd(), 지금: Date.now, 쉬기: (ms) => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms) });

/**
 * control-cli hold 에 줄 --udid 순서. undefined 는 --udid 없이(VISION 이 빈 폰을 고른다 · PC 는 조건 할당).
 * 에이전트가 PLATFORM_DEVICE_UDID 를 줬으면(작성 컨테이너를 다시 켜기 전의 에이전트) 그 값만 쓴다. control-cli 의 open 이 held 기록보다 그 값을 먼저 읽어서, 다른 디바이스를 할당하면 AI 가 할당하지 않은 디바이스에 연결한다(release 는 v0.25.0 부터 held 기록 · 번호표로만 반납한다)
 */
export function 할당차례(env: 할당환경, pc: boolean): (string | undefined)[] {
  const 고른 = pc || env.PLATFORM_DEVICE_UDID ? [] : 고른폰들(env.AUTHORING_DEVICES);
  return 고른.length === 0 ? [undefined] : 고른;
}

/**
 * 한 대만 선택한 게임은 거절되면 바로 3 으로 끝나 AI 가 다시 부른다. 그 사이도 디바이스 할당 대기라 테스트 수정 예산에서 뺀다 (도메인/BTS §3.12 "테스트 수정 묶음" 4).
 * 앞 거절 시각을 작업 폴더 파일로 넘겨 다음 부름이 그 뒤 흐른 시간을 더한다. 3분 넘은 기록은 다른 단계 것이라 안 센다
 */
const 혼자파일 = (폴더: string) => join(폴더, '.control-cli', 'alone-wait');
function 혼자거절읽기(w: 기다림): number | null {
  try {
    const 때 = Number(readFileSync(혼자파일(w.폴더), 'utf8').trim());
    return Number.isFinite(때) && w.지금() - 때 < 끊긴부름_ms ? 때 : null;
  } catch {
    return null; // 기록이 없으면 앞 거절이 없다
  }
}
function 혼자대기적기(env: 할당환경, w: 기다림, 앞: number | null, 코드: number): number {
  if (앞 !== null) 대기더하기(env.AUTHORING_GATE3_DIR, w.지금() - 앞);
  rmSync(혼자파일(w.폴더), { force: true });
  if (코드 === 사용중거절) {
    mkdirSync(join(w.폴더, '.control-cli'), { recursive: true });
    writeFileSync(혼자파일(w.폴더), String(w.지금()));
  }
  return 코드;
}

/**
 * 할당한다 — 0 이면 할당했다. 거절은 control-cli 가 이유를 찍는다. 할당 기록이 있는지는 지침대로 AI 가 먼저 본다(control-cli hold 와 같다).
 * 사용 중 거절(종료 코드 3)이면 주는 처음 거절부터 10분까지 기다리고(한 번 부를 때 90초 · 넘으면 3 으로 끝나 다시 부르게 한다), 그 뒤 선택한 다음 디바이스로 간다.
 * 서브를 할당하면 결과 요약에 싣게 나누기 사건 "주전환" 을 남긴다. 토큰 · 주소 · 닿지 못함 같은 실패는 다음 디바이스도 같아 거기서 멈춘다 (LEFT-F1-14)
 */
export function 게임할당(env: 할당환경, 인자: readonly string[], 부르기: (인자: string[]) => number, w: 기다림 = 기본기다림()): number {
  // --udid · --minutes 를 조용히 버리면 AI 가 고른 것과 다른 디바이스 · 시간으로 할당한다
  if (인자.some((x) => x !== '--pc')) {
    console.error('이 명령은 --pc 만 받는다 — 디바이스를 정해 할당할 때는 `npx control-cli hold --udid <번호> --minutes 30` 을 부른다');
    return 2;
  }
  const pc = 인자.includes('--pc');
  const 차례 = 할당차례(env, pc);
  const 할당 = (폰: string | undefined) => 부르기(['hold', '--minutes', '30', ...(pc ? ['--pc'] : []), ...(폰 === undefined ? [] : ['--udid', 폰])]);
  const [주, ...서브] = 차례;
  // 한 번 부르는 시간은 첫 할당 앞부터 센다 — 셸 제한 시간(2분)을 넘겨 할당 도중에 꺼지지 않게
  const 이번끝 = w.지금() + 한번기다림_ms;
  const 혼자앞 = 서브.length === 0 ? 혼자거절읽기(w) : null;
  let 코드 = 할당(주);
  if (서브.length === 0) return 혼자대기적기(env, w, 혼자앞, 코드);
  const 파일 = 기다림파일(w.폴더);
  if (코드 !== 사용중거절) {
    rmSync(파일, { force: true });
    return 코드;
  }
  const 시작 = 처음거절(파일, w.지금());
  // 거절할 때마다 적는다 — 셸이 도중에 끊어도 다음 부름이 10분을 이어서 센다
  const 적기 = () => {
    mkdirSync(join(w.폴더, '.control-cli'), { recursive: true });
    writeFileSync(파일, `${시작} ${w.지금()}\n`);
  };
  적기();
  while (w.지금() - 시작 < 주기다림_ms) {
    if (w.지금() + 다시봄_ms >= 이번끝) {
      console.error(`주 디바이스 ${주} 를 기다리는 중(${Math.floor((w.지금() - 시작) / 60_000)}분 / ${주기다림_ms / 60_000}분) — 같은 명령을 다시 부른다. 그 뒤에는 다음 디바이스로 간다`);
      return 사용중거절;
    }
    대기더하기(env.AUTHORING_GATE3_DIR, 다시봄_ms); // 쉬기 전에 적는다 — 테스트 수정 예산 감시가 기다리는 도중에 세션을 끊지 않게 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
    w.쉬기(다시봄_ms);
    코드 = 할당(주);
    if (코드 !== 사용중거절) {
      rmSync(파일, { force: true });
      return 코드;
    }
    적기();
  }
  for (const 폰 of 서브) {
    코드 = 할당(폰);
    if (코드 === 사용중거절) continue;
    if (코드 === 0) {
      rmSync(파일, { force: true });
      console.error(`주 디바이스 ${주} 가 ${주기다림_ms / 60_000}분 동안 쓰이는 중이라 ${폰} 로 전환했다 — 결과 요약에 남긴다`);
      if (env.AUTHORING_GATE3_DIR) 사건적기(env.AUTHORING_GATE3_DIR, '주전환', [`${주} → ${폰}`]);
    }
    return 코드;
  }
  // 기록을 남겨 다음 부름이 10분을 다시 기다리지 않고 주를 한 번 본 뒤 바로 서브로 간다
  적기();
  console.error(`선택한 디바이스 ${차례.length}대 모두 할당하지 못했다 — 위 거절 이유를 본다`);
  return 코드;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(게임할당(process.env, process.argv.slice(2), (인자) => spawnSync('npx', ['control-cli', ...인자], { stdio: 'inherit' }).status ?? 1));
}
