// 기대 결과 근거 검사 — 요구사항 표 결과 칸의 따옴표 문구 · 숫자 · 비교 대상이 출처 항목 문장 · 근거 인용 · 같은 줄 전제 · 조작에 있는지 본다 (작성-에이전트.md "빠른 검사 명령")
// 맞춰 보기는 표 → 코드 글자만 봐서 AI 가 지어낸 기대 결과(CAT-FN-CHAR-008 "공격력보다" · MDA-FN-COMPOSE-024 "게시물 작성 실패" 창)를 아무도 못 봤다(2026-12-09 사용자)

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { 백틱벗기기, 표읽기 } from './authoring-md-table.js';

/** 요구사항 번호 하나의 근거 글(항목 문장 · 근거 인용 · 현재 동작)과 확인 필요 여부 */
export type 근거 = { 글: string; 확인필요: boolean };

// 표준 기획서 번호와 API 애플리케이션의 API 줄 번호("API GET /v1/x 401" · authoring-api.ts API원장항목)
const 번호식 = /\b[A-Z][A-Z0-9]*-(?:REQ|NEW)-\d+\b|\bAPI (?:GET|POST|PUT|PATCH|DELETE) \S+ [1-5]\d\d\b/g;
const tcId형태 = /^[A-Z][A-Z0-9]*-[A-Z]+(?:-[A-Z0-9]+)*-\d+$/;
// 기획서가 아닌 곳이 근거인 줄 — 오류 추정 점검 목록 · 화면 검사(R10 ③ · ② · ⑤ · 앱 문구) · 가짜 응답(모킹). 확인 필요 항목을 커버하는 줄은 근거표로 가른다
const 화면근거표시 = /오류 추정 —|화면 검사 —|모킹 —/;
// 옛 표 · 기획서는 화면 글을 「」 로 적었다 — 같이 읽는다
const 따옴표식 = /["“「]([^"”」]+)["”」]/g; // words-ok
const 대괄호식 = /\[[^\]]*\]/g;
// 기준 없는 말의 기본값(5-writing.md "기준 없는 말") — 10초 안에 · 1개 이상
const 기본값식 = /(?<!\d)10\s*초|(?<![\d.])1\s*(?:개|건|명|번|자|줄|장|곳)\s*이상/g;
const 보다식 = /(\S+?)\s*보다/g;
// 정도 말만 본다 — "더" · "추가" 는 "한 번 더" · "웹훅 추가 폼" 처럼 비교가 아닌 자리에 더 많이 쓰였다(전 저장소 표 2026-12-09)
const 맨비교식 = /(?:^|\s)(많이|적게|크게|작게|높게|낮게|길게|짧게)(?=\s|$)/g;

