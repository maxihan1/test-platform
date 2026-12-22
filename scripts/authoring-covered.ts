// 기준(main) SHA 의 파일로 화면 ↔ 케이스 지도를 세어 자료 폴더에 적는다 — 화면만 요청이 테스트가 이미 확인한 화면을 또 쓰지 않게(PRD-F6-03),
// 저장본과 달라진 화면을 쓰는 케이스만 돌려 보게(PRD-F6-04) (도메인/작성 §3.6 「기획서에 없는 화면 — 두 번째 작성」 · 「바뀐 화면 — 닿는 케이스만 다시 본다」)
// 지도 ② 와 같은 함수로 잇는다. 서비스 폴더의 케이스 → 가져오는 화면 파일 → 화면 주소 · 여는 주소 → 크롤러 같은 틀.
// 요구 번호는 안 본다 — 미검증 화면 셈(apps/admin/src/prd/found.ts)과 같은 규칙이다(작성 §3.6 「★ 결정 목록」 「세는 방식」 · WEB-F6-03).
// DB 지도를 안 쓰는 이유 — 지도는 병합 뒤 스캔이 채우므로 그 스캔이 끝나기 전이거나 main 을 못 받아 왔으면 방금 병합한 첫 PR 의 케이스가 없다

import { rmSync } from 'node:fs';
import { join, posix } from 'node:path';

import { 가져온화면파일, 여는주소들, 화면주소 } from '../apps/admin/src/catalog/screenMap.js';
import { 덮음인가, 주소틀, 틀닿나 } from './authoring-crawl-rules.js';
import { type 깃손, 새로쓰기 } from './authoring-ledger-io.js';
import { 덮은파일이름, 화면케이스파일이름 } from './authoring-reverse.js';
import { 케이스조각들 } from './authoring-proc-pieces.js';

export interface 덮은입력 {
  깃: 깃손;
  기준: string;
  서비스: string;
  폴더: string;
}

/** 기준 SHA 의 케이스 하나가 닿는 화면 */
export interface 케이스화면 {
  tcId: string;
  /** 케이스 파일 경로 */
  파일: string;
  /** 가져오는 화면 파일(pages · components) 경로 — 이번에 고쳤는지 볼 때 쓴다 */
  화면파일들: string[];
  /** pages 화면 주소 · 여는 주소의 같은 틀(정렬) — 화면 조각은 여러 화면에 나와 주소가 없다(지도 ② 와 같다) */
  틀들: string[];
}

/**
 * 기준 SHA 에서 서비스 폴더 케이스마다 닿는 화면과, 그 케이스들이 닿는 같은 틀 목록(정렬 · 중복 없음 — 테스트가 이미 확인한 화면).
 * 파일 목록이나 케이스 파일을 못 읽으면 이유. 화면 파일은 못 읽어도 `건너뜀` 에 싣고 간다 — 화면만이면 화면지도준비가 막는다
 */
