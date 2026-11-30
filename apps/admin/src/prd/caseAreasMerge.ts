// 작성이 정한 케이스 영역 목록 — 끝 보고(result.caseAreas)에 실려 오고, 그 PR 이 병합(반영 DONE)되면 서비스 설정(case_areas)에 더한다 (도메인/작성 §3.6 「★ 원장」 「영역 번호」)
// 병합을 사람 확인으로 삼는다 — PR 을 닫으면 영역도 버려져야 다시 작성할 때 잘못 정한 영역이 굳지 않는다

import { db } from '../settings/store.js';
import type { 읽는손 } from './gameRoute.js';

export interface 케이스영역 {
  code: string;
  name: string;
}

export const 영역상한 = 50;
// 영역은 종류 글자 · TP 와 같은 글자를 못 쓴다 — tcId 에서 종류 마디와 헷갈린다 (공통/1 §2 「tcId 형식」)
const 영역코드 = /^(?!(?:UI|FN|GS|TP)$)[A-Z][A-Z0-9]{1,7}$/;

function 영역목록읽기(v: unknown): 케이스영역[] | null {
  if (!Array.isArray(v) || v.length > 영역상한) return null;
  const 본 = new Set<string>();
  const 줄들: 케이스영역[] = [];
  for (const x of v) {
    const { code, name } = (typeof x === 'object' && x !== null ? x : {}) as { code?: unknown; name?: unknown };
    if (typeof code !== 'string' || !영역코드.test(code) || 본.has(code)) return null;
    if (typeof name !== 'string' || name.length < 1 || name.length > 40) return null;
    본.add(code);
    줄들.push({ code, name });
  }
  return 줄들;
}

/**
 * 끝 보고의 result.caseAreas 가 맞나 — 작성(AUTHOR · RERUN)의 DONE 만 싣는다.
 * 탐색하지 않는 작성(테스트 고침 · 화면이 맞음)이나 반영은 영역을 못 정한다 — 그 자식이 적은 영역이 병합 뒤 설정으로 새지 않게
 */
export function 끝내기영역맞나(kind: string, status: string, params: unknown, v: unknown): boolean {
  if (v === undefined) return true;
  if (status !== 'DONE' || (kind !== 'AUTHOR' && kind !== 'RERUN')) return false;
  const 칸 = params as { screenRight?: unknown; testFix?: unknown } | null;
  if (칸?.screenRight !== undefined || 칸?.testFix !== undefined) return false;
  return 영역목록읽기(v) !== null;
}

/** 집기 응답에 싣는 칸 — 영역 목록이 비었으면 키가 없다 */
export async function 영역칸읽기(서비스: number): Promise<{ caseAreas?: 케이스영역[] }> {
  const r = await (await db()).query<{ case_areas: 케이스영역[] }>('SELECT case_areas FROM service WHERE id = $1', [서비스]);
  const 줄 = r.rows[0]?.case_areas ?? [];
  return 줄.length === 0 ? {} : { caseAreas: 줄 };
}

/**
 * 반영(MERGE)이 DONE 으로 끝날 때 — 병합된 실행(반영의 원본)이 실어 온 영역을 서비스 목록 끝에 더한다. 끝내기와 같은 트랜잭션이다.
 * 있는 code 는 건드리지 않는다. 더해서 상한을 넘으면 하나도 안 더하고 반영 error 에 남긴다(반영은 DONE 그대로) — 일부만 들어가면 사람이 본 목록과 어긋난다
 */
export async function 병합뒤영역더하기(손: 읽는손, 원본: number | null, 반영: number): Promise<number> {
  if (원본 === null) return 0;
  const r = await 손.query<{ service_id: number; rows: unknown; case_areas: 케이스영역[] }>(
    `SELECT a.service_id, a.result->'caseAreas' AS rows, s.case_areas FROM authoring_request a JOIN service s ON s.id = a.service_id
      WHERE a.id = $1 AND jsonb_typeof(a.result->'caseAreas') = 'array' FOR UPDATE OF s`,
    [원본],
  );
  const 줄 = r.rows[0];
  if (줄 === undefined) return 0;
  const 읽음 = 영역목록읽기(줄.rows);
  // 끝 보고 때 본 목록이다 — 그 뒤 규칙이 좁아져 못 읽으면 반영은 그대로 끝내고 이유만 남긴다
  if (읽음 === null) {
    console.warn(`[admin] ${String(원본)}번 작성의 영역 목록을 못 읽어 서비스에 안 더한다`);
    return 0;
  }
  const 있음 = new Set(줄.case_areas.map((x) => x.code));
  const 더할것 = 읽음.filter((x) => !있음.has(x.code));
  if (더할것.length === 0) return 0;
  if (줄.case_areas.length + 더할것.length > 영역상한) {
    // 반영이 이미 남긴 error 를 덮지 않고 뒤에 붙인다
    await 손.query(`UPDATE authoring_request SET error = concat_ws(' · ', NULLIF(error, ''), '영역 목록 ${String(영역상한)}줄 초과') WHERE id = $1`, [반영]);
    return 0;
  }
  await 손.query('UPDATE service SET case_areas = $2::jsonb WHERE id = $1', [줄.service_id, JSON.stringify([...줄.case_areas, ...더할것])]);
  return 더할것.length;
}
