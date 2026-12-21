// 케이스 파일 구조 검사 — 시작 상태 확인 · 정리 구간 · 케이스 사이 변수 · 양쪽 다 읽은 verify (도메인/작성 §3.6 「프로시저 짜기」 11 · AIM-F4-01)
// 파일 글 목록을 받아 줄 목록만 돌려주는 순수 함수다. 앞 셋은 프로시저 파일만 보고(옛 단일 케이스 파일은 케이스 구간이 없다), 넷째는 모든 케이스 파일을 본다

import ts from 'typescript';

import { type 읽은프로시저, 프로시저글읽기 } from '../apps/admin/src/catalog/procedure.js';
import { isTestCleanup, isVerify } from '../apps/admin/src/catalog/steps.js';

export interface 파일글 {
  경로: string;
  글: string;
}

export interface 구조결과 {
  시작상태: string[];
  정리없음: string[];
  케이스사이: string[];
  양쪽읽음: string[];
}

const 줄 = (n: ts.Node): number => n.getSourceFile().getLineAndCharacterOfPosition(n.getStart()).line + 1;

/** 모아 온 호출을 글 안 차례로 — 첫 판정 앞의 확인을 가르려고 */
function 호출들(노드: ts.Node, 거름: (c: ts.CallExpression) => boolean): ts.CallExpression[] {
  const 모음: ts.CallExpression[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && 거름(n)) 모음.push(n);
    ts.forEachChild(n, 걷기);
  };
  걷기(노드);
  return 모음.sort((a, b) => a.pos - b.pos);
}

/**
 * `{ blocker: true }` 옵션 — 옵션 자리(verify · verify.log 넷째, 나머지 다섯째)가 객체 리터럴일 때만.
 * catalog/steps.ts 의 isBlocker 와 같은 규칙이다(그쪽은 안 내보낸다). 변수로 넘기면 모르는 것이라 blocker 가 아니다
 */
export function 차단확인(call: ts.CallExpression): boolean {
  const e = call.expression;
  const 옵션 = call.arguments[ts.isIdentifier(e) || (ts.isPropertyAccessExpression(e) && e.name.text === 'log') ? 3 : 4];
  return (
    옵션 !== undefined &&
    ts.isObjectLiteralExpression(옵션) &&
    옵션.properties.some((p) => ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === 'blocker' && p.initializer.kind === ts.SyntaxKind.TrueKeyword)
  );
}

/** 맨 위 `const 이름 = defineCase({ tcId })` 의 tcId — 못 읽으면 선언 이름 */
function 선언tcId(문: ts.VariableStatement, 대신: string): string {
  for (const d of 문.declarationList.declarations) {
    const 값 = d.initializer;
    const 첫 = 값 !== undefined && ts.isCallExpression(값) ? 값.arguments[0] : undefined;
    const 칸 = 첫 !== undefined && ts.isObjectLiteralExpression(첫) ? 첫.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === 'tcId') : undefined;
    if (칸 !== undefined && ts.isStringLiteralLike(칸.initializer)) return 칸.initializer.text;
  }
  return 대신;
}

function 시작상태(경로: string, 읽은: 읽은프로시저): string[] {
  return (읽은.구간 ?? []).flatMap((c) => {
    const 확인들 = 호출들(c.부름, isVerify);
    // 확인이 하나도 없는 구간은 K6 이 짚는다 — 여기서 겹쳐 짚지 않는다
    if (확인들.length === 0) return [];
    const 첫판정 = 확인들.findIndex((v) => !차단확인(v));
    if ((첫판정 < 0 ? 확인들 : 확인들.slice(0, 첫판정)).some(차단확인)) return [];
    return [`${경로}:${줄(c.부름)} ${선언tcId(c.선언, c.이름)} 케이스 구간에 시작 상태 blocker 확인이 없다 — 첫 verify 앞에 그 케이스가 설 상태를 { blocker: true } 로 본다`];
  });
}

