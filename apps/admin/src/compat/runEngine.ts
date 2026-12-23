// 호환성 실행 엔진 — 점검 상태를 차례로 잡고 케이스를 돌리고 바로 놓은 뒤, AI 점검 결과를 받아 화면 줄로 남긴다 (도메인/호환성 §3.13 「실행」 · 「화면 찾기」)
// 차례 돌기 · 잡기 기다리기 · 점검 기다리기는 이 프로세스 메모리에 산다 — admin 이 다시 켜지면 runStore 호환성정리 가 닫는다

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { ExecuteRequest } from '@platform/kit';

import { 주소틀 } from '../../../../scripts/authoring-crawl-rules.js';
import type { 엔진칸 } from '../execution/engineField.js';
import { 대상줄읽기 } from '../authoring/reverse.js';
import { testsRoot } from '../catalog/scanner.js';
import { type 요청표시, 잡기를늘린다, 팜주소, 폰을돌려준다 } from '../execution/farm.js';
import { 끊긴결과를고친다, 할당끝난이유, type 할당끝남 } from '../execution/farmAcquire.js';
import { 실행팜토큰, 실행표시 } from '../execution/farmToken.js';
import { type 빌드행, 최신빌드 } from '../execution/buildFile.js';
import { 최신PC빌드파일 } from '../execution/pcTrial.js';
import { abortRunner, 보낸다, 한건 } from '../execution/runner.js';
import { 저장값을채운다 } from '../execution/savedInput.js';
import { 회차예약들 } from '../sched/reserveRun.js';
import { type 회차예약, 예약지남 } from '../sched/reserveTicket.js';
import { db } from '../settings/store.js';
import type { 호환성플랫폼 } from './devices.js';
import { type 팜곳, 글, 설정, 점검기다리기 } from './runCheck.js';
import { type 상태폰, 상태놓기, 상태번호표, 상태재료, 잡아보기 } from './runHold.js';
import { 단계형태, 단위로, 연결칸, 프로시저돌기, 호환성번호표 } from './runProc.js';
import { type 실행케이스, 상태들읽기, 실행머리읽기, 케이스들읽기 } from './runRead.js';
import {
  기기채우기, 빈점검닫기, 상태놓음, 상태닫기, 상태잡음, 실행끝내기, 실행멈추기, 안끝난케이스닫기, 케이스끝, 케이스시작, 호환성정리,
} from './runStore.js';
import type { 화면파일 } from './uiCheck.js';

export { 설정 } from './runCheck.js';

const 쉬기 = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export interface 도는실행 {
  멈춤: boolean;
  /** 러너에서 도는 번호 — 옛 형태 케이스는 compat_run_case.id, 프로시저는 exec_id 다. 중단이 이 번호로 /abort 를 부른다 */
  도는케이스: number | null;
  점검들: Promise<void>[];
}

const 도는들 = new Map<number, 도는실행>();

// 잡은 폰의 Device VISION 화면 링크 — 실행 중 창이 연다 (§8.17 ③). 메모리에만 두고 놓으면 뗀다 — 놓은 폰의 링크는 닫혀 있다
const 폰화면들 = new Map<string, string>();
export const 폰화면 = (runId: number, seq: number): string | null => 폰화면들.get(`${String(runId)}#${String(seq)}`) ?? null;

export interface 케이스재료 {
  platform: 'android' | 'mobile' | 'windows';
  procId?: string;
  params: Record<string, unknown>;
  expected: Record<string, unknown>;
  파일들: 화면파일[];
}

