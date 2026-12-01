// 스캔 결과를 test_case에 밀어 넣는다. 이 테이블은 캐시이고 진실의 원천은 코드이므로 스캔 때마다 덮어쓴다 (SPEC §3.1)

import type { Pool } from 'pg';

import type { CaseSpec, ItemStatus, Platform, Technique } from '@platform/kit';
import { PC_PLATFORMS } from '@platform/kit/types';

import { 자동수정목록, type 자동수정줄 } from '../bts/testFixView.js';
import { 미확정사유SQL } from '../prd/unconfirmed.js';
import { API서버세기, 맥락, 맥락거르기, 요구로찾기, 줄세우기, 프로시저표짓기, type CaseContext, type CaseGroup, type 맥락조건 } from './context.js';
import { 맥락읽기 } from './contextRead.js';
import type { 판정함수 } from './last.js';
// 화면이 가리는 칸과 응답에서 빼는 칸이 같아야 한다. 판단을 둘로 두면 한쪽만 고쳐진다
import { 저장값나누기 } from '../web/mask.js';

// DATABASE_URL이 없으면 db/index.ts가 import 시점에 던진다. check:tests와 CI는 DB 없이 돌아야 하므로
// 풀은 실제로 쓸 때 가져온다 (smoke.ts와 같은 방식)
async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

// 명세의 techniques 는 없으면 키가 없다. 응답은 화면이 칸을 늘 읽도록 null · [] 로 채운다 (카탈로그 §7)
export type CaseRow = Omit<CaseSpec, 'techniques' | 'smoke' | 'procId' | 'procSeq'> & {
  techniques: Technique[];
  // 프로시저 안 케이스만 찬다 — 번호 · 차례(1부터) · 이름 · 그 프로시저의 활성 케이스 수. 옛 꼴 케이스는 넷 다 null 이고 비활성 케이스는 케이스 수만 null 이다 (카탈로그 §7)
  procId: string | null;
  procSeq: number | null;
  procName: string | null;
  procCount: number | null;
  verifyStatements: string[] | null; // 코드의 확인 문장 — 못 읽었거나 이 칸 전의 줄이면 null, 없으면 []
  // 실제로 쓰는 값 COALESCE(smoke_set, smoke). smokeSet 은 사람이 고친 값 — null 이면 코드 값을 따른다
  smoke: boolean;
  smokeSet: boolean | null;
  isActive: boolean;
  scannedAt: string;
  // 지도 ① 과 표준 기획서 현재 버전에서 계산한 사유 (prd/unconfirmed.ts)
  unconfirmed: string | null;
  savedInput: SavedInput | null;
};

// 케이스 저장 입력값(case_input, 주인 WS-B). 실행 코드를 import 하지 않고 SQL 로만 읽는다 (공통/4-데이터모델 §6)
export interface SavedInput {
  params: Record<string, unknown>;
  expected: Record<string, unknown>;
  // 비밀값은 원문을 싣지 않고 저장돼 있다는 것만 알린다. 목록은 서비스 전체 분량이라 새면 한꺼번에 샌다.
  // 입력값과 기대결과에 같은 이름 칸이 있을 수 있어 자리별로 나눈다
  savedSecrets: { params: string[]; expected: string[] };
  savedBy: string;
  savedAt: string;
}

interface RawRow {
  tc_id: string;
  name: string;
  platforms: CaseSpec['platforms'];
  precondition: string[];
  file_path: string;
  param_schema: CaseSpec['paramSchema'];
  expected_schema: CaseSpec['expectedSchema'];
  is_active: boolean;
  scanned_at: Date;
  unconfirmed: string | null;
  techniques: Technique[];
  smoke: boolean;
  smoke_set: boolean | null;
  proc_id: string | null;
  proc_seq: number | null;
  proc_name: string | null;
  proc_count: number;
  verify_statements: string[] | null;
  devices: number | null;
  saved_params: Record<string, unknown> | null;
  saved_expected: Record<string, unknown> | null;
  saved_by: string | null;
  saved_at: Date | null;
}

function toSaved(row: RawRow): SavedInput | null {
  if (row.saved_at === null || row.saved_by === null) return null;
  const 입력 = 저장값나누기(row.param_schema, row.saved_params ?? {});
  const 기대 = 저장값나누기(row.expected_schema, row.saved_expected ?? {});
  return {
    params: 입력.보일것,
    expected: 기대.보일것,
    savedSecrets: { params: 입력.비밀, expected: 기대.비밀 },
    savedBy: row.saved_by,
    savedAt: row.saved_at.toISOString(),
  };
}

