// 실행 항목을 실행 단위로 묶어 러너에 분배한다 — 보내고 결과를 되쓰는 것은 execUnit.ts 다 (SPEC §3.2)
// 대기줄은 모듈 전역이다. 실행 묶음마다 2개씩 돌면 두 사람이 동시에 누를 때 4개가 돈다 —
// 대상 서버가 2코어라 그 이상은 느려지기만 한다 (SPEC §9)

import { PC항목인가 } from '@platform/kit';

import { 실행문서비교 } from '../apidoc/runCompare.js';
import { 배포실행뒤 } from '../bts/deployFlow.js';
import { 실패등록 } from '../bts/failReport.js';
import { 게임자동수정실행뒤 } from '../bts/gameFix.js';
import { Pass알림넣기 } from '../bts/passNotice.js';
import { 테스트수정실행뒤 } from '../bts/testFixRerun.js';
import { QA리포트를맡긴다 } from '../reporting/qaReport.js';
import { 안정화집계를맡긴다 } from '../stability/aggregate.js';

import { 스모크뒤 } from './buildRun.js';
import { 디바이스로돌린다 } from './devicesRun.js';
import { 단위로묶는다, 단위를닫는다, 단위를돌린다, 도는동안늘린다, type 실행단위 } from './execUnit.js';
import { 잡기를늘린다, 팜주소 } from './farm.js';
import { 할당끝난이유, type 할당끝남 } from './farmAcquire.js';
import { 실행팜토큰, 실행표시 } from './farmToken.js';
import { notifyRun } from './notify.js';
import { PC로, PC기다림_ms } from './pcFarm.js';
import { PC영상을찍는다 } from './pcVideo.js';
import { Chrome차례, PC차례 } from './phone.js';
import { 준비를끊는다, 준비실패로닫는다, 준비하고돌린다 } from './prep.js';
import type { 잡은폰 } from './runner.js';
import { finishRun, type PendingItem } from './store.js';

const 대기줄: (() => Promise<void>)[] = [];
let 도는중 = 0;

export function limit(): number {
  const 설정 = Number(process.env.EXECUTION_CONCURRENCY);
  return Number.isInteger(설정) && 설정 > 0 ? 설정 : 2;
}

async function drain(): Promise<void> {
  for (;;) {
    const 일 = 대기줄.shift();
    if (일 === undefined) {
      도는중 -= 1;
      return;
    }
    await 일();
  }
}

export function enqueue<T>(task: () => Promise<T>): Promise<T> {
  return new Promise<T>((done, fail) => {
    대기줄.push(async () => {
      try {
        done(await task());
      } catch (err) {
        // 한 작업이 깨져도 대기줄은 계속 돈다. 넣은 쪽에만 알린다
        fail(err);
      }
    });
    while (도는중 < limit() && 대기줄.length > 0) {
      도는중 += 1;
      void drain();
    }
  });
}

// 멈춘 실행의 표시. 대기줄에 이미 들어간 일은 빼낼 수 없으므로 자기 차례가 왔을 때 스스로 물러난다.
// 항목은 abortRun 이 DB 에서 이미 닫았다 (SPEC §3.2)
const 멈춘실행 = new Set<number>();

export function markAborted(runId: number): void {
  멈춘실행.add(runId);
  // 준비 차례를 기다리거나 준비 요청이 가는 중이면 끊는다 — 실행은 abortRun 이 이미 ABORTED 로 닫았다
  준비를끊는다(runId);
}

const runOne = (runId: number, 단위: 실행단위, 잡은폰?: 잡은폰, 끝난이유?: () => Promise<할당끝남 | undefined>): Promise<void> =>
  단위를돌린다(runId, 단위, () => 멈춘실행.has(runId), 잡은폰, 끝난이유);

async function 빌드파일(buildId: number): Promise<string | null> {
  const { pool } = await import('../db/index.js');
  return (await pool.query<{ file_path: string | null }>('SELECT file_path FROM app_build WHERE id = $1', [buildId])).rows[0]?.file_path ?? null;
}

