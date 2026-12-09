// 실행 만들기 요청의 형태와 오류 종류, DB 를 열기 전에 끝나는 요청 검사 (SPEC §3.2 · §8.2). store.ts 가 300줄을 넘어 나눴다

import type { Platform } from '@platform/kit';

import { PC디바이스글 } from './pcPlatform.js';

// 사람이 읽을 자리에서는 PC·모바일로 쓴다. desktop·mobile은 코드와 러너 사이에서만 쓰는 이름이다
export const PLATFORM_LABEL: Record<Platform, string> = { desktop: 'PC', mobile: '모바일', android: 'Android 앱', ...PC디바이스글 };

// 요청이 잘못된 것과 서버가 고장난 것을 라우트가 문자열로 가려내지 않게 한다
export class RunInputError extends Error {
  constructor(
    readonly code:
      | 'CASE_NOT_FOUND'
      | 'INVALID_REQUEST'
      | 'MIXED_SERVICE'
      | 'MIXED_KIND'
      | 'ENV_NOT_FOUND'
      | 'SERVICE_FORBIDDEN'
      | 'TOO_MANY_ITEMS'
      | 'BAD_RERUN'
      // 선택한 디바이스 목록이 틀렸거나(빈 목록 · 20대 넘음 · serial 형식 아님 · 중복) 멀티 디바이스 케이스가 들었는데 1대다 (도메인/실행 §7 devices)
      | 'BAD_DEVICES'
      // 러너가 프로시저를 못 돈다 — 사람이 건 실행만 거절한다(자동 실행은 프로시저 안 케이스만 뺀다). 도메인/실행 §3.2 「러너 능력」
      | 'RUNNER_NO_PROCEDURE'
      // 정기 · 빌드 · 배포 신호 실행에서 플랫폼 밖 값 · 지원 패드 밖 패드 · 못 보내는 프로시저 케이스를 빼고 나니 돌 항목이 없다 — 실패가 아니다(그 종류 실행만 안 선다)
      | 'NO_ITEMS',
    message: string,
    // TOO_MANY_ITEMS 는 응답에 상한과 요청 건수를 같이 싣는다 (SPEC §8.2).
    // 러너가 프로시저를 못 돌아 비운 NO_ITEMS 는 뺀 수를 싣는다 — 정기 실행이 회차 기록에 까닭을 남긴다 (도메인/정기실행 §3.16 「테스트 프로시저」)
    readonly detail: { limit: number; requested: number } | { procSkipped: number; multiSkipped?: number } | { detail: 'MIN_2' } | undefined = undefined,
  ) {
    super(message);
    this.name = 'RunInputError';
  }
}

// 한 번에 만들어질 실행 항목의 상한. 설정값으로 빼지 않는다 — 설정이 늘면 「어느 값이었더라」가 는다.
// 숫자를 바꾸려면 SPEC §8.2 를 먼저 고친다
export const MAX_ITEMS = 5000;

export interface RunItemInput {
  tcId: string;
  platforms: Platform[];
  params: Record<string, unknown>;
  expected: Record<string, unknown>;
  timeoutMs?: number;
}

