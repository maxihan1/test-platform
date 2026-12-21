// 실패 등록이 이슈에 싣는 로그 줄을 읽고 고른다. trace 기록 · 디바이스 logcat · 게임 오류 파일 (도메인/BTS "버그 바퀴")
// failBody.ts · failReport.ts 가 300줄을 넘어 떼어 냈다. 고르기는 순수 함수이고 읽기는 DB · 증적 파일을 본다

import { setTimeout as 잠깐 } from 'node:timers/promises';

import { GAME_ERRORS_FILE } from '@platform/kit';
import { PC항목인가 } from '@platform/kit/types';
import type { Pool } from 'pg';

import { 실행단위번호 } from '../execution/execRead.js';
import { 게임실패파일읽기, 팜logcat읽기, 팜증적받는중 } from '../execution/farmEvidence.js';

/** 이슈에 싣는 logcat 줄 수 */
export const 폰로그상한 = 10;

export interface 폰오류줄 {
  /** 자르지 않은 줄 — 가린 뒤에 본문이 자른다. 자른 뒤 가리면 잘린 자리에 걸친 비밀값 앞부분이 그대로 나간다 */
  줄: string[];
  /** 상한에 걸려 못 실은 오류 줄 수 */
  더: number;
}

// threadtime 형태 `11-04 10:00:03.000  4321  4321 E 태그: 글` — 수준 E · F 만
const 오류줄형태 = /^\d\d-\d\d \d\d:\d\d:\d\d\.\d+\s+(\d+)\s+\d+\s+([EF])\s/;
// Appium 연결이 띄운 앱 — `for top-activity` · `for next-top-activity` 이고 Android 9 까지는 `for activity` 다. 프로세스 이름은 `패키지` 나 `패키지:하위` 다
const 프로세스시작 = /Start proc (\d+):([^/\s]+)\/\S+ for (\S+)/;
const 활동관리 = /\sActivity(?:Task)?Manager\s*:/;

/**
 * 팜 logcat 은 폰 전체 기록이라 남의 앱 오류가 훨씬 많다(adbd · keystore …). 앱이 뜬 줄(화면을 띄우려고 시작한 프로세스)에서
 * 앱 PID 를 찾아 그 PID 의 E · F 줄과 시스템이 앱을 두고 남긴 오류 줄(ANR · 네이티브 크래시)만 고른다.
 * 죽은 자리가 가장 쓸모 있어 FATAL 이 있으면 거기서부터, 없으면 실패 순간에 가까운 끝에서부터 싣는다
 */
export function logcat오류줄(글: string): 폰오류줄 {
  const 줄들 = 글.split('\n');
  const 시작들 = 줄들.flatMap((l) => {
    const m = 프로세스시작.exec(l);
    return m === null ? [] : [{ pid: m[1]!, 패키지: m[2]!.split(':')[0]!, 앱: m[3]!.endsWith('activity') }];
  });
  const 앱 = new Set(시작들.filter((s) => s.앱).map((s) => s.패키지));
  const 앱pid = new Set(시작들.filter((s) => 앱.has(s.패키지)).map((s) => s.pid));
  // 패키지 이름 뒤가 끊겨야 한다 — com.demo.market 이 com.demo.market.ops 줄을 잡지 않게
  const 앱이름 = new RegExp(`(?:${[...앱].map((p) => p.replaceAll('.', '\\.')).join('|')})(?![\\w.])`);
  const 고른 = 줄들.filter((l) => {
    const m = 오류줄형태.exec(l);
    if (m === null) return false;
    // 앱이 뜬 줄이 없으면(연결 전에 이미 떠 있었다) 누구 것이든 죽은 줄만 — 남은 E 줄은 거의 다 남의 것이다
    if (앱.size === 0) return m[2] === 'F' || l.includes('FATAL');
    if (앱pid.has(m[1]!)) return true;
    // 남이 남긴 앱 줄은 ANR(ActivityManager)과 네이티브 크래시 머리(F)만 — 화면 합성(SurfaceFlinger · WindowManager)도 패키지를 달지만 오류가 아니다
    return (m[2] === 'F' || 활동관리.test(l)) && 앱이름.test(l);
  });
  const 첫 = 고른.findIndex((l) => l.includes('FATAL'));
  const 실을 = 첫 === -1 ? 고른.slice(-폰로그상한) : 고른.slice(첫, 첫 + 폰로그상한);
  return { 줄: 실을.map((l) => l.trimEnd()), 더: 고른.length - 실을.length };
}

// kit 이 오류마다 남기는 첫 줄 `#12 2026-12-07T01:02:03Z Exception: 글` — 그 아래 스택 줄은 싣지 않는다 (kit gameEvidence.ts 게임오류를남긴다).
// Warning · Log 는 뺀다 (도메인/BTS 「버그 바퀴」)
// 시각이 빈 줄(`#3  Error: …` · 옛 SDK)도 잡는다
const 게임오류머리 = /^#\d+ (?:\S+ )?\s*(?:Exception|Error):/;

