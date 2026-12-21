// 기기 성능 실행의 엔진 부분 — 기록기 켜기 · 5초마다 새 줄 받기 · Appium · 게임 케이스 조작 · 닫기 (도메인/성능 §7 「PERF-F1-08 이 연 통로」)
// 도는 실행은 이 파일의 자기 Map 에 둔다 — 부하 에이전트가 없어 engine 의 도는것(에이전트 일 목록)에 들지 않는다

import { rm } from 'node:fs/promises';
import { join } from 'node:path';

import { 빌드링크 } from '../execution/buildFile.js';
import { 엔진칸 } from '../execution/engineField.js';
import { 실행표시 } from '../execution/farmToken.js';
import { 기본제한ms } from '../execution/location.js';
import { artifactsDir } from '../execution/routes.js';
import { PC를놓는다 } from '../execution/phone.js';
import { abortRunner, 보낸다 } from '../execution/runner.js';
import { type 도는단위, type 단위답, 답풀기, 알릴말 } from './deviceProc.js';
import { type 기록기, 로컬기록기, 팜기록기 } from './deviceRecorder.js';
import { PC잡기, PC준비, 읽은뒤, type 조작재료, 조작재료읽기, 종류읽기, 폰빌드 } from './deviceRunPc.js';
import { 구간붙이기, 다시켜짐남기기, 줄넣기, type 구간표시 } from './deviceStore.js';
import type { 끝 } from './finish.js';
import * as 표 from './store.js';
import type { DeviceRunConfig } from './types.js';

// 간격 · 제한은 한 곳에 둔다 — 검사가 짧게 줄여 쓴다
export const 설정 = { 틱ms: 5000, 무소식ms: 30_000, 정리대기ms: 15_000 };
const 잡기남은분 = 10;

interface 기기상태 {
  index: number;
  serial: string;
  model: string;
  rec: 기록기;
  오프셋: number;
  본마지막: number;
  마지막줄: number;
  켰음: boolean;
  실행시간씀: boolean;
  사양씀: boolean;
  열알림: boolean;
  경고함: boolean;
  연장경고함: boolean; // 연장 거절은 틱마다 다시 부르니 경고는 연장이 다시 될 때까지 한 번만 남긴다 (LEFT-F1-16)
  구간들: 구간표시[];
  VISION설치: boolean; // 측정 전에 VISION 에 업로드한 빌드를 설치했고 아직 케이스 요청을 안 보냈다 — 첫 요청에 appInstalled 를 실어 kit 이 다시 지우고 깔지 않게 한다 (§3.9 "업로드한 빌드")
  끊김: boolean; 보냄: boolean; 다시켠: number[]; // 게임 케이스 측정은 켜진 게임에 붙고(keepGame attach) 앞 요청이 끊겼으면 다시 켠다(relaunch) — 끊겼나 · 보낸 적 있나 · 다시 켜진 회차 (§3.9 「게임을 한 번 켜고 이어 간다」)
}

interface 도는기기 {
  runId: number;
  cfg: DeviceRunConfig;
  startMs: number;
  devices: 기기상태[];
  ending: boolean;
  알림함: boolean;
  시작됨: boolean;
  시작약속: Promise<void>;
  타이머: NodeJS.Timeout | undefined;
  틱중: Promise<void> | null;
  조작: Promise<void> | null;
  보낸것: Set<number>;
  닫는중: Promise<void> | null;
  // 폰을 놓기 시작한 뒤 — 늦게 끝난 케이스가 닫힌 실행에 구간 · 로그를 쓰지 않게 한다
  놓는중: boolean;
  // PC 게임의 zip · 깐 게임 이름(폰이면 null) · PC 줄을 쥐었나 · 직접 플레이를 세기 시작한 때(PC 는 깔고 켠 뒤) — deviceRunPc.ts
  pc: { zip: string; 게임: string | null } | null;
  PC잡음: boolean;
  직접시작ms: number;
  onEnd: (runId: number, 끝: 끝) => void;
}

