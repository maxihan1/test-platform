// K15(고정 대기 금지)를 검사한다 — 케이스 · Page Object · 도우미가 같이 지고, 게임 조작 도우미의 쉬기는 예외다(SPEC 공통/2 K15)

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import ts from 'typescript';

import type { Violation } from './rules.js';

const PW = '@playwright/test';

export const K15_WHY = '정해 둔 시간은 느린 망에서는 모자라 흔들리고 빠른 망에서는 시간만 버린다';

// 케이스와 Page Object · 도우미가 이 한 벌을 같이 쓴다.
// 이름(`.waitForTimeout` · `{ waitForTimeout }`)으로도 글자(`page['waitForTimeout']` · `'networkidle'`)로도 잡는다
const 고정대기 = ['waitForTimeout', 'networkidle'];
const ROUTE_CALLS = ['route', 'routeWebSocket'];

// `new Promise((r) => setTimeout(r, …))` · `setTimeout(() => r(), …)` — 실행 함수가 받은 풀기를 타이머가 부르는 약속
function isSleepPromise(node: ts.Node): node is ts.NewExpression {
  if (!ts.isNewExpression(node) || !ts.isIdentifier(node.expression) || node.expression.text !== 'Promise') return false;
  const exec = node.arguments?.[0];
  if (exec === undefined || !(ts.isArrowFunction(exec) || ts.isFunctionExpression(exec))) return false;
  const resolve = exec.parameters[0]?.name;
  if (resolve === undefined || !ts.isIdentifier(resolve)) return false;
  const callsResolve = (n: ts.Node): boolean =>
    (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === resolve.text) || (ts.forEachChild(n, callsResolve) ?? false);
  const visit = (n: ts.Node): boolean => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'setTimeout') {
      const first = n.arguments[0];
      if (first !== undefined && ts.isIdentifier(first) && first.text === resolve.text) return true;
      if (first !== undefined && (ts.isArrowFunction(first) || ts.isFunctionExpression(first)) && callsResolve(first.body)) return true;
    }
    return ts.forEachChild(n, visit) ?? false;
  };
  return visit(exec.body);
}

// 되풀이 조회의 사이 쉬기 · route 안 응답 늦추기 · `Promise.race` 데드라인은 기다림이 아니라 조회 간격이거나 상황을 만드는 것이다.
// 되풀이 조회는 조건으로 도는 `while` · `do` · `for(;;)` 만 친다 — `for … of` 는 항목마다 쉬는 고정 대기다
function allowedSleep(node: ts.Node): boolean {
  let inFunction = false;
  for (let n = node.parent; n !== undefined; n = n.parent) {
    if (!inFunction && (ts.isWhileStatement(n) || ts.isDoStatement(n) || ts.isForStatement(n))) return true;
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)) {
      const name = n.expression.name.text;
      if (ROUTE_CALLS.includes(name)) return true;
      if (name === 'race' && ts.isIdentifier(n.expression.expression) && n.expression.expression.text === 'Promise') return true;
    }
    if (ts.isFunctionLike(n)) {
      // 따로 정의한 route 처리 함수 — 가장 가까운 함수만 보고, `route: string` 같은 다른 타입은 치지 않는다
      const routeParam = n.parameters.some((p) => p.type?.getText() === 'Route' || (p.type === undefined && ts.isIdentifier(p.name) && p.name.text === 'route'));
      if (!inFunction && routeParam) return true;
      inFunction = true;
    }
  }
  return false;
}

const exported = (node: ts.Node): boolean =>
  ts.canHaveModifiers(node) && (ts.getModifiers(node) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);

// 쉬기만 하는 함수(`const 쉬기 = (ms) => new Promise(…)`)는 정의 대신 같은 파일에서 부르는 자리를 본다.
// 내보내는 쉬기 함수는 정의가 걸린다 — 다른 파일에서 부르는 자리는 케이스 파일만 `빌린쉬기` 가 따라간다
// ponytail: 선언과 떨어진 `export { 쉬기 }` 는 못 알아본다. 그 형태가 나오면 내보내는 이름 목록을 같이 본다
function sleepHelperName(promise: ts.NewExpression): { name: string; exported: boolean } | undefined {
  let fn: ts.Node = promise.parent;
  if (ts.isAwaitExpression(fn)) fn = fn.parent;
  if (ts.isExpressionStatement(fn) || ts.isReturnStatement(fn)) {
    if (!ts.isBlock(fn.parent) || fn.parent.statements.length !== 1) return undefined;
    fn = fn.parent.parent;
  }
  if (!(ts.isArrowFunction(fn) || ts.isFunctionExpression(fn) || ts.isFunctionDeclaration(fn))) return undefined;
  if (ts.isFunctionDeclaration(fn)) return fn.name === undefined ? undefined : { name: fn.name.text, exported: exported(fn) };
  const decl = fn.parent;
  if (!ts.isVariableDeclaration(decl) || !ts.isIdentifier(decl.name)) return undefined;
  return { name: decl.name.text, exported: exported(decl.parent.parent) };
}

const 가져온곳 = (sf: ts.SourceFile): ts.ImportDeclaration[] =>
  sf.statements.filter((s): s is ts.ImportDeclaration => ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier));