export function 기준화면지도(입력: 덮은입력): { 케이스: 케이스화면[]; 덮은틀: string[]; 건너뜀: string[] } | { 이유: string } {
  const { 깃, 기준, 서비스, 폴더 } = 입력;
  const 목록 = 깃(['ls-tree', '-r', '-z', '--name-only', 기준, '--', `tests/${폴더}`]);
  if (!목록.ok) return { 이유: `기준 버전의 파일 목록을 못 읽었다: ${목록.이유 ?? ''}` };
  const 파일들 = new Set(목록.낸것.split('\0').filter((f) => f !== ''));
  const 읽기 = (f: string): string | { 이유: string } => {
    const r = 깃(['show', `${기준}:${f}`]);
    return r.ok ? r.낸것 : { 이유: `기준 버전의 ${f} 를 못 읽었다: ${r.이유 ?? ''}` };
  };
  // 화면 파일 하나를 여러 케이스가 가져온다 — 한 번만 읽는다
  const 화면들 = new Map<string, string | { 이유: string }>();
  const 화면읽기 = (f: string) => 화면들.get(f) ?? 화면들.set(f, 읽기(f)).get(f)!;
  const 케이스: 케이스화면[] = [];
  const 건너뜀 = new Set<string>();
  for (const f of 파일들) {
    if (!f.startsWith(`tests/${폴더}/`) || !f.endsWith('.spec.ts')) continue;
    const 글 = 읽기(f);
    if (typeof 글 !== 'string') return 글;
    // 프로시저 파일은 든 케이스마다 같은 화면을 쓴다 — 가져온 화면 파일은 파일 하나에 묶인다
    const tcIds = 케이스조각들(글).map((c) => c.tcId);
    if (tcIds.length === 0) continue;
    const 화면파일들: string[] = [];
    const 틀들 = new Set<string>();
    for (const 상대 of 가져온화면파일(글)) {
      const 경로 = posix.join(posix.dirname(f), 상대);
      if (!파일들.has(경로)) continue;
      화면파일들.push(경로);
      if (!상대.startsWith('pages/')) continue;
      const 화면글 = 화면읽기(경로);
      if (typeof 화면글 !== 'string') {
        건너뜀.add(경로);
        continue;
      }
      const 주소 = 화면주소(화면글);
      for (const u of [...(주소 === null ? [] : [주소]), ...여는주소들(화면글)]) {
        const 틀 = 주소틀(u);
        if (틀 !== null) 틀들.add(틀);
      }
    }
    for (const tcId of tcIds) 케이스.push({ tcId, 파일: f, 화면파일들, 틀들: [...틀들].sort() });
  }
  // 폴더는 애플리케이션끼리 같이 쓸 수 있다(tests_dir 에 겹침 막기가 없다) — 덮은 틀은 이 애플리케이션 접두사 케이스만. 미검증 화면 셈(found.ts)도 접두사로 가른다
  const 덮은틀 = [...new Set(케이스.filter((x) => x.tcId.startsWith(`${서비스}-`)).flatMap((x) => x.틀들))].sort();
  return { 케이스, 덮은틀, 건너뜀: [...건너뜀].sort() };
}

/** 같은 틀 → 그 화면을 쓰는 tcId 목록. 크롤러 `--cases` 가 저장본이 바뀐 줄에 단다 */
export function 화면케이스지도(케이스: readonly 케이스화면[]): Record<string, string[]> {
  const 지도: Record<string, string[]> = {};
  for (const x of 케이스) for (const 틀 of x.틀들) (지도[틀] ??= []).push(x.tcId);
  for (const 틀 of Object.keys(지도)) 지도[틀]!.sort();
  return 지도;
}

/**
 * 테스트가 확인한 틀에 건너뛸 틀(집기 `target.skipScreens` — 결정 목록에서 제외 · 안 고른 화면)을 더한다. 크롤러가 둘 다 「덮음」으로 달아 자식이 안 쓴다.
 * 글자가 아닌 것은 버린다 — 서버가 거른 값이지만 명령줄 가까이 가는 파일이라 한 번 더 본다 (§3.6 「★ 결정 목록」 「제외한 화면」)
 */
export function 덮은틀더하기(덮은틀: readonly string[], 건너뛸: unknown): string[] {
  const 더할 = Array.isArray(건너뛸) ? 건너뛸.filter((x): x is string => typeof x === 'string' && x !== '') : [];
  return [...new Set([...덮은틀, ...더할])].sort();
}

/**
 * 자료 폴더에 화면 ↔ 케이스 지도(`screen-cases.json`)를 쓰고, 화면만이면 테스트가 이미 확인한 화면(`covered.json`)도 쓴다(root 가 자식 폴더에 쓰는 안전한 형태).
 * 화면만이 확인한 화면을 다 못 세면 막힘(그 화면을 또 쓴다) — 화면 파일 하나를 못 읽어도 막는다. 지도만 못 세거나 못 쓰면 경고 — 바뀐 화면 케이스를 안 볼 뿐이다
 */
export function 화면지도준비(입력: 덮은입력 & { 자료폴더: string; 화면만: boolean; 건너뛸?: unknown }): { 막힘: string } | { 경고: string | null } {
  const 지도파일 = join(입력.자료폴더, 화면케이스파일이름);
  // 못 세면 옛 지도를 지운다 — 이어하기는 자료 폴더를 다시 써서 앞 실행의 지도가 남아 있다
  const 지도없이 = (이유: string) => (rmSync(지도파일, { force: true }), 입력.화면만 ? { 막힘: 이유 } : { 경고: 이유 });
  const 지도 = 기준화면지도(입력);
  if ('이유' in 지도) return 지도없이(지도.이유);
  const 앞 = 지도.건너뜀.slice(0, 3).join(' · ') + (지도.건너뜀.length > 3 ? ' …' : '');
  const 건너뜀줄 = `화면 파일 ${String(지도.건너뜀.length)}개를 못 읽어 그 화면은 지도에서 뺐다 — ${앞}`;
  if (입력.화면만 && 지도.건너뜀.length > 0) return 지도없이(건너뜀줄);
  if (입력.화면만 && !새로쓰기(join(입력.자료폴더, 덮은파일이름), JSON.stringify(덮은틀더하기(지도.덮은틀, 입력.건너뛸)))) return 지도없이(`${덮은파일이름} 를 자료 폴더에 못 썼다`);
  if (!새로쓰기(지도파일, JSON.stringify(화면케이스지도(지도.케이스)))) return { 경고: `${화면케이스파일이름} 를 자료 폴더에 못 썼다` };
  return { 경고: 지도.건너뜀.length === 0 ? null : 건너뜀줄 };
}

