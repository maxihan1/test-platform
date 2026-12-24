// 에이전트가 작성을 끝냈을 때 서비스 Slack 으로 알린다. 보내는 방식은 실행 알림(execution/notify.ts)과 같다

import { 걸린시간, 슬랙으로 } from '../execution/notify.js';
import { 확인필요 } from '../prd/rules.js';
import { 지금판 } from '../prd/store.js';
import { 펀QA셈 } from '../reporting/qaReportWords.js';
import { 오류첫줄 } from './history.js';
import { db } from './store.js';

// 목록 줄 제목은 상태 문구라 화면 언어를 따라가는 클라이언트가 맡는다. 서버(알림 통로 · Slack)는 어떤 요청인지만 말한다
export const 작성제목 = (뿌리종류: string, 펀QA = false): string => (펀QA ? 'fun QA' : 뿌리종류 === 'EDIT' ? '케이스 수정' : '테스트 작성');

export interface 펀QA알림셈 {
  cleared: number;
  stages: number;
  plays: number;
}

const 횟수인가 = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

/**
 * 끝난 fun QA 의 클리어 · 스테이지 · 플레이 횟수 — 리포트 첫 장과 같은 셈이다. 스테이지 줄이 틀리면 null.
 * 리포트 전체(800KB 까지)가 아니라 stages 배열만 받는다 — 알림 통로는 종을 볼 때마다 불려 지표 · 로그까지 읽으면 무겁다
 */
export function 펀QA알림셈읽기(stages: unknown): 펀QA알림셈 | null {
  if (!Array.isArray(stages) || stages.length === 0) return null;
  const 줄들 = stages as { plays?: unknown; cleared?: unknown }[];
  if (!줄들.every((s) => typeof s === 'object' && s !== null && 횟수인가(s.plays) && 횟수인가(s.cleared))) return null;
  const { cleared, stages: 수, plays } = 펀QA셈(줄들 as { plays: number; cleared: number }[], 0);
  return { cleared, stages: 수, plays };
}

export interface 알릴것 {
  status: 'DONE' | 'FAILED' | 'STOPPED';
  서비스이름: string;
  접두사: string;
  /** 화면에 보이는 번호(뿌리) */
  뿌리: number;
  제목: string;
  caseFiles: number | null;
  /** 지금 PRD 의 확인 필요 수. PRD 가 없으면 null */
  확인필요: number | null;
  ms: number | null;
  error: string | null;
  prUrl: string | null;
  /** fun QA 작성인가 — 완료 줄 · 고리가 다르다 */
  펀QA: boolean;
  /** fun QA DONE 의 셈. 그 밖이거나 리포트를 못 읽으면 null */
  펀QA셈: 펀QA알림셈 | null;
  /** fun QA 리포트 번호 — 그 행 번호, 실제 플레이만 한 측정이면 원래 측정 번호. 없으면 [리포트] 목록으로 간다 */
  리포트번호?: number;
}

const 머리 = { DONE: '[완료]', FAILED: '[실패]', STOPPED: '[중단]' } as const;

export function 본문(a: 알릴것, publicUrl: string): string {
  const 줄 = [`${머리[a.status]} ${a.서비스이름} · 작성 요청 #${a.뿌리} · ${a.제목}`];

  // 칸이 없는 조각은 뺀다 — 없는 값을 0 이나 미상으로 적으면 틀린 말이 된다
  // fun QA 는 케이스 · PRD 를 안 만든다 — 파일 수 · 확인 필요 대신 클리어 · 플레이를 싣는다 (도메인/작성 §7 「끝났을 때 알린다」)
  if (a.status === 'DONE' && a.펀QA) {
    const 조각 = [
      ...(a.펀QA셈 === null ? [] : [`클리어 ${a.펀QA셈.cleared}/${a.펀QA셈.stages}`, `플레이 ${a.펀QA셈.plays}회`]),
      ...(a.ms === null ? [] : [`소요 시간 ${걸린시간(a.ms)}`]),
    ];
    if (조각.length > 0) 줄.push(조각.join(' · '));
  } else if (a.status === 'DONE') {
    const 조각 = [
      a.caseFiles === null ? null : `케이스 파일 ${a.caseFiles}개`,
      a.확인필요 === null ? null : `PRD 확인 필요 ${a.확인필요}건`,
      a.ms === null ? null : `소요 시간 ${걸린시간(a.ms)}`,
    ].filter((x) => x !== null);
    if (조각.length > 0) 줄.push(조각.join(' · '));
  }
  if (a.status === 'FAILED' && a.error !== null && a.error !== '') 줄.push(a.error);
  if (a.prUrl !== null) 줄.push(`PR ${a.prUrl}`);

  // 주소를 모르면 링크 줄을 뺀다 — 틀린 주소를 보내는 것보다 없는 편이 낫다
  // 끝난 fun QA 는 리포트를 보러 간다. 실패 · 중단은 [측정]이 이유를 보인다 — [테스트 작성] 상세로 보내지 않는다(2026-12-09 사용자)
  const 측정고리 = a.status === 'DONE' ? `#/funqa${a.리포트번호 === undefined ? '' : `/${a.리포트번호}`}` : '#/funqa/run';
  const 고리 = a.펀QA ? `${측정고리}?service=${encodeURIComponent(a.접두사)}` : `#/authoring/${a.뿌리}`;
  if (publicUrl !== '') 줄.push('', `결과 보기 ${publicUrl.replace(/\/$/, '')}/${고리}`);
  return 줄.join('\n');
}

