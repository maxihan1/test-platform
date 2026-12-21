// 조작 맵 — 작성 에이전트가 올리는 조작 행과 경로 검색 명령이 읽는 맵 글 (도메인/게임 §3.10 「탐색 플레이 · 조작 맵」 · §7 game-route)
// 맵은 「어떻게 가나」만 담는다 — 기대값 근거가 아니다. 「재확인 필요」는 정식 실행만 단다(아래 실행이맵을고친다 — GAME-F5-06)

import type { GamePopup } from '@platform/kit';

import { db } from '../settings/store.js';

export const 행종류 = { MOVE: '이동 · 조작', SETUP: '상태 설정', LOG: '로그', TERM: '용어', POPUP: '돌발 팝업' } as const;
type 종류 = keyof typeof 행종류;
const 상태글 = { OK: '확인', RECHECK: '재확인 필요', BLOCKED: '진행 불가' } as const;
type 상태 = keyof typeof 상태글;

export interface 조작행 {
  kind: 종류;
  fromKey: string;
  action: string;
  toKey: string | null;
  helper: string | null;
  durationMs: number | null;
  warning: string | null;
  fields: Record<string, unknown> | null;
  status: 'OK' | 'BLOCKED';
  reason: string | null;
  buildNo: string | null;
}
export type 지울행 = Pick<조작행, 'kind' | 'fromKey' | 'action'>;

// 2026-11-19 GAME-F5-02 시작 질문 — 글 · 칸 한도는 게임 지도와 같고, 줄 수는 탐색 플레이 한 번에 2,000행을 넘을 일이 없어 그보다 작다
export const 상한 = { 줄: 2_000, 열쇠: 200, 글: 500, 칸: 10_000, 빌드: 100, 소요: 86_400_000 } as const;
// 맵 글은 한 행 한 줄이라 줄바꿈을 못 넣고, NUL 은 jsonb 가 받지 않아 500 이 된다.
// 「 · 」 「 → 」는 받는다 — 게임 오브젝트 이름에 들기도 해서(BRM 「친구 · 파티」 창) 맵 글에서 따옴표로 감싼다(아래 칸글)
const 가르개 = /\n|\r|\u0000/;

const 틀림 = (detail: string) => ({ error: 'BAD_ROUTE', detail }) as const;
const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글인가 = (v: unknown, 최대: number): v is string => typeof v === 'string' && v.trim() === v && v !== '' && v.length <= 최대 && !가르개.test(v);
/** 빈 칸(undefined · null)은 null, 있으면 글 검사를 지나야 한다. 틀리면 undefined */
const 빈칸또는글 = (v: unknown, 최대: number): string | null | undefined => (v === undefined || v === null ? null : 글인가(v, 최대) ? v : undefined);
const 묶음열쇠 = (kind: string, fromKey: string, action: string) => JSON.stringify([kind, fromKey, action]);

function 지울행검사(x: unknown): 지울행 | null {
  const e = 객체(x);
  if (typeof e.kind !== 'string' || !Object.hasOwn(행종류, e.kind)) return null;
  if (!글인가(e.fromKey, 상한.열쇠) || !글인가(e.action, 상한.열쇠)) return null;
  return { kind: e.kind as 종류, fromKey: e.fromKey, action: e.action };
}