function toCase(row: RawRow): CaseRow {
  return {
    tcId: row.tc_id,
    name: row.name,
    platforms: row.platforms,
    precondition: row.precondition,
    filePath: row.file_path,
    paramSchema: row.param_schema,
    expectedSchema: row.expected_schema,
    isActive: row.is_active,
    scannedAt: row.scanned_at.toISOString(),
    unconfirmed: row.unconfirmed,
    techniques: row.techniques,
    smoke: row.smoke,
    smokeSet: row.smoke_set,
    procId: row.proc_id,
    procSeq: row.proc_seq,
    procName: row.proc_name,
    // 내려간 케이스는 지금 그 프로시저의 케이스가 아니다 — 칸에 옛 번호가 남아 있어도 「0건 중 3번째」를 내지 않는다
    procCount: row.proc_id === null || !row.is_active ? null : row.proc_count,
    verifyStatements: row.verify_statements, savedInput: toSaved(row),
    // 멀티 디바이스 케이스만 싣는다 — 케이스 선언처럼 없으면 한 대다. E2E 조립 목록이 이것으로 뺀다 (도메인/시나리오 §3.7 「멀티 디바이스 케이스는 부품으로 못 고른다」)
    ...(row.devices === 2 ? { devices: 2 as const } : {}),
  };
}

const COLUMNS = 'tc_id, name, platforms, precondition, file_path, param_schema, expected_schema, is_active, scanned_at, '
  + `${미확정사유SQL('test_case')} AS unconfirmed, techniques, COALESCE(smoke_set, smoke) AS smoke, smoke_set, `
  // 화면의 「5건 중 4번째」가 쓴다 — 칸으로 두지 않고 그때 센다(다시 스캔하면 달라진다). ponytail: 줄마다 test_case 를 한 번 더 훑는다 — 케이스 수만 건에서 느려지면 proc_id 색인
  + 'verify_statements, devices, proc_id, proc_seq, proc_name, (SELECT count(*)::int FROM test_case p WHERE p.proc_id = test_case.proc_id AND p.is_active) AS proc_count, '
  // 사람 눈에는 아이디(maxi)보다 이름(맥시)이다. 계정이 지워졌으면 적힌 아이디를 그대로 둔다
  + 'ci.params AS saved_params, ci.expected AS saved_expected, '
  + 'COALESCE((SELECT u.display_name FROM app_user u WHERE u.username = ci.saved_by), ci.saved_by) AS saved_by, ci.saved_at';

// USING 이라 tc_id 가 한 칸으로 합쳐져 WHERE·ORDER BY 의 tc_id 가 모호하지 않다
const FROM = 'test_case LEFT JOIN case_input ci USING (tc_id)';