const 도는기기들 = new Map<number, 도는기기>();
export const 기기실행중인가 = (runId: number): boolean => 도는기기들.has(runId);
export const 기기지우기 = (runId: number): void => {
  도는기기들.delete(runId);
};

const 글 = (e: unknown) => (e instanceof Error ? e.message : String(e));
const 쉬기 = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const 경고 = (s: 도는기기, message: string) => 표.로그(s.runId, message, 'WARN').catch((e: unknown) => console.error('성능 실행 로그를 남기지 못했습니다', e));
const 초 = (s: 도는기기, ms: number) => Math.max(0, Math.floor((ms - s.startMs) / 1000));

// 직접 플레이는 측정 시간 + 5분을 넘는 가장 짧은 값, Appium · 게임 케이스는 120분 (§7 「팜 폰」)
function 잡을분(cfg: DeviceRunConfig): number {
  return cfg.drive === 'MANUAL' ? ([30, 60, 120].find((m) => m > cfg.durationSec / 60 + 5) ?? 120) : 120;
}

function 알리기(s: 도는기기, 끝: 끝): void {
  if (s.알림함) return;
  s.알림함 = true;
  s.onEnd(s.runId, 끝);
}

/** 대기열의 DEVICE 실행 하나를 시작한다. 맵에는 바로 올려 대기열이 같은 실행을 또 집지 않게 한다 */
export function 기기실행시작(run: 표.실행행, onEnd: 도는기기['onEnd']): Promise<void> {
  const cfg = run.config as unknown as DeviceRunConfig;
  const 로컬 = process.env.LOCAL_RUNNER_URL?.replace(/\/+$/, '') ?? '';
  const s: 도는기기 = {
    runId: run.id, cfg, startMs: Date.now(), ending: false, 알림함: false, 시작됨: false, 시작약속: Promise.resolve(), 타이머: undefined, 틱중: null,
    조작: null, 보낸것: new Set(), 닫는중: null, 놓는중: false, pc: null, PC잡음: false, 직접시작ms: Date.now(), onEnd,
    devices: cfg.devices.map((d, index) => ({
      index, serial: d.serial, model: d.model, rec: d.where === 'FARM' ? 팜기록기(d.serial) : 로컬기록기(d.serial, 로컬),
      오프셋: 0, 본마지막: -1, 마지막줄: Date.now(), 켰음: false, 실행시간씀: d.launchMs !== null, 사양씀: d.spec != null, 열알림: false, 경고함: false, 연장경고함: false, 구간들: [], VISION설치: false, 끊김: false, 보냄: false, 다시켠: [],
    })),
  };
  도는기기들.set(run.id, s);
  s.시작약속 = 시작하기(run, s).catch((e: unknown) => 알리기(s, { kind: 'ERROR', why: 글(e) }));
  return s.시작약속;
}