/**
 * 윈도우 PC 항목 — PC 줄에 서서 VISION 에서 PC 를 잡고(빈 PC 가 없으면 1분마다 120분까지) 고정한 zip 을 한 번 깐 뒤
 * 항목을 차례로 돌리고 놓는다. 폰 게임 실행과 같은 형태고 폰 디바이스 줄은 안 쓴다 (도메인/게임 §3.10 「실행 하나의 흐름」)
 */
async function PC실행(runId: number, 단위들: 실행단위[]): Promise<void> {
  const 닫는다 = async (이유: string): Promise<void> => {
    for (const 단위 of 단위들) if (!멈춘실행.has(runId)) await 단위를닫는다(단위, 이유);
  };
  await PC차례(async () => {
    const 팜 = 팜주소();
    if (팜 === undefined) return 닫는다('이 서버에는 Device VISION(DEVICE_FARM_URL)이 연결되어 있지 않습니다');
    // 실행 하나의 빌드는 하나다 — 실행을 만들 때 고정했다(PC 게임의 빌드는 늘 zip)
    const buildId = 단위들[0]!.케이스들[0]!.buildId;
    const zip = buildId === undefined ? null : await 빌드파일(buildId);
    if (zip === null) return 닫는다('Windows 빌드가 없습니다');
    let 처음토큰: string | undefined;
    try {
      처음토큰 = await 실행팜토큰(runId);
    } catch (err) {
      return 닫는다(`누른 사람의 Device VISION 토큰을 받지 못했습니다: ${err instanceof Error ? err.message : String(err)}`);
    }
    const 다시받기 = (): Promise<string | undefined> => 실행팜토큰(runId).catch(() => 처음토큰);
    const 표시 = await 실행표시(runId);
    await PC로(
      팜,
      zip,
      { 기다림ms: PC기다림_ms, 멈췄나: () => 멈춘실행.has(runId), 토큰: 다시받기, 표시 },
      async (pc) => {
        const 늘리기 = async (): Promise<void> => {
          pc.끝 = (await 잡기를늘린다(팜, pc.serial, fetch, await 다시받기(), pc.번호표)) ?? pc.끝;
        };
        const 끝난이유 = async (): Promise<할당끝남 | undefined> => 할당끝난이유(팜, pc, await 다시받기(), fetch, 표시);
        for (const 단위 of 단위들) {
          if (멈춘실행.has(runId)) return;
          const 지금 = await 다시받기();
          await 늘리기();
          // 폰과 같다. 이미 종료됐으면 이 단위부터 보내지 않고, 도는 사이에 종료되면 저장하기 전에 다시 본다 (실행 §3.2 "할당이 종료되면")
          const 끝남 = await 끝난이유();
          if (끝남 !== undefined) {
            await 단위를닫는다(단위, 끝남.이유);
            continue;
          }
          await 도는동안늘린다(
            늘리기,
            // 실패 영상은 실행 단위 구간만 화면 통로에서 녹화한다. 시험 · 호환성 실행은 남기지 않는다 (도메인/게임-연결 §3.10 "증적 · 결과")
            () =>
              PC영상을찍는다({ 팜, serial: pc.serial, 토큰: 다시받기, runId, execId: 단위.execId }, () =>
                runOne(runId, 단위, { udid: pc.serial, 토큰: 지금, 화면: pc.화면, 이름: pc.serial, 게임: pc.게임 }, 끝난이유),
              ),
          );
        }
      },
      닫는다,
    );
  });
}

