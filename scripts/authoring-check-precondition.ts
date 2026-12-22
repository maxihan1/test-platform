// 전제 확인 짝 — 케이스 전제 칸(precondition)마다 같은 글자의 blocker 확인이 준비 구간에 있나 글자로 대조한다 (작성-프로시저 "프로시저 짜기" · 공통/2-명세선언 "시작 상태 확인")
// MDA #16272 의 3번 Fail 보류 22가지 중 7가지가 전제 상태를 못 만든 것이었다. "확인이 하나 이상 있나"만 보던 시작 상태 검사는 칸과 확인이 따로 놀아도 통과했다

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import { 프로시저글읽기 } from '../apps/admin/src/catalog/procedure.js';
import { isVerify } from '../apps/admin/src/catalog/steps.js';
import { type 케이스문장, 문장그대로 } from './authoring-check-match.js';
import { type 파일글, 차단확인 } from './authoring-check-proc.js';
import { 명세글, 속성, 읽기 } from './authoring-held-apply.js';

export interface 짝지적 {
  줄: string;
  /** 이 지적이 걸린 케이스 — 부르는 쪽이 이번에 쓴 케이스면 막고 앞 작성 케이스면 경고로 가른다 */
  tcIds: string[];
}

/** 만들 길이 없어 실행하지 않는 케이스 — 짝을 안 본다 */
export const 준비불가머리 = '보류 — 준비 불가';

const 글자 = (n: ts.Expression | undefined): string | null => (n !== undefined && ts.isStringLiteralLike(n) ? n.text : null);
const 글자들 = (n: ts.Expression | undefined): string[] => (n !== undefined && ts.isArrayLiteralExpression(n) ? n.elements.flatMap((e) => 글자(e) ?? []) : []);
/**
 * API 케이스(apiDoc)의 인증 조건 칸 — 요청에 어떤 인증을 싣는지만 정해 서버에서 읽어 확인할 값이 없다. 짝을 안 본다 (작성-프로시저 "프로시저 짜기" 17 · AHI-F2-06).
 * 이 예외 전에는 MDI 전제 861칸 중 761칸이 이 칸이라 MDI 770건 · BRA 284건이 모두 걸렸다.
 * 앞말은 설정의 계정 · 키를 그대로 싣는 역할 이름(일반 회원 · 두 번째 사용자 · 어드민 · 관리자 · 고정 운영)과 지어낸 값(잘못된)만 받는다.
 * 그 밖의 앞말은 케이스가 만드는 상태라 그대로 본다. "홈이 빈 계정" · "정지된 회원" 은 계정 상태이고, MTI 는 "쓰기 범위 시험 앱 토큰이 있다" 처럼 케이스가 만든 토큰에 확인 짝을 둔다(AHI-F2-06 리뷰)
 */
export function 인증조건칸(칸: string): boolean {
  if (칸 === '비로그인 상태') return true;
  const m = /^(?:(.*) )?(?:토큰|키)(?: (?:보유|없음|설정 상태)|[이가] (?:있다|없다))$/.exec(칸.replace(/^(?:요청에|대상 서버 줄에) /, ''));
  return m !== null && /^(?:(?:(?:일반|\S+ 번째) )?(?:회원|사용자)|어드민|관리자|(?:고정 )?운영|잘못된)?$/.test(m[1] ?? '');
}

/** 빈 칸('')은 상태가 아니다 — 옛 웹 케이스에 남아 있다 */
const 빈칸빼기 = (칸들: string[]): string[] => 칸들.filter((칸) => 칸.trim() !== '');

/**
 * 노드들 안에서 첫 판정 확인(blocker 아닌 verify) 앞의 `verify(문장, …, { blocker: true })` 문장.
 * 첫 판정 뒤의 blocker 는 시작 상태 확인이 아니라 FAIL 이다(공통/2-명세선언 판정 표) — 짝으로 치지 않는다
 */