/** game-errors.txt 의 Exception · Error 첫 줄들. 처음 난 오류가 원인에 가까워 앞에서부터 싣는다 */
export function 게임오류줄(글: string): 폰오류줄 {
  const 고른 = 글.split('\n').filter((l) => 게임오류머리.test(l));
  return { 줄: 고른.slice(0, 폰로그상한).map((l) => l.trimEnd()), 더: Math.max(고른.length - 폰로그상한, 0) };
}

const 기록상한 = 5;

/** trace 를 다 풀었을 때만 실패한 요청 · 콘솔 오류를 준다. 값은 적재 때 이미 가렸다(execution/traceIngest.ts) */
export async function 기록읽기(pool: Pool, historyId: number): Promise<{ 네트워크: string[] | null; 콘솔: string[] | null }> {
  const 상태 = await pool.query<{ status: string }>('SELECT status FROM run_trace WHERE history_id = $1', [historyId]);
  if (상태.rows[0]?.status !== 'DONE') return { 네트워크: null, 콘솔: null };
  const [망, 콘솔] = await Promise.all([
    pool.query<{ method: string; url: string; status: number | null; failure: string | null }>(
      `SELECT method, url, status, failure FROM run_network
        WHERE history_id = $1 AND (status >= 400 OR failure IS NOT NULL) ORDER BY ord LIMIT ${String(기록상한)}`,
      [historyId],
    ),
    pool.query<{ level: string; text: string }>(
      `SELECT level, text FROM run_console WHERE history_id = $1 AND level IN ('error', 'pageerror') ORDER BY ord LIMIT ${String(기록상한)}`,
      [historyId],
    ),
  ]);
  return {
    네트워크: 망.rows.map((r) => `${r.method} ${r.url} → ${r.status === null ? (r.failure ?? '응답 없음') : String(r.status)}`.slice(0, 500)),
    콘솔: 콘솔.rows.map((r) => `[${r.level}] ${r.text}`.slice(0, 500)),
  };
}

/**
 * 윈도우 PC 게임 항목의 게임 오류 줄. kit 이 테스트 실행기 응답 전에 파일을 남겨 logcat 처럼 기다리지 않는다.
 * 파일이나 오류 줄이 없으면 비운다. 못 읽으면 실행의 다른 실패까지 막지 않게 이유를 남기고 본문에 못 읽었다고 적는다
 */
export async function PC게임로그(platform: string, runId: number, historyId: number, 단위전체: boolean): Promise<{ 게임로그?: (폰오류줄 & { 단위전체: boolean }) | '못읽음' }> {
  if (!PC항목인가(platform)) return {};
  try {
    const 글 = await 게임실패파일읽기(runId, (await 실행단위번호(runId, historyId)) ?? historyId, GAME_ERRORS_FILE);
    const 오류 = 글 === null ? null : 게임오류줄(글);
    return 오류 === null || 오류.줄.length === 0 ? {} : { 게임로그: { ...오류, 단위전체 } };
  } catch (err) {
    console.error(`[bts] 항목 ${String(historyId)} 의 게임 로그를 읽지 못해 없이 올린다: ${err instanceof Error ? err.message : String(err)}`);
    return { 게임로그: '못읽음' };
  }
}

/**
 * 앱 · 게임 항목의 logcat 오류 줄. 러너는 항목에 답한 뒤 팜 증적을 받아 실행이 막 끝나면 마지막 항목들 것이 아직 없다 — 받는 동안은 마감까지 기다린다.
 * 받는 중인지 먼저 본다 — 러너는 logcat 을 옮긴 뒤에 번호 파일을 지워, 거꾸로 보면 그 틈에 옮긴 logcat 을 없다고 친다
 */
export async function 폰로그읽기(runId: number, historyId: number, 마감: number): Promise<폰오류줄 | '없음'> {
  try {
    // 폴더는 실행 단위마다 하나다 — 프로시저 줄은 케이스 줄 번호로 찾으면 빈 폴더다(execution/execRead.ts 실행단위번호)
    const 폴더 = (await 실행단위번호(runId, historyId)) ?? historyId;
    for (;;) {
      const 받는중 = await 팜증적받는중(runId, 폴더);
      const 글 = await 팜logcat읽기(runId, 폴더);
      if (글 !== null) return logcat오류줄(글);
      if (!받는중) return '없음';
      if (Date.now() >= 마감) {
        console.warn(`[bts] 항목 ${String(historyId)} — 팜 증적을 기다림 상한 안에 다 받지 못해 폰 로그 없이 올린다`);
        return '없음';
      }
      await 잠깐(1000);
    }
  } catch (err) {
    // 한 항목의 파일을 못 읽었다고 실행의 다른 실패까지 안 올라가면 안 된다 — 이유를 남기고 폰 로그 없이 올린다
    console.error(`[bts] 항목 ${String(historyId)} 의 폰 로그를 읽지 못해 없이 올린다: ${err instanceof Error ? err.message : String(err)}`);
    return '없음';
  }
}
