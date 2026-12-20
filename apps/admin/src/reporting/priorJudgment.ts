// 실패 카드 · 작성 결정 목록이 같이 쓰는 지난 판정과 흔들리는 테스트 — 판정 때와 값이 모두 같은 Fail 만 판정함이다 (도메인/리포팅 §7 priorJudgment · flakyPassRun · 계획 15번)

import { 값붙이기, 다름문장상한, 진행다름, 첫줄, 행다름 } from '../authoring/specDiffers.js';
import { 이슈주소, 자동수정실행빼기 } from '../bts/testFixView.js';
import { 종류조건 } from '../execution/runKind.js';
import { 지금항목 } from '../execution/single.js';
import { 가린다, 긴것부터 } from '../execution/trial.js';
import { 화면목록식 } from '../prd/screenRight.js';
import { 테스트비밀번호들 } from '../prd/store.js';
import { db } from './insights.js';

export interface 지난판정 {
  kind: 'BUG' | 'SCREEN' | 'TEST' | 'FLAKY' | 'ENV' | 'DUPLICATE';
  at: string;
  byName: string | null;
  runId: number | null;
  requestId: number | null;
  issueKey: string | null;
  url: string | null;
}

/** 판정을 찾을 Fail 하나 — 그 실행 · 대상 서버와 Fail 디바이스마다 처음 Fail 한 회차. 케이스마다 한 줄이다 */
export interface 판정대상 {
  tcId: string;
  runId: number;
  env: string;
  historyIds: number[];
}

interface 확인 {
  statement?: unknown;
  expected?: unknown;
  actual?: unknown;
}

const 닫힌사유 = { SCREEN_RIGHT: 'SCREEN', TEST_PROBLEM: 'TEST', FLAKY: 'FLAKY', ENV: 'ENV', DUPLICATE: 'DUPLICATE' } as const;
const 다름사유 = { BUG: 'BUG', RULE: 'SCREEN', TEST: 'TEST' } as const;
const 빈칸 = { byName: null, runId: null, requestId: null, issueKey: null, url: null };

// 회차의 첫 Fail 확인(단계 차례 → 확인 차례) — insights.ts 대표문장뽑기와 같은 차례다
const 첫확인 = (회차: string) => `(SELECT a.value FROM run_item_step s CROSS JOIN LATERAL jsonb_array_elements(s.assertions) WITH ORDINALITY AS a(value, ord)
   WHERE s.history_id = ${회차} AND a.value->>'status' = 'FAIL' ORDER BY s.seq, a.ord LIMIT 1)`;

// 같은 Fail 인지는 세 값으로만 본다. 없는 키는 null 과 같다
const 값키 = (a: 확인) => JSON.stringify([a.statement ?? null, a.expected ?? null, a.actual ?? null]);

function 모으기(행들: { 키: string; 확인: 확인 | null }[]): Map<string, Set<string>> {
  const 표 = new Map<string, Set<string>>();
  for (const r of 행들) if (r.확인 !== null) 표.set(r.키, (표.get(r.키) ?? new Set<string>()).add(값키(r.확인)));
  return 표;
}

/**
 * 작성 에이전트가 기획서와 다름에 남길 수 있는 한 줄들(앞의 `Error: ` 는 뗀다). a 는 첫 Fail 확인이고, 작성과 같은 함수로 그린다.
 * 작성은 오류 첫 줄(첫줄, 앞에 `Error: ` 가 붙기도 한다)에 값 꼬리를 붙이고, 오류 글이 없으면 확인 문장 그대로에 붙인다(scripts/authoring-gate3.ts · authoring-proc-run.ts).
 * 그 첫 줄을 가려 상한까지 자른다(authoring-spec-differs.ts). 확인 문장 그대로 그린 줄은 여러 줄이면 값 꼬리가 없어서, 값이 있는 확인은 그 줄로 같다고 하지 않는다.
 * 서버는 테스트 비밀번호만 가린다. 어드민 키 · API 인증 비밀값 원문은 러너 · 작성 에이전트에만 가서(settings/envs.ts), 그 값이 든 줄은 같아도 다르다고 나온다(다시 묻는 쪽으로만 어긋난다)
 */
function 작성줄들(a: 확인, 비밀: string[]): string[] {
  const 줄 = `검증 실패: ${String(a.statement)}`;
  const 그대로 = 줄.includes('\n') && ('actual' in a || 'expected' in a) ? [] : [줄];
  return [첫줄(`Error: ${줄}`), 첫줄(줄), ...그대로].map((글) =>
    (가린다(값붙이기(글, [a])!.split('\n')[0]!, 비밀) as string).slice(0, 다름문장상한).replace(/^Error: /, ''),
  );
}

