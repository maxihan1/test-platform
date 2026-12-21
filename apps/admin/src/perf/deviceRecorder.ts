// 기기 성능 기록기 — 팜 폰과 내 컴퓨터 러너 폰을 한 형태(켜기 · 새 줄 · 파일 받기 · 놓기)로 다룬다 (도메인/러너 「기기 측정 — 팜 폰 · 내 컴퓨터 러너」)

import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readdir, rename, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';

import { 볼륨파일 } from '../artifactFile.js';
import { type 요청표시, 새번호표, 팜머리, 팜주소 } from '../execution/farm.js';
import { 서버팜토큰 } from '../execution/farmToken.js';
import { 러너머리 } from '../execution/runnerAddr.js';

export interface 기기줄원본 {
  sec: number;
  fps: number | null;
  jankPct: number | null;
  /** 내 컴퓨터 러너가 싣는다. 팜이 아직 안 주면 없다 */
  freezeCount?: number | null;
  cpu: number | null;
  memMb: number | null;
  tempC: number | null;
  batteryPct: number | null;
  /** 아래 넷은 받은 그대로다 — 저장할 때 거른다(deviceStore 줄넣기). 내 컴퓨터 러너 줄에는 gpu · vramMb 키가 없다 */
  frameHist?: unknown;
  thermalStatus?: unknown;
  gpu?: unknown;
  vramMb?: unknown;
}

/** VISION PC 가 /perf 응답에 싣는 사양 (러너 「기기 측정 — VISION PC」) */
export interface PC사양 {
  cpu: string;
  gpu: string;
  resolution: string;
}

export interface 읽음 {
  rows: 기기줄원본[];
  launchMs: number | null;
  /** VISION PC 만 */
  spec: PC사양 | null;
}

const 사양읽기 = (v: unknown): PC사양 | null => {
  const x = v as Partial<Record<keyof PC사양, unknown>> | null;
  return x !== null && typeof x === 'object' && typeof x.cpu === 'string' && typeof x.gpu === 'string' && typeof x.resolution === 'string'
    ? { cpu: x.cpu.slice(0, 200), gpu: x.gpu.slice(0, 200), resolution: x.resolution.slice(0, 50) }
    : null;
};

export interface 켜기옵션 {
  runId: number;
  /** VISION PC 는 빈 글이다 — PC 에이전트가 자기가 켠 게임 프로세스를 잰다 */
  package: string;
  /** 게임이면 앱 실행 시간을 SDK ping 첫 답까지로 잰다. 안 실으면 VISION Android 도 스플래시까지(am start -W)로 잰다(Devicefarm ADR-060 §8). VISION PC 는 에이전트가 스스로 SDK 로 잰다 */
  game: boolean;
  intervalSec: number;
  record: boolean;
  /** 팜이 폰을 잡아 둘 분 */
  holdMinutes: number;
  /** 팜만 — 사용 시작 본문의 요청한 사람 · 용도 (러너 §5.2 "요청한 사람 · 용도") */
  표시?: 요청표시;
  /** 팜 폰만 — 측정을 켜기 전에 설치할 빌드(볼륨의 APK 경로나 회사 저장소 주소). 없으면 폰에 이미 있는 앱을 잰다 */
  apk?: string;
}

export interface 기록기 {
  readonly where: 'FARM' | 'LOCAL';
  readonly serial: string;
  /** 팜만 — 잡기가 끝나는 시각(ms). 모르면 null */
  잡음끝(): number | null;
  /** 팜만 — 폰을 잡은 주인의 토큰. Appium 세션도 이것으로 열어야 팜이 받는다. 내 컴퓨터 러너는 undefined */
  팜토큰(): Promise<string | undefined>;
  켜기(o: 켜기옵션): Promise<void>;
  새줄(since: number): Promise<읽음>;
  늘리기(): Promise<void>;
  /** 녹화 조각을 폴더에 받는다. 이름의 숫자에 오프셋(실행 기준 초)을 더해 쓴다 */
  파일받기(폴더: string, 오프셋: number): Promise<void>;
  놓기(): Promise<void>;
}

export const 녹화이름 = /^rec-(\d+)\.mp4$/;
const 팜제한ms = 10_000;
const 켜기제한ms = 60_000;
const 파일제한ms = 120_000;
const 설치제한ms = 10 * 60_000;

// 팜이 주는 시각은 숫자(ms)나 ISO 글자일 수 있다
function 시각ms(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const t = Date.parse(v);
    return Number.isNaN(t) ? null : t;
  }
  return null;
}