export interface 실행재료 extends 팜곳 {
  baseUrl: string;
  app: string | null;
  serviceKind: string;
  adminKey: Parameters<typeof 엔진칸>[2];
  onePerModel: boolean;
  플랫폼: 호환성플랫폼;
  /** Windows 세트만 — 상태마다 PC 에 설치할 그 대상 서버의 최신 PC 빌드 zip (§3.13 "Windows(PC 게임)" "빌드 설치") */
  PC빌드?: string;
  빌드?: 빌드행 | null; // 폰 세트만 — 실행을 시작할 때 고정한 그 줄의 최신 빌드. 요청마다 그 서명 주소를 app 으로 쓴다(runProc 연결칸)
  // 사용 시작 본문의 요청한 사람 · 용도 (러너 §5.2 "요청한 사람 · 용도")
  표시: 요청표시;
  /** 실행 시작 시각(test_run.started_at) — 번호표에 넣는다(runProc 호환성번호표) */
  시작: string;
  /** 정기 실행 회차가 예약한 디바이스 — 그 예약 번호표로 할당하고 상태를 마쳐도 반납하지 않는다 (정기실행 §3.16 "디바이스 예약") */
  예약: Map<string, 회차예약>;
  케이스: Map<string, 케이스재료>;
  // 그 애플리케이션 활성 케이스들이 쓰는 화면 파일 전부 — 케이스 화면 파일에서 단서를 못 찾을 때 한 번 더 본다 (§3.13 「화면 찾기」)
  앱파일들: 화면파일[];
}

/** 세운 실행을 돌리기 시작한다. 기다리지 않는다 — 실행 하나가 수십 분이다 */
export function 실행돌리기(runId: number): void {
  const s: 도는실행 = { 멈춤: false, 도는케이스: null, 점검들: [] };
  도는들.set(runId, s);
  void 돌기(runId, s)
    .catch(async (e: unknown) => {
      console.error(`[compat] 실행 ${runId} 이 깨졌다: ${글(e)}`);
      // 깨진 채 RUNNING 으로 남으면 알림 줄 · 실행 기록이 영원히 「도는 중」이다. 돌던 케이스도 결과를 받을 쪽이 없어 닫는다
      const 이유 = `실행이 중단되었습니다: ${글(e)}`;
      await 실행멈추기(runId, 이유).catch(() => undefined);
      await 안끝난케이스닫기(runId, 이유).catch(() => undefined);
    })
    .finally(() => 도는들.delete(runId));
}

