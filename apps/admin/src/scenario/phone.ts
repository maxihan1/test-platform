// 앱 · 게임 단계가 있는 시나리오 · 실제 폰 모바일 시나리오의 폰 — 싣는 값 · 팜에서 한 번 잡고 놓기 · 못 잡았을 때 닫는 응답 (SPEC 도메인/시나리오 §3.7 결정 16 · 「모바일 시나리오를 실제 폰에서 돌릴 때」)

import type { ScenarioExecuteRequest, ScenarioExecuteResponse, ScenarioPart } from '@platform/kit';

import { 깔앱파일 } from '../execution/buildFile.js';
import { 엔진칸 } from '../execution/engineField.js';
import { type 요청표시, type 쥔할당, 거를패키지, 팜주소, 팜폰으로, 폰Chrome으로, 할당거절 } from '../execution/farm.js';
import { 끊긴결과를고친다, 할당끝난이유, type 할당끝남 } from '../execution/farmAcquire.js';
import { callScenarioRunner } from '../execution/runner.js';
import { type 회차예약, 예약이지났나, 예약지남 } from '../sched/reserveTicket.js';

import { type 쓰는앱, 앱종류들 } from './apps.js';
import { 앱단계인가, 케이스접두사 } from './mixed.js';

/** 폰에 깔 앱 파일을 정할 재료. 앱 파일은 폰을 잡기 전에 정한다 — 스토어 앱(패키지 이름)이면 그 앱이 깔린 폰만 잡아야 해서다. 올린 빌드의 서명 주소는 1~2시간 유효라 잡는 몇 초가 넉넉하다 */
export interface 폰앱 {
  serviceId: number;
  env: string;
  appPath: string | null;
}

/**
 * 시나리오가 잡을 폰 — 앱 · 게임 단계면 앱 재료, 'chrome' 이면 앱 · 게임 단계 없는 모바일 시나리오를 그 폰 Chrome 에서 돈다.
 * 한 폰에 Appium 연결과 Chrome 연결을 같이 못 열어 둘이 섞이지 않는다 (§3.7 「모바일 시나리오를 실제 폰에서 돌릴 때」)
 */
export type 시나리오폰 = 폰앱 | 'chrome';

/**
 * 앱 · 게임 단계가 있으면 그 애플리케이션의 폰 재료와 요청에 한 벌 싣는 게임 칸. 없으면 null.
 * 조립 검사가 앱 · 게임 애플리케이션을 하나만 남겼으므로 첫 앱 · 게임 단계의 것이다
 */
export function 폰값(parts: readonly ScenarioPart[], 앱들: ReadonlyMap<string, 쓰는앱>, env: string): { 폰: 폰앱; 칸: Pick<ScenarioExecuteRequest, 'engine' | 'adminKey'> } | null {
  const 종류 = 앱종류들(앱들);
  const 첫 = parts.find((p) => 앱단계인가(p, 종류));
  if (첫?.kind !== 'case') return null;
  const 앱 = 앱들.get(케이스접두사(첫.tcId))!;
  // 시나리오는 게임 단계 케이스에만 어드민 키를 넘긴다 — 웹 · 앱 · API 단계는 못 받는 한계를 그대로 둔다 (도메인/인증 §7 adminKey 2026-12-04 블록)
  return { 폰: { serviceId: 앱.serviceId, env, appPath: 앱.appPath }, 칸: 엔진칸(앱.kind, 'android', 앱.kind === 'GAME' ? 앱.adminKey : null) };
}

/** 시나리오 제한 시간에 10분을 더한 값이 들어가는 가장 짧은 잡기 — 늘리기를 부르지 않는다. 60분 상한이라 120분이면 늘 든다 */
export function 잡는분(timeoutMs: number): number {
  const 필요 = timeoutMs / 60_000 + 10;
  return [30, 60, 120].find((분) => 분 >= 필요) ?? 120;
}

