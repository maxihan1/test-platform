// 호환성 실행 결과를 모아 통로 형태로 — 결과 화면 · 세트 목록 최근 실행 · 실행 기록 줄 · 알림이 같이 읽는다 (도메인/호환성 §7 「결과」)

import { access } from 'node:fs/promises';
import { join } from 'node:path';

import { 볼륨파일, 볼륨파일읽기 } from '../artifactFile.js';
import { 결과셈 } from './result.js';
import { 점검폴더, 진행파일 } from './runCheck.js';
import { 폰화면 } from './runEngine.js';
import { 진행 } from '../execution/runnerProgress.js';
import { type 실행케이스, 상태들읽기, 실행머리읽기, 케이스들읽기, 판정들읽기, 화면들읽기 } from './runRead.js';
import { 셈하기 } from './select.js';
import { 재료셈, 재료행읽기, 찍힌화면읽기 } from './store.js';
import { 점검읽기 } from './uiCheck.js';

type 상태보임 = ReturnType<typeof 결과셈>['devices'][number];

/**
 * 프로시저가 도는 상태의 「지금 케이스」는 러너 진행 줄의 tcId 다 — 케이스 줄은 보낼 때 다 같이 시작해 DB 로는 첫 케이스만 보인다.
 * 시각은 지금 케이스가 시작한 때다. 러너에 못 닿으면 DB 값 그대로다 (§3.13 「테스트 프로시저」 「중단」)
 */
async function 프로시저지금(devices: 상태보임[], 케이스들: readonly 실행케이스[]): Promise<상태보임[]> {
  const 도는 = new Map(devices.flatMap((d) => {
    const c = d.now === null ? undefined : 케이스들.find((x) => x.seq === d.seq && x.started && !x.finished && x.execId !== null);
    return c === undefined ? [] : [[d.seq, c.execId!] as const];
  }));
  if (도는.size === 0) return devices;
  // 결과 화면이 자주 묻는다 — 러너가 늦으면 1초만 기다리고 DB 값으로 보인다
  const 줄들 = await 진행(undefined, 1_000).catch(() => []);
  return devices.map((d) => {
    const p = 줄들.find((x) => x.historyId === 도는.get(d.seq));
    const c = p?.tcId === undefined ? undefined : 케이스들.find((x) => x.seq === d.seq && x.tcId === p.tcId);
    if (c === undefined || d.now === null) return d;
    return { ...d, now: { tcId: c.tcId, name: c.name, startedAt: p?.caseElapsedMs === undefined ? d.now.startedAt : new Date(Date.now() - p.caseElapsedMs).toISOString() } };
  });
}

/**
 * 서버 볼륨에 이미 있는 파일만 본다. 볼륨파일은 없는 파일을 테스트 실행기에 물어 받아 오는데, 결과 화면은 2초마다 읽어 없는 파일마다 그 요청이 쌓인다.
 * 호환성은 서버 테스트 실행기(RUNNER_URL)로만 돌아 같은 볼륨에 놓인다
 */
const 볼륨에있다 = (경로: string) => access(경로).then(() => true, () => false);

/** 볼륨의 JSON 파일. 없으면 null 이고, 못 읽으면 로그만 남긴다 — 진행 표시 · 두 번째 그림이 빠질 뿐 결과는 보인다 */
async function JSON읽기(경로: string): Promise<unknown> {
  try {
    if (!(await 볼륨에있다(경로))) return null;
    return JSON.parse((await 볼륨파일읽기(경로)).toString('utf8')) as unknown;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') console.error(`[compat] ${경로} 를 읽지 못했다: ${e instanceof Error ? e.message : String(e)}`);
    return null;
  }
}

/** 러너 폴더 번호 — 옛 형태는 케이스 줄 id, 프로시저는 실행 단위 번호(exec_id)다 */
const 폴더번호 = (c: { id: number; execId: number | null }) => c.execId ?? c.id;