/** 대상마다 판정 때와 값이 같은 가장 늦은 판정. 없으면 그 케이스는 결과에 없다 */
export async function 지난판정들(서비스: number, 대상들: readonly 판정대상[]): Promise<Map<string, 지난판정>> {
  const 결과 = new Map<string, 지난판정>();
  if (대상들.length === 0) return 결과;
  const pool = await db();
  const tcIds = 대상들.map((d) => d.tcId);
  const [이번, 버그, 화면, 다름, 이슈, 비밀] = await Promise.all([
    pool.query<{ h: string; 확인: 확인 | null }>(`SELECT h, ${첫확인('h')} AS 확인 FROM unnest($1::bigint[]) h`, [대상들.flatMap((d) => d.historyIds)]),
    pool.query<{ run_id: string; tc_id: string; env: string; by_name: string; at: Date }>(
      `SELECT b.run_id, b.tc_id, r.env, b.marked_by_name AS by_name, b.marked_at AS at
         FROM run_case_bug b JOIN test_run r ON r.run_id = b.run_id WHERE r.service_id = $1 AND b.tc_id = ANY($2)`,
      [서비스, tcIds],
    ),
    pool.query<{ id: string; run_id: string; tc_id: string; env: string; by_name: string; at: Date }>(
      `SELECT q.id, 칸->>'runId' AS run_id, 칸->>'tcId' AS tc_id, r.env, COALESCE(칸->>'byName', q.requested_by_name) AS by_name,
              COALESCE((칸->>'at')::timestamptz, q.created_at) AS at
         FROM authoring_request q CROSS JOIN LATERAL jsonb_array_elements(${화면목록식('q.params')}) 칸
         JOIN test_run r ON r.service_id = q.service_id AND r.run_id::text = 칸->>'runId'
        WHERE q.service_id = $1 AND q.discarded_at IS NULL AND q.kind IN ('AUTHOR', 'RERUN') AND 칸->>'tcId' = ANY($2)`,
      [서비스, tcIds],
    ),
    pool.query<{ request_id: string; tc_id: string; verdict: keyof typeof 다름사유; by_name: string; at: Date; 끝: unknown; 진행: unknown }>(
      `SELECT d.request_id, d.tc_id, d.verdict, d.marked_by_name AS by_name, d.marked_at AS at, q.result->'specDiffers' AS 끝, q.progress->'specDiffers' AS 진행
         FROM authoring_case_diff d JOIN authoring_request q ON q.id = d.request_id WHERE q.service_id = $1 AND d.tc_id = ANY($2)`,
      [서비스, tcIds],
    ),
    // 재검증 통과(FIXED)는 판정이 아니고, 열린 짝은 아직 확인 중이다. 판정 때 값은 그 이슈에 올라간 실행(처음 등록 · 닫기 전에 보낸 또 Fail 댓글)의 Fail 이다.
    // 이슈에 올라가지 않은 Fail 은 닫은 사람이 본 적이 없어 넣지 않는다.
    // ponytail: 이슈마다 bts_outbox 를 훑는다(운영 2026-12-20 3,318행). 표가 커져 느려지면 (project_id, issue_key) 색인을 단다
    pool.query<{ issue_key: string; tc_id: string; env: string; resolution: keyof typeof 닫힌사유; at: Date; base_url: string | null; runs: string[] }>(
      `SELECT c.issue_key, c.tc_id, c.env, c.resolution, c.closed_at AS at, l.base_url,
              ARRAY(SELECT c.first_run WHERE c.first_run IS NOT NULL
                    UNION SELECT o.run_id FROM bts_outbox o
                     WHERE o.project_id = c.project_id AND o.issue_key = c.issue_key AND o.tc_id = c.tc_id AND o.kind = 'COMMENT'
                       AND o.state = 'SENT' AND o.run_id IS NOT NULL AND o.created_at <= c.closed_at) AS runs
         FROM bts_issue_case c JOIN service s ON s.id = c.service_id LEFT JOIN bts_link l ON l.project_id = s.project_id
        WHERE c.service_id = $1 AND c.tc_id = ANY($2) AND c.closed_at IS NOT NULL AND c.resolution IN ('SCREEN_RIGHT', 'TEST_PROBLEM', 'FLAKY', 'ENV', 'DUPLICATE')`,
      [서비스, tcIds],
    ),
    테스트비밀번호들(서비스).then(긴것부터),
  ]);

  // 비교 값은 그 실행의 지금 결과(카드처럼 자동 수정 다시 실행은 빼고)에서 그 케이스 Fail 항목들의 첫 Fail 확인이다. ①② 는 판정한 실행, ④ 는 이슈에 올라간 실행들이다
  const 실행쌍 = [
    ...new Set([...[...버그.rows, ...화면.rows].map((r) => `${r.run_id}|${r.tc_id}`), ...이슈.rows.flatMap((r) => r.runs.map((run) => `${run}|${r.tc_id}`))]),
  ].map((k) => k.split('|') as [string, string]);
  const 실행값 = await pool.query<{ run_id: string; tc_id: string; 확인: 확인 | null }>(
    `SELECT p.run_id, p.tc_id, ${첫확인('i.history_id')} AS 확인
       FROM unnest($1::bigint[], $2::text[]) AS p(run_id, tc_id)
       JOIN LATERAL ${지금항목('o.run_id = p.run_id AND o.tc_id = p.tc_id', 자동수정실행빼기)} i ON true
      WHERE i.status = 'FAIL'`,
    [실행쌍.map((p) => p[0]), 실행쌍.map((p) => p[1])],
  );
  const 실행표 = 모으기(실행값.rows.map((r) => ({ 키: `${r.run_id}|${r.tc_id}`, 확인: r.확인 })));
  const 실행에있나 = (실행들: readonly string[], tcId: string) => (v: 확인) => 실행들.some((run) => 실행표.get(`${run}|${tcId}`)?.has(값키(v)) ?? false);

  // 작성 판정(③)만 대상 서버가 없다. 작성 요청이 대상 서버를 저장하지 않는다
  const 후보들: { tcId: string; 판정: 지난판정; 맞나: (v: 확인) => boolean; 실행?: number; env?: string }[] = [
    ...버그.rows.map((r) => ({
      tcId: r.tc_id,
      실행: Number(r.run_id),
      env: r.env,
      맞나: 실행에있나([r.run_id], r.tc_id),
      판정: { ...빈칸, kind: 'BUG' as const, at: r.at.toISOString(), byName: r.by_name, runId: Number(r.run_id) },
    })),
    ...화면.rows.map((r) => ({
      tcId: r.tc_id,
      실행: Number(r.run_id),
      env: r.env,
      맞나: 실행에있나([r.run_id], r.tc_id),
      판정: { ...빈칸, kind: 'SCREEN' as const, at: r.at.toISOString(), byName: r.by_name, runId: Number(r.run_id), requestId: Number(r.id) },
    })),
    ...다름.rows.map((r) => {
      const 글 = [...행다름({ specDiffers: r.끝 }), ...진행다름({ specDiffers: r.진행 })].find((x) => x.tcId === r.tc_id)?.statement.replace(/^Error: /, '');
      return {
        tcId: r.tc_id,
        맞나: (v: 확인) => 글 !== undefined && 작성줄들(v, 비밀).includes(글),
        판정: { ...빈칸, kind: 다름사유[r.verdict], at: r.at.toISOString(), byName: r.by_name, requestId: Number(r.request_id) },
      };
    }),
    ...이슈.rows.map((r) => ({
      tcId: r.tc_id,
      env: r.env,
      맞나: 실행에있나(r.runs, r.tc_id),
      판정: { ...빈칸, kind: 닫힌사유[r.resolution], at: r.at.toISOString(), issueKey: r.issue_key, url: 이슈주소(r.base_url, r.issue_key) },
    })),
  ];

  const 이번값 = new Map(이번.rows.map((r) => [Number(r.h), r.확인]));
  for (const d of 대상들) {
    // 확인 없이 Fail 한 디바이스(시간 초과 · 항목 오류)가 하나라도 있으면 같은 Fail 인지 알 수 없다
    const 값들 = d.historyIds.map((h) => 이번값.get(h) ?? null);
    if (값들.length === 0) continue;
    const 늦은 = 후보들
      .filter((c) => c.tcId === d.tcId && c.실행 !== d.runId && (c.env === undefined || c.env === d.env) && 값들.every((v) => v !== null && c.맞나(v)))
      .map((c) => c.판정)
      .sort((a, b) => b.at.localeCompare(a.at))[0];
    if (늦은 !== undefined) 결과.set(d.tcId, 늦은);
  }
  return 결과;
}