async function 시작하기(run: 표.실행행, s: 도는기기): Promise<void> {
  if (!(await 표.대기에서시작(run.id, 'RUNNING'))) {
    도는기기들.delete(run.id);
    return;
  }
  s.startMs = Date.now();
  const { cfg } = s;
  if (cfg.devices.some((d) => d.where === 'LOCAL') && (process.env.LOCAL_RUNNER_URL ?? '') === '') throw new Error('내 컴퓨터 러너(LOCAL_RUNNER_URL)가 연결되어 있지 않습니다');
  const { 게임, PC } = await 종류읽기(run.serviceId);
  if (PC) s.pc = await PC잡기(run, () => void (s.PC잡음 = true));
  const 폰 = PC ? { 빌드: null } : await 폰빌드(run.serviceId, run.env);
  // 내 컴퓨터 러너 폰은 VISION 설치 통로가 없어 그 폰에 있던 앱을 잰다 — 팜 폰과 다른 빌드일 수 있어 남겨 둔다 (§3.9 "업로드한 빌드")
  if (폰.apk !== undefined && cfg.devices.some((d) => d.where === 'LOCAL')) await 경고(s, `내 컴퓨터 러너 디바이스에는 업로드한 빌드 ${폰.빌드?.buildNo ?? ''} 를 설치하지 않습니다. 그 디바이스에 이미 설치된 앱을 측정합니다`);
  const 재료 = cfg.drive === 'MANUAL' ? null : await 조작재료읽기(run, cfg, s.pc !== null, 폰.빌드);
  const 표시 = await 실행표시(run.id, 'perf_run');
  if (s.ending) return;
  const 결과 = await Promise.allSettled(s.devices.map(async (d) => {
    await d.rec.켜기({ runId: run.id, package: cfg.package, game: 게임, intervalSec: cfg.intervalSec, record: cfg.record, holdMinutes: 잡을분(cfg), 표시, ...(폰.apk !== undefined && { apk: 폰.apk }) });
    d.켰음 = true;
    d.VISION설치 = 폰.apk !== undefined && d.rec.where === 'FARM';
    d.오프셋 = Math.max(0, Math.round((Date.now() - s.startMs) / 1000));
    if (s.pc !== null) await PC준비(s.runId, s.cfg.drive, s.pc, d);
    d.마지막줄 = Date.now();
  }));
  const 실패 = 결과.flatMap((x, i) => (x.status === 'rejected' ? [`${s.devices[i]?.model ?? ''}(${s.devices[i]?.serial ?? ''}): ${글(x.reason)}`] : []));
  if (실패.length > 0) throw new Error(`디바이스를 할당하거나 기록기를 켜지 못했습니다 — ${실패.join(' / ')}`);
  if (s.ending) return;
  s.시작됨 = true;
  s.직접시작ms = Date.now();
  await 표.로그(run.id, `기록기를 켰습니다 — ${s.devices.map((d) => d.model).join(', ')}`);
  s.타이머 = setInterval(() => void 틱(s), 설정.틱ms);
  s.타이머.unref();
  // 조작이 깨지면(DB · 러너) 기다리는 쪽이 없어 실행이 RUNNING 에 남는다 — 여기서 오류로 닫는다
  if (재료 !== null) s.조작 = Promise.all(s.devices.map((d) => 기기조작(s, d, 재료))).then(
    () => {
      if (!s.ending) 알리기(s, { kind: 'DONE' });
    },
    (e: unknown) => {
      if (!s.ending) 알리기(s, { kind: 'ERROR', why: `케이스를 실행하다 중단되었습니다 — ${글(e)}` });
    },
  );
}

/** 새 줄을 받아 넣는다. 실패는 그 기기만 한 번 경고하고 무소식 시간이 중단을 가른다 */
async function 읽기(s: 도는기기): Promise<void> {
  await Promise.all(s.devices.filter((d) => d.켰음).map(async (d) => {
    try {
      const r = await d.rec.새줄(d.본마지막);
      if (r.rows.length > 0) {
        await 줄넣기(s.runId, d.serial, d.model, d.오프셋, r.rows);
        d.본마지막 = Math.max(d.본마지막, ...r.rows.map((x) => x.sec));
        d.마지막줄 = Date.now();
        // 늦게 온 줄도 구간에 붙게, 새 줄이 닿는 구간만 다시 붙인다
        const 처음 = Math.min(...r.rows.map((x) => x.sec)) + d.오프셋;
        for (const g of d.구간들.filter((x) => x.toSec >= 처음)) await 구간붙이기(s.runId, d.serial, g);
      }
      await 읽은뒤(s.runId, d, r);
    } catch (e) {
      if (!d.경고함) {
        d.경고함 = true;
        await 경고(s, `${d.model} 측정값을 받지 못했습니다 — ${글(e)}`);
      }
    }
  }));
}