/** 점검 중인 연결마다 점검할 화면 수 — 테스트 실행기 · Chrome 점검이 남긴 progress 파일 (§3.13 "점검 진행 표시") */
async function 진행읽기(runId: number, 케이스들: readonly 실행케이스[]): Promise<Map<number, number>> {
  const 번호들 = [...new Set(케이스들.filter((c) => c.checkState === 'checking' && c.finished).map(폴더번호))];
  const 값들 = await Promise.all(번호들.map(async (n) => [n, (await JSON읽기(join(점검폴더(runId, n), 진행파일))) as { screens?: unknown } | null] as const));
  return new Map(값들.flatMap(([n, v]) => (Number.isInteger(v?.screens) && (v!.screens as number) >= 0 ? [[n, v!.screens as number] as const] : [])));
}

/**
 * 의심 화면 줄 가운데 두 번째 그림(<A 이름>-b.png)이 폴더에 있는 것의 B 시각 − A 시각(ms). 시각은 그 폴더의 ui-check.json 화면 줄에서 읽는다 (§3.13 "두 장 판정")
 */
async function 두번째읽기(runId: number, 케이스들: readonly 실행케이스[], 화면들: readonly { id: number; caseRunId: number; issues: unknown[]; file: string | null }[]): Promise<Map<number, number>> {
  // 같은 폴더의 점검 파일은 한 번만 읽는다
  const 점검들 = new Map<number, Promise<ReturnType<typeof 점검읽기>>>();
  const 값들 = await Promise.all(화면들.filter((s) => s.issues.length > 0 && s.file !== null).map(async (s) => {
    const c = 케이스들.find((x) => x.id === s.caseRunId);
    if (c === undefined) return [];
    const 폴더 = 점검폴더(runId, 폴더번호(c));
    if (!점검들.has(폴더번호(c))) 점검들.set(폴더번호(c), JSON읽기(join(폴더, 'ui-check.json')).then(점검읽기));
    const 줄 = (await 점검들.get(폴더번호(c)))?.screens.find((x) => x.file === s.file);
    // Device VISION 은 의심이 나온 줄의 B 만 남기고 second.file 에 적는다. 이름은 이미지 통로와 같이 <A 이름>-b.png 로 고정이다 (§3.13 "두 장 판정")
    const B = s.file!.replace(/\.png$/, '-b.png');
    if (줄?.second?.file !== B || !(await 볼륨에있다(join(폴더, B)))) return [];
    const 있음 = await 볼륨파일(join(폴더, B)).catch((e: unknown) => {
      console.error(`[compat] 두 번째 그림 ${B} 를 확인하지 못했다: ${e instanceof Error ? e.message : String(e)}`);
      return null;
    });
    return 있음 === null ? [] : [[s.id, Date.parse(줄.second.at) - Date.parse(줄.at)] as const];
  }));
  return new Map(값들.flat());
}

type 재료캐시 = Map<number, ReturnType<typeof 재료행읽기>>;

/**
 * 재료캐시를 넘기면 같은 애플리케이션의 재료 행(전체 화면 목록 · 케이스)을 한 번만 읽는다 — 알림 · 실행 기록 쪽은 실행이 여럿이다.
 * 찍힌 부분은 이 실행보다 앞선 실행의 것이라 실행마다 따로 읽는다 (§3.13 "결과 · 판정").
 * 요약만 이면 미커버 화면 셈을 건너뛴다(요약이 안 쓴다)
 */