// ILIKE에서 % 와 _ 는 아무 글자나 맞는 기호다. 사람이 친 검색어는 글자 그대로여야 한다
function literal(term: string): string {
  return `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

// 목록 · 엑셀의 줄은 맥락(기능 묶음 · 요구 · 화면)을 단다. 단건(findCase)은 안 단다 — 실행 창 · 시나리오가 부르는데 쓰지 않는다
// autoFix — 그 케이스의 가장 늦은 테스트 수정 줄. 화면은 PASSED 일 때만 「자동 수정」을 단다 (도메인/BTS §8.15 「자동 수정 표시」 A)
export type CaseListItem = CaseRow & CaseContext & { autoFix: 자동수정줄 | null };

export interface CaseQuery extends 맥락조건 {
  // 보고 있는 서비스의 접두사. test_case에는 서비스 칸이 없다 — 번호가 이미 서비스를 말한다 (SPEC §1 · §6)
  service: string;
  q: string;
  platform?: Platform;
  // 화면 칩은 「활성만」과 「전체」 둘이다 (§8.1). 기본은 활성만
  activeOnly: boolean;
  page: number;
  // null 이면 쪽 없이 전부다 — 엑셀 내려받기가 쓴다 (카탈로그 §7 GET /api/catalog/export)
  pageSize: number | null;
  // 사이드바 하위 메뉴(UI 테스트 · 기능 테스트). 없으면 둘 다 (카탈로그 §7 `?kind=` · PR #132)
  kind?: 'UI' | 'FN';
  // 게임 미션(-GS-) 만(true) · 뺀 것(false). 없으면 안 거른다 — 게임 메뉴 「게임 미션」 · 「기능 테스트」가 나눠 본다 (카탈로그 §7 `?mission=`)
  mission?: boolean;
  // 설계 기법. none 은 기법이 안 적힌 것 전부다 (카탈로그 §7 `?technique=` · §8.1)
  technique?: Technique | 'none';
  // 유효 스모크로 거른다. 없으면 안 거른다 (카탈로그 §7 `?smoke=`)
  smoke?: boolean;
  // 마지막 결과 (카탈로그 §7 `?last=`). 없으면 (실행, read) 가 없는 것이다 — 거르지도 세지도 않는다
  마지막?: { 판정: 판정함수; last?: ItemStatus };
  // 가장 늦은 테스트 수정 줄이 PASSED 인 케이스만 (도메인/BTS §7 `?autoFix=1`). 마지막이 없으면(실행 read 없음) 무시한다 — 통과 여부도 판정이다
  autoFix?: boolean;
}

export interface LastCounts {
  total: number;
  pass: number;
  fail: number;
  na: number;
}

export interface CaseList {
  items: CaseListItem[];
  total: number;
  // 지금은 세어서 내므로 정확하다. 근사치로 바뀌는 날 화면이 이 값을 보고 판단한다 (§8.1)
  totalIsExact: boolean;
  // 화면이 순서를 정하지 않는다. 응답이 준 순서 그대로 그린다 (§8.1)
  sort: string;
  page: number;
  pageSize: number | null;
  // 검색 조건을 따르지 않는다. 걸러 낸 뒤에도 서비스에 미확정이 몇 건 남았는지 알려야 한다 (카탈로그 §7)
  // 나이는 「PRD 관리」 메뉴가 확인 필요 항목으로 보인다 — 여기는 건수만 (도메인/작성 §3.6 「미확정」)
  unconfirmed: { count: number };
  // 접는 자리마다 케이스 번호 — 쪽이 아니라 조건에 맞은 전부다. 묶음 머리 건수가 쪽마다 달라지지 않게 (도메인/카탈로그 §8.1 「맥락」)
  groups: CaseGroup[];
  // 서비스가 PRD 를 쓰나(기능 묶음이 붙은 케이스가 하나라도 있나). 검색 조건을 안 따른다 — 「기능 묶음 없음」만 보기에서도 묶음 머리가 서야 한다
  hasFeatures: boolean;
  // 서비스에 앱 케이스가 있나. 글자 · 디바이스 같은 검색 조건은 안 따르고 종류 · 활성 여부만 따른다 — 웹만 있는 서비스에는 「Android 앱」 칩을 안 세운다 (카탈로그 §8.1 · APP-F1-04)
  hasApp: boolean;
  // last 를 뺀 조건에 맞은 전부를 센다 — 칩을 걸어도 그대로라 칩마다 몇 건인지 보인다 (카탈로그 §7). 판정이 없으면 null
  lastCounts: LastCounts | null;
  // 서비스의 케이스가 부른 호스트에 붙은 이름마다 하나 — apiServer 를 뺀 조건에 맞은 케이스 수(칩 건수). 이름이 없으면 [] (카탈로그 §7 · §8.1 「API 서버」)
  apiServers: { name: string; count: number }[];
  // 가장 늦은 테스트 수정 줄이 PASSED 인 케이스 수 — last · autoFix 를 뺀 조건으로 센다(탭 「자동 수정 N」 · 도메인/BTS §7)
  autoFixCount: number;
}

export async function listCases(query: CaseQuery): Promise<CaseList> {
  const pool = await db();
  // ponytail: 쪽마다 그 서비스 맥락(판 · 지도 ① ②)과 맞은 번호 전부를 다시 읽고 줄 세운다 — 「전체 실행」이 쪽을 돌면 쪽 수만큼 되풀이한다.
  // 케이스 수천 건에서 느려지면 맥락표를 스캔 · 판 저장 때 갈아 끼우는 캐시로 둔다
  const [표, 요약, 앱, 수정, 프로시저줄] = await Promise.all([
    맥락읽기(query.service),
    // 미확정 요약은 검색 조건 · 쪽과 상관없어 같이 띄운다
    pool.query<{ count: string }>(
      `SELECT count(*) AS count
         FROM test_case c
        WHERE tc_id LIKE $1 AND is_active AND ${미확정사유SQL('c')} IS NOT NULL
          -- 종류는 검색 조건이 아니라 사이드바가 고른 범위라 따른다 — UI 목록 부제에 기능 미확정이 섞이지 않게 (PR #132)
          AND ($2::text IS NULL OR (tc_id ~ '^[^-]+-UI-([A-Z][A-Z0-9]{1,7}-)?[0-9]{3}$') = ($2 = 'UI'))
          AND ($3::boolean IS NULL OR (tc_id ~ '^[^-]+-GS-([A-Z][A-Z0-9]{1,7}-)?[0-9]{3}$') = $3)`,
      [`${query.service}-%`, query.kind ?? null, query.mission ?? null],
    ),
    pool.query<{ has: boolean }>(
      // 종류 · 활성 여부는 따른다 — 그 목록에서 늘 빈 목록만 내는 칩도, 꺼진 앱 케이스를 보는데 숨는 칩도 없게
      `SELECT EXISTS (SELECT 1 FROM test_case
                       WHERE tc_id LIKE $1 AND (NOT $3::boolean OR is_active) AND platforms @> '["android"]'::jsonb
                         AND ($2::text IS NULL OR (tc_id ~ '^[^-]+-UI-([A-Z][A-Z0-9]{1,7}-)?[0-9]{3}$') = ($2 = 'UI'))
                         AND ($4::boolean IS NULL OR (tc_id ~ '^[^-]+-GS-([A-Z][A-Z0-9]{1,7}-)?[0-9]{3}$') = $4)) AS has`,
      [`${query.service}-%`, query.kind ?? null, query.activeOnly, query.mission ?? null],
    ),
    query.마지막 === undefined ? new Map<string, 자동수정줄>() : 자동수정목록(query.service),
    // 머리 케이스는 걸린 조건과 상관없이 정한다 — 조건에 빠져도 남은 케이스가 그 프로시저 자리에 서야 한다
    pool.query<{ tc_id: string; proc_id: string; proc_seq: number }>(
      `SELECT tc_id, proc_id, proc_seq FROM test_case WHERE tc_id LIKE $1 AND proc_id IS NOT NULL AND is_active`,
      [`${query.service}-%`],
    ),
  ]);
  const 프로시저 = 프로시저표짓기(프로시저줄.rows);
  // 순서가 기능 묶음 차례라 SQL 이 쪽을 못 자른다. 조건에 맞는 번호만 먼저 받고, 묶어 줄 세운 뒤 그 쪽 줄만 다시 읽는다
  const 맞은번호 = await pool.query<{ tc_id: string; platforms: Platform[] }>(
    `SELECT tc_id, platforms
       FROM test_case
      WHERE tc_id LIKE $1
        -- 찾기는 요구 번호 · 요구 문장에도 맞는다. 그 판단은 표준 기획서를 읽은 쪽(요구로찾기)이 하고 번호만 넘긴다
        AND ($2 = '' OR tc_id ILIKE $3 ESCAPE '\\' OR name ILIKE $3 ESCAPE '\\'
                    OR proc_id ILIKE $3 ESCAPE '\\' OR proc_name ILIKE $3 ESCAPE '\\' OR tc_id = ANY($8::text[]))
        AND (NOT $4::boolean OR is_active)
        -- windows 는 윈도우 값 다섯 중 하나라도 선언한 케이스다 (?| 는 키 중 하나라도 배열 안에 있으면 참)
        AND ($5::text[] IS NULL OR platforms ?| $5::text[])
        -- UI 번호 꼴은 catalog/rules.ts tcId종류 와 같은 뜻이다
        AND ($6::text IS NULL OR (tc_id ~ '^[^-]+-UI-([A-Z][A-Z0-9]{1,7}-)?[0-9]{3}$') = ($6 = 'UI'))
        AND ($7::text IS NULL OR ($7 = 'none' AND cardinality(techniques) = 0) OR $7 = ANY(techniques))
        AND ($9::boolean IS NULL OR COALESCE(smoke_set, smoke) = $9)
        -- 게임 시나리오 번호 꼴은 kit 게임시나리오인가 와 같은 뜻이다
        AND ($10::boolean IS NULL OR (tc_id ~ '^[^-]+-GS-([A-Z][A-Z0-9]{1,7}-)?[0-9]{3}$') = $10)`,
    [
      `${query.service}-%`,
      query.q,
      literal(query.q),
      query.activeOnly,
      query.platform === undefined ? null : query.platform === 'windows' ? [...PC_PLATFORMS] : [query.platform],
      query.kind ?? null,
      query.technique ?? null,
      query.q === '' ? [] : 요구로찾기(표, query.q),
      query.smoke ?? null,
      query.mission ?? null,
    ],
  );
  const 기기 = new Map(맞은번호.rows.map((r) => [r.tc_id, r.platforms]));
  // 서버 칩 건수는 apiServer 만 뺀 조건에 맞은 케이스를 센다 — 칩을 걸어도 칩마다 몇 건인지 그대로 보이게
  const 서버뺀 = 맥락거르기(맞은번호.rows.map((r) => r.tc_id), 표, { ...query, apiServer: undefined }, 프로시저);
  const 맞은 = query.apiServer === undefined ? 서버뺀 : 맥락거르기(서버뺀, 표, { apiServer: query.apiServer });
  const 마지막 = query.마지막;
  const 판정 = 마지막 === undefined ? null : new Map(서버뺀.map((id) => [id, 마지막.판정(id, 기기.get(id) ?? [])]));
  const 셈 = (s: ItemStatus) => 맞은.filter((id) => 판정?.get(id) === s).length;
  const lastCounts = 판정 === null ? null : { total: 맞은.length, pass: 셈('PASS'), fail: 셈('FAIL'), na: 셈('NA') };
  const 수정통과 = (id: string) => 수정.get(id)?.state === 'PASSED';
  const 마지막맞나 = (id: string) => (마지막?.last === undefined || 판정?.get(id) === 마지막.last) && (query.autoFix !== true || 마지막 === undefined || 수정통과(id));
  const { 차례, groups } = 줄세우기(맞은.filter(마지막맞나), 표, 프로시저);
  // 칩 이름은 글자 · 디바이스 · 종류 · 활성 여부 · 기법에 드는 케이스가 부른 것만 — 숨긴 비활성 케이스의 이름이 0건 칩으로 남지 않게. 맥락 조건(묶음 · 요구)으로 0건이 된 이름은 남긴다
  const 이름들 = [...new Set(맞은번호.rows.flatMap((r) => 표.get(r.tc_id)?.apiServers ?? []))].sort((a, b) => a.localeCompare(b));
  const 이쪽 = query.pageSize === null ? 차례 : 차례.slice((query.page - 1) * query.pageSize, query.page * query.pageSize);
  const 읽은 = 이쪽.length === 0 ? [] : (await pool.query<RawRow>(`SELECT ${COLUMNS} FROM ${FROM} WHERE tc_id = ANY($1::text[])`, [이쪽])).rows;
  const 행 = new Map(읽은.map((r) => [r.tc_id, r]));
  // 두 번 읽는 사이에 사라진 줄은 뺀다 — 다음 스캔 · 새로 고침이 맞춘다
  const items = 이쪽.flatMap((id) => (행.has(id) ? [{ ...toCase(행.get(id)!), ...맥락(표, id), autoFix: 수정.get(id) ?? null }] : []));

  return {
    items,
    total: 차례.length,
    totalIsExact: true,
    sort: 'feature',
    page: query.page,
    pageSize: query.pageSize,
    unconfirmed: { count: Number(요약.rows[0]?.count ?? 0) },
    groups,
    hasFeatures: [...표.values()].some((x) => x.feature !== null),
    hasApp: 앱.rows[0]?.has === true,
    lastCounts,
    apiServers: API서버세기(서버뺀.filter(마지막맞나), 표, 이름들),
    autoFixCount: 맞은.filter(수정통과).length,
  };
}

export async function findCase(tcId: string): Promise<CaseRow | null> {
  const pool = await db();
  // 비활성 케이스도 돌려준다. 과거 실행 이력이 상세 화면을 열 때 이 경로를 쓴다
  const rows = await pool.query<RawRow>(`SELECT ${COLUMNS} FROM ${FROM} WHERE tc_id = $1`, [tcId]);
  const row = rows.rows[0];
  return row === undefined ? null : toCase(row);
}

// 서비스 읽기는 services.ts 로 떼었다(300줄) — 부르는 쪽 · 검사의 흉내가 이 입구를 그대로 쓴다
export { activeServices, findService, type ServiceRow } from './services.js';
export { save, type SaveResult } from './saveCases.js';