function 정리없음(경로: string, 읽은: 읽은프로시저): string[] {
  if (읽은.구간 === null || 읽은.구간.length === 0) return [];
  // 정리 선언은 본문 맨 바깥에 두는 것이 규칙이지만 어디든 있으면 있는 것으로 본다 — 자리 어긋남은 K 표가 짚는다
  if (호출들(읽은.sf, isTestCleanup).length > 0) return [];
  return [`${경로}:${읽은.인자 === undefined ? 1 : 줄(읽은.인자)} 정리 구간(test.cleanup)이 없다 — 본문 맨 앞에 이 프로시저가 만든 것을 치우는 test.cleanup 을 건다(치울 것이 없으면 그렇게 적는다)`];
}

// ── 변수 읽고 쓰기 ──────────────────────────────────────────────

const 이름들 = (b: ts.BindingName): string[] => (ts.isIdentifier(b) ? [b.text] : b.elements.flatMap((e) => (ts.isOmittedExpression(e) ? [] : 이름들(e.name))));

function 뿌리(e: ts.Expression): string | null {
  let n = e;
  while (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n) || ts.isNonNullExpression(n) || ts.isParenthesizedExpression(n)) n = n.expression;
  return ts.isIdentifier(n) ? n.text : null;
}

/** 값을 넣는 식이면 그 변수 이름 — 대입 · 증감 · 배열 채우기. 메서드 호출은 배열 이름(push …)만 믿는다: set · add 는 화면 객체도 쓰는 이름이라 오탐이 된다 */
function 쓴이름(n: ts.Node): string | null {
  if (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment) return 뿌리(n.left);
  if ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken)) return 뿌리(n.operand);
  if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && ['push', 'unshift', 'splice'].includes(n.expression.name.text)) return 뿌리(n.expression.expression);
  return null;
}

/** 이름 자리(`a.이름` · `{ 이름: … }` · 선언 · 순수 대입 왼쪽)가 아니라 값을 읽는 식별자인가 */
function 읽는자리(n: ts.Identifier): boolean {
  const p = n.parent;
  if (ts.isPropertyAccessExpression(p) && p.name === n) return false;
  if ((ts.isPropertyAssignment(p) || ts.isPropertyDeclaration(p) || ts.isMethodDeclaration(p) || ts.isVariableDeclaration(p) || ts.isParameter(p)) && p.name === n) return false;
  if (ts.isBindingElement(p) && (p.name === n || p.propertyName === n)) return false;
  return !(ts.isBinaryExpression(p) && p.left === n && p.operatorToken.kind === ts.SyntaxKind.EqualsToken);
}

interface 쓰임 {
  쓴: Set<string>;
  읽은: Map<string, ts.Node>;
  /** 구간 안에서 새로 선언한 이름 — 같은 이름이 밖에 있어도 다른 변수다 */
  지역: Set<string>;
}