interface 끝난행 {
  name: string;
  prefix: string;
  service_id: string;
  slack_webhook: string | null;
  status: 알릴것['status'];
  progress: { caseFiles?: unknown } | null;
  pr_url: string | null;
  error: string | null;
  ms: string | null;
  root_kind: string;
  fun_qa: boolean;
  funqa_stages: unknown;
  report_id: string;
}

/**
 * 끝낸 요청 하나를 알린다. 웹훅이 없으면 안 보낸다.
 * 보내기 실패는 작성 실패가 아니다 — 재시도하지 않는다. 던지는 쪽은 부른 곳이 로그로 남긴다
 */
export async function 작성끝알림(id: number, 뿌리번호: number): Promise<boolean> {
  const pool = await db();
  const r = await pool.query<끝난행>(
    `SELECT s.name, s.prefix, a.service_id, s.slack_webhook, a.status, a.progress, a.pr_url, a.error, a.fun_qa,
            CASE WHEN a.fun_qa AND a.status = 'DONE' THEN a.result->'funQa'->'stages' END AS funqa_stages,
            COALESCE(a.params->>'replayOf', a.id::text) AS report_id,
            EXTRACT(EPOCH FROM (a.finished_at - a.started_at)) * 1000 AS ms,
            (SELECT kind FROM authoring_request WHERE id = $2) AS root_kind
       FROM authoring_request a JOIN service s ON s.id = a.service_id
      WHERE a.id = $1`,
    [id, 뿌리번호],
  );
  const 행 = r.rows[0];
  if (행 === undefined || 행.slack_webhook === null || 행.slack_webhook === '') return false;

  const 판 = 행.status === 'DONE' && !행.fun_qa ? await 지금판(Number(행.service_id)) : null;
  const 글 = 본문(
    {
      status: 행.status,
      서비스이름: 행.name,
      접두사: 행.prefix,
      뿌리: 뿌리번호,
      제목: 작성제목(행.root_kind, 행.fun_qa),
      caseFiles: typeof 행.progress?.caseFiles === 'number' ? 행.progress.caseFiles : null,
      확인필요: 판 === null ? null : 확인필요(판.items).count,
      ms: 행.ms === null ? null : Number(행.ms),
      error: 행.error === null ? null : 오류첫줄(행.error),
      prUrl: 행.pr_url,
      펀QA: 행.fun_qa,
      펀QA셈: 행.funqa_stages === null ? null : 펀QA알림셈읽기(행.funqa_stages),
      리포트번호: Number(행.report_id),
    },
    process.env.PLATFORM_PUBLIC_URL ?? '',
  );
  return 슬랙으로(행.slack_webhook, 글);
}

export const 탐색제목 = '탐색적 테스트';

/** 재현된 결함 의심 수와, 재현 안 됨 · 확인하지 못함을 합친 수 */
export interface 탐색집계 {
  reproduced: number;
  notReproduced: number;
}

/** 탐색 하나의 집계 두 열. Slack 과 알림 통로(notifications/explore.ts)가 같은 식을 쓴다 */
export const 탐색집계열 = (번호열: string): string => {
  const 수 = (조건: string) => `(SELECT count(*)::int FROM explore_finding f JOIN explore_run_goal g ON g.id = f.run_goal_id WHERE g.request_id = ${번호열} AND f.repro ${조건})`;
  return `${수("= 'REPRODUCED'")} AS reproduced, ${수("IN ('NOT_REPRODUCED', 'NOT_CHECKED')")} AS "notReproduced"`;
};

export interface 알릴탐색 extends 탐색집계 {
  id: number;
  status: 알릴것['status'];
  서비스이름: string;
  접두사: string;
  ms: number | null;
  error: string | null;
}