function 행검사(x: unknown, 자리: string): 조작행 | { error: 'BAD_ROUTE'; detail: string } {
  const e = 객체(x);
  // in 은 toString 같은 물려받은 이름도 통과시켜 DB CHECK 가 500 을 낸다
  if (typeof e.kind !== 'string' || !Object.hasOwn(행종류, e.kind)) return 틀림(`${자리}.kind`);
  if (!글인가(e.fromKey, 상한.열쇠)) return 틀림(`${자리}.fromKey`);
  if (!글인가(e.action, 상한.열쇠)) return 틀림(`${자리}.action`);
  const toKey = 빈칸또는글(e.toKey, 상한.열쇠);
  if (toKey === undefined) return 틀림(`${자리}.toKey`);
  const helper = 빈칸또는글(e.helper, 상한.열쇠);
  if (helper === undefined) return 틀림(`${자리}.helper`);
  const d = e.durationMs ?? null;
  if (d !== null && (typeof d !== 'number' || !Number.isInteger(d) || d < 0 || d > 상한.소요)) return 틀림(`${자리}.durationMs`);
  const warning = 빈칸또는글(e.warning, 상한.글);
  if (warning === undefined) return 틀림(`${자리}.warning`);
  const f = e.fields ?? null;
  // JSON.stringify 는 NUL 을 \u0000 으로 적고 jsonb 는 그것을 받지 않는다
  if (f !== null && (typeof f !== 'object' || Array.isArray(f) || JSON.stringify(f).length > 상한.칸 || JSON.stringify(f).includes('\\u0000'))) return 틀림(`${자리}.fields`);
  // 화면 객체 함수 이름(fn)은 정식 실행이 행을 맞출 때 열쇠로 쓴다(GAME-F5-06) — 다른 칸과 같이 글 규칙을 지킨다. 탐색 플레이 때는 아직 없어 null 도 받는다
  const fn = f === null ? null : (f as Record<string, unknown>).fn ?? null;
  if (fn !== null && !글인가(fn, 상한.열쇠)) return 틀림(`${자리}.fields.fn`);
  // AI 는 「확인」 「진행 불가」만 올린다 — 「재확인 필요」는 실행이 단다
  if (e.status !== 'OK' && e.status !== 'BLOCKED') return 틀림(`${자리}.status`);
  const reason = 빈칸또는글(e.reason, 상한.글);
  // 이유는 진행 불가에만 — 확인 행에 이유가 실리면 어느 쪽을 뜻했는지 모른다
  if (reason === undefined || (e.status === 'BLOCKED') !== (reason !== null)) return 틀림(`${자리}.reason`);
  const buildNo = 빈칸또는글(e.buildNo, 상한.빌드);
  if (buildNo === undefined) return 틀림(`${자리}.buildNo`);
  return {
    kind: e.kind as 종류, fromKey: e.fromKey, action: e.action, toKey, helper, durationMs: d, warning,
    fields: f as Record<string, unknown> | null, status: e.status, reason, buildNo,
  };
}

/** PUT 본문을 본다. 틀린 첫 자리를 detail 로 */
export function 조작행검사(본문: unknown): { rows: 조작행[]; remove: 지울행[] } | { error: 'BAD_ROUTE'; detail: string } {
  const b = 객체(본문);
  if (!Array.isArray(b.rows) || b.rows.length > 상한.줄) return 틀림('rows');
  const 지울것 = b.remove ?? [];
  if (!Array.isArray(지울것) || 지울것.length > 상한.줄) return 틀림('remove');
  const 본것 = new Set<string>();
  const rows: 조작행[] = [];
  for (const [i, x] of (b.rows as unknown[]).entries()) {
    const 행 = 행검사(x, `rows.${String(i)}`);
    if ('error' in 행) return 행;
    // 한 본문에 같은 행이 둘이면 어느 쪽을 뜻했는지 모른다
    const 열쇠 = 묶음열쇠(행.kind, 행.fromKey, 행.action);
    if (본것.has(열쇠)) return 틀림(`rows.${String(i)}.action`);
    본것.add(열쇠);
    rows.push(행);
  }
  const remove: 지울행[] = [];
  for (const [i, x] of 지울것.entries()) {
    const 행 = 지울행검사(x);
    // 넣으면서 지우는 행은 뜻이 둘이다
    if (행 === null || 본것.has(묶음열쇠(행.kind, 행.fromKey, 행.action))) return 틀림(`remove.${String(i)}`);
    remove.push(행);
  }
  return { rows, remove };
}

/**
 * 테스트 고침 요청(params.testFix — 게임 실패 자동 수정 · BTS 테스트 수정)의 맵 올리기는 돌발 팝업 행을 받지 않는다 —
 * 팝업은 탐색 플레이가 찾는 것이라, 고치는 자식이 지어낸 행이 정식 실행 팝업 목록으로 새지 않게 한다 (도메인/게임 §3.10 「실패 자동 수정」 3)
 */
export function 고침이팝업을올렸나(params: unknown, rows: 조작행[]): { error: 'BAD_ROUTE'; detail: string } | null {
  const 고침 = (params as { testFix?: unknown } | null)?.testFix;
  if (typeof 고침 !== 'object' || 고침 === null) return null;
  const i = rows.findIndex((r) => r.kind === 'POPUP');
  return i < 0 ? null : 틀림(`rows.${String(i)}.kind`);
}

