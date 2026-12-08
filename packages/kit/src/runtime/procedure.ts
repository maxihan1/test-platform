// 테스트 프로시저를 돌린다 — test.case 로 케이스 구간을 가르고 케이스가 끝나는 대로 판정을 정해 밖으로 낸다 (SPEC 공통/2 §4 「테스트 프로시저」 · 도메인/러너 §5.2 「프로시저 실행」)

import { test as base, type TestInfo } from '@playwright/test';

import { PC항목인가, type CaseResult, type ProcedureSpec, type StepResult, type TcId } from '../types.js';
import { 어드민키, 인증목록 } from './apiAuth.js';
import { 판읽기 } from './apiShape.js';
import type { AppDriver } from './app.js';
import { 앱테스트, type AppSide } from './appFixture.js';
import { bodyArgs, emit, platformLabel, type ProcedureBody } from './bodyArgs.js';
import { runScope, stepScope, 기다림한도, 붙는차례, type ProcScope, type RunScope } from './context.js';
import { keepsAppData, 선언했나, 실어켤값, type CaseHandle } from './defineCase.js';
import { captureGame, isGame } from './game.js';
import { 화면구조를남긴다, 케이스화면구조파일 } from './appEvidence.js';
// game.js 를 가짜로 바꾼 검사가 많아 따로 둔 파일에서 바로 가져온다
import { 오브젝트목록을남긴다 } from './gameEvidence.js';
import { 앱함수를적게건다 } from './gameFns.js';
import { 끝정리 } from './gameScenario.js';
import { 앱을앞에둔다 } from './lifecycleParts.js';
import { injectedAccounts, injectedCases, resolveInputs, type RawInputs } from './inputs.js';
import { 판정을알린다 } from './progress.js';
import { 폰을찍는다 } from './phone.js';
import { 건너뛰기를정한다, 공통준비가있나, 남은케이스를채운다, 다음케이스로, 멈춤을가른다, 보류인가, 케이스를닫는다, 통과아닌것이있나, 한도초과, 흘린다 } from './procedureJudge.js';
import { CASE_ATTACHMENT, PROCEDURE_CHANGED, UNREAD, 케이스오브젝트목록파일 } from './protocol.js';
import { StopTest } from './step.js';

// 러너가 넘긴 케이스별 입력에서 그 케이스 것을 꺼낸다. 사람이 손으로 돌리면 받은 것이 없어 케이스마다 스키마 기본값이다 — 계정 칸은 두 길 다 채운다.
// PLATFORM_PARAMS 는 케이스 하나의 값이라 프로시저에 쓰지 않는다 (공통/3-공유계약 「테스트 프로시저 타입」)
export function 입력값(받은: ProcScope['받은'], tcId: TcId): RawInputs {
  const 준 = 받은?.find((c) => c.tcId === tcId);
  return { params: 준?.params ?? {}, expected: 준?.expected ?? {}, accounts: injectedAccounts() };
}

/**
 * 본문(공통 준비 구간)과 앱 켜기가 받는 첫 케이스의 입력값. 그 케이스가 보류거나 값이 스키마와 안 맞으면 없다 — 「값을 못 만들면 그냥 켠다」(K22).
 * 안 맞는 값은 그 케이스의 test.case 가 다시 검증해 그 케이스만 깨진다 — 여기서 던지면 공통 준비 구간이 깨져 뒤 케이스가 다 Blocked 가 된다
 */
export function 첫케이스값(cases: readonly CaseHandle<unknown, unknown>[], 받은: ProcScope['받은']): unknown {
  if (보류인가(cases[0]!)) return undefined;
  try {
    return resolveInputs(cases[0]!, 입력값(받은, cases[0]!.tcId)).params;
  } catch {
    return undefined;
  }
}