/** 띄어쓰기 · 따옴표 · 구두점 차이는 같은 글로 본다. 기획서 원문의 따옴표를 지우려고 문자로 적는다 */
const 다듬기 = (s: string) => s.toLowerCase().replace(/[\s"'“”‘’「」『』.,·:;!?()（）#@]/g, ''); // words-ok

/** 따옴표 · 대괄호 안을 지운 글 — 화면 이름 [옵션 1] 의 숫자와 따옴표 문구의 숫자를 숫자 규칙에서 다시 보지 않는다 */
const 안쪽빼기 = (s: string) => s.replace(따옴표식, ' ').replace(대괄호식, ' ');

// 숫자 — 계정 이름(qa_user1) · 주소 · 요구사항 번호(BRM-REQ-359) 속 숫자는 값이 아니다
const 값숫자식 = /(?<![A-Za-z_@.\d/=-])\d+(?:\.\d+)?(?![A-Za-z_\d/])/g;
// 같은 실행 안의 기준 — "게시 전보다" · "처음보다" 는 그 실행에서 먼저 읽은 값과 비교한다
// "평소보다" 는 넣지 않는다 — 기준 없는 정도라 CGP 가 지어낸 비교였다
const 같은실행기준 = new Set(['전', '이전', '직전', '직후', '이후', '처음', '원래', '기존', '앞', '지금', '현재', '최대', '최초', '자기', '때']);
const 같은실행인가 = (대상: string) => 같은실행기준.has(대상) || /[가-힣]전$/.test(대상);

// 응답 코드 · 오류 코드는 API 정의서(작성 자료 api-doc.json) · 기획서 항목에 적힌 것만 기대 결과다. 회사마다 코드가 달라 관례로 정하지 않는다 (2026-12-09 사용자 "API 정의대로")
// 숫자를 응답 코드로 보는 것은 같은 줄에 응답 · 코드 말이나 메서드 경로가 있을 때다 — 게임의 "체력이 200 이다" 는 그냥 숫자다
const 코드문맥식 = /응답|코드|status|HTTP|\b(?:GET|POST|PUT|PATCH|DELETE)\s+\//i;
const 코드형태 = /^[1-5]\d\d$/;
// 응답 말 없이 쓴 코드 — "403 화면" · "409 INSUFFICIENT_GOLD" · "400 「VALIDATION_FAILED」"
const 코드뒤식 = /^\s*(?:화면|페이지|["\u201c\u300c]?[A-Z]{3,})/;
// 코드 뒤에 단위가 붙으면 수량이다 — "200원" · "403개"
const 단위식 = /^\s*(?:원|개|명|초|건|분|시간|일|자|칸|마리|번|줄|장|%|G\b|px|ms)/;
const 호출식 = /\b(GET|POST|PUT|PATCH|DELETE)\s+(\/[^\s`|,)]*)/g;
// 오류 코드 이름 — 응답 코드 바로 뒤 대문자 단어나 밑줄 든 대문자 단어("400 INVALID" · VALIDATION_FAILED)
const 오류코드식 = /(?<=\b[1-5]\d\d\s+)[A-Z][A-Z0-9_]{2,}\b|\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/g;

/** API 문서의 경로 · 메서드마다 응답 코드. 경로 변수({id})는 아무 조각이다 */
export type API응답표 = { 식: RegExp; 메서드: string; 코드들: Set<string> }[];

export function API응답표만들기(문서: unknown): API응답표 {
  const 경로들 = (문서 as { paths?: Record<string, Record<string, { responses?: Record<string, unknown> }>> } | null)?.paths;
  if (typeof 경로들 !== 'object' || 경로들 === null) return [];
  return Object.entries(경로들).flatMap(([경로, 줄]) =>
    Object.entries(줄 ?? {}).flatMap(([메서드, 작업]) => {
      const 코드들 = Object.keys(작업?.responses ?? {}).filter((c) => 코드형태.test(c));
      const 식 = new RegExp(`^${경로.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{[^}]+\}/g, '[^/]+')}/?$`);
      return 코드들.length === 0 ? [] : [{ 식, 메서드: 메서드.toUpperCase(), 코드들: new Set(코드들) }];
    }),
  );
}

/** 같은 줄 글에 적힌 메서드 · 경로로 API 문서에서 찾은 응답 코드들 */
function 문서코드들(줄글: string, 표: API응답표): Set<string> {
  const 코드들 = new Set<string>();
  for (const m of 줄글.matchAll(호출식)) {
    const 경로 = m[2]!.split('?')[0]!;
    for (const x of 표) if (x.메서드 === m[1] && (x.식.test(경로) || x.식.test(경로.replace(/^\/api/, '')))) for (const c of x.코드들) 코드들.add(c);
  }
  return 코드들;
}

/**
 * 기획서 빈칸 틀(“n 인용함” · “<#태그> 님을 …” · “A, B, 및 C” · “추가함/수정함/삭제함”)을 채운 문구를 맞추는 정규식들.
 * n · <…> · {…} · A · B · C 는 아무 글, / 로 이은 단어는 그 가운데 하나, 틀 앞뒤 빈칸(“ 님은 이미 파티에 있습니다”)은 앞뒤에 무엇이 와도 된다
 */
function 빈칸틀들(근거글: string): RegExp[] {
  const 틀글들 = [...근거글.matchAll(따옴표식)].map((m) => m[1]!).filter((t) => /<[^>]+>|\{[^}]+\}|(?<![A-Za-z])[nNA-C](?![A-Za-z])|\S\/\S|^\s|\s$/.test(t));
  return 틀글들.flatMap((틀) => {
    // / 로 이은 단어는 종류마다 틀을 하나씩 만든다 — "열람 주의 추가함/수정함/삭제함" → 셋
    let 펼친 = [틀];
    for (const 묶음 of 틀.match(/[^\s/]+(?:\/[^\s/]+)+/g) ?? []) if (!묶음.includes(':')) 펼친 = 펼친.flatMap((t) => 묶음.split('/').map((하나) => t.replace(묶음, 하나)));
    return 펼친.flatMap((t) => {
      const 표시 = 다듬기(t.replace(/<[^>]+>|\{[^}]+\}|(?<![A-Za-z])[nNA-C](?![A-Za-z])/g, '\u0001'));
      // 빈칸뿐인 틀(“A” · “n” · “ ”)은 아무 문구나 맞아 틀로 안 친다
      if (표시.replace(/\u0001/g, '') === '') return [];
      const 몸 = 표시.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\u0001/g, '.+');
      return [new RegExp(`^${/^\s/.test(t) ? '.*' : ''}${몸}${/\s$/.test(t) ? '.*' : ''}$`)];
    });
  });
}

/** 근거 숫자 · 같은 줄 입력 글자 수와 그 둘끼리 더하고 뺀 값 — "남은 글자 수 495"(500 − 입력 5자) · "477"(500 − 링크 23자) */
function 허용숫자들(근거글: string, 줄글: string): Set<string> {
  const 수들 = [...`${근거글} ${줄글}`.matchAll(값숫자식)].map((m) => Number(m[0]));
  const 입력길이 = [...줄글.matchAll(따옴표식)].map((m) => [...m[1]!].length);
  // 1 을 더해 두면 경계 바로 밖 값("레벨 5 → 6" · "50개까지 → 51개")도 계산으로 나온다
  수들.push(...입력길이, 입력길이.reduce((a, b) => a + b, 0), 1);
  const 고유 = [...new Set(수들)];
  return new Set([...고유, ...고유.flatMap((a) => 고유.flatMap((b) => [a - b, a + b]))].map(String));
}

/**
 * 결과 칸 하나에서 근거에 없는 것. `없음` 은 막고 `옆항목` 은 같은 앱 다른 항목에만 있는 문구라 경고만 한다(영웅 이름 · 필드 이름을 옆 항목에서 가져온 것이 대부분 정당했다).
 * 0 · 1 은 하나 · 없음을 세는 말이라 숫자로 안 본다("1건만" · "1 줄어" · "0으로 유지").
 * `자료글`(애플리케이션 가이드의 시드 · 계정 · 주소 — `가이드근거글`)은 따옴표 문구에만 근거로 친다. 가이드의 규칙 문장은 기대 결과가 아니라서다(R10)
 */
// 가이드 · 앱 전체 · API 문서 글은 줄마다 같은 글이라 한 번만 다듬는다 — 줄마다 다듬으면 MTI 표 한 벌에 2분을 넘겼다
const 다듬은큰글 = new Map<string, string>();
const 큰글다듬기 = (s: string): string => {
  let r = 다듬은큰글.get(s);
  if (r === undefined) {
    if (다듬은큰글.size > 16) 다듬은큰글.clear();
    다듬은큰글.set(s, (r = 다듬기(s)));
  }
  return r;
};

/** 항목 문장의 따옴표 문구 가운데 근거 인용에 없는 것 — 표준 기획서 옮기기 대조가 경고한다(authoring-prd-check.ts). MDA 옮기기 914건 중 10건만 어긋나(2026-12-09 계획 실측) 막지 않는다. 인용을 잘라 담은 옮기기(MDW)도 걸린다 */
export const 인용밖문구들 = (문장: string, 인용: string): string[] => {
  const 글 = 다듬기(인용);
  return [...문장.matchAll(따옴표식)].map((m) => m[1]!).filter((t) => 다듬기(t) !== '' && !글.includes(다듬기(t)));
};

/** 천 단위 쉼표를 뗀다 — "1,852" 를 1 과 852 로 읽지 않게 */
const 쉼표떼기 = (s: string) => s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1');

export function 근거없는것들(결과: string, 근거글: string, 줄글: string, 덧: { 자료글?: string; 앱글?: string; API표?: API응답표; API글?: string; 출처?: string } = {}): { 없음: string[]; 옆항목: string[] } {
  const { 자료글 = '', 앱글 = '', API표 = [], API글 = '', 출처 = '' } = 덧;
  [결과, 근거글, 줄글] = [쉼표떼기(결과), 쉼표떼기(근거글), 쉼표떼기(줄글)];
  const 전체 = 다듬기(`${근거글} ${줄글}`);
  const 자료 = 큰글다듬기(자료글);
  const 앱 = 큰글다듬기(앱글);
  const 틀들 = 빈칸틀들(근거글);
  const 없음: string[] = [];
  const 옆항목: string[] = [];
  const 있나 = (글: string) => 글 !== '' && (전체.includes(글) || 자료.includes(글));
  for (const m of 결과.matchAll(따옴표식)) {
    const 문구 = 다듬기(m[1]!);
    // 문장부호뿐인 문구("!" · ":")는 볼 글자가 없다
    if (문구 === '') continue;
    // 한글 없는 문구(계정 주소 · 웹 주소)는 조각마다 본다 — 아이디와 호스트가 가이드 · 근거에 따로 있다
    const 조각들 = /[가-힣]/.test(m[1]!) ? null : m[1]!.toLowerCase().split(/[^a-z0-9_가-힣-]+/).filter((t) => t !== '');
    if (있나(문구) || (조각들 !== null && 조각들.length > 0 && 조각들.every(있나)) || 틀들.some((t) => t.test(문구))) continue;
    (문구 !== '' && 앱.includes(문구) ? 옆항목 : 없음).push(`문구 "${m[1]}"`);
  }
  const 몸 = 안쪽빼기(결과).replace(기본값식, ' ');
  const 숫자들 = 허용숫자들(근거글, 줄글);
  const 본숫자 = new Set<string>();
  // 출처 칸은 API 경로를 찾는 데만 쓴다 — 보류 사유에 결과 문장이 그대로 들어 있어 근거 글로 치면 다 넘어간다
  const 코드문맥 = 코드문맥식.test(`${줄글} ${결과} ${출처}`);
  const 근거코드 = new Set([...근거글.matchAll(값숫자식)].map((m) => m[0]));
  const 문서코드 = 문서코드들(`${줄글} ${결과} ${출처}`, API표);
  for (const m of 몸.matchAll(값숫자식)) {
    const n = m[0];
    if (본숫자.has(n)) continue;
    // 응답 코드는 근거 항목 · API 줄 문장에 그 코드가 있거나 같은 줄 메서드 · 경로의 API 문서 응답에 있어야 한다. 계산 · 0 · 1 로 넘기지 않는다
    const 뒤 = 몸.slice(m.index + n.length);
    // API 문서가 있는 애플리케이션은 응답 말이 없어도 코드로 본다("200 으로 지급된다"). 근거 숫자로 계산되는 값("150 + 50 = 200")은 숫자다
    const 계산됨 = 숫자들.has(String(Number(n)));
    if (코드형태.test(n) && !단위식.test(뒤) && (코드문맥 || 코드뒤식.test(뒤) || (API표.length > 0 && !계산됨))) {
      if (!근거코드.has(n) && !문서코드.has(n)) 없음.push(`응답 코드 ${n}(API 문서 · 기획서에 없음)`);
    } else if (n !== '0' && n !== '1' && !계산됨) 없음.push(`숫자 ${n}`);
    본숫자.add(n);
  }
  const 코드근거 = 다듬기(근거글);
  const API = 큰글다듬기(API글);
  // 가이드는 근거로 치지 않는다 — 가이드에 규칙처럼 적힌 것도 기획서에 없으면 기대 결과가 아니다(tpx-cases R10)
  const 본이름 = new Set<string>();
  for (const m of 결과.matchAll(오류코드식)) {
    const 이름 = m[0];
    if (본이름.has(이름) || [코드근거, API].some((글) => 글.includes(다듬기(이름)))) continue;
    본이름.add(이름);
    // 응답 코드 바로 뒤가 아니면 게임 필드 이름(MAX_HP) 같은 식별자일 수 있어 이름만 다르게 단다. 막는 것은 같다
    const 코드뒤 = /\b[1-5]\d\d\s*["“「]?$/.test(결과.slice(0, m.index)); // words-ok
    없음.push(`${코드뒤 ? '오류 코드' : '식별자'} ${이름}(API 문서 · 기획서에 없음)`);
  }
  const 보다들 = [...몸.matchAll(보다식)].map((m) => m[1]!);
  for (const 대상 of 보다들) if (!같은실행인가(대상) && !전체.includes(다듬기(대상))) 없음.push(`비교 대상 "${대상}"`);
  // "보다" 가 있으면 비교 대상만 본다 — "기절 안 한 악마보다 많이" 는 대상이 있는 비교다
  if (보다들.length === 0) for (const m of 몸.matchAll(맨비교식)) if (!다듬기(근거글).includes(다듬기(m[1]!))) 없음.push(`비교 "${m[1]}"(기준 없음)`);
  return { 없음, 옆항목 };
}

// 가이드에서 근거로 치는 값 — "무엇으로 돌리나"(시드 · 계정 · 주소)만이다. 가이드 문장은 기획서에 없으면 기대 결과가 아니다(tpx-cases R10)
// "/" 로 시작하는 GM 명령("/gm stat")은 값을 읽는 수단이라 "어떻게 돌리나" 다(R10 이 허용한다)
const 식별자식 = /\/[a-z][\w-]*(?: [a-z][\w-]*)*|[@#][^\s,·()"'`]+|https?:\/\/[^\s)"'`]+|[A-Za-z0-9][A-Za-z0-9-]*(?:[_.][A-Za-z0-9-]+)+/g;

/** 가이드의 "## 테스트 데이터" 절 글과 그 밖 절의 식별자형 값(@아이디 · #태그 · 밑줄 든 이름 · 도메인 · 주소 · "/" GM 명령)만 이어 붙인 글 */
export function 가이드근거글(가이드: string): string {
  const 절 = /^## 테스트 데이터\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(가이드);
  const 나머지 = 절 === null ? 가이드 : 가이드.replace(절[0], ' ');
  return [절?.[1] ?? '', ...(나머지.match(식별자식) ?? [])].join(' ');
}

/**
 * 요구사항 표 줄마다 결과 칸을 근거와 대조한다. 기준 표(main)에 같은 tcId · 같은 결과 칸이 있던 줄은 앞 작성 것이라 경고로만 낸다.
 * 기획서대로 다시 쓸 케이스(다시쓸)는 예외다. 그 결과 칸이 틀려서 다시 쓰는 것이라 옛 줄로 빠져나가지 못하게 이번 작성 줄로 막는다.
 * 케이스가 없는 줄(제외 · 제거함) · 화면 근거 줄 · 확인 필요 항목을 커버하는 줄(미확정 케이스 · R10 ①~⑦)은 안 본다.
 * 출처 번호를 근거표에서 못 찾으면 빠진 요구 검사가 짚으니 여기서는 넘어간다
 */
export function 기대결과근거(표글: string, 근거표: ReadonlyMap<string, 근거>, 기준표글: string | null, 자료: { 가이드글?: string; API문서?: unknown } = {}, 다시쓸: readonly string[] = []): { 막음: string[]; 경고: string[] } {
  const API표 = API응답표만들기(자료.API문서 ?? null);
  const 가이드 = 가이드근거글(자료.가이드글 ?? '');
  const API글 = 자료.API문서 === undefined ? '' : JSON.stringify(자료.API문서);
  const 옛 = new Set(기준표글 === null ? [] : 표읽기(기준표글, '요구사항').filter((r) => !다시쓸.includes(백틱벗기기(r['tcId'] ?? ''))).map((r) => `${백틱벗기기(r['tcId'] ?? '')}\0${(r['결과'] ?? '').trim()}`));
  const 앱글 = [...근거표.values()].map((g) => g.글).join(' ');
  const 막음: string[] = [];
  const 경고: string[] = [];
  for (const 줄 of 표읽기(표글, '요구사항')) {
    const tcId = 백틱벗기기(줄['tcId'] ?? '');
    const 출처 = 줄['출처'] ?? '';
    const 결과 = (줄['결과'] ?? '').trim();
    if (!tcId형태.test(tcId) || 결과 === '' || 화면근거표시.test(출처)) continue;
    const 근거들 = [...new Set(출처.match(번호식) ?? [])].flatMap((n) => {
      const g = 근거표.get(n);
      return g === undefined ? [] : [g];
    });
    if (근거들.length === 0 || 근거들.some((g) => g.확인필요)) continue;
    const { 없음, 옆항목 } = 근거없는것들(결과, 근거들.map((g) => g.글).join(' '), `${줄['전제'] ?? ''} ${줄['조작'] ?? ''}`, { 자료글: 가이드, 앱글, API표, API글, 출처 });
    const 옛줄 = 옛.has(`${tcId}\0${결과}`);
    if (없음.length > 0) (옛줄 ? 경고 : 막음).push(`${tcId} ${없음.join(' · ')} 가 출처 항목 문장 · 근거 인용 · 같은 줄 전제 · 조작에 없다 (결과 칸: ${결과})`);
    if (옆항목.length > 0 && !옛줄) 경고.push(`${tcId} ${옆항목.join(' · ')} 는 출처가 아닌 다른 항목에만 있다 — 그 항목도 출처 칸에 적는다 (결과 칸: ${결과})`);
  }
  return { 막음, 경고 };
}

type 날항목 = { reqId?: unknown; text?: unknown; status?: unknown; basis?: unknown; observed?: unknown };

const JSON읽기 = (경로: string): unknown => (existsSync(경로) ? JSON.parse(readFileSync(경로, 'utf8')) : null);

/** 항목 하나의 근거 글 — 문장 · 근거 인용 · 현재 동작 */
function 항목글(x: 날항목): string {
  const 인용 = Array.isArray(x.basis) ? x.basis.map((b: { quote?: unknown }) => (typeof b?.quote === 'string' ? b.quote : '')) : [];
  const 본것 = typeof x.observed === 'object' && x.observed !== null ? Object.values(x.observed).filter((v) => typeof v === 'string') : [];
  return [typeof x.text === 'string' ? x.text : '', ...인용, ...본것].join(' ');
}

/**
 * 원장 사본과 같은 자료 폴더의 표준 기획서 현재 버전(prd-current.json) · 이번 옮기기 결과(out/prd.json) · 원장 항목 문장을 번호마다 모은다.
 * 원장 사본이 정한 확인 필요가 기준이다 — 옮기기 결과로 확정 · 확인 필요가 바뀐 항목도 사본을 다시 만들면 따라온다
 */
export function 근거표읽기(원장사본: string): Map<string, 근거> {
  const 폴더 = dirname(원장사본);
  const 표 = new Map<string, 근거>();
  const 더하기 = (번호: string, 글: string, 확인필요?: boolean) => {
    const 앞 = 표.get(번호);
    표.set(번호, { 글: `${앞?.글 ?? ''} ${글}`, 확인필요: 확인필요 ?? 앞?.확인필요 ?? false });
  };
  for (const 파일 of ['prd-current.json', join('out', 'prd.json')]) {
    const 몸 = JSON읽기(join(폴더, 파일)) as { items?: 날항목[] } | null;
    for (const x of Array.isArray(몸?.items) ? 몸.items : []) if (typeof x?.reqId === 'string') 더하기(x.reqId, 항목글(x), x.status === 'NEEDS_CHECK');
  }
  const 사본 = JSON읽기(원장사본) as { 원장?: { 항목?: { 번호: string; 문장?: string; 확인필요?: true }[] } } | null;
  for (const h of 사본?.원장?.항목 ?? []) 더하기(h.번호, h.문장 ?? '', h.확인필요 === true);
  return 표;
}

/** 원장 사본 옆 기준 재료(ledger-base.json)의 기준 표 글 — 없으면 null(첫 작성이라 다 이번 줄이다) */
export function 기준표글읽기(원장사본: string): string | null {
  const 재료 = JSON읽기(join(dirname(원장사본), 'ledger-base.json')) as { 기준표?: { 표글?: unknown } | null } | null;
  return typeof 재료?.기준표?.표글 === 'string' ? 재료.기준표.표글 : null;
}

/** 원장 사본 옆 기준 재료의 기획서대로 다시 쓰기 케이스 tcId — 없으면 빈 목록 */
export function 기획서다시쓰기읽기(원장사본: string): string[] {
  const 재료 = JSON읽기(join(dirname(원장사본), 'ledger-base.json')) as { 기준표?: { 기획서다시쓰기?: unknown } | null } | null;
  const 목록 = 재료?.기준표?.기획서다시쓰기;
  return Array.isArray(목록) ? 목록.filter((x): x is string => typeof x === 'string') : [];
}

const 고치는법 = '고치는 법: 결과 칸은 출처 항목 문장 그대로 쓴다. 화면 문구가 없는 규칙은 서버 값으로 확인하고, 기준이 없는 정도 · 숫자는 확인 필요 항목으로 올려 미확정 케이스로 쓴다 (tpx-cases 2-requirements.md "워딩 통일" · 5-writing.md "기준 없는 말")';

/** 빠른 검사 `마지막` 의 결과 줄 — 원장 사본이 없으면 근거가 없어 안 낸다. 이번 작성 줄은 막고 앞 작성 줄 · 옆 항목 문구는 경고 줄로 따로 낸다 */
export function 기대결과근거결과(트리: string, 원장사본: string, 접두사: string): { 이름: string; ok: boolean; 줄들: string[]; 경고?: boolean }[] {
  const 표 = join(트리, 'docs', 'cases', `${접두사}.md`);
  if (원장사본 === '없음' || !existsSync(표)) return [];
  const 가이드 = join(트리, 'docs', 'cases', `${접두사}.guide.md`);
  let r: { 막음: string[]; 경고: string[] };
  try {
    const 문서 = join(dirname(원장사본), 'api-doc.json');
    r = 기대결과근거(readFileSync(표, 'utf8'), 근거표읽기(원장사본), 기준표글읽기(원장사본), { 가이드글: existsSync(가이드) ? readFileSync(가이드, 'utf8') : '', API문서: JSON읽기(문서) ?? undefined }, 기획서다시쓰기읽기(원장사본));
  } catch (e) {
    // 자식이 쓴 out/prd.json 이 깨졌을 수 있다 — 이 줄만 실패로 찍고 다른 검사 결과는 그대로 낸다
    return [{ 이름: '기대 결과 근거', ok: false, 줄들: [`자료 폴더의 JSON 을 못 읽었다 — ${e instanceof Error ? e.message : String(e)}. out/prd.json 을 고친 뒤 다시 실행한다`] }];
  }
  return [
    { 이름: '기대 결과 근거', ok: r.막음.length === 0, 줄들: r.막음.length === 0 ? [] : [고치는법, ...r.막음] },
    ...(r.경고.length === 0 ? [] : [{ 이름: '기대 결과 근거(앞 작성 · 옆 항목)', ok: true, 경고: true, 줄들: r.경고 }]),
  ];
}