/** 다른 `test.case` 구간이 값을 넣은 변수를 읽는 케이스 — 케이스 구간끼리만 본다. 공통 준비 구간(첫 케이스 앞)과 정리가 채운 변수는 뺀다 */
function 케이스사이(경로: string, 읽은: 읽은프로시저): string[] {
  const 구간들 = 읽은.구간;
  if (구간들 === null || 구간들.length < 2) return [];
  const 선언된 = new Set<string>();
  for (const c of 구간들) for (const s of c.준비) if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) 이름들(d.name).forEach((x) => 선언된.add(x));
  if (선언된.size === 0) return [];

  const 쓰임들 = 구간들.map((c, i): 쓰임 => {
    const 이번: 쓰임 = { 쓴: new Set(), 읽은: new Map(), 지역: new Set() };
    // 케이스 사이 준비는 다음 케이스 것이다. 첫 케이스 앞(공통 준비)은 빼서 안 센다
    const 준비문 = new Set<ts.Node>(i === 0 ? [] : c.준비);
    const 걷기 = (n: ts.Node): void => {
      if (ts.isVariableDeclaration(n)) {
        const 맨위 = 준비문.has(n.parent.parent);
        for (const x of 이름들(n.name)) {
          if (!맨위) 이번.지역.add(x);
          else if (n.initializer !== undefined) 이번.쓴.add(x);
        }
      } else if (ts.isParameter(n)) 이름들(n.name).forEach((x) => 이번.지역.add(x));
      const 쓴 = 쓴이름(n);
      if (쓴 !== null) 이번.쓴.add(쓴);
      if (ts.isIdentifier(n) && 읽는자리(n) && !이번.읽은.has(n.text)) 이번.읽은.set(n.text, n);
      ts.forEachChild(n, 걷기);
    };
    for (const s of i === 0 ? [c.부름] : [...c.준비, c.부름]) 걷기(s);
    for (const x of 이번.지역) 이번.쓴.delete(x);
    return 이번;
  });

  const 틀림: string[] = [];
  구간들.forEach((c, j) => {
    const 이번 = 쓰임들[j]!;
    for (const [이름, 자리] of 이번.읽은) {
      if (!선언된.has(이름) || 이번.지역.has(이름) || 이번.쓴.has(이름)) continue;
      const i = 쓰임들.findIndex((t, k) => k !== j && t.쓴.has(이름));
      if (i < 0) continue;
      틀림.push(`${경로}:${줄(자리)} ${선언tcId(c.선언, c.이름)} 케이스가 ${선언tcId(구간들[i]!.선언, 구간들[i]!.이름)} 케이스 구간에서 채운 변수 「${이름}」 를 읽는다 — 이 케이스 안에서 다시 읽거나 params 로 받는다`);
    }
  });
  return 틀림;
}

// ── verify 양쪽이 다 실행 중 읽은 값 ─────────────────────────────

const 벗기기 = (e: ts.Expression): ts.Expression => {
  let n = e;
  while (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n) || ts.isSatisfiesExpression(n) || ts.isTypeAssertionExpression(n)) n = n.expression;
  return n;
};

/** 리터럴이거나 params · expected · 파일 위쪽 상수처럼 실행 전에 정해진 값만으로 된 식. 실행 중 읽은 변수(표에서 true)가 낀 식은 아니다 */
function 정적(식: ts.Expression, 표: ReadonlyMap<string, boolean>): boolean {
  const e = 벗기기(식);
  if (ts.isStringLiteralLike(e) || ts.isNumericLiteral(e) || ts.isBigIntLiteral(e) || ts.isRegularExpressionLiteral(e)) return true;
  if (e.kind === ts.SyntaxKind.TrueKeyword || e.kind === ts.SyntaxKind.FalseKeyword || e.kind === ts.SyntaxKind.NullKeyword) return true;
  if (ts.isIdentifier(e)) return 표.get(e.text) !== true;
  if (ts.isTemplateExpression(e)) return e.templateSpans.every((s) => 정적(s.expression, 표));
  if (ts.isPropertyAccessExpression(e)) return 정적(e.expression, 표);
  if (ts.isElementAccessExpression(e)) return 정적(e.expression, 표) && 정적(e.argumentExpression, 표);
  if (ts.isPrefixUnaryExpression(e)) return 정적(e.operand, 표);
  if (ts.isBinaryExpression(e)) return 정적(e.left, 표) && 정적(e.right, 표);
  if (ts.isConditionalExpression(e)) return [e.condition, e.whenTrue, e.whenFalse].every((x) => 정적(x, 표));
  if (ts.isArrayLiteralExpression(e)) return e.elements.every((x) => 정적(x, 표));
  if (ts.isObjectLiteralExpression(e)) return e.properties.every((p) => (ts.isPropertyAssignment(p) ? 정적(p.initializer, 표) : ts.isShorthandPropertyAssignment(p) ? 표.get(p.name.text) !== true : false));
  if (ts.isCallExpression(e)) return 정적(e.expression, 표) && e.arguments.every((x) => 정적(x, 표));
  return false;
}