/** 크롤 목록(list.json 글)에서 저장본이 바뀐 줄의 같은 틀(상태는 안 가른다). 못 읽으면 null */
export function 바뀐틀들(목록글: string): Set<string> | null {
  let 목록: unknown;
  try {
    목록 = JSON.parse(목록글);
  } catch {
    return null;
  }
  if (!Array.isArray(목록)) return null;
  return new Set(목록.flatMap((x: { 저장본?: unknown; 틀?: unknown } | null) => (x?.저장본 === '바뀜' && typeof x.틀 === 'string' ? [x.틀] : [])));
}

/**
 * PR 머리 줄 — 저장본이 바뀐 화면 가운데 기준 케이스가 쓰는 것, 그 케이스, 그 케이스 · 화면 파일 가운데 이번에 고친 파일.
 * 케이스가 아니라 파일로 센다 — 여러 케이스가 같이 쓰는 화면 파일 하나를 고치면 케이스 수로는 부푼다. 닿는 케이스가 없으면 null
 */
export function 바뀐화면줄(바뀐틀: ReadonlySet<string>, 케이스: readonly 케이스화면[], 바뀐파일: ReadonlySet<string>): string | null {
  // 크롤 틀(인자 붙은 것)을 화면 파일 틀에 맞춘다 — 크롤러 `덮음인가` 와 같은 규칙 (PRD-F9-04)
  const 닿는틀 = (x: 케이스화면): string[] => [...바뀐틀].filter((틀) => 틀닿나(틀, new Set(x.틀들)));
  const 닿는 = 케이스.filter((x) => 닿는틀(x).length > 0);
  if (닿는.length === 0) return null;
  const 화면수 = new Set(닿는.flatMap(닿는틀)).size;
  const 고친 = [...new Set(닿는.flatMap((x) => [x.파일, ...x.화면파일들]))].filter((f) => 바뀐파일.has(f)).sort();
  const 앞 = 고친.slice(0, 5).join(' · ') + (고친.length > 5 ? ' …' : '');
  return `바뀐 화면: ${화면수}장 · 그 화면을 쓰는 케이스 ${닿는.length}건 · 그 케이스 · 화면 파일 가운데 이번에 고친 파일 ${고친.length}개${고친.length > 0 ? ` — ${앞}` : ''}`;
}

/**
 * 크롤 목록(list.json 글)이 하나 이상이고 전부 테스트가 이미 확인한 화면이면 그 장수, 아니면 null.
 * 덮음 칸이 없는 줄은 덮은 틀(covered.json)로 크롤러와 같은 규칙(덮음인가)을 다시 본다 — Android 앱 크롤(appium-cli)은 그 칸을 안 단다 (APP-F2-05)
 */
export function 모두덮음(목록글: string, 덮은틀: ReadonlySet<string> | null = null): number | null {
  try {
    const 목록: unknown = JSON.parse(목록글);
    const 덮였나 = (x: { 덮음?: unknown; 틀?: unknown } | null): boolean => x?.덮음 === true || (typeof x?.틀 === 'string' && 덮음인가(x.틀, 덮은틀));
    return Array.isArray(목록) && 목록.length > 0 && 목록.every(덮였나) ? 목록.length : null;
  } catch {
    return null;
  }
}

/** 올릴 것이 없고 크롤 화면을 모두 테스트가 이미 확인할 때 요청을 실패로 끝내는 이유 */
export function 다덮음사유(장수: number): string {
  return `기획서에 없는 화면이 없다 — 크롤러가 찾은 화면 ${String(장수)}장을 모두 테스트가 이미 확인한다. 이 요청은 폐기해도 된다`;
}
