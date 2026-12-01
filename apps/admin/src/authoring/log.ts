// 작성 상세 「AI 작업 기록」 — 에이전트 신호의 log 모양 검사와 상세용 읽기 (도메인/작성 §7 「작성 모니터링」)

import { 사슬식 } from './chainSql.js';
import { db } from './store.js';

const 종류 = new Set(['SAID', 'WAIT', 'RESULT', 'SESSION', 'STOP', 'SILENT']);
const 한번에 = 50;
const 시각 = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v));
/** NUL · 짝 없는 서로게이트 — jsonb · text 가 거절해 400 대신 500 이 된다. 진척 글 칸(stop.ts)도 같이 쓴다 */
export const 깨진글 = /\u0000|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;

export interface 로그줄 {
  at: string;
  kind: string;
  text: string;
  until?: string;
}

/**
 * 에이전트가 보낸 log 가 정해진 모양인가. 아니면 null.
 * 시각은 ISO 로 다시 적어 돌려준다 — DB 가 `timestamptz` 로 못 읽는 글이 500 이 되지 않게
 */
export function 로그검사(값: unknown): 로그줄[] | null {
  if (!Array.isArray(값) || 값.length > 한번에) return null;
  const 줄들: 로그줄[] = [];
  for (const 줄 of 값 as unknown[]) {
    if (typeof 줄 !== 'object' || 줄 === null || Array.isArray(줄)) return null;
    const { at, kind, text, until, ...남은 } = 줄 as Record<string, unknown>;
    if (Object.keys(남은).length > 0 || !시각(at) || typeof kind !== 'string' || !종류.has(kind)) return null;
    if (typeof text !== 'string' || text.length < 1 || text.length > 300 || 깨진글.test(text)) return null;
    if (until !== undefined && (kind !== 'SILENT' || !시각(until))) return null;
    줄들.push({
      at: new Date(Date.parse(at)).toISOString(),
      kind,
      text,
      ...(until === undefined ? {} : { until: new Date(Date.parse(until)).toISOString() }),
    });
  }
  return 줄들;
}

export interface 로그응답 {
  at: string;
  kind: string;
  text: string;
  until: string | null;
}

/** 그 뿌리 실행 전부의 최신 50줄, 최신 먼저 — 이어서 작성 · 다시 작성이 앞 실행 기록 아래에 이어 보인다 */
export async function 로그읽기(뿌리번호: number): Promise<로그응답[]> {
  const r = await (await db()).query<{ at: Date; kind: string; text: string; until_at: Date | null }>(
    `WITH RECURSIVE ${사슬식('id = $1')}
     SELECT l.at, l.kind, l.text, l.until_at
       FROM authoring_log l JOIN 사슬 ON l.request_id = 사슬.id
      ORDER BY l.at DESC, l.id DESC
      LIMIT ${한번에}`,
    [뿌리번호],
  );
  return r.rows.map((x) => ({ at: x.at.toISOString(), kind: x.kind, text: x.text, until: x.until_at?.toISOString() ?? null }));
}