/** 판정 한 건을 밖으로 낸다 — 러너가 읽는 stdout 줄과 Playwright 결과에 남는 첨부(작성의 돌려 보기가 읽는다). 남기다 깨져도 이미 난 판정과 흐름은 건드리지 않는다 */
async function 판정을낸다(testInfo: TestInfo, result: CaseResult): Promise<void> {
  판정을알린다(result);
  await testInfo
    .attach(CASE_ATTACHMENT, { body: JSON.stringify(result), contentType: 'application/json' })
    .catch((err: unknown) => console.error(`[kit] 케이스 판정을 남기지 못했다: ${err instanceof Error ? err.message : String(err)}`));
}

const 상한건폰 = new WeakSet<object>();

/**
 * 프로시저의 앱 연결에 건다 — 케이스 코드가 부르는 driver.waitUntil 도 이어 도는 케이스의 준비 구간에서는 30초를 넘지 않는다 (공통/2 §4 「케이스 판정」).
 * Browser 의 명령은 읽기 전용 속성이라 그 연결에만 다시 정의한다(gameFns.ts 앱함수를적게건다 와 같다). 요소에 붙는 기다림은 감싸지 않는다 — overwriteCommand(…, true) 는 모든 앱 케이스를 깬다
 */
export function 기다림상한을건다(driver: AppDriver): void {
  // 명령이 없는 연결(검사의 가짜)은 그대로 둔다 — 앱함수를적게건다 와 같다
  if (상한건폰.has(driver) || typeof driver.waitUntil !== 'function') return;
  상한건폰.add(driver);
  const 원래 = driver.waitUntil.bind(driver);
  const 기본 = (driver as { options?: { waitforTimeout?: number } }).options?.waitforTimeout ?? 5_000;
  Object.defineProperty(driver, 'waitUntil', {
    configurable: true,
    writable: true,
    value: (조건: Parameters<AppDriver['waitUntil']>[0], 옵션?: Parameters<AppDriver['waitUntil']>[1]) => {
      const 한도 = 옵션?.timeout ?? 기본;
      const 줄인 = 기다림한도(한도);
      return 원래(조건, 줄인 === 한도 ? 옵션 : { ...옵션, timeout: 줄인 });
    },
  });
}

