// 케이스 코드 냄새 검사(경고) · 시간 상한까지 기다린 뒤 null · false 만 반환하는 도우미 (tpx-cases game-control.md §3 · 2026-12-03 16139)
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
// 반복 바로 뒤 문장 — 블록 안에 있을 때만 본다
const 다음문장 = (n: ts.Statement): ts.Statement | undefined => {
  const 형제 = ts.isBlock(n.parent) || ts.isSourceFile(n.parent) ? n.parent.statements : undefined;
  return 형제?.[형제.indexOf(n) + 1];
};

/**
 * 시간 초과 때 빈 값(null · false · undefined)만 반환하는 곳의 줄 번호. 두 모양을 본다.
 * ① 반복 안에서 시각을 조건으로 보는 if 가 빈 값을 반환한다 ② 시각을 보는 반복이 끝난 바로 뒤에서 빈 값을 반환한다
 * ponytail: 시각은 Date.now() · performance.now() 글자로만 본다. 시각을 다른 함수로 감싸면 못 본다
 */
export function 빈손시간초과자리(글: string): number[] {
  const sf = ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const 줄 = (n: ts.Node): number => sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
  const 줄들 = new Set<number>();
  const 걷기 = (n: ts.Node): void => {
    if (ts.isIfStatement(n) && 시각(n.expression) && 빈반환(n.thenStatement) && ts.findAncestor(n.parent, (a) => (ts.isFunctionLike(a) ? 'quit' : 반복인가(a))) !== undefined) 줄들.add(줄(n));
    if (반복인가(n) && 시각(n)) {
      const 뒤 = 다음문장(n as ts.Statement);
      if (빈반환(뒤)) 줄들.add(줄(뒤!));
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return [...줄들].sort((a, b) => a - b);
}