// 요청을 받은 쪽은 기다리지 않는다. run_id만 돌려주고 실행은 여기서 계속된다 (SPEC §7)
export async function dispatch(runId: number, items: PendingItem[]): Promise<void> {
  // 항목을 기다리게 하지 않는다 — 항목은 케이스가 만들어진 판을 DB 에서 읽는다. 끝내기 전에만 기다린다 (도메인/API §3.8 "실행 시작 때 비교")
  const 비교하기 = 실행문서비교(runId).catch((err: unknown) => {
    console.error(`[execution] 실행 ${runId}의 API 문서를 비교하지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  });
  // 같은 케이스 항목(반복 회차 · PC · 모바일)은 하나씩 돈다. 나란히 돌면 같은 데이터를 두고 부딪힌다 —
  // run 20903 에서 재고 1개 상품 · 서버 초기화 케이스가 짝 회차와 같은 시각에 깨졌다 (SPEC 실행 §3.2 · PRD-F9-36).
  // 케이스마다 앞 항목이 끝나야 다음을 대기줄에 넣으므로 회차는 케이스 순서로 한 바퀴씩 돌고, 다른 케이스는 상한까지 나란히 돈다.
  // 돌리는 단위는 실행 단위다 — 프로시저는 케이스 줄 여럿이 차례 하나이고 같은 프로시저의 실행 단위도 하나씩 돈다 (SPEC 실행 §3.2 「테스트 프로시저 실행」)
  const 단위들 = 단위로묶는다(items);
  const 첫 = (단위: 실행단위): PendingItem => 단위.케이스들[0]!;
  const 폰인가 = (단위: 실행단위): boolean => 첫(단위).platform === 'android';
  const PC인가 = (단위: 실행단위): boolean => PC항목인가(첫(단위).platform);
  const 케이스줄 = new Map<string, 실행단위[]>();
  for (const 단위 of 단위들.filter((u) => !폰인가(u) && !PC인가(u))) {
    const 열쇠 = 단위.procId ?? 첫(단위).tcId;
    const 줄 = 케이스줄.get(열쇠);
    if (줄 === undefined) 케이스줄.set(열쇠, [단위]);
    else 줄.push(단위);
  }
  // android(앱 · 게임)는 전역 상한 밖이다 — 상한은 컨테이너 러너의 CPU 를 지키는 값이라 디바이스에서 도는 항목이 자리를 쓸 이유가 없다.
  // 잡은 디바이스마다 묶음을 차례로 돈다 — 같은 케이스 · 같은 묶음은 한 디바이스에서 하나씩이다 (SPEC 실행 §3.2 「멀티 디바이스 실행」)
  const 폰들 = 단위들.filter(폰인가);
  const PC들 = 단위들.filter(PC인가);
  const 항목을돌린다 = async (): Promise<void> => {
    await Promise.all([
      ...[...케이스줄.values()].map(async (줄) => {
        for (const 단위 of 줄) {
          // 실제 폰 모바일 항목은 Chrome 줄 → 동시성 자리 차례다 — 줄에서 기다리는 동안 웹 실행 자리를 묶지 않게 (도메인/실행 §3.2 「모바일 웹 실행 위치」)
          const 돌기 = () => enqueue(() => runOne(runId, 단위));
          await (첫(단위).실제폰 === true ? Chrome차례(돌기) : 돌기());
        }
      }),
      ...(폰들.length > 0 ? [디바이스로돌린다(폰들, { runId, 멈췄나: () => 멈춘실행.has(runId), 돌기: (단위, 폰, 끝난이유) => runOne(runId, 단위, 폰, 끝난이유) })] : []),
      ...(PC들.length > 0 ? [PC실행(runId, PC들)] : []),
    ]);
  };
  // 돌리기 전에 대상 서버 줄의 준비 주소를 한 번 부른다 — 같은 준비 주소의 실행이 도는 중이면 끝날 때까지 기다린다.
  // 같은 애플리케이션(tc_id 접두사) · 같은 대상 서버의 같은 아이디로 로그인하는 앱 · 게임 실행도 기다린다 — 한 계정이 두 디바이스에 접속하면 게임이 막는다.
  // 실패하면 항목을 안 돌리고 PREP_FAILED 로 닫는다. 아래 뒷일(스모크 판정 · 알림 · Issue Bunker)은 끝난 실행처럼 그대로 탄다 (도메인/실행 §3.2 「실행 전 준비」)
  const 계정열쇠 = [...new Set(폰들.flatMap((u) => u.케이스들.flatMap((c) => (c.로그인 ?? []).map((아이디) => `계정 ${c.tcId.split('-')[0]!} ${c.baseUrl} ${아이디}`))))];
  const 준비 = await 준비하고돌린다(runId, () => 멈춘실행.has(runId), 항목을돌린다, 계정열쇠);
  if (준비.결과 === '실패') {
    // 닫기가 깨져도 아래 뒷일은 탄다. 실행은 RUNNING 으로 남고 재기동 복구가 닫는다
    await 준비실패로닫는다(runId, 준비.note).catch((err: unknown) => {
      console.error(`[execution] 실행 ${runId}을 준비 실패로 닫지 못했다: ${err instanceof Error ? err.message : String(err)}`);
    });
  }
  // 멈춘 실행은 ABORTED 로 이미 닫혔다. finishRun 은 RUNNING 만 건드리므로 그대로 둬도 되지만,
  // 표시를 남겨 두면 다음 실행의 같은 번호에서 오판할 수 있어 여기서 치운다
  멈춘실행.delete(runId);
  await 비교하기;
  await finishRun(runId);
  // 정기 실행이면 안정화 지표에 집계한다. trace 풀기를 길게(2시간까지) 기다려 안 기다린다 — 깨져도 줄이 로그만 남긴다 (도메인/안정화 §3.15 「집계」)
  void 안정화집계를맡긴다(runId);
  // 그 빌드 묶음의 승인 전 QA 리포트를 다시 만든다 — 깨져도 줄이 로그만 남긴다 (도메인/리포팅 §3.17 결정 4)
  void QA리포트를맡긴다({ runId });

  // 빌드 스모크의 마지막 실행이 다 통과했으면 회귀를 건다. 실패해도 이 실행은 이미 끝났다 (도메인/실행 §3.11)
  try {
    await 스모크뒤(runId);
  } catch (err) {
    console.error(`[execution] 실행 ${runId} 뒤 회귀를 걸지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }

  // BTS 프로젝트 배포 신호가 건 스모크면 판정하고, 맡은 버그의 딸린 케이스가 다 통과했으면 닫는다 (도메인/BTS 「새 기능 바퀴」)
  try {
    await 배포실행뒤(runId);
  } catch (err) {
    console.error(`[execution] 실행 ${runId} 뒤 Issue Bunker 배포 판정 · 재검증을 못 했다: ${err instanceof Error ? err.message : String(err)}`);
  }

  // Issue Bunker 「테스트 수정」 바퀴의 다시 실행이면 이슈를 닫거나 「QA 검토」로 되돌린다. 깨지면 60초 점검이 다시 한다 (도메인/BTS 「테스트 수정 바퀴」 5)
  try {
    await 테스트수정실행뒤(runId);
  } catch (err) {
    console.error(`[execution] 실행 ${runId} 뒤 Issue Bunker 테스트 수정 판정을 못 했다: ${err instanceof Error ? err.message : String(err)}`);
  }

  // BTS 를 안 이은 게임 애플리케이션이면 조작 실패 케이스로 테스트 고침을 스스로 세운다. 깨져도 실행은 이미 끝났다 (도메인/게임 §3.10 「실패 자동 수정」)
  try {
    await 게임자동수정실행뒤(runId);
  } catch (err) {
    console.error(`[execution] 실행 ${runId} 뒤 게임 실패 자동 수정을 세우지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 알림 전송이 실패해도 실행은 실패가 아니다. 실행은 이미 끝났고 결과는 test_run 에 남아 있다 (SPEC §8.9)
  try {
    await notifyRun(runId);
  } catch (err) {
    console.error(`[execution] 실행 ${runId}의 Slack 알림을 보내지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }

  // BTS 를 이은 프로젝트면 실패를 보낼 줄에 넣는다. 보내기는 60초 점검이 한다 — 넣다 깨져도 실행은 이미 끝났다 (도메인/BTS 「버그 바퀴」)
  try {
    await 실패등록(runId);
  } catch (err) {
    console.error(`[execution] 실행 ${runId}의 실패를 Issue Bunker 보낼 줄에 넣지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 열린 이슈의 케이스가 모두 Pass 했으면 그 이슈에 한 번 알린다. 닫을지는 사람이 정한다 (도메인/BTS "Pass 알림")
  try {
    await Pass알림넣기(runId);
  } catch (err) {
    console.error(`[execution] 실행 ${runId}의 Pass 알림을 Issue Bunker 보낼 줄에 넣지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }
}
