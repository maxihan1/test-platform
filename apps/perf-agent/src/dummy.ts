// 더미 클라이언트 일 — zip 을 받아 풀고 명령을 띄워 표준 출력 줄을 1초 숫자로 묶어 보낸다 (도메인/성능 §3.9 「게임 서버 부하」 · §5.4)

import { spawn, type ChildProcess } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import type { ReadableStream as WebStream } from 'node:stream/web';
import { pipeline } from 'node:stream/promises';

import type { AgentConfig } from './agent.js';
import { DummySeconds, parseStages } from './dummySeconds.js';
import { hostProblem, pumpSeconds } from './sendLoop.js';
import type { DoneBody, Job, LoadSecond } from './types.js';

// 끝낼 때 SIGTERM 을 먼저 보내고 이만큼 기다려도 살아 있으면 SIGKILL 이다
const KILL_GRACE_MS = 5_000;

function killGroup(pid: number, sig: NodeJS.Signals): void {
  try {
    process.kill(-pid, sig);
  } catch {
    // 이미 끝난 묶음이다
  }
}

export interface DummyCtx {
  cfg: AgentConfig;
  localStart: (job: Job) => number;
  pause: (ms: number) => Promise<void>;
  send: (runId: number, body: LoadSecond) => Promise<{ stop: boolean } | null>;
}

async function download(ctx: DummyCtx, id: number, to: string, signal: AbortSignal): Promise<void> {
  const res = await fetch(`${ctx.cfg.url}/api/perf/agent/dummy-clients/${id}`, { headers: { authorization: `Bearer ${ctx.cfg.token}` }, signal });
  if (!res.ok || !res.body) throw new Error(`더미 클라이언트를 받지 못했습니다 — ${res.status}`);
  await pipeline(Readable.fromWeb(res.body as unknown as WebStream), createWriteStream(to));
}

// Info-ZIP unzip 은 경고만 있으면 1 로 끝난다 — 파일은 풀렸으니 통과시킨다
function unzip(ctx: DummyCtx, zip: string, to: string): Promise<string | null> {
  const [cmd = 'unzip', ...pre] = ctx.cfg.unzip ?? ['unzip'];
  return new Promise((resolve) => {
    const err: string[] = [];
    const child = spawn(cmd, [...pre, '-q', '-o', zip, '-d', to], { stdio: ['ignore', 'ignore', 'pipe'] });
    child.stderr.on('data', (c: Buffer) => err.push(String(c)));
    child.on('error', (e) => resolve(e.message));
    child.on('close', (code) => resolve(code === 0 || code === 1 ? null : `unzip 이 ${String(code)} 로 종료됐습니다 — ${err.join('').trim().slice(-500)}`));
  });
}