async function 틱(s: 도는기기): Promise<void> {
  if (s.ending || s.틱중 !== null) return;
  s.틱중 = (async () => {
    await 읽기(s);
    for (const d of s.devices) {
      const 끝 = d.rec.잡음끝();
      if (끝 === null || 끝 - Date.now() >= 잡기남은분 * 60_000) continue;
      const 됨 = await d.rec.늘리기().then(() => true, (e: unknown) => (d.연장경고함 ? false : 경고(s, `${d.model} 할당 시간을 늘리지 못했습니다 — ${글(e)}`).then(() => false)));
      d.연장경고함 = !됨;
    }
    const 조용 = s.devices.find((d) => Date.now() - d.마지막줄 > 설정.무소식ms);
    if (조용 !== undefined) {
      await 경고(s, `${조용.model} 에서 ${Math.round(설정.무소식ms / 1000)}초 넘게 측정값이 오지 않아 중단합니다`);
      알리기(s, { kind: 'STOP', stop: { reason: 'AGENT_LOST' } });
    } else if (s.cfg.drive === 'MANUAL' && Date.now() - (s.pc === null ? s.startMs : s.직접시작ms) >= s.cfg.durationSec * 1000) {
      알리기(s, { kind: 'DONE' });
    }
  })()
    .catch((e: unknown) => console.error(`기기 성능 실행 ${s.runId} 살피기가 깨졌습니다`, e))
    .finally(() => {
      s.틱중 = null;
    });
  await s.틱중;
}

let 보낸수 = 0;

async function 기기조작(s: 도는기기, d: 기기상태, 재료: 조작재료): Promise<void> {
  for (let loop = 1; loop <= s.cfg.repeat; loop++) {
    for (const u of 재료.단위들) {
      if (s.ending) return;
      await 단위보내기(s, d, loop, u, 재료);
    }
  }
}

/** 옛 형태 케이스는 하나씩, 테스트 프로시저는 케이스 전부를 요청 하나로 보낸다 (§3.9 「기기 성능」 「프로시저 안 케이스를 고르면 그 프로시저가 통째로 돈다」) */
async function 단위보내기(s: 도는기기, d: 기기상태, loop: number, u: 도는단위, { 줄, 빌드 }: 조작재료): Promise<void> {
  const historyId = Date.now() * 100 + (보낸수++ % 100);
  // 팜 폰은 기록기가 서버 계정(DEVICE_FARM_RUN_AS) 이름으로 잡았다 — Appium 세션도 같은 주인이어야 팜이 받는다 (러너 §5.2 「팜 토큰은 누른 사람 것이 먼저다」)
  const farmToken = await d.rec.팜토큰();
  // PC 는 깐 게임 이름을 app 으로 보내고 kit 이 VISION 에 끄고 켜 달라고 한다 (도메인/게임 §3.10 「윈도우 PC」). 폰은 고정한 빌드의 서명 주소를 요청마다 새로 만든다 — 측정이 서명 기한(1~2시간)보다 길 수 있다
  const [플랫폼, 앱] = s.pc === null ? (['android', 빌드링크(빌드, 줄.appPath)] as const) : (['windows', s.pc.게임] as const);
  const 공통 = {
    runId: 0, historyId, platform: 플랫폼, filePath: u.케이스들[0]!.filePath, baseUrl: 줄.baseUrl, udid: d.serial,
    ...(앱 !== null && { app: 앱 }), ...엔진칸(s.cfg.drive === 'GAME' ? 'GAME' : 'APP', 플랫폼, 줄.adminKey),
    ...(farmToken !== undefined && { farmToken }), ...(s.cfg.drive === 'GAME' && { keepGame: d.끊김 ? ('relaunch' as const) : ('attach' as const) }),
    ...(플랫폼 === 'android' && 앱 !== null && d.VISION설치 && { appInstalled: true as const }),
  };
  s.보낸것.add(historyId);
  const t0 = Date.now();
  let 답: 단위답;
  try {
    // 프로시저 한도는 케이스 한도의 합이다 — 러너 한도가 kit 이 케이스마다 거는 한도의 합보다 짧으면 러너가 먼저 끊어 kit 정리가 안 돈다 (러너 §5.2 「케이스별 한도」)
    const 원답 = await 보낸다({
      ...공통,
      ...(u.procId !== null && { procId: u.procId }),
      cases: u.케이스들.map(({ tcId, params, expected }) => ({ tcId, params, expected })),
      timeoutMs: 기본제한ms(플랫폼) * u.케이스들.length,
    });
    // 연결이 열린 요청(device 가 온다 — kit 이 빌드 맞추기를 마친 뒤에 남긴다)까지만 싣는다. 테스트 실행기가 거절했거나 닿지 못했으면 다음 요청에 다시 싣는다.
    // 그 뒤로는 안 싣는다 — 케이스가 도중에 다른 버전을 깔 수 있어 kit 이 설치 기록으로 본다
    if (원답.device !== undefined) d.VISION설치 = false;
    답 = 답풀기(원답);
  } finally {
    s.보낸것.delete(historyId);
    await rm(join(artifactsDir(), 'runs', '0', String(historyId)), { recursive: true, force: true }).catch(() => undefined);
  }
  const t1 = Date.now();
  if (s.놓는중) return;
  // 회차는 보낸 때부터 끝날 때까지, 구간 이름은 절차마다 걸린 시간으로 이어 붙인다.
  // 절차는 끝에서 거꾸로 놓는다 — 앞쪽엔 연결 · 앱 설치가 끼어 있어 보낸 때부터 세면 구간이 앞으로 밀린다
  const 표시: 구간표시[] = [{ loop, segment: null, fromSec: 초(s, t0), toSec: 초(s, t1) }];
  let 지남 = Math.max(t0, t1 - 답.steps.reduce((a, st) => a + st.durationMs, 0));
  for (const st of 답.steps) {
    표시.push({ loop, segment: `${st.tcId} · ${st.title}`, fromSec: 초(s, 지남), toSec: 초(s, 지남 + st.durationMs) });
    지남 += st.durationMs;
  }
  for (const g of 표시) {
    d.구간들.push(g);
    await 구간붙이기(s.runId, d.serial, g);
  }
  if (s.ending) return;
  await 다시켜짐남기기(s.runId, d, s.pc !== null, loop, u.procId ?? u.케이스들[0]!.tcId, 답).catch((e: unknown) => 경고(s, `${d.model} ${loop}회차 게임 다시 켜짐을 남기지 못했습니다 — ${글(e)}`));
  for (const 말 of 알릴말(d.model, loop, 답)) await 경고(s, 말);
}