/**
 * 작성 때 기획서와 다름으로 알린 줄과 이번 Fail 값이 같은 케이스. 실패 등록이 붙이는 결함 가능성 높음의 근거다(도메인/BTS "AI 꼬리표는 규칙으로 붙인다" · 결정 33).
 * 지난판정들의 작성 판정(③)과 같은 비교다. 삭제한 작성 요청과 사람이 [화면이 맞음] · [테스트 수정]으로 답한 줄은 뺀다
 */
export async function 작성다름들(서비스: number, 대상들: readonly 판정대상[]): Promise<Set<string>> {
  const 결과 = new Set<string>();
  if (대상들.length === 0) return 결과;
  const pool = await db();
  const [이번, 작성, 비밀] = await Promise.all([
    pool.query<{ h: string; 확인: 확인 | null }>(`SELECT h, ${첫확인('h')} AS 확인 FROM unnest($1::bigint[]) h`, [대상들.flatMap((d) => d.historyIds)]),
    // ponytail: 기획서와 다름을 남긴 작성 요청을 애플리케이션마다 다 읽는다(운영 2026-12-20 1건). 늘어 느려지면 tcId 로 좁힌다
    pool.query<{ 끝: unknown; 진행: unknown; 답한: string[] }>(
      `SELECT q.result->'specDiffers' AS 끝, q.progress->'specDiffers' AS 진행,
              ARRAY(SELECT d.tc_id FROM authoring_case_diff d WHERE d.request_id = q.id AND d.verdict IN ('RULE', 'TEST')) AS 답한
         FROM authoring_request q
        WHERE q.service_id = $1 AND q.discarded_at IS NULL AND (q.result->'specDiffers' IS NOT NULL OR q.progress->'specDiffers' IS NOT NULL)`,
      [서비스],
    ),
    테스트비밀번호들(서비스).then(긴것부터),
  ]);
  const 줄들 = 작성.rows.flatMap((r) =>
    [...행다름({ specDiffers: r.끝 }), ...진행다름({ specDiffers: r.진행 })]
      .filter((x) => !r.답한.includes(x.tcId))
      .map((x) => ({ tcId: x.tcId, 글: x.statement.replace(/^Error: /, '') })),
  );
  const 이번값 = new Map(이번.rows.map((r) => [Number(r.h), r.확인]));
  for (const d of 대상들) {
    // 확인 없이 Fail 한 디바이스가 하나라도 있으면 같은 Fail 인지 알 수 없다(지난판정들과 같다)
    const 값들 = d.historyIds.map((h) => 이번값.get(h) ?? null);
    if (값들.length > 0 && 줄들.some((x) => x.tcId === d.tcId && 값들.every((v) => v !== null && 작성줄들(v, 비밀).includes(x.글)))) 결과.add(d.tcId);
  }
  return 결과;
}