// VISION 은 할당 · 연장 · 반납 답과 오류를 { value } 로 감싼다(거절 { refused } · 오류 { error: 코드, message: 문장 }). 측정값 · 녹화(/perf · /perf/files)의 200 답만 감싸지 않는다.
// 내 컴퓨터 러너는 감싸지 않는다 ({ error: 코드, detail: 문장 })
const 풀기 = (몸: unknown): unknown => (몸 as { value?: unknown } | null)?.value ?? 몸;

async function 거절문장(res: Response): Promise<string> {
  const 몸 = 풀기(await res.json().catch(() => null)) as { refused?: unknown; detail?: unknown; message?: unknown; error?: unknown } | null;
  const 까닭 = [몸?.refused, 몸?.detail, 몸?.message, 몸?.error].find((x) => typeof x === 'string');
  return typeof 까닭 === 'string' ? 까닭 : `HTTP ${res.status}`;
}

export function 팜기록기(serial: string, 부르기: typeof fetch = fetch): 기록기 {
  const 주소 = () => {
    const 팜 = 팜주소();
    if (팜 === undefined) throw new Error('Device VISION(DEVICE_FARM_URL)이 연결되어 있지 않습니다');
    return `${팜}/api/devices/${encodeURIComponent(serial)}`;
  };
  let 시도함 = false;
  let 끝: number | null = null;
  let 분 = 120;
  // 사용 시작 · 연장 · 반납에 같은 값을 싣는다. 같은 계정의 다른 일이 쓰는 디바이스는 VISION 이 반납을 거절한다 (러너 §5.2 "번호표")
  const 번호표 = 새번호표();
  // 주인은 늘 서버 계정(DEVICE_FARM_RUN_AS)이다 — 팜은 잡은 사람과 측정값 · 녹화 · 놓기를 부르는 사람이 같아야 받는다 (러너 §5.2 「팜 토큰은 누른 사람 것이 먼저다」).
  // 부를 때마다 다시 고른다 — 대신 PAT 는 3시간이라 늘려 가며 긴 측정은 켤 때 토큰이 도중에 끝난다. 못 받으면 앞 토큰을 쓴다
  let 토큰: string | undefined;
  const 머리 = async (): Promise<Record<string, string>> => {
    토큰 = (await 서버팜토큰()) ?? 토큰;
    return 팜머리(process.env, 토큰);
  };

  // 올린 APK 는 볼륨 파일을, 회사 저장소 주소는 받아 오며 흘려보낸다 — 1GB 까지라 메모리에 올리지 않는다
  async function 빌드설치(apk: string): Promise<void> {
    const 원본 = /^https?:\/\//.test(apk) ? await 부르기(apk, { signal: AbortSignal.timeout(설치제한ms) }) : null;
    if (원본 !== null && (!원본.ok || 원본.body === null)) throw new Error(`빌드를 받지 못했습니다: HTTP ${원본.status}`);
    // 크기를 알면 싣는다 — VISION 이 다 받기 전에 상한(1GB)으로 거절할 수 있게. 저장소가 길이를 안 주면 chunked 로 보낸다
    const 길이 = 원본 === null ? String((await stat(apk)).size) : 원본.headers.get('content-length');
    const res = await 부르기(`${주소()}/install`, {
      method: 'POST',
      headers: { 'content-type': 'application/vnd.android.package-archive', ...(길이 !== null && { 'content-length': 길이 }), ...(await 머리()) },
      body: 원본?.body ?? (Readable.toWeb(createReadStream(apk)) as ReadableStream),
      duplex: 'half',
      signal: AbortSignal.timeout(설치제한ms),
    } as RequestInit);
    if (!res.ok) throw new Error(`Device VISION 이 빌드를 설치하지 않았습니다: ${await 거절문장(res)}`);
  }

  // 할당 끝을 VISION 시계 차이로 이 서버 시각에 옮긴다. 못 읽으면 null
  function 끝읽기(몸: unknown): number | null {
    const held = (몸 as { held?: { until?: unknown; now?: unknown } } | null)?.held;
    const until = 시각ms(held?.until);
    const now = 시각ms(held?.now);
    return until !== null && now !== null ? Date.now() + (until - now) : null;
  }

  return {
    where: 'FARM',
    serial,
    잡음끝: () => 끝,
    // 러너는 자기 토큰을 같은 팜 호스트에만 싣는다 — 서버 계정을 못 고른 설치도 잡은 DEVICE_FARM_TOKEN 을 그대로 넘긴다 (러너 §5.2)
    async 팜토큰() {
      await 머리();
      return 토큰 ?? (process.env.DEVICE_FARM_TOKEN || undefined);
    },
    async 켜기(o) {
      분 = o.holdMinutes;
      const 할당 = async (perf: boolean) => {
        let res: Response;
        try {
          res = await 부르기(`${주소()}/hold`, {
            method: 'POST', headers: { 'content-type': 'application/json', ...(await 머리()) },
            // 같은 계정(qahub-runner)의 정기 실행 · 작성이 쓰는 디바이스는 VISION 이 거절하게 exclusive 를 싣는다 (AFX-F8-01 · Devicefarm ADR-066)
            body: JSON.stringify({ minutes: o.holdMinutes, exclusive: true, ticket: 번호표, ...(perf && { perf: { ...(o.package === '' ? {} : { package: o.package }), intervalSec: o.intervalSec, record: o.record, ...(o.game && o.package !== '' && { game: true }) } }), ...o.표시 }),
            signal: AbortSignal.timeout(팜제한ms),
          });
        } catch (e) {
          // 답이 늦어 끊겼으면 팜은 잡았을 수 있다 — 놓기를 한 번 보내게 둔다 (러너 §5.2 「디바이스 팜 접속 방식」)
          시도함 = true;
          throw e;
        }
        // 거절이면 남이 잡은 폰이다. 그 폰에 놓기를 보내면 쓰던 사람이 쫓겨난다
        if (res.ok) 시도함 = true;
        if (!res.ok) throw new Error(`Device VISION 이 디바이스를 할당하지 않았습니다: ${await 거절문장(res)}`);
        끝 = 끝읽기(풀기(await res.json().catch(() => null))) ?? Date.now() + 분 * 60_000;
      };
      // VISION 은 할당할 때만 측정을 켜고 그때 앱이 설치돼 있어야 한다. 설치는 할당한 사람만 할 수 있다.
      // 그래서 측정 없이 할당하고 빌드를 설치한 뒤 같은 번호표로 다시 할당하며 측정을 켠다 (§3.9 "기기 성능" "업로드한 빌드")
      if (o.apk !== undefined) {
        await 할당(false);
        await 빌드설치(o.apk);
      }
      await 할당(true);
    },
    async 새줄(since) {
      const res = await 부르기(`${주소()}/perf?since=${since}`, { headers: await 머리(), signal: AbortSignal.timeout(팜제한ms) });
      if (!res.ok) throw new Error(`Device VISION 이 측정값을 주지 않았습니다 (${await 거절문장(res)})`);
      const 몸 = (await res.json()) as Partial<Record<keyof 읽음, unknown>>;
      return { rows: Array.isArray(몸.rows) ? (몸.rows as 기기줄원본[]) : [], launchMs: typeof 몸.launchMs === 'number' ? 몸.launchMs : null, spec: 사양읽기(몸.spec) };
    },
    async 늘리기() {
      const res = await 부르기(`${주소()}/hold/extend`, {
        method: 'POST', headers: { 'content-type': 'application/json', ...(await 머리()) }, body: JSON.stringify({ minutes: 분, ticket: 번호표 }), signal: AbortSignal.timeout(팜제한ms),
      });
      if (!res.ok) throw new Error(`Device VISION 이 할당 시간을 늘려 주지 않았습니다: ${await 거절문장(res)}`);
      // VISION 은 연장 한 번에 30분만 더한다(Devicefarm EXTEND_MIN). 할당 분만큼 더하면 다음 연장을 놓친다
      끝 = 끝읽기(풀기(await res.json().catch(() => null))) ?? (끝 ?? Date.now()) + 30 * 60_000;
    },
    async 파일받기(폴더, 오프셋) {
      const 목록 = await 부르기(`${주소()}/perf/files`, { headers: await 머리(), signal: AbortSignal.timeout(팜제한ms) });
      if (!목록.ok) throw new Error(`Device VISION 이 녹화 목록을 주지 않았습니다 (${await 거절문장(목록)})`);
      const 이름들 = ((await 목록.json()) as { files?: { name?: unknown }[] }).files?.flatMap((f) => (typeof f.name === 'string' ? [f.name] : [])) ?? [];
      await mkdir(폴더, { recursive: true });
      // 팜이 준 이름으로 경로를 짓기 전에 형태를 본다 — 폴더 밖으로 못 나가게
      for (const 이름 of 이름들.filter((n) => 녹화이름.test(n))) {
        const res = await 부르기(`${주소()}/perf/files/${encodeURIComponent(이름)}`, { headers: await 머리(), signal: AbortSignal.timeout(파일제한ms) });
        if (!res.ok) throw new Error(`녹화 ${이름} 를 받지 못했습니다 (${await 거절문장(res)})`);
        // 조각 하나가 수십 MB 라 통째로 메모리에 올리지 않고 흘려 쓴다
        if (res.body === null) throw new Error(`녹화 ${이름} 가 비어 있습니다`);
        await pipeline(Readable.fromWeb(res.body as WebReadableStream<Uint8Array>), createWriteStream(join(폴더, `rec-${Number(녹화이름.exec(이름)?.[1]) + 오프셋}.mp4`)));
      }
    },
    async 놓기() {
      if (!시도함) return;
      시도함 = false;
      const res = await 부르기(`${주소()}/hold`, {
        method: 'DELETE', headers: { 'content-type': 'application/json', ...(await 머리()) }, body: JSON.stringify({ ticket: 번호표 }), signal: AbortSignal.timeout(팜제한ms),
      });
      if (!res.ok) throw new Error(`디바이스 ${serial} 을 반납하지 못했습니다 (${await 거절문장(res)})`);
    },
  };
}