async function 정리(s: 도는기기): Promise<void> {
  if (s.타이머 !== undefined) clearInterval(s.타이머);
  await s.시작약속.catch(() => undefined);
  for (const id of s.보낸것) await abortRunner(id);
  if (s.조작 !== null) await Promise.race([s.조작.catch(() => undefined), 쉬기(설정.정리대기ms)]);
  if (s.틱중 !== null) await s.틱중;
  if (s.시작됨) {
    await 읽기(s);
    for (const d of s.devices) for (const g of d.구간들) await 구간붙이기(s.runId, d.serial, g).catch((e: unknown) => 경고(s, `구간을 붙이지 못했습니다 — ${글(e)}`));
  }
  s.놓는중 = true;
  for (const d of s.devices) {
    const 폴더 = join(artifactsDir(), 'perf', String(s.runId), d.serial);
    if (s.시작됨 && s.cfg.record) await d.rec.파일받기(폴더, d.오프셋).catch((e: unknown) => 경고(s, `${d.model} 녹화를 받지 못했습니다 — ${글(e)}`));
    await d.rec.놓기().catch((e: unknown) => 경고(s, `${d.model} 을 반납하지 못했습니다 — ${글(e)}`));
  }
  if (s.PC잡음) PC를놓는다();
  s.PC잡음 = false;
}

/**
 * 끝내기가 부른다 — 기록기를 닫고 폰을 놓는다. 이 호출이 닫기를 맡았으면 true, 다른 호출이 이미 닫고 있으면 그것을 기다린 뒤 false.
 * 이 실행이 맵에 없으면(대기 중 중단) 할 일이 없어 true. 던지지 않는다
 */
export async function 기기닫기(runId: number): Promise<boolean> {
  const s = 도는기기들.get(runId);
  if (s === undefined) return true;
  if (s.닫는중 !== null) {
    await s.닫는중;
    return false;
  }
  s.ending = true;
  s.닫는중 = 정리(s).catch((e: unknown) => console.error(`기기 성능 실행 ${runId} 정리가 깨졌습니다`, e));
  await s.닫는중;
  return true;
}