/**
 * 게임만. 같은 대상 서버 · 빌드 번호의 다른 케이스 실행에서 그 케이스가 카드의 Fail 디바이스와 같은 플랫폼으로 Pass 한 가장 늦은 실행이다.
 * 제품이 같으니 테스트를 먼저 볼 Fail 이다. 자동 수정이 케이스 파일을 수정해 다시 실행한 것은 테스트가 달라 넣지 않는다
 */
export async function 흔들린Pass들(runId: number, 쌍들: readonly { tcId: string; platform: string }[]): Promise<Map<string, number>> {
  if (쌍들.length === 0) return new Map();
  const r = await (await db()).query<{ tc_id: string; run_id: string }>(
    `SELECT DISTINCT ON (i.tc_id) i.tc_id, o.run_id
       FROM test_run t JOIN service s ON s.id = t.service_id AND s.kind = 'GAME'
       JOIN test_run o ON o.service_id = t.service_id AND o.env = t.env AND o.build_no = t.build_no AND o.run_id <> t.run_id AND ${종류조건('case', 'o')}
       JOIN unnest($2::text[], $3::text[]) AS p(tc_id, platform) ON true
       JOIN run_item i ON i.run_id = o.run_id AND i.tc_id = p.tc_id AND i.platform = p.platform AND i.status = 'PASS'
      WHERE t.run_id = $1 AND NOT EXISTS (SELECT 1 FROM bts_test_fix f WHERE f.rerun_id = o.run_id)
      ORDER BY i.tc_id, o.run_id DESC`,
    [runId, 쌍들.map((x) => x.tcId), 쌍들.map((x) => x.platform)],
  );
  return new Map(r.rows.map((x) => [x.tc_id, Number(x.run_id)]));
}
