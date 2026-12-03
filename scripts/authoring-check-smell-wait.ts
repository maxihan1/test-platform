// 케이스 코드 냄새 검사(게임 경고) · 시간 상한까지 기다린 뒤 null · false 만 반환하는 도우미 (tpx-cases game-control.md §3 · 2026-12-03 16139)
// 마지막으로 본 값(거리 · 대상 수 · 상태)이 없으면 대상이 안 나왔는지 · 범위 밖이었는지를 다시 실행해 봐야 가른다

import ts from 'typescript';

const 시각 = (n: ts.Node): boolean => /\b(Date|performance)\.now\(\)/.test(n.getText());
const 반복인가 = (n: ts.Node): boolean => ts.isForStatement(n) || ts.isForOfStatement(n) || ts.isForInStatement(n) || ts.isWhileStatement(n) || ts.isDoStatement(n);
const 빈반환 = (n: ts.Statement | undefined): boolean => {
  if (n === undefined) return false;
  if (ts.isBlock(n)) return 빈반환(n.statements.at(-1));
  if (!ts.isReturnStatement(n)) return false;
  const e = n.expression;
  return e === undefined || e.kind === ts.SyntaxKind.NullKeyword || e.kind === ts.SyntaxKind.FalseKeyword || (ts.isIdentifier(e) && e.text === 'undefined');
};
// 시간이 다 되면 끝나는 반복. 조건이 시각을 보거나, 안에서 시각을 보는 if 가 break 한다(안쪽 함수 · 반복은 안 본다)
const 시간반복인가 = (n: ts.Node): boolean => {
  const 조건 = ts.isWhileStatement(n) || ts.isDoStatement(n) ? n.expression : ts.isForStatement(n) ? n.condition : undefined;
  if (조건 !== undefined && 시각(조건)) return true;
  const 몸통 = (n as ts.IterationStatement).statement;
  const 끊나 = (x: ts.Node): boolean => {
    if (ts.isFunctionLike(x) || 반복인가(x)) return false;
    if (ts.isIfStatement(x) && 시각(x.expression) && (ts.isBreakStatement(x.thenStatement) || (ts.isBlock(x.thenStatement) && x.thenStatement.statements.some(ts.isBreakStatement)))) return true;
    return ts.forEachChild(x, (c) => 끊나(c) || undefined) ?? false;
  };
  return 반복인가(n) && 끊나(몸통);
};
// 반복 바로 뒤 문장. 블록 · case 안에 있을 때만 본다
const 다음문장 = (n: ts.Statement): ts.Statement | undefined => {
  const p = n.parent;
  const 형제 = ts.isBlock(p) || ts.isSourceFile(p) || ts.isCaseClause(p) || ts.isDefaultClause(p) ? p.statements : undefined;
  return 형제?.[형제.indexOf(n) + 1];
};

/**
 * 시간 초과 때 빈 값(null · false · undefined)만 반환하는 곳의 줄 번호. 두 모양을 본다.
 * ① 반복 안에서 시각을 조건으로 보는 if 가 빈 값을 반환한다 ② 시간이 다 되면 끝나는 반복 바로 뒤에서 빈 값을 반환한다
 * ponytail: 시각은 조건 글자의 Date.now() · performance.now() 로만 본다. 시각을 변수 · 함수로 감싸거나 else 쪽에서 반환하면 못 본다
 */
export function 빈손시간초과자리(글: string): number[] {
  const sf = ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const 줄 = (n: ts.Node): number => sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
  const 줄들 = new Set<number>();
  const 걷기 = (n: ts.Node): void => {
    if (ts.isIfStatement(n) && 시각(n.expression) && 빈반환(n.thenStatement) && ts.findAncestor(n.parent, (a) => (ts.isFunctionLike(a) ? 'quit' : 반복인가(a))) !== undefined) 줄들.add(줄(n));
    if (시간반복인가(n)) {
      const 뒤 = 다음문장(n as ts.Statement);
      if (빈반환(뒤)) 줄들.add(줄(뒤!));
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return [...줄들].sort((a, b) => a - b);
}