/** 탐색은 몇 시간씩 걸려 시간으로 적는다. 한 시간이 안 되면 다른 알림과 같은 형태다 */
const 긴시간 = (ms: number): string => {
  const 분 = Math.floor(ms / 60_000);
  return 분 < 60 ? 걸린시간(ms) : `${String(Math.floor(분 / 60))}시간 ${String(분 % 60)}분`;
};

export function 탐색본문(a: 알릴탐색, publicUrl: string): string {
  const 줄 = [`${머리[a.status]} ${a.서비스이름} · ${탐색제목} #${String(a.id)}`];
  if (a.status === 'DONE') {
    줄.push([`재현된 결함 의심 ${String(a.reproduced)}건`, `재현 안 됨 ${String(a.notReproduced)}건`, ...(a.ms === null ? [] : [`소요 시간 ${긴시간(a.ms)}`])].join(' · '));
  }
  if (a.status === 'FAILED' && a.error !== null && a.error !== '') 줄.push(a.error);
  if (publicUrl !== '') 줄.push('', `결과 보기 ${publicUrl.replace(/\/$/, '')}/#/explore/runs/${String(a.id)}?service=${encodeURIComponent(a.접두사)}`);
  return 줄.join('\n');
}

/** 닫힌 탐색 하나를 알린다. 사람이 중단한 것(USER)과 신호가 끊긴 탐색을 사람이 중단해 닫은 것(AGENT_LOST)은 화면에서 이미 알고 있어 보내지 않는다 */
async function 탐색끝알림(id: number): Promise<boolean> {
  const r = await (await db()).query<{ name: string; prefix: string; slack_webhook: string | null; status: 알릴것['status']; error: string | null; ms: string | null } & 탐색집계>(
    `SELECT s.name, s.prefix, s.slack_webhook, a.status, a.error, EXTRACT(EPOCH FROM (a.finished_at - a.started_at)) * 1000 AS ms, ${탐색집계열('a.id')}
       FROM authoring_request a JOIN service s ON s.id = a.service_id
      WHERE a.id = $1 AND a.kind = 'EXPLORE' AND COALESCE(a.stop_reason, '') NOT IN ('USER', 'AGENT_LOST')`,
    [id],
  );
  const 행 = r.rows[0];
  if (행 === undefined || 행.slack_webhook === null || 행.slack_webhook === '') return false;
  const { name, prefix, slack_webhook, status, reproduced, notReproduced } = 행;
  const 글 = 탐색본문(
    { id, status, 서비스이름: name, 접두사: prefix, reproduced, notReproduced, ms: 행.ms === null ? null : Number(행.ms), error: 행.error === null ? null : 오류첫줄(행.error) },
    process.env.PLATFORM_PUBLIC_URL ?? '',
  );
  return 슬랙으로(slack_webhook, 글);
}

const 보내는중 = new Set<Promise<void>>();

/** 기다리지 않고 보낸다. 실패는 로그만 남긴다 */
function 뒤에서보낸다(보내기: Promise<boolean>, 이름: string, 남기기: (글: string) => void): void {
  const 일 = 보내기
    .then(() => undefined)
    .catch((err: unknown) => {
      남기기(`[authoring] ${이름}의 Slack 알림을 보내지 못했다: ${err instanceof Error ? err.message : String(err)}`);
    });
  보내는중.add(일);
  void 일.finally(() => 보내는중.delete(일));
}

/** 탐색이 닫힌 것이 저장된 뒤에 부른다(explore/close.ts `탐색닫힌뒤`) */
export function 탐색끝났다고알림(id: number): void {
  뒤에서보낸다(탐색끝알림(id), `탐색 ${String(id)}`, (글) => console.error(글));
}

/** 뒤에서 나가는 알림이 다 끝나길 기다린다 — 테스트가 보낸 결과를 보기 전에 쓴다 */
export const 알림이끝나길기다린다 = async (): Promise<void> => {
  await Promise.all(보내는중);
};

/**
 * 끝내기 통로가 부른다. 기다리지 않는다 — Slack 이 느리거나 먹통이어도 에이전트의 끝내기 응답은 안 늦춘다.
 * 알림이 실패해도 끝내기는 이미 성립했으므로 로그만 남기고 삼킨다 (실행 알림과 같은 규칙).
 * 사람이 멈춘 것(USER)은 화면에서 이미 알고 있어 안 보낸다. 머지는 작성 완료가 아니라 반영이라 안 보낸다
 */
export function 끝냈다고알림(
  행: { id: number; kind: string },
  뿌리번호: number,
  stopReason: string | undefined,
  log: { error: (글: string) => void },
): void {
  if (행.kind === 'MERGE' || stopReason === 'USER') return;
  뒤에서보낸다(작성끝알림(행.id, 뿌리번호), `작성 요청 ${행.id}`, (글) => log.error(글));
}