export interface CreateRunInput {
  // 제목은 받지 않는다 — 시작 방식과 담긴 케이스로 서버가 짓는다 (SPEC 실행 §7 「자동 제목」)
  origin: 'MANUAL' | 'SCHEDULED' | 'BUILD';
  // 빌드로 시작한 실행만. 없으면 그 줄의 최신 빌드를 고정한다 (도메인/실행 §3.11)
  build?: { id: number; no: string; stage: 'SMOKE' | 'FULL' | 'RECHECK' };
  // 「실패 N건 다시 실행」이 싣는 원래 실행. 있으면 시작 방식이 RERUN 이다
  rerunOf?: number;
  // 로그인한 사람의 아이디. 요청 본문이 아니라 문(auth/gate.ts)이 실어 준 값에서 온다 (SPEC §3.5)
  triggeredBy: string;
  // 실행 당시의 사람 이름을 박제한다. 계정 이름이 바뀌거나 지워져도 과거 증적은 흔들리지 않는다.
  // 비어 있으면 인증 도입 이전 행이라는 표시다 (SPEC §3.5 · §6 · §8.6)
  triggeredByName?: string;
  // 대상 서버 키. 기본값을 두지 않는다 — 안 채우면 빈 칸이 아니라 틀린 값이 남는다 (SPEC §6)
  env: string;
  // 회차 수. 요청 최상위에 하나다 — 항목마다 다르면 「실행 항목이 N건 생깁니다」를 셀 수 없다 (SPEC §8.2)
  repeat?: number;
  // 끝났을 때 Slack 으로 알릴지. 기본은 꺼짐이고 정기 실행만 늘 켠다 (SPEC §8.9)
  notifySlack?: boolean;
  // 모바일 웹 실행 위치. 고르개가 없는 시작(정기 · 빌드)은 서버 흉내다 (도메인/실행 §3.2 「모바일 웹 실행 위치」)
  mobileOn?: 'server' | 'vision';
  // 정기 실행 세트의 회차가 만든 실행만. 제목에 세트 이름 · 실행에 회차 번호를 달고, 통과 항목 logcat 은 안정화 기준 세트만 받는다 (도메인/정기실행 §3.16 「실행 만들기」)
  sched?: { occurrenceId: number; setName: string; base: boolean };
  // android 항목을 나눠 실행할 Device VISION 디바이스(serial) — 사람이 건 실행만 싣고 검사는 createRun 이 한다(본문 그대로 받는다). 안 오면 비어 있는 디바이스 1대 · 멀티 디바이스 케이스가 들면 2대 (도메인/실행 §3.2 "멀티 디바이스 실행")
  devices?: unknown;
  items: RunItemInput[];
}

// tcId 접두사가 곧 서비스다. 요청이 서비스를 따로 싣게 두면 번호와 서비스가 어긋날 수 있다 (SPEC §7)
export function prefixOf(tcId: string): string {
  return tcId.split('-')[0] ?? '';
}

/** DB 를 열기 전에 요청 형태만 본다. 중복 항목 · 애플리케이션 섞임 · 대상 서버 · 반복 · 건수 상한이다 */
export function 요청을검사한다(input: CreateRunInput): { prefix: string; repeat: number } {
  if (input.items.length === 0) throw new RunInputError('INVALID_REQUEST', '실행할 케이스가 하나도 없다');

  // 같은 실행 안에서 케이스×환경은 한 행뿐이다(run_item의 UNIQUE). 조용히 버리면 뒤에 넣은 입력값이 사라진다
  const seen = new Set<string>();
  for (const item of input.items) {
    if (item.platforms.length === 0) throw new RunInputError('INVALID_REQUEST', `${item.tcId}에 실행할 환경이 없다`);
    for (const platform of item.platforms) {
      const key = `${item.tcId}/${platform}`;
      if (seen.has(key)) {
        throw new RunInputError('INVALID_REQUEST', `${item.tcId}의 ${PLATFORM_LABEL[platform]} 환경이 두 번 들어 있다`);
      }
      seen.add(key);
    }
  }

  // 한 실행은 한 서비스다. 그래야 증적 머리말의 서비스 이름이 실행 전체를 대표한다 (SPEC §7)
  const prefixes = [...new Set(input.items.map((i) => prefixOf(i.tcId)))];
  if (prefixes.length > 1) {
    throw new RunInputError('MIXED_SERVICE', `한 실행에 애플리케이션이 섞여 있다: ${prefixes.join(', ')}`);
  }
  const prefix = prefixes[0] ?? '';
  if (input.env.trim() === '') throw new RunInputError('INVALID_REQUEST', '대상 서버를 선택하지 않았다');

  const repeat = input.repeat ?? 1;
  if (!Number.isInteger(repeat) || repeat < 1) {
    throw new RunInputError('INVALID_REQUEST', '반복 횟수는 1 이상의 정수여야 한다');
  }

  // 막는 것은 repeat 가 아니라 만들어질 건수다. 그래야 케이스 수가 늘어도 같이 보호된다 (SPEC §8.2).
  // 동시 실행 2 는 돌아가는 프로세스 수를 막지 INSERT 건수를 막지 않는다
  const requested = input.items.reduce((n, i) => n + i.platforms.length, 0) * repeat;
  if (requested > MAX_ITEMS) {
    throw new RunInputError(
      'TOO_MANY_ITEMS',
      `한 번에 ${MAX_ITEMS}건까지 만들 수 있는데 ${requested}건을 요청했다`,
      { limit: MAX_ITEMS, requested },
    );
  }
  return { prefix, repeat };
}