export function 로컬기록기(serial: string, 주소: string, 부르기: typeof fetch = fetch): 기록기 {
  let recId: string | null = null;
  let 폴더: string | null = null;
  let 오프셋 = 0;
  return {
    where: 'LOCAL',
    serial,
    팜토큰: async () => undefined,
    잡음끝: () => null,
    async 켜기(o) {
      const res = await 부르기(`${주소}/perf/device/start`, {
        method: 'POST', headers: { 'content-type': 'application/json', ...러너머리() },
        body: JSON.stringify({ runId: o.runId, serial, package: o.package, intervalSec: o.intervalSec, record: o.record, ...(o.game && { game: true }) }),
        signal: AbortSignal.timeout(켜기제한ms),
      });
      if (!res.ok) throw new Error(`내 컴퓨터 러너가 측정을 켜지 않았습니다: ${await 거절문장(res)}`);
      recId = ((await res.json()) as { recId: string }).recId;
    },
    async 새줄(since) {
      if (recId === null) throw new Error('측정이 켜지지 않았습니다');
      const res = await 부르기(`${주소}/perf/device/${encodeURIComponent(recId)}?since=${since}`, { headers: 러너머리(), signal: AbortSignal.timeout(팜제한ms) });
      if (!res.ok) throw new Error(`내 컴퓨터 러너가 측정값을 주지 않았습니다 (${await 거절문장(res)})`);
      const 몸 = (await res.json()) as Partial<읽음>;
      return { rows: 몸.rows ?? [], launchMs: typeof 몸.launchMs === 'number' ? 몸.launchMs : null, spec: null };
    },
    async 늘리기() {},
    // 러너가 이미 같은 폴더에 썼다. 멈춘 뒤 이름만 실행 기준 초로 바꾼다 — 폴더와 오프셋을 기억해 둔다
    async 파일받기(받을폴더, 받을오프셋) {
      폴더 = 받을폴더;
      오프셋 = 받을오프셋;
    },
    async 놓기() {
      if (recId === null) return;
      const id = recId;
      recId = null;
      const res = await 부르기(`${주소}/perf/device/${encodeURIComponent(id)}/stop`, { method: 'POST', headers: 러너머리(), signal: AbortSignal.timeout(파일제한ms) });
      if (!res.ok) throw new Error(`내 컴퓨터 러너가 측정을 중단하지 않았습니다: ${await 거절문장(res)}`);
      const { files } = (await res.json().catch(() => ({}))) as { files?: unknown };
      const 조각 = Array.isArray(files) ? files.filter((f): f is string => typeof f === 'string' && f === basename(f)) : [];
      if (폴더 === null) return;
      // 터널로 이은 맥 러너면 조각이 이 볼륨에 없다 — 이름을 밀기 전에 받아 온다. 같은 볼륨이면 그대로 있어 묻지 않는다 (SPEC 공통/3 §5.3 「러너 여러 대」)
      for (const f of 조각) await 볼륨파일(join(폴더, f));
      if (오프셋 !== 0) await 이름밀기(폴더, 오프셋);
    },
  };
}

/** 폴더의 녹화 조각 이름에 오프셋을 더한다 — 큰 번호부터 옮겨 겹치지 않게 */
export async function 이름밀기(폴더: string, 오프셋: number): Promise<void> {
  // 원격 러너가 조각을 하나도 안 남겼으면 이 볼륨에 폴더가 없다 — 밀 것이 없다
  const 이름들 = await readdir(폴더).catch((err: NodeJS.ErrnoException) => {
    if (err.code === 'ENOENT') return [] as string[];
    throw err;
  });
  const 번호들 = 이름들.flatMap((n) => {
    const m = 녹화이름.exec(n);
    return m === null ? [] : [Number(m[1])];
  }).sort((a, b) => b - a);
  for (const n of 번호들) await rename(join(폴더, `rec-${n}.mp4`), join(폴더, `rec-${n + 오프셋}.mp4`));
}