// 게임 조작 도우미 — kit 의 GameDriver 를 가져오는 케이스 밖 파일. 키를 누르고 0.5초처럼 시간을 두는 것 자체가 조작이라 쉬기를 막지 않는다(2026-11-30 사용자)
// Playwright 를 가져오는 파일은 웹이라 GameDriver 를 같이 가져와도 예외가 아니다. 앱 드라이버의 `pause` 는 예외 안에서도 막는다
// ponytail: 파일 단위로 가른다 — 도우미 안에서 판정 직전에 쉬는 것은 못 가른다. 지침(5-stable-game.md)과 리뷰가 본다
export const 게임도우미인가 = (sf: ts.SourceFile): boolean => {
  const 곳 = 가져온곳(sf);
  const 게임 = 곳.some((s) => {
    const b = s.importClause?.namedBindings;
    return (s.moduleSpecifier as ts.StringLiteral).text === '@platform/kit' && b !== undefined && ts.isNamedImports(b) && b.elements.some((e) => (e.propertyName ?? e.name).text === 'GameDriver');
  });
  return 게임 && !곳.some((s) => (s.moduleSpecifier as ts.StringLiteral).text === PW);
};

// 게임 도우미가 내보내는 쉬기 함수 이름 — 케이스 파일이 가져다 부르는 자리를 `빌린쉬기` 가 잡는다
function 내보낸쉬기(sf: ts.SourceFile): string[] {
  const out: string[] = [];
  const visit = (node: ts.Node): void => {
    if (isSleepPromise(node)) {
      const h = sleepHelperName(node);
      if (h?.exported) out.push(h.name);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

// 케이스 파일은 게임이어도 쉬지 않는다 — 도우미에서 가져온 쉬기 함수를 부르는 자리도 K15 다.
// `쉬기목록` 은 상대 경로(`./helpers/stage.helper.js`)를 받아 그 파일이 내보내는 쉬기 이름을 준다
// ponytail: 한 단계만 따라간다 — 도우미가 다른 도우미의 쉬기를 다시 내보내면 못 본다. 그 형태가 나오면 다시 내보내기를 따라간다
export function 빌린쉬기(file: string, sf: ts.SourceFile, 쉬기목록: (from: string) => readonly string[]): Violation[] {
  const 이름 = new Set<string>();
  for (const s of 가져온곳(sf)) {
    const from = (s.moduleSpecifier as ts.StringLiteral).text;
    const b = s.importClause?.namedBindings;
    if (!from.startsWith('.') || b === undefined || !ts.isNamedImports(b)) continue;
    const 쉬기 = 쉬기목록(from);
    for (const e of b.elements) if (쉬기.includes((e.propertyName ?? e.name).text)) 이름.add(e.name.text);
  }
  const out: Violation[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && 이름.has(node.expression.text) && !allowedSleep(node)) {
      out.push({ file, line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1, rule: 'K15', what: `도우미의 쉬기 함수 ${node.expression.text} 로 정해 둔 시간을 쉰다`, why: K15_WHY });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

// 케이스 파일 검사(check:tests)가 부른다 — 가져온 도우미 파일을 읽어 게임 도우미면 내보낸 쉬기 이름을 꺼낸다
const 쉬기캐시 = new Map<string, readonly string[]>();
export function 케이스빌린쉬기(file: string, 절대경로: string, text: string): Violation[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  return 빌린쉬기(file, sf, (from) => {
    const 경로 = resolve(dirname(절대경로), from.replace(/\.js$/, '.ts'));
    let 이름 = 쉬기캐시.get(경로);
    if (이름 === undefined) {
      const 도우미 = ts.createSourceFile(경로, existsSync(경로) ? readFileSync(경로, 'utf8') : '', ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
      이름 = 게임도우미인가(도우미) ? 내보낸쉬기(도우미) : [];
      쉬기캐시.set(경로, 이름);
    }
    return 이름;
  });
}

export function k15(file: string, sf: ts.SourceFile, 조작간격허용 = false): Violation[] {
  const out: Violation[] = [];
  const at = (node: ts.Node, what: string): void => {
    out.push({ file, line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1, rule: 'K15', what, why: K15_WHY });
  };
  const helpers = new Set<string>();
  const sleeps: ts.Node[] = [];
  const pauses: ts.Node[] = [];
  const calls: ts.CallExpression[] = [];
  const visit = (node: ts.Node): void => {
    if ((ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && 고정대기.includes(node.text)) {
      at(node, `${node.text} 로 기다린다`);
    }
    if (isSleepPromise(node)) {
      const helper = sleepHelperName(node);
      if (helper !== undefined && !helper.exported) helpers.add(helper.name);
      else sleeps.push(node);
    }
    if (ts.isCallExpression(node)) {
      calls.push(node);
      // 앱 드라이버(WebdriverIO)의 `driver.pause(1000)` — 인자 없이도 1초를 쉰다. 다른 것의 인자 없는 `video.pause()` 는 쉬기가 아니다
      const callee = node.expression;
      if (
        ts.isPropertyAccessExpression(callee) &&
        callee.name.text === 'pause' &&
        (node.arguments.length === 1 || (ts.isIdentifier(callee.expression) && ['driver', 'browser'].includes(callee.expression.text)))
      ) {
        pauses.push(node);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  for (const c of calls) if (ts.isIdentifier(c.expression) && helpers.has(c.expression.text)) sleeps.push(c);
  for (const s of [...(조작간격허용 ? [] : sleeps), ...pauses]) if (!allowedSleep(s)) at(s, '정해 둔 시간을 쉰다');
  return out;
}