/**
 * 올린 행만 넣거나 고치고 remove 는 지운다. 그 애플리케이션 부분을 통째로 바꾸지 않는다 — 작성마다 새로 해 본 행만 올린다.
 * 이미 있는 행은 빈 칸이 지난 값을 지키고 fields 는 열쇠마다 덮는다 — 작성 끝에 함수 이름만 채워 다시 올려도 경고 · 진행 값이 남는다
 */
export async function 조작행넣기(서비스: number, rows: 조작행[], remove: 지울행[]): Promise<void> {
  const 손 = await (await db()).connect();
  try {
    await 손.query('BEGIN');
    await 행넣기(손, 서비스, rows, remove);
    await 손.query('COMMIT');
    손.release();
  } catch (err) {
    // 되돌리기마저 실패하면 끊긴 연결이다 — 원래 오류를 던지고 그 연결은 풀에 돌려놓지 않고 버린다
    try {
      await 손.query('ROLLBACK');
      손.release();
    } catch (e) {
      손.release(e instanceof Error ? e : new Error(String(e)));
    }
    throw err;
  }
}

/** 조작행넣기의 몸 — 부르는 쪽이 연 트랜잭션 안에서 돈다(반영 끝내기가 팝업 행을 같은 트랜잭션으로 올린다) */
export async function 행넣기(손: 읽는손, 서비스: number, rows: 조작행[], remove: 지울행[]): Promise<void> {
  await 손.query(
    `DELETE FROM game_route g USING jsonb_to_recordset($2::jsonb) AS x(kind text, from_key text, action text)
      WHERE g.service_id = $1 AND g.kind = x.kind AND g.from_key = x.from_key AND g.action = x.action`,
    [서비스, JSON.stringify(remove.map((r) => ({ kind: r.kind, from_key: r.fromKey, action: r.action })))],
  );
  // 빌드 번호를 안 실은 확인 행은 다시 해 본 것이 아니다 — 「어느 빌드에서 통과」를 지키고, 정식 실행이 단 「재확인 필요」도 풀지 않는다.
  // 이유는 지키지 않는다 — 진행 불가였던 행이 확인으로 오면 이유가 남으면 안 된다. 빌드는 「통과한 빌드」라 진행 불가 행은 물려받지 않는다
  await 손.query(
    `INSERT INTO game_route (service_id, kind, from_key, action, to_key, helper, duration_ms, warning, fields, status, reason, build_no)
     SELECT $1, x.kind, x.from_key, x.action, x.to_key, x.helper, x.duration_ms, x.warning, x.fields, x.status, x.reason, x.build_no
       FROM jsonb_to_recordset($2::jsonb) AS x(kind text, from_key text, action text, to_key text, helper text, duration_ms integer,
                                              warning text, fields jsonb, status text, reason text, build_no text)
     ON CONFLICT (service_id, kind, from_key, action) DO UPDATE
       SET to_key = COALESCE(EXCLUDED.to_key, game_route.to_key), helper = COALESCE(EXCLUDED.helper, game_route.helper),
           duration_ms = COALESCE(EXCLUDED.duration_ms, game_route.duration_ms), warning = COALESCE(EXCLUDED.warning, game_route.warning),
           fields = CASE WHEN EXCLUDED.fields IS NULL THEN game_route.fields ELSE COALESCE(game_route.fields, '{}') || EXCLUDED.fields END,
           status = CASE WHEN EXCLUDED.status = 'OK' AND EXCLUDED.build_no IS NULL AND game_route.status = 'RECHECK' THEN 'RECHECK' ELSE EXCLUDED.status END,
           reason = EXCLUDED.reason, build_no = CASE WHEN EXCLUDED.status = 'BLOCKED' THEN EXCLUDED.build_no ELSE COALESCE(EXCLUDED.build_no, game_route.build_no) END,
           updated_at = now()`,
    [
      서비스,
      JSON.stringify(
        rows.map((r) => ({
          kind: r.kind, from_key: r.fromKey, action: r.action, to_key: r.toKey, helper: r.helper, duration_ms: r.durationMs,
          warning: r.warning, fields: r.fields, status: r.status, reason: r.reason, build_no: r.buildNo,
        })),
      ),
    ],
  );
}