function 막는문장들(노드들: readonly ts.Node[]): Set<string> {
  const 확인들: ts.CallExpression[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && isVerify(n)) 확인들.push(n);
    ts.forEachChild(n, 걷기);
  };
  노드들.forEach(걷기);
  확인들.sort((a, b) => a.pos - b.pos);
  const 첫판정 = 확인들.findIndex((v) => !차단확인(v));
  const 앞 = 첫판정 < 0 ? 확인들 : 확인들.slice(0, 첫판정);
  return new Set(앞.flatMap((v) => (ts.isIdentifier(v.expression) ? (글자(v.arguments[0]) ?? []) : [])));
}

interface 케이스 {
  tcId: string;
  전제: string[];
  준비불가: boolean;
  막는: Set<string>;
  /** API 케이스 — 인증 조건 칸은 짝을 안 본다 */
  api: boolean;
}

function 케이스읽기(인자: ts.ObjectLiteralExpression | undefined, 막는: Set<string>): 케이스 | null {
  const tcId = 인자 === undefined ? null : 글자(속성(인자, 'tcId')?.initializer);
  if (인자 === undefined || tcId === null) return null;
  const held = 글자(속성(인자, 'held')?.initializer);
  return { tcId, 전제: 빈칸빼기(글자들(속성(인자, 'precondition')?.initializer)), 준비불가: held?.startsWith(준비불가머리) ?? false, 막는, api: 속성(인자, 'apiDoc') !== undefined };
}

function 케이스지적(경로: string, c: 케이스): 짝지적[] {
  if (c.준비불가) return [];
  return c.전제.flatMap((칸) => [
    ...(칸.includes(';') ? [`${경로} ${c.tcId} 전제 "${칸}" — 한 칸에 상태가 여럿이다. 칸을 상태 하나씩 나누고 칸마다 확인을 둔다`] : []),
    ...(c.막는.has(칸) || (c.api && 인증조건칸(칸)) ? [] : [`${경로} ${c.tcId} 전제 "${칸}" — 같은 글자의 blocker 확인이 그 케이스 구간(test.case) 안에 없다. 그 상태를 만든 뒤 첫 판정 앞에 verify('${칸}', <서버에서 읽은 값>, <기대>, { blocker: true }) 를 둔다. 가이드 · 맵 · API 정의서 · 기획서 확정 항목에 만들 경로가 없으면 케이스를 쓰지 않고 "제외" \`준비 경로 없음\`, 앱 · 환경이 못 만들면 held: '${준비불가머리}(앱에 없음|환경 한계): ${칸}'`]),
  ].map((줄) => ({ 줄, tcIds: [c.tcId] })));
}

/** 이번 작성이 문장을 쓰거나 수정한 케이스인가 — 기준 글과 문장이 같은 케이스는 앞 작성 것이다. 기준 글을 못 읽으면 다 이번 것으로 본다 */
export function 이번케이스(문장들: readonly 케이스문장[], 기준글: ReadonlyMap<string, string> | { 이유: string } | null): (tcId: string) => boolean {
  const 그대로 = 기준글 instanceof Map ? 문장그대로(문장들, 기준글) : new Set<string>();
  return (t) => !그대로.has(t);
}

/**
 * `마지막` 모드 — 케이스 모양과 같은 범위다. 바뀐 파일 목록이 없으면(null · 첫 작성) 폴더 전체를 막고, 목록을 못 읽으면 폴더 전체를 경고로만 본다.
 * 목록을 읽었으면 바뀐 케이스 파일만 보고, 그 안에서 이번에 문장을 쓴 케이스(`볼` · `이번`)만 막는다
 */
export function 전제짝마지막(트리: string, 바뀐파일: readonly string[] | '못읽음' | null, 폴더파일: readonly string[], 볼: ReadonlySet<string> | undefined, 이번: (tcId: string) => boolean): ReturnType<typeof 전제짝결과> {
  const 전체 = 폴더파일.filter((f) => f.endsWith('.spec.ts'));
  if (바뀐파일 === null) return 전제짝결과(트리, 전체, () => true);
  if (바뀐파일 === '못읽음') return 전제짝결과(트리, 전체, () => false);
  return 전제짝결과(트리, 바뀐파일, (t) => 볼?.has(t) === true && 이번(t));
}