/** 러너에 못 보냈을 때 — 첫 단계가 이유를 지닌 NA, 뒤 단계는 안 돈 NA(NOT_RUN)다 */
export function 못돌린응답(단계수: number, 이유: string): ScenarioExecuteResponse {
  return {
    status: 'NA',
    durationMs: 0,
    parts: Array.from({ length: 단계수 }, (_, i) => ({
      seq: i + 1,
      status: 'NA' as const,
      durationMs: 0,
      steps: [],
      mocks: [],
      error: { message: i === 0 ? 이유 : 'NOT_RUN' },
    })),
    error: { message: 이유 },
  };
}

/** 앱 파일을 정해 싣는다. 서명 주소를 못 만들면(바깥 주소가 비었다) 그 이유를 돌려준다 — 옛 앱 파일로 물러서지 않는다 */
async function 앱실기(요청: ScenarioExecuteRequest, 폰: 폰앱): Promise<ScenarioExecuteRequest | string> {
  // PC 게임의 빌드는 윈도우 zip 이라 폰에 못 깐다 — PC 게임 E2E 시나리오는 1차 밖이다 (도메인/게임 §3.10 「1차 밖 · 나중」)
  const { pool } = await import('../db/index.js');
  const 플랫폼 = (await pool.query<{ game_platform: string | null }>('SELECT game_platform FROM service WHERE id = $1', [폰.serviceId])).rows[0]?.game_platform;
  if (플랫폼 === 'windows') return 'PC 게임 케이스는 E2E 시나리오에서 실행되지 않습니다';
  try {
    const app = await 깔앱파일(폰.serviceId, 폰.env, 폰.appPath);
    return app === null ? 요청 : { ...요청, app };
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}

/**
 * 도는 사이에 디바이스 할당이 종료돼 끊긴 단계를 이유를 적은 미실행으로 바꾼다 (실행 §3.2 "할당이 종료되면"). 실패한 단계에서 멈추므로 볼 것은 Fail 하나다.
 * 앱 시나리오의 웹 단계는 PC 창에서 돌아 디바이스와 상관없으니 Fail 그대로 둔다
 */
async function 끊긴단계를고친다(요청: ScenarioExecuteRequest, 응답: ScenarioExecuteResponse, 끝난이유: () => Promise<할당끝남 | undefined>): Promise<ScenarioExecuteResponse> {
  const 깨진 = 응답.parts.find((p) => p.status === 'FAIL');
  const 단계 = 깨진 === undefined ? undefined : 요청.parts[깨진.seq - 1];
  if (깨진 === undefined || 단계?.kind !== 'case' || (단계.appStep !== true && 요청.cdpUrl === undefined)) return 응답;
  const 끝남 = await 끝난이유();
  if (끝남 === undefined) return 응답;
  const [고친] = await 끊긴결과를고친다([깨진], async () => 끝남);
  // 프로시저 단계는 그 안의 케이스마다도 판정이 있다. 절차는 단계에 모여 있어 케이스 번호로 가른다
  const 케이스들 = 깨진.cases?.map((c) => ({ ...c, steps: 깨진.steps.filter((s) => s.tcId === c.tcId) })) ?? [];
  const cases = (await 끊긴결과를고친다(케이스들, async () => 끝남)).map(({ steps: _절차, ...c }) => c);
  // 시험 실행 화면은 Fail 단계가 없으면 전체 결과의 사유를 보여 준다 (못돌린응답과 같다)
  const 사유 = 고친!.status === 'FAIL' ? {} : { error: { message: 끝남.이유 } };
  return { ...응답, status: 고친!.status, ...사유, parts: 응답.parts.map((p) => (p === 깨진 ? { ...고친!, ...(깨진.cases !== undefined && { cases }) } : p)) };
}

/**
 * 서버 러너 — 팜에서 빈 폰 하나를 시나리오 동안 잡고, 러너가 답하면(통과 · 실패 · 러너 고장 모두) 놓는다. 'chrome' 이면 그 폰 Chrome 을 켜 연결 칸을 싣는다.
 * 토큰찾기는 누른 사람 토큰을 준다(없으면 undefined — 서버 계정). 잡은 토큰을 러너에도 실어야 팜이 연결을 받는다 (러너 §5.2 「팜 토큰은 누른 사람 것이 먼저다」).
 * 폰화면은 시험 실행만 준다 — 잡은 폰의 VISION 화면 링크를 누른 사람에게 건넨다 (도메인/실행 §3.2 「테스트 모드」).
 * 보내기는 러너로 보내는 길이다 — 시험 실행은 폰을 잡은 뒤 멈췄는지 한 번 더 보고 보내지 않는 길을 넘긴다 (scenario/trialAbort.ts).
 * 표시는 사용 시작 본문의 요청한 사람 · 용도다 (러너 §5.2 "요청한 사람 · 용도")
 */
export async function 팜폰으로돌린다(
  요청: ScenarioExecuteRequest,
  폰: 시나리오폰,
  토큰찾기: () => Promise<string | undefined>,
  폰화면?: (url: string, 이름?: string) => void,
  보내기: (요청: ScenarioExecuteRequest) => Promise<ScenarioExecuteResponse> = callScenarioRunner,
  표시?: 요청표시,
  // 정기 실행 세트가 정한 디바이스 — 빈 폰 대신 이 디바이스를 이 번호표로 쓴다. 예약 구간이 지나 거절되면 사유는 예약지남이다 (정기실행 §3.16 "디바이스 예약")
  고정?: { serial: string; 번호표: string; 예약?: 회차예약; 놓기: (토큰: string | undefined) => Promise<void> },
): Promise<ScenarioExecuteResponse> {
  const 팜 = 팜주소();
  // 요청을 받은 뒤 서버를 다시 띄우며 값을 지웠을 때뿐이다 — 실행 통로가 FARM_OFF 로 먼저 거절한다
  if (팜 === undefined) return 못돌린응답(요청.parts.length, '이 서버에는 Device VISION(DEVICE_FARM_URL)이 연결되어 있지 않습니다');
  let 토큰: string | undefined;
  try {
    토큰 = await 토큰찾기();
  } catch (err) {
    return 못돌린응답(요청.parts.length, `누른 사람의 Device VISION 토큰을 받지 못했습니다: ${err instanceof Error ? err.message : String(err)}`);
  }
  // 예약 구간이 지난 뒤 VISION 이 할당을 거절했으면 다음 예약이 가져간 것이다. 닿지 못함 · 앱 파일 오류는 그 이유 그대로다
  const 못잡음 = (이유: string) => 못돌린응답(요청.parts.length, 이유.startsWith(할당거절) && 예약이지났나(고정?.예약) ? 예약지남 : 이유);
  const 보내고본다 = async (실은: ScenarioExecuteRequest, 할당: 쥔할당) => 끊긴단계를고친다(실은, await 보내기(실은), () => 할당끝난이유(팜, 할당, 토큰, fetch, 표시));
  if (폰 === 'chrome') {
    return 폰Chrome으로(
      팜,
      async (칸, 화면, 이름, 할당) => {
        if (화면 !== undefined) 폰화면?.(화면, 이름);
        return 보내고본다({ ...요청, ...칸 }, 할당);
      },
      못잡음,
      토큰,
      잡는분(요청.timeoutMs),
      undefined,
      표시,
    );
  }
  const 실은 = await 앱실기(요청, 폰);
  if (typeof 실은 === 'string') return 못잡음(실은);
  return 팜폰으로(
    팜,
    async (udid, 화면, 이름, 할당) => {
      if (화면 !== undefined) 폰화면?.(화면, 이름);
      return 보내고본다({ ...실은, udid, ...(토큰 !== undefined && { farmToken: 토큰 }) }, 할당);
    },
    못잡음,
    undefined,
    undefined,
    잡는분(요청.timeoutMs),
    토큰,
    거를패키지(실은.app),
    표시,
    고정,
  );
}