/** 케이스 구간 하나. 본문은 그 케이스 선언의 스키마로 검증한 입력값 · 기대값을 받는다 (공통/2 §4 「케이스 구간과 준비 구간」) */
export async function testCase<P, E>(케이스: CaseHandle<P, E>, 본문: (args: { params: P; expected: E }) => Promise<void> | void): Promise<void> {
  const run = runScope.getStore();
  const proc = run?.proc;
  if (run === undefined || proc === undefined) {
    throw new Error(`test.case(${케이스.tcId})를 프로시저 밖에서 불렀다. test(procedure, ...) 본문에서만 부를 수 있다`);
  }
  // 절차 안에서 부르면 케이스의 절차가 그 절차 밑으로 들어가 번호와 판정이 꼬인다 (K20)
  if (stepScope.getStore() !== undefined) throw new Error(`test.case(${케이스.tcId})를 절차 안에서 불렀다. 본문 맨 바깥에서만 부른다`);
  if (run.stopped) throw new StopTest();
  // 여기까지가 공통 준비 구간이다. 거기 절차(정리 말고)가 있어야 가운데부터 돌 수 있다
  if (proc.구간시작 === undefined) 건너뛰기를정한다(proc, 공통준비가있나(run, proc));
  // 보류 케이스는 그 구간만 건너뛴다 — 미실행으로 남고 뒤 케이스는 그대로 돈다
  if (보류인가(케이스)) return;
  // 차례가 어긋난 채 돌면 절차와 판정이 다른 케이스에 붙는다 (K20)
  const 차례 = proc.cases[proc.at]!;
  if (차례 !== 케이스) throw new Error(`test.case(${케이스.tcId})가 cases 차례와 다르다 — ${차례.tcId} 차례다`);
  // 가운데부터 돌 때 시작 케이스 앞은 구간을 돌지 않는다 — 판정(SKIPPED)은 정할 때 났다. 시계 · 한도는 시작 케이스 것이라 그대로 둔다
  if (proc.건너뜀까지 !== undefined && proc.at < proc.건너뜀까지) {
    proc.at = proc.cases.findIndex((c, i) => i > proc.at && !보류인가(c));
    await 흘린다(proc);
    return;
  }

  let 깨짐: { 까닭: unknown } | undefined;
  proc.구간안 = true;
  try {
    await 본문(resolveInputs(케이스, 입력값(proc.받은, 케이스.tcId)));
  } catch (thrown) {
    깨짐 = { 까닭: thrown };
  } finally {
    proc.구간안 = false;
  }
  // 한도에 끊겨 정리 단계가 이미 판정을 냈다 — 뒤늦게 끝난 본문이 그 판정을 덮지 않고 흐름도 거기서 끝난다
  if (!proc.열림) throw new StopTest();
  const 실패있음 = proc.steps[proc.at]!.some((s) => s.status === 'FAIL');
  if (run.unread === true) {
    // 값을 못 읽어 멈췄다 — 깨진 것이 아니라 흐름은 그대로 다음 케이스로 간다. 앞 절차가 틀렸으면 그 실패가 판정이다
    run.unread = false;
    run.stopped = false;
    // 남은 절차를 건너뛰어 화면이 어디서 멈췄는지 모른다 — 깨진 케이스 뒤처럼 이어 도는 케이스로 본다
    proc.이어돎 = true;
    케이스를닫는다(run, proc, 실패있음 ? { status: 'FAIL' } : { status: 'NA', error: { message: UNREAD } });
  } else if (깨짐 !== undefined || run.stopped) {
    // 케이스 구간 안에서 깨졌거나 blocker 가 틀렸다 — 그 케이스만 닫고 다음 케이스로 간다. 본문이 삼킨 예외는 멈춤 표시로만 남는다
    멈춤을가른다(run, proc, 깨짐 === undefined ? new StopTest() : 깨짐.까닭, false);
    run.stopped = false;
    proc.이어돎 = true;
  } else {
    케이스를닫는다(run, proc, { status: 실패있음 ? 'FAIL' : 'PASS' });
  }
  const 통과 = proc.results[proc.at]?.status === 'PASS';
  // 다음 케이스의 시계와 한도를 먼저 걸고 낸다 — 내는 사이에 한도가 오면 그것은 다음 케이스 몫이다
  다음케이스로(run, proc);
  await 흘린다(proc);
  // 다음 케이스가 이 케이스의 입력 · 화면을 물려받지 않게 정리한다. 정리도 낸 뒤라 다음 케이스 시계에 든다
  await proc.케이스뒤?.(케이스.tcId, 통과);
}