async function 재료읽기(runId: number): Promise<실행재료 | { 이유: string }> {
  const 머리 = await 실행머리읽기(runId);
  if (머리 === null) throw new Error('호환성 실행이 아닙니다');
  const 팜 = 팜주소();
  if (팜 === undefined) return { 이유: '이 서버에는 Device VISION(DEVICE_FARM_URL)이 연결되어 있지 않습니다' };
  let 토큰: string | undefined;
  try {
    토큰 = await 실행팜토큰(runId);
  } catch (e) {
    return { 이유: `누른 사람의 Device VISION 토큰을 받지 못했습니다: ${글(e)}` };
  }
  const 줄 = await 대상줄읽기(머리.serviceId, 머리.env);
  if (줄 === null) return { 이유: `${머리.env} 대상 서버가 없어졌습니다` };
  // 실행을 만들 때 NO_PC_BUILD 로 거절했다. 그 뒤 빌드가 지워졌을 때뿐이다
  const PC빌드 = 머리.platform === 'windows' ? await 최신PC빌드파일(머리.serviceId, 머리.env) : undefined;
  if (PC빌드 === null) return { 이유: 'Windows 빌드가 없습니다' };
  const pool = await db();
  const 번호들 = [...new Set((await 케이스들읽기(runId)).map((c) => c.tcId))];
  const [행, 화면] = await Promise.all([
    pool.query<{ tc_id: string; platforms: string[]; param_schema: unknown; expected_schema: unknown; proc_id: string | null }>(
      'SELECT tc_id, platforms, param_schema, expected_schema, proc_id FROM test_case WHERE tc_id = ANY($1::text[]) AND is_active',
      [번호들],
    ),
    pool.query<{ tc_id: string; file: string; screen_url: string }>(
      `SELECT cs.tc_id, cs.file, cs.screen_url FROM case_screen cs JOIN test_case t ON t.tc_id = cs.tc_id
        WHERE t.is_active AND split_part(cs.tc_id, '-', 1) = $1 AND cs.screen_url IS NOT NULL
        ORDER BY cs.file, cs.tc_id`,
      [머리.prefix],
    ),
  ]);
  const 채움 = await 저장값을채운다(
    pool,
    행.rows.map((r) => ({ tcId: r.tc_id, params: {} as Record<string, unknown>, expected: {} as Record<string, unknown> })),
    new Map(행.rows.map((r) => [r.tc_id, r])),
    줄.계정들,
  );
  // 화면 파일 글은 앱 locator · 게임 대상 이름을 찾는 데만 쓴다 — 못 읽으면 빈 글이라 그 화면은 「화면 모름」이 된다
  const 글들 = new Map<string, string>();
  await Promise.all([...new Set(화면.rows.map((r) => r.file))].map(async (f) => 글들.set(f, await readFile(join(testsRoot(), f.replace(/^tests\//, '')), 'utf8').catch(() => ''))));
  const 파일형태 = (r: { file: string; screen_url: string }): 화면파일[] => { const key = 주소틀(r.screen_url); return key === null ? [] : [{ file: r.file, key, 글: 글들.get(r.file) ?? '' }]; };
  const 케이스 = new Map<string, 케이스재료>();
  for (const c of 채움) {
    const 줄 = 행.rows.find((r) => r.tc_id === c.tcId);
    케이스.set(c.tcId, {
      platform: 머리.platform === 'windows' ? 'windows' : (줄?.platforms ?? []).includes('android') ? 'android' : 'mobile',
      ...(줄?.proc_id != null && { procId: 줄.proc_id }),
      params: c.params,
      expected: c.expected,
      파일들: 화면.rows.filter((r) => r.tc_id === c.tcId).flatMap(파일형태),
    });
  }
  // 같은 파일에 화면 주소가 둘이면(다시 훑기 사이) 질의 차례(파일 · tc_id)에서 처음 것이다 — 실행마다 같은 열쇠가 나오게
  const 앱파일들 = [...new Map(화면.rows.flatMap(파일형태).reverse().map((f) => [f.file, f])).values()];
  return { runId, 팜, 토큰, baseUrl: 줄.baseUrl, app: 줄.appPath, serviceKind: 머리.serviceKind, adminKey: 줄.adminKey, onePerModel: 머리.onePerModel, 플랫폼: 머리.platform, ...(PC빌드 !== undefined && { PC빌드 }), 빌드: 머리.platform === 'windows' ? null : await 최신빌드(pool, 머리.serviceId, 머리.env), 표시: await 실행표시(runId), 시작: 머리.startedAt, 예약: await 회차예약들(runId), 케이스, 앱파일들 };
}

async function 돌기(runId: number, s: 도는실행): Promise<void> {
  const 재 = await 재료읽기(runId);
  const 상태들 = (await 상태들읽기(runId)).filter((d) => d.state === 'WAIT');
  if ('이유' in 재) {
    for (const d of 상태들) await 상태닫기(runId, d.seq, 'SKIPPED', 재.이유);
    await 실행끝내기(runId);
    return;
  }
  const 케이스들 = await 케이스들읽기(runId);
  // 상태마다 못 잡고 기다린 시간 — 다른 상태가 도는 동안은 안 센다 (§3.13 「실행」 3 「한 상태를 30분 넘게 못 잡으면」)
  const 기다림 = new Map<number, number>(상태들.map((d) => [d.seq, 0]));
  const 남은 = [...상태들];
  const 빼기 = async (seq: number, 이유: string) => {
    남은.splice(남은.findIndex((d) => d.seq === seq), 1);
    await 상태닫기(runId, seq, 'SKIPPED', 이유);
  };
  while (남은.length > 0 && !s.멈춤) {
    let 돌았다 = false;
    const 한바퀴 = Date.now();
    for (const d of [...남은]) {
      if (s.멈춤) break;
      const 번호표 = 상태번호표(재, d.serial, d.seq);
      const 폰 = await 잡아보기(재, d.serial, d.model, 케이스들.filter((c) => c.seq === d.seq).length, 번호표);
      // 등록에서 빠진 디바이스 · 예약 시간이 지나 다음 예약이 쓰는 디바이스는 기다려도 안 생긴다
      if (폰 === '없음' || 폰 === '예약지남') {
        await 빼기(d.seq, 폰 === '없음' ? '디바이스가 Device VISION 등록에서 빠졌습니다' : 예약지남);
        continue;
      }
      if (폰 !== null) {
        남은.splice(남은.indexOf(d), 1);
        await 상태돌기(재, s, d.seq, 폰, 번호표, 케이스들.filter((c) => c.seq === d.seq));
        돌았다 = true;
        // 앞 차례가 비었을 수 있다 — 다시 처음부터 본다
        break;
      }
    }
    if (돌았다 || 남은.length === 0 || s.멈춤) continue;
    await 쉬기(설정.다시잡기ms);
    const 지남 = Date.now() - 한바퀴;
    for (const d of [...남은]) {
      const 합 = (기다림.get(d.seq) ?? 0) + 지남;
      기다림.set(d.seq, 합);
      if (합 >= 설정.잡기상한ms) await 빼기(d.seq, '디바이스를 할당하지 못했습니다');
    }
  }
  await Promise.all(s.점검들);
  await 빈점검닫기(runId);
  await 실행끝내기(runId);
}

async function 상태돌기(재: 실행재료, s: 도는실행, seq: number, 폰: 상태폰, 번호표: string, 케이스들: 실행케이스[]): Promise<void> {
  const 화면열쇠 = `${String(재.runId)}#${String(seq)}`;
  // 사용 종료 시각을 들고 다니며 연장할 때마다 바꾼다. 할당이 종료됐으면 남은 케이스를 보내지 않고 닫고, 도는 사이에 종료됐는지는 결과를 적기 전에 다시 본다 (실행 §3.2 "할당이 종료되면")
  const 할당 = { serial: 폰.serial, 번호표, ...(폰.끝 !== undefined && { 끝: 폰.끝 }) };
  const 끝난이유 = () => 할당끝난이유(재.팜, 할당, 재.토큰, fetch, 재.표시);
  // 번호표는 그 상태를 할당한 번호표다 — 정기 실행이 예약한 디바이스면 예약 번호표라 호환성 번호표로 늘리면 VISION 이 거절한다 (runHold 상태번호표)
  const 늘리기 = async (): Promise<void> => {
    할당.끝 = (await 잡기를늘린다(재.팜, 폰.serial, fetch, 재.토큰, 번호표)) ?? 할당.끝;
  };
  if (폰.화면 !== undefined) 폰화면들.set(화면열쇠, 폰.화면);
  const fold = 폰.기기?.fold === 'folded' ? 'FOLDED' : 폰.기기?.fold === 'unfolded' ? 'OPEN' : null;
  try {
    // 중단이 먼저 STOPPED 로 닫았으면 돌지 않는다
    if (!(await 상태잡음(재.runId, seq, 폰.serial, fold))) return;
    const 상태재 = await 상태재료({ ...재, 시계차: 폰.시계차 }, 폰.serial, 케이스들);
    if (상태재 === null) return;
    // 프로시저는 그 케이스 줄 전부가 요청 하나다 — 늘리기는 보낼 때마다 부른다 (§3.13 「테스트 프로시저」)
    const 단위들 = 단위로(케이스들);
    for (const [i, 단위] of 단위들.entries()) {
      if (s.멈춤) break;
      await 늘리기();
      const 끝남 = await 끝난이유();
      if (끝남 !== undefined) {
        for (const c of 단위들.slice(i).flat()) await 케이스끝(c.id, { status: 'NA', failedStep: null, steps: [], error: { message: 끝남.이유 }, checkState: null });
        break;
      }
      if (단위[0]!.execId === null) await 케이스돌기(상태재, s, seq, 폰.serial, 단위[0]!, 끝난이유);
      else await 프로시저돌기(상태재, s, seq, 폰.serial, 단위, 늘리기, 끝난이유);
    }
  } finally {
    폰화면들.delete(화면열쇠);
    // 예약 디바이스는 회차가 반납한다 — 반납하면 예약이 닫혀 같은 회차의 다음 줄이 디바이스를 다시 받지 못한다 (§3.13 "실행" 3 · 4 의 예외)
    await 상태놓기(재, 폰.serial, 번호표);
    await 상태놓음(재.runId, seq);
    // 점검을 기다릴 케이스가 없던 상태는 바로 끝이다 — 실행이 다 돌 때까지 CHECKING 에 두지 않는다
    await 빈점검닫기(재.runId);
  }
}

async function 케이스돌기(재: 실행재료, s: 도는실행, seq: number, serial: string, c: 실행케이스, 끝난이유: () => Promise<할당끝남 | undefined>): Promise<void> {
  const 재료 = 재.케이스.get(c.tcId);
  // 지워졌거나 폰에서 안 도는 케이스 — 세트에는 남고 실행 때 건너뛴다 (§3.13 「호환성 세트」)
  if (재료 === undefined) {
    await 케이스끝(c.id, { status: 'NA', failedStep: null, steps: [], error: { message: '케이스가 없어졌거나 디바이스에서 실행되지 않습니다' }, checkState: null });
    return;
  }
  const 연결 = await 연결칸(재, 재료.platform, serial);
  if ('이유' in 연결) {
    await 케이스끝(c.id, { status: 'NA', failedStep: null, steps: [], error: { message: 연결.이유 }, checkState: null });
    return;
  }
  const 요청: ExecuteRequest = {
    runId: 재.runId, historyId: c.id, platform: 재료.platform, filePath: c.filePath, baseUrl: 재.baseUrl,
    cases: [{ tcId: c.tcId, params: 재료.params, expected: 재료.expected }], timeoutMs: c.timeoutMs, udid: serial, ...(재.토큰 !== undefined && { farmToken: 재.토큰 }), ...연결.칸,
  };
  const Chrome세션 = 연결.Chrome세션;
  // Chrome 켜기 · 잡기 늘리기를 기다리는 사이에 멈췄으면 보내지 않는다 — 그때는 끊을 케이스가 아직 없다
  if (s.멈춤) return;
  await 케이스시작(c.id);
  s.도는케이스 = c.id;
  const [결과] = await 끊긴결과를고친다([한건(await 보낸다(요청))], 끝난이유);
  s.도는케이스 = null;
  const 끝 = Date.now();
  const 점검받나 = 재료.platform !== 'mobile' || Chrome세션 !== undefined;
  if (결과.device != null) await 기기채우기(재.runId, seq, 결과.device);
  await 케이스끝(c.id, {
    status: 결과.status,
    failedStep: 결과.steps.find((x) => x.status === 'FAIL')?.seq ?? null,
    steps: 단계형태(결과.steps),
    error: 결과.error ?? null,
    checkState: 점검받나 ? 'checking' : null,
  });
  if (점검받나) s.점검들.push(점검기다리기(재, c, 재료.파일들, 끝, 결과, Chrome세션, 재.앱파일들));
}

/**
 * 중단 — 도는 케이스를 러너에서 끊고 남은 상태를 닫는다. 실행은 바로 ABORTED 이고 돌던 상태의 점검은 마저 받는다.
 * 엔진이 메모리에 없으면(다시 켜진 뒤) 잡혀 있던 디바이스를 여기서 놓는다. 끊은 케이스 수, 도는 실행이 아니면 null
 */
export async function 호환성중단(runId: number): Promise<{ aborted: number } | null> {
  const s = 도는들.get(runId);
  // 표시를 먼저 세운다 — DB 를 닫는 사이에 엔진이 다음 케이스를 보내지 않게
  if (s !== undefined) s.멈춤 = true;
  const 멈춤 = await 실행멈추기(runId, '실행을 중단했습니다');
  if (멈춤 === null) return null;
  if (s === undefined) {
    const 팜 = 팜주소();
    const 토큰 = await 실행팜토큰(runId).catch(() => undefined);
    if (팜 !== undefined) for (const x of 멈춤.held) await 폰을돌려준다(팜, x.serial, fetch, 토큰, 호환성번호표(runId, 멈춤.시작, x.seq));
    return { aborted: 0 };
  }
  const 도는 = s.도는케이스;
  if (도는 === null) return { aborted: 0 };
  await abortRunner(도는);
  return { aborted: 1 };
}

/** admin 이 뜰 때 한 번 — 도는 호환성 실행은 멈추고 돌던 · 점검 중인 케이스는 닫고 잡혀 있던 디바이스를 놓는다 (§3.13 「실행」 6) */
export async function 호환성다시켜기(): Promise<number> {
  const 놓을 = await 호환성정리();
  // 정기 실행이 예약한 디바이스는 예약 번호표로 할당했으니 호환성 번호표 반납은 VISION 이 거절한다(409). 회차가 같은 번호표로 다시 받는다 (§3.13 "실행" 6 의 예외)
  const 팜 = 팜주소();
  if (팜 !== undefined) for (const x of 놓을) await 폰을돌려준다(팜, x.serial, fetch, await 실행팜토큰(x.runId).catch(() => undefined), 호환성번호표(x.runId, x.시작, x.seq));
  return 놓을.length;
}