const 종류있는준비불가 = /^보류 — 준비 불가\((?:앱에 없음|환경 한계)\): \S/;
// 가이드 · 앱 조작 맵에 경로가 없다는 보류는 사람이 가이드에 적으면 풀린다 — 케이스가 아니라 제외로 올린다
const 가이드탓 = (h: string) => /(?:가이드|맵)[^.()]*없/.test(h) && /경로|API|명령|방법/.test(h);
const 남은Fail = /^보류 — (?:남은|\d+번|최종 확인 \d+번째) Fail\(/;
const 해본기록 = /\(해 본 것: [^)]*\.json/;
export const 제외안내 = '케이스를 쓰지 않고 요구사항 표 "제외" 에 `준비 경로 없음`(사유 칸 = 만들 상태 한 줄)으로 적는다';

/**
 * 보류 사유가 "준비 경로 요청" 규칙에 맞나 (작성-케이스 "★ 준비 경로 요청" · MDA #16272 환경 보류 44건 중 30건이 가이드 · 맵 탓이었다).
 * (1) 가이드 · 맵 탓 보류 (2) 종류 없는 준비 불가 (3) 앱에서 해 본 기록 없는 준비 불가
 */
export function 준비사유지적(문장들: readonly { tcId: string; held?: string }[], 앱: boolean): 짝지적[] {
  return 문장들.flatMap((c) => {
    const h = (c.held ?? '').trim();
    const 지적 = (줄: string) => [{ 줄: `${c.tcId} ${줄}`, tcIds: [c.tcId] }];
    if (h === '' || 남은Fail.test(h)) return [];
    if (가이드탓(h)) return 지적(`보류 사유가 가이드 · 맵에 경로가 없다는 것이다 — ${제외안내}`);
    if (!h.startsWith(준비불가머리)) return [];
    if (!종류있는준비불가.test(h)) return 지적(`"${준비불가머리}" 에 종류가 없다 — "${준비불가머리}(앱에 없음): <전제 칸>" · "${준비불가머리}(환경 한계): <전제 칸>" 중 하나로 적는다. 가이드 · 맵에 경로가 없는 것이면 ${제외안내}`);
    if (앱 && !해본기록.test(h)) return 지적('앱의 준비 불가에 해 본 기록이 없다 — 앱에서 먼저 해 보고 사유 끝에 (해 본 것: <기록>.json) 을 붙여 보류 등록 명령으로 다시 단다');
    return [];
  });
}

/** 빠른 검사 줄 — 이번 케이스는 막고 앞 작성 케이스는 경고만(전제짝결과와 같은 범위) */
export function 준비사유결과(문장들: readonly { tcId: string; held?: string }[], 이번: (tcId: string) => boolean, 앱: boolean): { 이름: string; ok: boolean; 줄들: string[]; 경고?: boolean }[] {
  const 지적 = 준비사유지적(문장들, 앱);
  const 막음 = 지적.filter((x) => x.tcIds.some(이번)).map((x) => x.줄);
  const 앞 = 지적.filter((x) => !x.tcIds.some(이번)).map((x) => x.줄);
  return [{ 이름: '준비 불가 사유', ok: 막음.length === 0, 줄들: 막음 }, ...(앞.length === 0 ? [] : [{ 이름: '준비 불가 사유(앞 작성 케이스)', ok: true, 경고: true, 줄들: 앞 }])];
}

/**
 * 빠른 검사 줄 — `이번` 케이스(이번 작성이 문장을 쓰거나 고친 것)에 걸린 지적은 막고, 나머지(앞 작성 케이스)는 경고만 한다.
 * 이 검사가 생기기 전 케이스는 거의 다 짝이 없다(MDA 409칸 중 0칸 · 2026-12-09) — 이번 요청 밖 케이스까지 고치게 하지 않는다
 */
export function 전제짝결과(트리: string, 경로들: readonly string[], 이번: (tcId: string) => boolean): { 이름: string; ok: boolean; 줄들: string[]; 경고?: boolean }[] {
  const 지적 = 전제짝검사(경로들.filter((p) => existsSync(join(트리, p))).map((p) => ({ 경로: p, 글: readFileSync(join(트리, p), 'utf8') })));
  const 막음 = 지적.filter((x) => x.tcIds.some(이번)).map((x) => x.줄);
  const 앞 = 지적.filter((x) => !x.tcIds.some(이번)).map((x) => x.줄);
  return [{ 이름: '전제 확인 짝', ok: 막음.length === 0, 줄들: 막음 }, ...(앞.length === 0 ? [] : [{ 이름: '전제 확인 짝(앞 작성 케이스)', ok: true, 경고: true, 줄들: 앞 }])];
}

/**
 * 파일마다 전제 칸의 짝. 옛 형태 파일은 파일 어디든, 프로시저는 케이스 칸이면 그 케이스의 준비 구간 · 케이스 구간, 프로시저 칸이면 공통 준비 구간(첫 케이스 앞)에서 찾는다.
 * 구간을 못 가른 프로시저는 건너뛴다 — 케이스 형식 검사(K19 · K20)가 먼저 짚는다
 */
export function 전제짝검사(파일들: readonly 파일글[]): 짝지적[] {
  return 파일들.flatMap((f) => {
    if (!f.경로.endsWith('.spec.ts')) return [];
    if (!f.글.includes('defineProcedure')) {
      const sf = 읽기(f.글);
      const c = 케이스읽기(명세글(sf), 막는문장들([sf]));
      return c === null ? [] : 케이스지적(f.경로, c);
    }
    const 읽은 = 프로시저글읽기(f.글);
    if (읽은 === null || 읽은.구간 === null) return [];
    const 선언인자 = (문: ts.VariableStatement) => {
      const 값 = 문.declarationList.declarations[0]?.initializer;
      const 첫 = 값 !== undefined && ts.isCallExpression(값) ? 값.arguments[0] : undefined;
      return 첫 !== undefined && ts.isObjectLiteralExpression(첫) ? 첫 : undefined;
    };
    // 케이스 칸은 그 케이스 구간 안만 본다. 케이스 사이 절차에서 blocker 가 틀리면 흐름이 중단돼 시작 상태 확인이 아니다(공통/2-명세선언 판정 표)
    const 케이스들 = 읽은.구간.flatMap((구) => 케이스읽기(선언인자(구.선언), 막는문장들([구.부름])) ?? []);
    const 공통 = 막는문장들(읽은.구간[0]?.준비 ?? []);
    const 도는 = 케이스들.filter((c) => !c.준비불가);
    // 프로시저 칸은 공통 준비 구간에서 한 번 보거나, 케이스마다 자기 구간에서 본다
    return [
      ...빈칸빼기(글자들(읽은.인자 === undefined ? undefined : 속성(읽은.인자, 'precondition')?.initializer)).flatMap((칸) => {
        const 빠진 = 공통.has(칸) ? [] : 도는.filter((c) => !c.막는.has(칸)).map((c) => c.tcId);
        return [
          ...(칸.includes(';') && 도는.length > 0 ? [{ 줄: `${f.경로} 프로시저 전제 "${칸}" — 한 칸에 상태가 여럿이다. 칸을 상태 하나씩 나누고 칸마다 확인을 둔다`, tcIds: 도는.map((c) => c.tcId) }] : []),
          ...(빠진.length === 0 ? [] : [{ 줄: `${f.경로} 프로시저 전제 "${칸}" — 공통 준비 구간에 같은 글자의 blocker 확인이 없다(${빠진.join(' · ')}). 첫 test.case 앞 절차에서 verify('${칸}', <서버에서 읽은 값>, <기대>, { blocker: true }) 를 둔다`, tcIds: 빠진 }]),
        ];
      }),
      ...케이스들.flatMap((c) => 케이스지적(f.경로, c)),
    ];
  });
}