export interface 읽은행 {
  kind: 종류; from_key: string; action: string; to_key: string | null; helper: string | null; duration_ms: number | null;
  warning: string | null; fields: Record<string, unknown> | null; status: 상태; reason: string | null; build_no: string | null;
}

/**
 * 맵 글의 글 칸 하나 — 칸을 잇는 「 · 」 「 → 」나 따옴표가 들었거나 처음 · 끝이 「·」 「→」(이어 붙이면 「 · 」가 된다)면 JSON 글로 감싼다.
 * 경로 검색은 따옴표 안을 자르지 않는다(scripts/authoring-game-route.ts 자르기). 그 밖의 글은 지금 형태 그대로다
 */
const 칸글 = (v: string): string => (/ · | → |"|^[·→]|[·→]$/.test(v) ? JSON.stringify(v) : v);

/** 한 행 한 줄 — 앞은 「출발 → 동작 → 도착」, 뒤는 「이름 값」 칸을 「 · 」로 잇고 칸(JSON)은 맨 끝에 둔다 */
function 행줄(x: 읽은행): string {
  const { fn, ...나머지 } = x.fields ?? {};
  return [
    `- ${[x.from_key, x.action, x.to_key].filter((v) => v !== null).map(칸글).join(' → ')}`,
    x.status === 'BLOCKED' ? `${상태글.BLOCKED} — ${칸글(x.reason ?? '')}` : 상태글[x.status],
    x.build_no === null ? null : `빌드 ${칸글(x.build_no)}`,
    x.duration_ms === null ? null : `소요 ${String(x.duration_ms)}ms`,
    x.helper === null ? null : `도우미 ${칸글(x.helper)}`,
    typeof fn === 'string' ? `함수 ${칸글(fn)}` : null,
    x.warning === null ? null : `⚠ ${칸글(x.warning)}`,
    Object.keys(나머지).length === 0 ? null : `칸 ${JSON.stringify(나머지)}`,
  ]
    .filter((v) => v !== null)
    .join(' · ');
}

/** 경로 검색 명령이 읽는 맵 글(자료 폴더 game-route.txt). 종류마다 묶고 출발 열쇠 · 동작 차례 */
export async function 맵글(서비스: number): Promise<string> {
  const r = await (await db()).query<읽은행>(
    `SELECT kind, from_key, action, to_key, helper, duration_ms, warning, fields, status, reason, build_no
       FROM game_route WHERE service_id = $1 ORDER BY from_key COLLATE "C", action COLLATE "C"`,
    [서비스],
  );
  return 맵글짓기(r.rows);
}

/** 읽은 행(출발 열쇠 · 동작 차례)을 맵 글로 — 경로 검색 명령(scripts/authoring-game-route.ts) 검사가 이 형태를 그대로 읽어 본다 */
export function 맵글짓기(행들: 읽은행[]): string {
  const 묶음 = (Object.keys(행종류) as 종류[]).flatMap((k) => {
    const 들 = 행들.filter((x) => x.kind === k);
    return 들.length === 0 ? [] : [`## ${행종류[k]} (${k}) — ${String(들.length)}행`, ...들.map(행줄), ''];
  });
  return [`# 조작 맵 — 행 ${String(행들.length)}개. 「어떻게 가나」만 담는다 — 기대값의 근거가 아니다`, '', ...묶음].join('\n').trimEnd() + '\n';
}

/** 맵 행을 읽거나 고치는 손 — 실행을 만들거나 항목을 닫는 트랜잭션 안이면 그 연결을 넘긴다(풀에서 둘째 연결을 기다리며 서로 막히지 않게) */
export type 읽는손 = { query: Awaited<ReturnType<typeof db>>['query'] };

// 행의 함수 칸 · 도우미 칸은 「던전화면.공격()」처럼 괄호를 달아 적기도 한다 — 괄호 앞까지만 비교한다. 실행 기록의 이름은 괄호가 없다
const 함수가맞는행 = `(btrim(split_part(fields->>'fn', '(', 1)) = ANY($2::text[]) OR btrim(split_part(helper, '(', 1)) = ANY($2::text[]))`;

/**
 * 정식 실행 항목 하나가 맵을 고친다 — 통과한 항목이 지난 행에 그 빌드를 적고, 조작이 실패한 동작의 행을 「재확인 필요」로 바꾼다 (도메인/게임 §3.10 결정 32).
 * 행은 함수 이름으로 맞춘다(2026-11-20 GAME-F5-06 시작 질문) — 함수 칸도 도우미 칸도 빈 행은 못 고친다.
 * 둘 다 「확인」 행만 고친다 — 통과는 「재확인 필요」를 풀지 못해(푸는 쪽은 폰에서 다시 해 본 작성이다) 같은 실행에서 통과와 실패가 엇갈려도 항목이 끝난 차례와 상관없이 「재확인 필요」가 남는다
 */
export async function 실행이맵을고친다(손: 읽는손, 서비스: number, 빌드: string | null, 지난: string[], 실패: string[]): Promise<{ 빌드적음: number; 재확인: number }> {
  const 재확인 =
    실패.length === 0
      ? 0
      : ((await 손.query(`UPDATE game_route SET status = 'RECHECK', updated_at = now() WHERE service_id = $1 AND status = 'OK' AND ${함수가맞는행}`, [서비스, 실패])).rowCount ?? 0);
  // 빌드 목록에 없는 앱으로 돈 실행은 빌드 번호가 없어 적을 것이 없다
  const 빌드적음 =
    빌드 === null || 지난.length === 0
      ? 0
      : ((
          await 손.query(
            `UPDATE game_route SET build_no = $3, updated_at = now() WHERE service_id = $1 AND status = 'OK' AND build_no IS DISTINCT FROM $3 AND ${함수가맞는행}`,
            [서비스, 지난, 빌드],
          )
        ).rowCount ?? 0);
  return { 빌드적음, 재확인 };
}

// 러너 요청 검사와 같은 한도 — 넘으면 러너가 요청을 400 으로 거절해 그 실행의 게임 항목이 다 못 선다 (apps/runner/src/schema.ts 돌발팝업상한)
const 팝업상한 = { 줄: 100, 글: 200 } as const;
// 올리기 검사(가르개)는 줄바꿈 · NUL 만 막아 탭 같은 제어 문자가 든 행이 저장될 수 있다 — 그 행만 빼고 싣는다
const 실을주소 = (v: string): boolean => v.length <= 팝업상한.글 && ![...v].some((c) => c < ' ');

/**
 * 실행 요청에 싣는 돌발 팝업 — 「확인」 POPUP 행만. 창 열쇠(game:<장면>/<창 경로>)는 장면 머리를 떼 게임 드라이버가 찾는 주소로 바꾸고, 동작 칸은 닫을 때 누르는 주소다.
 * 장면을 떼는 이유 — 공지 · 초대 창은 장면을 가리지 않고 뜬다. 열쇠가 game: 형태가 아니면(사람이 주소로 적은 행) 그대로 싣는다 (도메인/게임 §3.10 결정 31)
 */
export async function 돌발팝업들(서비스: number, 손?: 읽는손): Promise<GamePopup[]> {
  const r = await (손 ?? (await db())).query<{ from_key: string; action: string }>(
    `SELECT from_key, action FROM game_route WHERE service_id = $1 AND kind = 'POPUP' AND status = 'OK'
      ORDER BY from_key COLLATE "C", action COLLATE "C"`,
    [서비스],
  );
  const 들 = r.rows
    .map((x) => ({ window: /^game:[^/]*(\/.+)$/.exec(x.from_key)?.[1] ?? x.from_key, close: x.action }))
    .filter((p) => 실을주소(p.window) && 실을주소(p.close));
  if (들.length < r.rows.length || 들.length > 팝업상한.줄) {
    // 빠진 창은 자동으로 안 닫혀 그 창이 뜬 항목이 실패한다 — 이유를 남긴다
    console.warn(`[admin] 돌발 팝업 행 ${String(r.rows.length)}개 중 ${String(Math.min(들.length, 팝업상한.줄))}개만 싣는다 — 제어 문자 · 200자 넘는 행과 ${String(팝업상한.줄)}개 뒤는 뺀다 (service ${String(서비스)})`);
  }
  return 들.slice(0, 팝업상한.줄);
}

/** 실행 요청에 펼쳐 넣는 칸 — 행이 없으면 칸을 안 싣는다 */
export async function 돌발팝업칸(서비스: number, 손?: 읽는손): Promise<{ gamePopups?: GamePopup[] }> {
  const 들 = await 돌발팝업들(서비스, 손);
  return 들.length === 0 ? {} : { gamePopups: 들 };
}