// zip 을 받아 푼다. 못 하면 그 이유 — 던지지 않는다. 받는 동안 1초 숫자를 보내는 고리가 이 끝을 기다린다
async function prepare(ctx: DummyCtx, id: number, dir: string, app: string, signal: AbortSignal): Promise<string | null> {
  try {
    await mkdir(app);
    await download(ctx, id, join(dir, 'client.zip'), signal);
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
  const 풀기오류 = await unzip(ctx, join(dir, 'client.zip'), app);
  return 풀기오류 === null ? null : `더미 클라이언트 압축을 풀지 못했습니다 — ${풀기오류}`;
}

export async function runDummy(ctx: DummyCtx, job: Job): Promise<DoneBody> {
  const spec = job.dummyClient;
  if (spec === undefined) return { status: 'ERROR', reason: '더미 클라이언트 정보가 없는 일입니다' };
  const 막힘 = hostProblem(job);
  if (막힘 !== null) return { status: 'ERROR', reason: 막힘 };

  const dir = await mkdtemp(join(ctx.cfg.workDir, `dummy-${job.runId}-`));
  try {
    const app = join(dir, 'app');
    // 에이전트 환경(AGENT_TOKEN)은 물려주지 않는다 — 회사가 만든 프로그램이 읽는다
    const env: Record<string, string> = { PATH: process.env.PATH ?? '/usr/local/bin:/usr/bin:/bin', HOME: process.env.HOME ?? '/tmp', ...job.env };
    const startMs = ctx.localStart(job);
    const seconds = new DummySeconds(startMs, parseStages(job.env.QAHUB_STAGES, spec.users, job.durationSec));
    const errTail: string[] = [];
    let child: ChildProcess | undefined;
    // 띄우기 전에 멈추라는 답이 오면 받던 zip 을 끊는다
    const 받기끊기 = new AbortController();
    let idleDone: () => void = () => 받기끊기.abort();
    let killTimer: NodeJS.Timeout | undefined;
    const terminate = () => {
      const pid = child?.pid;
      if (pid === undefined) return idleDone();
      killGroup(pid, 'SIGTERM');
      killTimer ??= setTimeout(() => killGroup(pid, 'SIGKILL'), KILL_GRACE_MS);
    };
    let stopping = false;
    const send = async (s: LoadSecond): Promise<boolean> => {
      const res = await ctx.send(job.runId, s);
      if (res?.stop && !stopping) {
        stopping = true;
        terminate();
      }
      return res !== null;
    };

    let next = 0;
    // 할당분이 0 이면 받지도 띄우지도 않는다 — 빈 1초 숫자만 실행 시간 동안 보내 연락을 지킨다
    if (spec.users > 0) {
      // 받기 · 풀기가 startAt 을 넘기면 그동안도 빈 1초 숫자를 보낸다 — 실행 중에는 그것만 연락이라 안 보내면 30초 뒤 AGENT_LOST 다(§5.4)
      // 그 초들의 사용자 수는 0 이다 — 아직 아무도 붙지 않았다
      const signal = ctx.cfg.signal ? AbortSignal.any([ctx.cfg.signal, 받기끊기.signal]) : 받기끊기.signal;
      const prepared = prepare(ctx, spec.id, dir, app, signal);
      next = await pumpSeconds(startMs, seconds, prepared, (s) => send({ ...s, vus: 0 }));
      const 준비오류 = await prepared;
      // 받는 동안 QA Hub 가 멈추라고 했으면 띄우지 않는다
      if (stopping) return { status: 'OK' };
      if (ctx.cfg.signal?.aborted) return { status: 'ERROR', reason: '에이전트가 꺼졌습니다' };
      if (준비오류 !== null) return { status: 'ERROR', reason: 준비오류 };
      // 실행 시간이 다 지나서야 받았으면 대상 서버에 부하를 걸지 않는다
      if (Date.now() >= startMs + job.durationSec * 1000) return { status: 'ERROR', reason: '더미 클라이언트를 받는 동안 실행 시간이 종료됐습니다' };
      if (job.accountsCsv) {
        env.QAHUB_ACCOUNTS_CSV = join(dir, 'accounts.csv');
        await writeFile(env.QAHUB_ACCOUNTS_CSV, job.accountsCsv, { mode: 0o600 });
      }
    }

    await ctx.pause(startMs - Date.now());
    if (ctx.cfg.signal?.aborted) return { status: 'ERROR', reason: '에이전트가 꺼졌습니다' };

    const exited = new Promise<number | null>((resolve) => {
      idleDone = () => resolve(0);
      if (spec.users <= 0) return;
      // 새 프로세스 묶음으로 띄워 끝낼 때 sh 밑에 달린 손자까지 한꺼번에 끊는다
      child = spawn('sh', ['-c', spec.command], { cwd: app, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
      child.on('close', resolve);
      child.on('error', (e) => {
        errTail.push(e.message);
        resolve(null);
      });
      createInterface({ input: child.stdout! }).on('line', (line) => seconds.add(line));
      createInterface({ input: child.stderr! }).on('line', (line) => {
        errTail.push(line);
        if (errTail.length > 10) errTail.shift();
      });
    });

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      terminate();
    }, Math.max(0, startMs + job.durationSec * 1000 - Date.now()));
    ctx.cfg.signal?.addEventListener('abort', terminate, { once: true });

    next = await pumpSeconds(startMs, seconds, exited, send, next);
    // 실행 시간이 다 돼 끊었으면 줄이 없던 마지막 초들도 계획 사용자 수와 함께 보낸다 — 그래야 결과 화면의 최대 동시 사용자가 계획과 같다
    while (timedOut && next < job.durationSec && (await send(seconds.take(next)))) next += 1;
    clearTimeout(timer);
    clearTimeout(killTimer);
    ctx.cfg.signal?.removeEventListener('abort', terminate);
    // sh 가 먼저 끝나도 손자가 남아 대상 서버를 계속 두드리지 않게 묶음을 마저 끊는다
    if (child?.pid !== undefined) killGroup(child.pid, 'SIGKILL');

    const exitCode = await exited;
    if (ctx.cfg.signal?.aborted && !stopping) return { status: 'ERROR', reason: '에이전트가 꺼졌습니다' };
    if (stopping || timedOut || exitCode === 0) return { status: 'OK' };
    return { status: 'ERROR', reason: `더미 클라이언트가 ${String(exitCode)} 로 종료됐습니다${errTail.length ? ` — ${errTail.join(' / ').slice(-1000)}` : ''}` };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