export async function 호환성결과(runId: number, 캐시: 재료캐시 = new Map(), 요약만 = false) {
  const 머리 = await 실행머리읽기(runId);
  if (머리 === null) return null;
  const 행약속 = 캐시.get(머리.serviceId) ?? 재료행읽기(머리.serviceId, 머리.prefix, 머리.platform);
  캐시.set(머리.serviceId, 행약속);
  const 케이스약속 = 케이스들읽기(runId);
  const 찍힌약속 = 케이스약속.then((cs) => 찍힌화면읽기(머리.serviceId, 머리.platform, [...new Set(cs.map((c) => c.tcId))], runId));
  const [상태들, 케이스들, 화면들, 판정들, 행, 찍힌] = await Promise.all([상태들읽기(runId), 케이스약속, 화면들읽기(runId), 판정들읽기(runId), 행약속, 찍힌약속]);
  const 쓴 = [...new Set(케이스들.map((c) => c.tcId))];
  const 재 = 재료셈(행, 찍힌);
  const 후보 = new Map(재.후보들.map((c) => [c.tcId, c]));
  // 요약(실행 기록 줄 · 알림)은 진행 표시 · 카드를 안 쓴다 — 파일을 읽지 않는다
  const [진행, 두번째] = 요약만 ? [new Map<number, number>(), new Map<number, number>()] : await Promise.all([진행읽기(runId, 케이스들), 두번째읽기(runId, 케이스들, 화면들)]);
  const 셈 = 결과셈({
    상태들,
    케이스들,
    화면들,
    판정들,
    지나는: new Map(쓴.map((t) => [t, 후보.get(t)?.키 ?? []])),
    화면수: new Map(쓴.map((t) => [t, 후보.get(t)?.화면수 ?? 0])),
    이름: new Map(재.전체.map((u) => [u.key, u.name])),
    진행,
    두번째,
  });
  // 미커버 화면은 그때 박제한 케이스(상태마다 같다)로 지금 전체 화면 목록을 다시 센다
  // 그 뒤 프로시저에 더해진 케이스까지 펴지 않게 박제한 케이스만 후보로 준다
  const uncovered = 요약만 ? [] : 셈하기(재.전체, 재.후보들.filter((c) => 쓴.includes(c.tcId)), 쓴, 재.fallback, []).uncovered;
  const { affected, devices: _devices, ...보임 } = 셈;
  return {
    // 잡은 폰의 VISION 링크는 엔진 메모리에 있다 — 놓았거나 admin 이 다시 켜졌으면 null (§7 「결과」)
    devices: (요약만 ? 셈.devices : await 프로시저지금(셈.devices, 케이스들)).map((d) => ({ ...d, vision: 폰화면(runId, d.seq) })),
    // platform — 화면이 띠 대신 이 값으로 디바이스 OS 를 적는다. 결과 링크에 애플리케이션이 없어도 맞다 (§7 "결과" · 2026-12-07 CWX-F6-01)
    run: { runId, setId: 머리.setId, platform: 머리.platform, title: 머리.title, env: 머리.env, buildNo: 머리.buildNo, startedAt: 머리.startedAt, finishedAt: 머리.finishedAt, state: 머리.status, startedBy: 머리.startedBy },
    ...보임,
    uncovered,
    // 실행 기록 줄 · 알림이 쓴다 — 결과 통로 응답에는 안 싣는다
    요약: {
      setName: 머리.title,
      devices: 셈.counts.devices,
      screens: 셈.counts.screens,
      confirmed: 셈.counts.confirmed,
      pending: 셈.counts.pending,
      affected,
      unchecked: 셈.counts.unchecked,
      stopReason: 상태들.find((d) => d.state === 'STOPPED')?.skipReason ?? null,
      states: { done: 상태들.filter((d) => d.state === 'DONE' || d.state === 'SKIPPED' || d.state === 'STOPPED').length, total: 상태들.length },
      checks: 셈.devices.reduce((a, d) => ({ done: a.done + d.checks.done, total: a.total + d.checks.total }), { done: 0, total: 0 }),
      started: 머리.startedAt,
      status: 머리.status,
    },
  };
}

export type 호환성요약 = NonNullable<Awaited<ReturnType<typeof 호환성결과>>>['요약'];

/** 여러 실행의 요약. 없는 번호는 빠진다 */
export async function 호환성요약들(runIds: readonly number[]): Promise<Map<number, 호환성요약>> {
  const 캐시: 재료캐시 = new Map();
  const 결과 = await Promise.all(runIds.map(async (id) => [id, (await 호환성결과(id, 캐시, true))?.요약] as const));
  return new Map(결과.flatMap(([id, s]) => (s === undefined ? [] : [[id, s] as const])));
}