/** 함수 안에서 선언한 변수 가운데 실행 중 읽은 것 — 값이 실행해 봐야 정해지거나 나중에 값을 넣는 것. 인자(params · expected · 픽스처)와 파일 위쪽 상수는 안 든다 */
function 읽은변수표(sf: ts.SourceFile): Map<string, boolean> {
  const 선언들: ts.VariableDeclaration[] = [];
  const 쓰인 = new Set<string>();
  const 걷기 = (n: ts.Node): void => {
    if (ts.isVariableDeclaration(n) && ts.findAncestor(n, ts.isFunctionLike) !== undefined) 선언들.push(n);
    const 쓴 = 쓴이름(n);
    if (쓴 !== null) 쓰인.add(쓴);
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  const 표 = new Map<string, boolean>();
  for (const d of 선언들.sort((a, b) => a.pos - b.pos)) {
    const 읽음 = d.initializer === undefined || !정적(d.initializer, 표);
    for (const x of 이름들(d.name)) 표.set(x, (표.get(x) ?? false) || 읽음 || 쓰인.has(x));
  }
  return 표;
}

/** 변수 · 속성 사슬 하나(호출 · await 없음)이고 뿌리가 실행 중 읽은 변수다 */
function 읽은변수(식: ts.Expression, 표: ReadonlyMap<string, boolean>): boolean {
  let n = 벗기기(식);
  while (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n)) n = 벗기기(n.expression);
  return ts.isIdentifier(n) && 표.get(n.text) === true;
}

/**
 * `verify(문장, 실제, 기대)` 의 기대값이 실행 중 읽은 변수이고 실제값도 정해진 값이 아니면 짚는다 — 둘 다 0 이나 undefined 로 읽혀도 통과한다.
 * 기대값이 null · undefined 리터럴인 「없다」 확인은 변수가 아니라서 안 걸린다. 기대값 자리가 호출 · 계산식이면 안 본다(앞 값 + 1 처럼 쓰는 정상 형태가 많다)
 */
function 양쪽읽음(경로: string, sf: ts.SourceFile): string[] {
  const 표 = 읽은변수표(sf);
  return 호출들(sf, (c) => isVerify(c) && (ts.isIdentifier(c.expression) || (ts.isPropertyAccessExpression(c.expression) && c.expression.name.text === 'element'))).flatMap((c) => {
    const 요소 = !ts.isIdentifier(c.expression);
    const [실제, 기대] = 요소 ? [c.arguments[2], c.arguments[3]] : [c.arguments[1], c.arguments[2]];
    if (실제 === undefined || 기대 === undefined || !읽은변수(기대, 표) || 정적(실제, 표)) return [];
    const 문장 = c.arguments[0] !== undefined && ts.isStringLiteralLike(c.arguments[0]) ? c.arguments[0].text : '?';
    return [`${경로}:${줄(c)} 「${문장}」 확인의 기대값이 실행 중 읽은 변수다 — 양쪽이 0 이나 빈 값으로 읽혀도 통과한다. 기대값을 params · 상수로 두거나 읽은 값이 비지 않았다는 확인을 앞에 둔다`];
  });
}

export function 구조검사(파일들: readonly 파일글[]): 구조결과 {
  const 결과: 구조결과 = { 시작상태: [], 정리없음: [], 케이스사이: [], 양쪽읽음: [] };
  for (const f of 파일들) {
    if (!f.경로.endsWith('.spec.ts')) continue;
    const 프 = f.글.includes('defineProcedure') ? 프로시저글읽기(f.글) : null;
    if (프 !== null) {
      결과.시작상태.push(...시작상태(f.경로, 프));
      결과.정리없음.push(...정리없음(f.경로, 프));
      결과.케이스사이.push(...케이스사이(f.경로, 프));
    }
    if (f.글.includes('verify')) 결과.양쪽읽음.push(...양쪽읽음(f.경로, 프 !== null ? 프.sf : ts.createSourceFile(f.경로, f.글, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)));
  }
  return 결과;
}
