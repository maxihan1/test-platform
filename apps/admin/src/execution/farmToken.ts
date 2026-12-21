// 이 실행 · 이 사람이 디바이스 팜에 누구 이름으로 붙나를 고른다 (도메인/러너 §5.2 「팜 토큰은 누른 사람 것이 먼저다」)
// 누른 사람 · 서버 계정(DEVICE_FARM_RUN_AS) 모두 Auth 대신 PAT 다. undefined 면 SSO 를 끈 설치 · 서버 계정을 못 받음 — farm.ts 팜머리가 DEVICE_FARM_TOKEN 으로 채운다

import type { Pool } from 'pg';

import { 대신PAT } from '../auth/delegatedPat.js';
import { SSO설정읽기 } from '../auth/oidc.js';
import { type 요청표시, 표시본문 } from './farm.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

const 왜 = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/** 서버 계정 — 정기 · 빌드 실행 · 작성 AI · 기기 성능 · 기기 목록. RUN_AS 가 비었거나 못 받으면 undefined(DEVICE_FARM_TOKEN 으로 물러선다) */
export async function 서버팜토큰(env: NodeJS.ProcessEnv = process.env): Promise<string | undefined> {
  const 이름 = env.DEVICE_FARM_RUN_AS?.trim() ?? '';
  if (이름 === '' || SSO설정읽기(env) === null) return undefined;
  try {
    return await 대신PAT({ username: 이름 });
  } catch (err) {
    console.error(`[farm-token] 서버 계정(DEVICE_FARM_RUN_AS)의 대신 PAT 를 못 받아 DEVICE_FARM_TOKEN 으로 간다 — DEVICE_FARM_RUN_AS · Auth delegated-pats clients 를 확인하세요: ${왜(err)}`);
    return undefined;
  }
}

/**
 * 그 계정 auth_sub 의 대신 PAT. 계정이 없거나 꺼졌거나 Auth 에 안 묶였으면(비밀번호로 만든 계정) null. 못 받으면 던진다 —
 * BTS 자동 설정(bts/setup.ts)도 같이 쓴다
 */
export async function 계정대신PAT(username: string): Promise<string | null> {
  const authSub = await 활성authSub(username);
  return authSub === undefined ? null : 대신PAT({ userId: authSub });
}

async function 활성authSub(username: string): Promise<string | undefined> {
  const { rows } = await (await db()).query<{ auth_sub: string | null }>('SELECT auth_sub FROM app_user WHERE username = $1 AND is_active', [username]);
  return rows[0]?.auth_sub ?? undefined;
}

/**
 * 그 사람이 실행 창 실행으로 Device VISION 에 붙는 이름(Auth user id). Device VISION 예약의 주인(owner)과 같은 값이다.
 * SSO 를 끈 설치 · 꺼진 · Auth 에 안 묶인 계정은 undefined. 그 사람의 실행은 서버 계정으로 붙어서 본인 예약이 없다 (호환성 §7 compat-devices `mine` · LEFT-F1-55)
 */
export async function 팜사용자id(username: string): Promise<string | undefined> {
  return SSO설정읽기() === null ? undefined : 활성authSub(username);
}

/**
 * 그 사람 이름의 팜 토큰. 꺼진 · Auth 에 안 묶인 계정은 서버 계정이다 — 이전 버전의 「토큰을 안 넣은 사람」과 같다.
 * **그 사람 것을 못 받으면 던진다** — 서버 계정으로 물러서면 Auth 가 끈 사람이 서버 이름으로 폰을 잡는다. 부르는 쪽이 그 항목을 NA 로 닫는다
 */
export async function 사람팜토큰(username: string): Promise<string | undefined> {
  if (SSO설정읽기() === null) return undefined;
  return (await 계정대신PAT(username)) ?? 서버팜토큰();
}

/**
 * 사람이 누른 실행(실행 버튼 · 실패 다시 실행 · 한 건 실행)이면 누른 사람 이름. 정기 · 빌드 실행은 늘 서버 계정이다 —
 * 정기 실행의 triggered_by 는 '스케줄러' 라 계정이 아니고, 빌드 실행은 CI 가 눌렀다
 */
export async function 실행팜토큰(runId: number): Promise<string | undefined> {
  if (SSO설정읽기() === null) return undefined;
  // kind 로 거르지 않는다 — 케이스 실행과 E2E 실행이 같은 번호 줄을 쓴다
  const { rows } = await (await db()).query<{ username: string }>(
    `SELECT u.username FROM test_run r JOIN app_user u ON u.username = r.triggered_by
      WHERE r.run_id = $1 AND r.origin IN ('MANUAL', 'RERUN', 'SINGLE') AND u.is_active`,
    [runId],
  );
  const 누가 = rows[0]?.username;
  return 누가 === undefined ? 서버팜토큰() : 사람팜토큰(누가);
}

/** 실행을 요청한 사람 — 사람이 누른 실행은 누를 때 적어 둔 이름(옛 줄은 계정 이름), 정기 · 빌드 실행은 그 말이다 (러너 §5.2 "요청한 사람 · 용도" · 2026-12-01 사용자) */
export function 요청한사람(origin: string, 이름: string | null, 계정: string | null): string | null {
  if (origin === 'SCHEDULED') return '정기 실행';
  if (origin === 'BUILD') return '빌드 실행';
  return 이름 === null || 이름 === '' ? 계정 : 이름;
}

const 실행표시질의 = {
  test_run: 'SELECT origin, triggered_by_name, triggered_by FROM test_run WHERE run_id = $1',
  perf_run: 'SELECT origin, triggered_by_name, triggered_by FROM perf_run WHERE id = $1',
} as const;

/**
 * 실행이 Device VISION 사용 시작에 싣는 표시. 표시일 뿐이라 못 읽어도 사용 시작은 간다(이름 없이 용도만).
 * 기기 성능 실행은 perf_run 의 같은 칸을 읽는다
 */
export async function 실행표시(runId: number, 표: keyof typeof 실행표시질의 = 'test_run'): Promise<요청표시> {
  try {
    const 줄 = (await (await db()).query<{ origin: string; triggered_by_name: string | null; triggered_by: string | null }>(실행표시질의[표], [runId])).rows[0];
    return 표시본문(줄 === undefined ? undefined : 요청한사람(줄.origin, 줄.triggered_by_name, 줄.triggered_by), 'run');
  } catch (err) {
    console.error(`[farm-token] ${표} ${runId} 을 요청한 사람을 못 읽어 이름 없이 사용을 시작한다: ${왜(err)}`);
    return 표시본문(undefined, 'run');
  }
}

/** 사람이 누른 테스트 실행(테스트 모드) — 그 계정의 표시 이름. 못 읽으면 계정 이름이다 */
export async function 사람표시(username: string): Promise<요청표시> {
  try {
    const 이름 = (await (await db()).query<{ display_name: string }>('SELECT display_name FROM app_user WHERE username = $1', [username])).rows[0]?.display_name;
    // 빈 이름이면 표시본문이 이름을 빼므로 계정 이름으로 대신한다 — 요청한사람의 빈 triggered_by_name 과 같다
    return 표시본문(이름?.trim() ? 이름 : username, 'run');
  } catch (err) {
    console.error(`[farm-token] ${username} 의 표시 이름을 못 읽어 계정 이름으로 사용을 시작한다: ${왜(err)}`);
    return 표시본문(username, 'run');
  }
}