export function 프로시저를등록한다(procedure: ProcedureSpec, body: ProcedureBody): void {
  const cases = procedure.cases as CaseHandle<unknown, unknown>[];
  앱테스트()(procedure.name, async ({ request, appSession }, testInfo) => {
    const 본문시작 = Date.now();
    const 디바이스 = testInfo.project.name;
    base.skip(!선언했나(procedure.platforms, 디바이스), `${procedure.procId}은 ${platformLabel(디바이스)} 환경을 선언하지 않았다`);

    const 낸다 = (result: CaseResult): Promise<void> => 판정을낸다(testInfo, result);
    // 실행을 만든 뒤 프로시저가 변경됐다 — 본문을 돌지 않고 요청의 케이스마다 알린다. 판정이 아니라 테스트도 실패로 끝내지 않는다 (도메인/러너 §5.2 「케이스별 입력」)
    const 받은 = injectedCases();
    if (받은 !== undefined && (받은.length !== cases.length || 받은.some((c, i) => c.tcId !== cases[i]!.tcId))) {
      for (const c of 받은) await 낸다({ tcId: c.tcId, status: 'NA', durationMs: 0, steps: [], error: { message: PROCEDURE_CHANGED } });
      base.skip(true, `${procedure.procId}의 케이스 목록이 요청과 다르다 — 실행을 만든 뒤 프로시저가 변경됐다`);
    }

    const 첫 = cases.findIndex((c) => !보류인가(c));
    // 작성의 돌려 보기만 주는 값이다 — 러너는 비워 넘긴다. 없거나 보류인 번호로 돌면 케이스가 다 건너뜀으로 끝나 조용히 초록이 된다 (공통/2 §4 「테스트 프로시저」)
    const 시작번호 = process.env.PLATFORM_START_CASE || undefined;
    const 시작 = 시작번호 === undefined ? 첫 : cases.findIndex((c) => c.tcId === 시작번호);
    if (시작번호 !== undefined && (시작 === -1 || 보류인가(cases[시작]!))) throw new Error(`${procedure.procId}: PLATFORM_START_CASE=${시작번호 ?? ''} 는 이 프로시저에 없거나 입력이 필요한 케이스다`);
    const steps = cases.map((): StepResult[] => []);
    // 보류 케이스의 판정은 시작할 때 난다 — 그 구간은 건너뛰어 돌려 봐야 달라질 것이 없다
    const results = cases.map((c, i): CaseResult | undefined =>
      c.held === undefined ? undefined : { tcId: c.tcId, status: 'NA', durationMs: 0, steps: steps[i]!, error: { message: c.held } },
    );
    // 케이스 한도는 그 프로젝트의 테스트 한도 그대로다 — 다시 걸면 바뀌므로 먼저 읽어 둔다
    const 한도 = testInfo.timeout;
    const proc: ProcScope = {
      cases,
      at: 시작,
      ...(시작 > 첫 && { 건너뜀까지: 시작 }),
      열림: true,
      시작: 본문시작,
      steps,
      results,
      안낸: results.flatMap((r, i) => (r === undefined ? [] : [i])),
      낸다,
      ...(받은 !== undefined && { 받은 }),
      한도,
      // Playwright 의 한도는 「지금부터」가 아니라 테스트 시작부터 합친 값이라 지난 시간을 더한다. 전체 한도는 걸지 않는다.
      // 본문보다 먼저 도는 고정물의 준비 시간도 같은 시계에 든다 — 느린 고정물을 더하면 그 고정물에 따로 한도를 준다 (도메인/러너 §5.2 「케이스별 한도」)
      한도를건다: () => {
        if (한도 > 0) testInfo.setTimeout(Date.now() - 본문시작 + 한도);
      },
    };
    // 보류 줄을 먼저 낸다 — 케이스가 모두 보류라 통째로 건너뛸 때도, 도중에 러너가 끊을 때도 그 케이스가 못 간 케이스로 채워지지 않는다
    await 흘린다(proc);
    // 케이스가 모두 보류면 폰 연결을 열지 않고 통째로 건너뛴다
    base.skip(첫 === -1, `${procedure.procId}의 케이스가 모두 보류다`);

    const 게임 = isGame(process.env);
    let side: AppSide | undefined;
    // 케이스가 예외로 중단돼도 눌러 둔 손가락 · 키가 다음 케이스까지 남지 않게 거둔다. 번호를 모르는 누르기 · 떼기 실패는 kit 만 거둘 수 있다.
    // Pass 가 아니면 다음 케이스가 화면을 바꾸기 전에 오브젝트 목록을 그 케이스 파일로 먼저 남긴다 (공통/3 "게임 테스트 타입" touchUp · 도메인/게임 §3.10 "실행 결과")
    // 앱은 작성 중 실행일 때만 그 케이스의 화면 구조를 따로 둔다 (도메인/작성 §3.6 "Fail 기록"). 케이스마다 처음 한 번이다.
    // Fail 난 단계 사진을 찍을 때 남긴다. 케이스 끝에 남기면 뒤 단계(뒤로 가기)가 바꾼 화면이라 Fail 순간과 달랐다(MDA 작성 #16262 TP-220)
    const 화면구조남긴케이스 = new Set<string>();
    const 케이스화면구조를남긴다 = async (driver: AppDriver, tcId: string): Promise<void> => {
      if (화면구조남긴케이스.has(tcId)) return;
      화면구조남긴케이스.add(tcId);
      await 화면구조를남긴다(driver, 케이스화면구조파일(tcId));
    };
    proc.케이스뒤 = async (tcId, 통과) => {
      const s = side;
      if (s === undefined) return;
      if (!통과 && s.game !== undefined) {
        await 오브젝트목록을남긴다(s.game, process.env.PLATFORM_RUN_ID ?? '0', process.env.PLATFORM_HISTORY_ID ?? '0', 케이스오브젝트목록파일(tcId));
      }
      // Fail 난 단계 없이 예외 · 한도로 끝난 케이스는 여기서 남긴다
      if (!통과 && s.game === undefined && 'driver' in s) await 케이스화면구조를남긴다(s.driver, tcId);
      await s.game?.입력을거둔다();
      if ('driver' in s) await s.game2?.입력을거둔다();
      // 게임은 화면이 앱 하나라 앞 케이스가 앱을 닫는 일이 없고, 끄고 켜기는 게임 준비 절차가 맡는다
      if (s.game === undefined && 'driver' in s) {
        await 앱을앞에둔다(s.driver);
        if (s.driver2 !== undefined) await 앱을앞에둔다(s.driver2);
      }
    };
    const run: RunScope = {
      seq: 0,
      failed: false,
      stopped: false,
      // 준비 구간 표시 — verify 가 첫 판정에서 켜고 케이스가 바뀔 때 되돌린다
      phase: { started: false, inStep: 0, judged: false },
      proc,
      capture: async (seq, 요소, 실패) => {
        if (side === undefined) return undefined;
        if (!('driver' in side)) return captureGame(side.game, seq);
        const 경로 = await 폰을찍는다(side, seq, 요소, 실패 === true);
        if (실패 === true && side.game === undefined) await 케이스화면구조를남긴다(side.driver, cases[붙는차례(proc)]!.tcId);
        return 경로;
      },
      // 절차는 그때 차례인 케이스에 붙는다 — 케이스 사이 절차는 다음 케이스 것이고 끝 정리는 마지막으로 돈 케이스 것이다
      emit: (result) => {
        const k = 붙는차례(proc);
        result.tcId = cases[k]!.tcId;
        proc.steps[k]!.push(result);
        return emit(testInfo, result);
      },
      ...(게임 && { elementChecks: [], apiCalls: [] }),
    };
    // 본문 안 마무리는 한도에 걸리면 안 돈다 — 그때는 정리 단계에서 끊긴 케이스와 남은 케이스를 가른다.
    // 사람이 멈췄거나 러너가 끊은 것은 가르지 않는다 — 막은 것이 케이스가 아니다
    appSession.마감을건다(async () => {
      if (testInfo.status !== 'timedOut') return;
      멈춤을가른다(run, proc, 한도초과);
      남은케이스를채운다(proc);
      await 흘린다(proc);
    });
    // 끝 정리 절차는 판정이 난 뒤에 마지막으로 돈 케이스의 절차로 붙는다 — 정리 절차를 더한 판정을 한 번 더 낸다.
    // 앞 줄이 먼저 나가 있어 끝 정리 도중 프로세스가 끊겨도 그 케이스의 판정은 남는다 (도메인/러너 §5.2 「같은 케이스의 판정 줄이 다시 오면 뒤 것을 쓴다」)
    appSession.끝정리를건다(async () => {
      const k = 붙는차례(proc);
      const 앞 = proc.steps[k]!.length;
      await 끝정리(run);
      if (proc.steps[k]!.length === 앞 || proc.results[k] === undefined) return;
      proc.안낸.push(k);
      await 흘린다(proc);
    });

    let 던진것: unknown;
    try {
      await runScope.run(run, async () => {
        // 폰 연결과 앱 켜기가 프로시저에 한 번이다. 로그인할 계정 칸은 첫 케이스에 있다 — 그 케이스가 보류면 값을 못 만들어 그냥 켠다 (K22).
        // 본문(공통 준비 구간)도 같은 값을 params 로 받는다 — 첫 케이스를 건너뛰어도 로그인한다
        const 첫값 = 첫케이스값(cases, 받은);
        const intent = 첫값 === undefined ? undefined : await 실어켤값(procedure, 첫값);
        const 연것 = await appSession.open(
          PC항목인가(디바이스) ? { pc: true } : { keepData: keepsAppData(procedure), ...(intent && { intent }), ...(procedure.devices === 2 && { 두대: true as const }) },
        );
        side = 연것;
        // Android 앱 항목도 지난 화면 파일 함수를 적는다 — 옛 꼴 케이스와 같다 (test.ts). 멀티 디바이스 케이스는 둘째 연결로 부른 것도 적는다
        if (!게임 && 'driver' in 연것) {
          앱함수를적게건다(연것.driver);
          if (연것.driver2 !== undefined) 앱함수를적게건다(연것.driver2);
        }
        // 이어 도는 케이스의 준비 구간에서는 driver.waitUntil 도 30초를 넘지 않는다 (공통/2 §4 「케이스 판정」)
        if ('driver' in 연것) 기다림상한을건다(연것.driver);
        if ('driver' in 연것 && 연것.driver2 !== undefined) 기다림상한을건다(연것.driver2);
        if (게임 || 'driver' in 연것) run.맵함수 = true;

        await body(
          bodyArgs(
            procedure.procId,
            request,
            { params: 첫값 ?? {} },
            연것,
            인증목록(process.env.PLATFORM_API_AUTHS),
            판읽기(process.env.PLATFORM_API_DOC_FILE),
            request,
            어드민키(process.env.PLATFORM_ADMIN_KEY),
          ),
        );
        // test.case 를 빼먹은 채 끝나면 그 케이스가 판정 없이 초록으로 남는다 (K20)
        if (proc.열림) throw new Error(`${cases[proc.at]!.tcId}: test.case 를 부르지 않고 본문이 종료됐다`);
      });
    } catch (thrown) {
      // 흐름이 다 끝난 뒤에 온 멈춤 신호는 마지막 케이스 뒤에 둔 절차나 한 번 더 부른 test.case 다 — 붙을 케이스가 없어 판정에는 못 남기지만 초록으로 넘기지 않는다 (K20).
      // 뒤에 보류 케이스가 남았으면 그 케이스의 준비 절차라 그냥 넘긴다
      const 끝난뒤 = thrown instanceof StopTest && !proc.열림 && !cases.some((c, i) => i > proc.at && 보류인가(c));
      멈춤을가른다(run, proc, thrown);
      던진것 = 끝난뒤 ? new Error(`${procedure.procId}: 마지막 케이스 뒤에 절차를 두었거나 test.case 를 다시 불렀다 — 그 뒤는 실행되지 않았다. 끝 정리는 test.cleanup 으로 쓴다`) : thrown;
    }
    남은케이스를채운다(proc);
    await 흘린다(proc);

    // 멈춤 신호는 여기서 끝낸다. 진짜 예외는 Playwright 가 위치까지 보여 주도록 그대로 올린다
    if (던진것 !== undefined && !(던진것 instanceof StopTest)) throw 던진것;
    if (통과아닌것이있나(proc)) throw new Error(`검증 실패: ${run.firstFailure ?? procedure.procId}`);
  });
}
