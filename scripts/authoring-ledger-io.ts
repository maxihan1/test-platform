// 원장 껍데기 — 자식을 띄우기 전에 원장 사본을 쓰고, 올린 뒤 표의 임시 번호를 바꿔 적는다. 판단은 authoring-ledger · authoring-prd 의 순수 함수에 있다
// 작성의 원장은 표준 기획서 항목이다 — 원본 자료의 원장은 옮기기 대조에만 쓴다 (도메인/작성 §3.6 「작성은 표준 기획서만 읽는다」)

import { lstatSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { PrdItem } from '@platform/kit/types';

import { TCID } from '../apps/admin/src/catalog/rules.js';
import type { 읽을자료 } from './authoring-assets.js';
import type { 얼린설계 } from './authoring-design-ai-types.js';
import { 기준설계읽기 } from './authoring-design-check.js';
import { type 원장, type 원장항목, 번호바꾸기, 번호찾기, 원장만들기 } from './authoring-ledger.js';
import { type 기준결정, tcId들, 사람이뺀번호, 요구줄들, 제외번호들 } from './authoring-ledger-check.js';
import { 제거함번호들 } from './authoring-ledger-hold.js';
import { 표tcId들 } from './authoring-conflicts.js';
import { 칸재료만들기 } from './authoring-slots.js';
import { 프로시저값읽기 } from './authoring-proc-pieces.js';
import { 절번호들 } from './authoring-proc-table.js';
import { 안전히읽기, 옛줄들 } from './authoring-old-table.js';

export { 옛줄들, 옛표줄들 } from './authoring-old-table.js';
import { type 이어작성입력, 남은번호, 이어작성막힘, 이어작성사본이름 } from './authoring-continue.js';
import { 옛번호지도, 옮긴것읽기, 임시꼴, 판합치기, 표준원장 } from './authoring-prd.js';
import { type 반영입력, type 테스트고침요청, type 화면이맞음요청, 반영계획만들기, 반영막힘, 반영사본이름 } from './authoring-apply.js';
import { type 기준프로시저, 고침프로시저들, 고칠프로시저들, 삭제막힘 } from './authoring-apply-proc.js';
import type { 원장입력 } from './authoring-prompt.js';

export const 원장사본이름 = 'ledger.json';
/** 원본 자료의 원장 사본 — 자식이 표준 기획서 항목 근거(`ref`)에 원본 번호를 적을 때 본다 */
export const 원본원장사본이름 = 'source-ledger.json';
/** 자식이 원장 사본을 다시 만들 재료 — 기준(main) 표 */
export const 기준재료이름 = 'ledger-base.json';

/** 기준(main) 판의 요구사항 표와 그 서비스 케이스 tcId 들 */
export interface 기준표 {
  표글: string;
  있는케이스: Set<string>;
  /** 기준 버전 프로시저 파일의 procId — 번호 명령이 다시 주지 않는다 */
  있는프로시저?: Set<string>;
  /** 기준 버전의 프로시저 파일마다 procId · 케이스 — 반영 · 삭제 작성의 계획이 통째로 다시 쓸 파일을 찾는다 */
  프로시저파일?: 기준프로시저[];
  /** 삭제 작성이 지울 케이스 — 사람이 지우라고 한 것이라 그 줄의 「제거함」을 기준 표에 있던 것처럼 인정한다 */
  지울케이스?: ReadonlySet<string>;
  /** 원본 반영에서 「다음에 작성」으로 뺀 보류(이어 작성 params.heldLater) — 그 「제거함」 줄 요구를 사람이 뺀 것으로 안 쳐 빠짐으로 센다 */
  다시쓸케이스?: ReadonlySet<string>;
  /** 기준 버전의 docs/cases/<접두사>.design.json — 없으면 null. 올리기가 지문이 같은 요구의 설계를 자식이 바꿨는지 본다 (작성 §3.6 「AI 구조화 설계」 「얼리기」) */
  기준설계?: 얼린설계 | null;
}

/**
 * **root 가 자식 폴더에 쓴다** — 자식이 심은 링크(`ledger.json` → root 파일)를 따라가지 않게 먼저 지우고 새로 만든다(`wx` — 있으면 실패).
 * 쓰는 동안 자식은 떠 있지 않다(띄우기 전 · 거둔 뒤) — 사이에 다시 심을 프로세스가 없다 (2026-09-30 보안 검토)
 */
export function 새로쓰기(경로: string, 글: string | Uint8Array): boolean {
  try {
    rmSync(경로, { force: true, recursive: true });
    writeFileSync(경로, 글, { mode: 0o644, flag: 'wx' });
    return true;
  } catch {
    return false;
  }
}

/** 기준(main) 판의 표 · 케이스로 대조에 넘길 것을 만든다. 표를 못 읽었으면(null) 칸 재료가 없다 — 쓰인 번호를 모르고 매기면 남의 케이스 파일을 덮어쓴다 */
export function 기준결정만들기(
  기준: (기준표 & { 접두사: string }) | null,
  원장번호들: string[],
  옛번호?: ReadonlyMap<string, readonly string[]>,
): 기준결정 {
  if (기준 === null) return { 사람이뺌: new Set(), 다음요청: new Set(), 제거함: new Set(), 칸재료: null, 기준설계: null };
  // 요구 줄 tcId 도 넣는다 — 표tcId들 은 백틱 칸을 못 본다. 「제거함(…)」 안 번호도 쓰인 번호다
  const 줄tcId = 요구줄들(기준.표글).map((줄) => /^제거함\((.+)\)$/.exec(줄.tcId)?.[1] ?? 줄.tcId).filter((t) => TCID.test(t));
  const 지울번호 = 요구줄들(기준.표글).filter((줄) => 기준.지울케이스?.has(줄.tcId) === true).flatMap((줄) => 번호찾기(줄.출처).번호들);
  const 다시쓸번호 = new Set(요구줄들(기준.표글).filter((줄) => 기준.다시쓸케이스?.has(/^제거함\((.+)\)$/.exec(줄.tcId)?.[1] ?? '') === true).flatMap((줄) => 번호찾기(줄.출처).번호들));
  const 쓰인 = new Set([...표tcId들(기준.표글), ...줄tcId, ...기준.있는케이스]);
  return {
    사람이뺌: 사람이뺀번호(기준.표글),
    다음요청: 제외번호들(기준.표글, '다음 요청'),
    제거함: new Set([...제거함번호들(기준.표글), ...지울번호].filter((b) => !다시쓸번호.has(b))),
    칸재료: 칸재료만들기(기준.접두사, 요구줄들(기준.표글), 쓰인, 원장번호들, 옛번호),
    쓰인프로시저: [...new Set([...절번호들(기준.표글), ...(기준.있는프로시저 ?? [])])].sort(),
    기준설계: 기준.기준설계 ?? null,
  };
}

/**
 * 작성의 원장 사본 — 현재 버전에 (있으면) 자식의 결과 파일을 합친 항목으로 만든다. 에이전트(띄우기 전 · 이어받기)와
 * 자식의 `npm run prd:ledger` 가 이 함수 하나를 쓴다 — 같은 판 · 같은 결과 파일이면 같은 원장 · 같은 칸 재료다.
 * 기준 표의 결정 · 칸 재료를 같이 싣는다 — 자식의 관문 0 · 번호 명령이 에이전트의 올리기 판정과 같은 재료를 쓴다 (2026-09-30 · 2026-10-04 게이트 1)
 */
export function 표준원장사본(
  지금: readonly PrdItem[],
  옮긴몸: unknown,
  접두사: string,
  기준: 기준표 | null,
  /** API 애플리케이션 판의 API 줄 — `API원장항목` */
  api: readonly 원장항목[] = [],
  게임 = false,
): { 원장: 원장 | { 없음: string }; 기준: 기준결정; 글: string } {
  const 옮긴 = 옮긴몸 === undefined ? null : 옮긴것읽기(옮긴몸, 접두사);
  const 항목들 = 옮긴 === null || '사유' in 옮긴 ? 지금 : 판합치기(지금, 옮긴).items;
  const 원장값 = 표준원장(항목들, api, 게임);
  const 결정 = 기준결정만들기(기준 === null ? null : { ...기준, 접두사 }, '없음' in 원장값 ? [] : 원장값.항목.map((h) => h.번호), 옛번호지도(항목들));
  const 사본 = '없음' in 원장값 ? 원장값 : { 원장: 원장값, 사람이뺌: [...결정.사람이뺌], 다음요청: [...결정.다음요청], 제거함: [...(결정.제거함 ?? [])], 칸재료: 결정.칸재료, 쓰인프로시저: 결정.쓰인프로시저 ?? [], ...(결정.기준설계 == null ? {} : { 기준설계: 결정.기준설계 }) };
  return { 원장: 원장값, 기준: 결정, 글: JSON.stringify(사본, null, 2) };
}

const 요약 = (r: 원장) => {
  const 가족 = Object.entries(r.가족).map(([k, n]) => `${k} ${String(n)}`).join(' · ');
  return `요구 ${String(r.항목.length)}${가족 === '' ? ' · 문단 모드' : ` · 번호 가족 ${가족}`}${r.빠진자료.length > 0 ? ` · 원장에 못 넣은 자료 ${r.빠진자료.join(' · ')}` : ''}`;
};

/**
 * 원본 자료의 원장 — **메모리에 든다**(옮기기 대조가 이것을 쓴다). 자식에게는 사본 경로만 준다 — 표준 기획서 항목의 근거 번호를 적을 때 본다.
 * 자식이 사본을 고쳐도 대조는 안 흔들린다. 사본을 못 쓰면 원장 없음으로 돈다
 */
export function 원본원장준비(계획: 읽을자료[], 자료폴더: string, 게임 = false): { 원장: 원장 | { 없음: string }; 입력: 원장입력 } {
  const r = 계획.length === 0 ? { 없음: '화면만 — 원본 자료가 없다' } : 원장만들기(계획, 안전히읽기, 게임);
  if (!('원장' in r)) return { 원장: r, 입력: r };
  const 사본 = join(자료폴더, 원본원장사본이름);
  if (!새로쓰기(사본, JSON.stringify(r, null, 2))) return { 원장: r.원장, 입력: { 없음: '원본 원장 사본을 자료 폴더에 못 썼다' } };
  return { 원장: r.원장, 입력: { 사본, 요약: 요약(r.원장) } };
}

/**
 * git 이 추적하는 파일 목록에서 그 서비스 케이스 파일(하위 폴더 포함)만 골라 글을 읽는다 — 폴더를 직접 훑으면
 * 커밋에 안 들어가는 파일(무시 목록 · 링크 폴더 밑)로 대조를 넘을 수 있다 (2026-09-30 보안 검토). `읽기` 는 모양 검사 붙은 손이다
 */
export function 케이스글들(추적파일: string[], 폴더: string, 읽기: (상대경로: string) => string): string[] {
  return 추적파일.filter((f) => f.startsWith(`tests/${폴더}/`) && f.endsWith('.spec.ts')).map(읽기);
}

/** 사본에서 git 한 번 — 사본 환경(`GIT_DIR` 은 bare) 으로 치는 손을 받는다. 검사는 가짜 손을 넣는다 */
export type 깃손 = (인자: string[]) => { ok: boolean; 낸것: string; 까닭?: string };

/**
 * 기준(main) 판의 요구사항 표와 그 서비스 케이스 tcId 들. **트리가 아니라 기준 SHA 에서 읽는다** — 이어받은 트리는 앞 실행이 바꿨을 수 있다.
 * 표가 없으면(처음 작성하는 서비스) 빈 글이다. 그 밖의 git 실패는 까닭 — 빈 표로 뭉개면 이어 작성이 덮은 번호까지 다시 맡는다
 */
export function 기준읽기(깃: 깃손, 기준: string, 서비스: string, 폴더: string): 기준표 | { 까닭: string } {
  const 표 = `docs/cases/${서비스}.md`;
  const 설계경로 = `docs/cases/${서비스}.design.json`;
  const 목록 = 깃(['ls-tree', '-r', '-z', '--name-only', 기준, '--', 표, 설계경로, `tests/${폴더}`]);
  if (!목록.ok) return { 까닭: `기준 버전의 파일 목록을 못 읽었다: ${목록.까닭 ?? ''}` };
  const 파일들 = 목록.낸것.split('\0').filter((f) => f !== '');
  const 읽기 = (f: string): string | { 까닭: string } => {
    const r = 깃(['show', `${기준}:${f}`]);
    return r.ok ? r.낸것 : { 까닭: `기준 버전의 ${f} 를 못 읽었다: ${r.까닭 ?? ''}` };
  };
  let 표글 = '';
  if (파일들.includes(표)) {
    const 글 = 읽기(표);
    if (typeof 글 !== 'string') return 글;
    표글 = 글;
  }
  // 깨진 기준 설계를 없는 것으로 치면 지문이 같은 요구의 설계를 자식이 새로 써도 못 잡는다 — 못 읽으면 까닭으로 돌려준다
  let 기준설계: 얼린설계 | null = null;
  if (파일들.includes(설계경로)) {
    const 글 = 읽기(설계경로);
    if (typeof 글 !== 'string') return 글;
    const 읽은 = 기준설계읽기(글, 설계경로);
    if ('까닭' in 읽은) return 읽은;
    기준설계 = 읽은.설계;
  }
  const 케이스글: string[] = [];
  const 프로시저파일: 기준프로시저[] = [];
  for (const f of 케이스글들(파일들, 폴더, (x) => x)) {
    const 글 = 읽기(f);
    if (typeof 글 !== 'string') return 글;
    케이스글.push(글);
    const 프 = 프로시저값읽기(글);
    if (프 !== null && 프.procId !== null) 프로시저파일.push({ 파일: f, procId: 프.procId, 케이스: 프.케이스 });
  }
  return { 표글, 있는케이스: tcId들(케이스글), 있는프로시저: new Set(프로시저파일.map((p) => p.procId)), 프로시저파일, ...(기준설계 === null ? {} : { 기준설계 }) };
}

/**
 * `docs` · `docs/cases` 가 링크 아닌 진짜 폴더이고 실제 경로가 트리 안인가. 트리는 자식 uid 폴더라
 * 자식이 그 자리를 트리 밖 폴더 링크로 바꿔 둘 수 있다. 마지막 이름만 지키면 root 가 트리 밖에 쓰고 지운다 (2026-10-04 계획 검토).
 * 아니면 까닭 글을 돌려준다
 */
function 폴더막힘(트리: string): string | null {
  try {
    for (const 마디 of [['docs'], ['docs', 'cases']]) {
      const 정보 = lstatSync(join(트리, ...마디), { throwIfNoEntry: false });
      if (정보 === undefined || !정보.isDirectory()) return `${마디.join('/')} 가 트리 안의 진짜 폴더가 아니다`;
    }
    return realpathSync(join(트리, 'docs', 'cases')) === join(realpathSync(트리), 'docs', 'cases') ? null : 'docs/cases 가 트리 밖을 가리킨다';
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/**
 * 올린 뒤 요구사항 표 출처 칸의 임시 번호를 서버가 준 번호로 바꿔 적는다 — 바뀐 파일 목록을 읽기 **전에** 불러야 커밋에 든다.
 * 표가 없으면 할 일이 없다(null). 못 쓰면 까닭 — 임시 번호가 남은 표는 올리지 않는다 (§3.6 「작성은 표준 기획서만 읽는다」).
 * 제자리에 쓴다 — 지우고 새로 만들면 root 파일이 돼 이어받은 자식이 표를 못 고친다. 그래서 링크 · 하드링크 · 트리 밖을 먼저 거른다(가리기와 같은 관례)
 */
export function 표번호바꾸기(트리: string, 서비스: string, 맞춤: ReadonlyMap<string, string>, 남김금지 = false): string | null {
  const 자리 = join(트리, 'docs', 'cases', `${서비스}.md`);
  const 정보 = lstatSync(자리, { throwIfNoEntry: false });
  if ((맞춤.size === 0 && !남김금지) || 정보 === undefined) return null;
  const 막힘 = 폴더막힘(트리) ?? (정보.isFile() && 정보.nlink === 1 ? null : '표가 일반 파일이 아니다');
  if (막힘 !== null) return `요구사항 표의 임시 번호를 못 바꿨다 — ${막힘}`;
  const 글 = readFileSync(자리, 'utf8');
  const 새글 = 번호바꾸기(글, 맞춤);
  if (새글 !== 글) writeFileSync(자리, 새글);
  // 올린 뒤에도 남은 임시 번호 — 결과 파일에 없는 번호를 표에 적었다. main 에 들어가면 다음 실행의 바꿔 적기가 그 글자를 엉뚱한 요구로 바꾼다 (2026-10-10 spec-review)
  const 남은 = 남김금지 ? [...new Set(번호찾기(새글).번호들.filter((n) => 임시꼴(서비스).test(n)))] : [];
  return 남은.length === 0 ? null : `요구사항 표에 받은 번호가 없는 임시 번호가 남았다 — ${남은.slice(0, 10).join(' · ')}. 결과 파일에 그 항목을 더하거나 표에서 고쳐라`;
}

/**
 * 자식을 띄우기 전 원장 준비 전부 — 기준 표 · 작성의 원장 사본 · 자식이 다시 만들 재료 · (옮기면) 원본 원장 · (이어 작성이면) 남은 번호 · (반영이면) 반영 계획.
 * 기준 표를 못 읽으면 보통 작성은 사람이 뺌 없이 돈다. 이어 작성 · 반영은 막는다 — 남은 번호 · 덮던 케이스를 모르고 돌면 덮은 것까지 다시 맡거나 케이스가 둘로 생긴다
 */
export function 원장과남은번호(입력: {
  계획: 읽을자료[];
  자료폴더: string;
  깃: 깃손;
  기준: string;
  서비스: string;
  폴더: string;
  이어작성원본: number | null;
  /** 이어 작성 요청의 params.heldLater — 원본 반영에서 「다음에 작성」으로 뺀 보류 tcId */
  다시쓸?: readonly string[];
  /** 표준 기획서 현재 버전 — 자식 앞에서 받은 것 */
  지금: readonly PrdItem[];
  /** 옮기는 요청인가 — 자료(또는 화면만)가 있고 이어 작성이 아니다 */
  옮긴다: boolean;
  /** 이어받은 폴더에 앞 자식이 쓴 결과 파일. 없으면 undefined */
  옮긴몸?: unknown;
  /** 이번 집기 accounts 의 역할 이름 — 이 역할의 「계정 미등록」 번호가 남은 번호에 든다 */
  등록역할?: Set<string>;
  /** 반영 요청이면 현재 버전 번호와 기준 버전 · (화면이 맞음이면) 요청의 screenRight · (BTS 테스트 수정이면) 요청의 testFix · (프로시저 안 케이스 삭제면) 요청의 procDelete */
  반영?: { 지금판: number; 기준판: { version: number; items: PrdItem[] } | null; 화면이맞음?: 화면이맞음요청[] | null; 테스트고침?: 테스트고침요청 | null; 삭제?: string[] | null };
  /** API 애플리케이션 판의 API 줄 (도메인/API §3.8 「작성」 「원장」) */
  api?: readonly 원장항목[];
  /** 종류 「게임」 — 설계에 게임 관점 칸을 더한다(도메인/게임 §3.10 「설계 칸」) */
  게임?: boolean;
}):
  | { 원장: 원장 | { 없음: string }; 입력: 원장입력; 기준: 기준결정; 기준표: 기준표 | null; 원본원장: 원장 | { 없음: string }; 원본입력: 원장입력; 이어작성?: 이어작성입력; 반영?: 반영입력; api: readonly 원장항목[]; 게임: boolean }
  | { 막힘: string } {
  const 기준 = 기준읽기(입력.깃, 입력.기준, 입력.서비스, 입력.폴더);
  if ('까닭' in 기준) {
    if (입력.이어작성원본 !== null || 입력.반영 !== undefined) return { 막힘: 기준.까닭 };
    console.error(`[작성] ${기준.까닭} — 기준 표의 「사람이 뺌」 · 「다음 요청」 · 칸 재료 없이 대조한다`);
  }
  const 삭제 = 입력.반영?.삭제;
  const 다시쓸 = 입력.이어작성원본 === null || (입력.다시쓸 ?? []).length === 0 ? {} : { 다시쓸케이스: new Set(입력.다시쓸) };
  const 기준값 = '까닭' in 기준 ? null : { ...기준, ...(삭제 == null ? {} : { 지울케이스: new Set(삭제) }), ...다시쓸 };
  // 자식이 결과 파일을 고친 뒤 원장을 다시 만들 재료 — 판정은 에이전트 메모리의 것으로 한다(자식이 고쳐도 안 흔들린다)
  const 재료 = { 접두사: 입력.서비스, 기준표: 기준값 === null ? null : { 표글: 기준값.표글, 있는케이스: [...기준값.있는케이스], 있는프로시저: [...(기준값.있는프로시저 ?? [])], ...(기준값.다시쓸케이스 === undefined ? {} : { 다시쓸케이스: [...기준값.다시쓸케이스] }) }, ...(입력.게임 === true ? { 게임: true } : {}) };
  const 사본 = 표준원장사본(입력.지금, 입력.옮긴몸, 입력.서비스, 기준값, 입력.api, 입력.게임 === true);
  const 사본자리 = join(입력.자료폴더, 원장사본이름);
  const 못씀 = !새로쓰기(join(입력.자료폴더, 기준재료이름), JSON.stringify(재료)) || !새로쓰기(사본자리, 사본.글);
  const 원본 = 입력.옮긴다 ? 원본원장준비(입력.계획, 입력.자료폴더, 입력.게임 === true) : { 원장: { 없음: '옮기지 않는 요청이다' }, 입력: { 없음: '옮기지 않는 요청이다' } };
  // 옛 표 — 옮기는 요청이면 자식이 표를 표준 기획서 번호로 새로 쓴다. tcId 는 칸 재료가 물려준다 (§3.6 「기존 서비스」)
  const 옛줄 = 기준값 !== null && 입력.옮긴다 ? 옛줄들(기준값.표글, 입력.서비스).length : 0;
  const 옛 = 옛줄 > 0 ? { 옛줄 } : {};
  const r = {
    원장: 사본.원장,
    // 사본을 못 쓰면 자식은 원장 없이 돈다 — 판정은 메모리의 원장으로 그대로 한다.
    // 옮기는 요청은 판이 비어도 사본 자리를 준다 — 자식이 옮긴 뒤 다시 만들어 그 원장으로 표를 쓴다(「원장 없음」이면 관문 0 을 건너뛴다)
    입력: 못씀
      ? { 없음: '원장 사본을 자료 폴더에 못 썼다' }
      : '없음' in 사본.원장
        ? 입력.옮긴다 ? { 사본: 사본자리, 요약: `${사본.원장.없음} — 옮긴 뒤 다시 만든다`, ...옛 } : 사본.원장
        : { 사본: 사본자리, 요약: 요약(사본.원장), ...옛 },
    기준: 사본.기준,
    기준표: 기준값,
    원본원장: 원본.원장,
    원본입력: 원본.입력,
    // 자식 뒤 원장을 다시 지을 때 같은 API 줄 · 게임 관점을 붙인다
    api: 입력.api ?? [],
    게임: 입력.게임 === true,
  };
  if (입력.이어작성원본 === null && 입력.반영 !== undefined && 기준값 !== null) {
    const 계획 = 반영계획만들기({ version: 입력.반영.지금판, items: 입력.지금 }, 입력.반영.기준판, 기준값.표글, 입력.서비스, 입력.반영.화면이맞음 ?? undefined, 입력.게임 === true, 입력.반영.테스트고침 ?? undefined);
    if (삭제 != null) 계획.삭제 = 삭제;
    const 프로시저 = 고칠프로시저들(계획, 기준값.프로시저파일 ?? []);
    if (프로시저.length > 0) 계획.프로시저 = 프로시저;
    const 고침프로시저 = 고침프로시저들(계획.테스트고침, 기준값.프로시저파일 ?? []);
    if (고침프로시저.length > 0) 계획.고침프로시저 = 고침프로시저;
    const 막힘 = 삭제 !== undefined ? (삭제 === null ? '삭제 칸(params.procDelete) 모양이 틀렸다 — 이 요청은 폐기한다' : 삭제막힘(계획)) : 입력.반영.화면이맞음 === null ? '화면이 맞음 칸(params.screenRight) 모양이 틀렸다 — 이 요청은 폐기하고 실행 결과에서 다시 누른다'
      : 입력.반영.테스트고침 === null ? '테스트 고침 칸(params.testFix) 모양이 틀렸다 — 이 요청은 폐기한다' : 반영막힘(계획);
    if (막힘 !== null) return { 막힘 };
    const 반영자리 = join(입력.자료폴더, 반영사본이름);
    if (!새로쓰기(반영자리, JSON.stringify(계획, null, 2))) return { 막힘: '반영 계획 사본을 자료 폴더에 못 썼다' };
    return { ...r, 반영: { 계획, 사본: 반영자리 } };
  }
  if (입력.이어작성원본 === null || 기준값 === null) return r;
  const 남은 = '없음' in r.원장 ? [] : 남은번호(r.원장, 기준값.표글, 기준값.있는케이스, r.기준, 입력.등록역할);
  const 막힘 = 이어작성막힘(r.원장, 남은);
  if (막힘 !== null) return { 막힘 };
  const 남은자리 = join(입력.자료폴더, 이어작성사본이름);
  if (!새로쓰기(남은자리, JSON.stringify({ 원본: 입력.이어작성원본, 남은 }, null, 2))) return { 막힘: '남은 번호 사본을 자료 폴더에 못 썼다' };
  return { ...r, 이어작성: { 원본: 입력.이어작성원본, 남은, 사본: 남은자리 } };
}
