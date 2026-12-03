// 게임 · 앱 빠른 검사가 같이 쓰는 케이스 코드 검사 — 작성 자료를 읽는 자리 · 스모크 케이스 수
// 게임 authoring-check-game.ts 에서 그대로 떼어 냈다. 종류마다 다른 것은 자료 이름 정규식과 안내 글뿐이다

import ts from 'typescript';

import { 속성, 읽기 } from './authoring-held-apply.js';
import { 명세글들 } from './authoring-proc-pieces.js';

const 파일모듈 = new Set(['fs', 'node:fs', 'fs/promises', 'node:fs/promises']);

/**
 * 작성 때 남긴 자료를 읽는 자리 — 파일 모듈 가져오기 · 작성 자료 경로 글. 실행 때 테스트 실행기에는 그 파일이 없고, 있어도 앱 · 게임이 아니라 작성 때 읽은 값이다(2026-12-02 사용자 · 감시 세션).
 * 자료글은 부를 때마다 만든다 — 게임은 순환 import 초기화 순서 때문에 늦게 만든다
 */
export function 자료읽는자리(sf: ts.SourceFile, 자료글: () => RegExp, 안내: string): string[] {
  const 줄 = (n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const 틀림: string[] = [];
  const 걷기 = (n: ts.Node): void => {
    const 글 = ts.isStringLiteralLike(n) ? n.text : ts.isTemplateExpression(n) ? n.getText(sf).slice(1, -1) : null;
    // import · require · import() · export from 어느 형태든 모듈 이름 글자로 잡는다
    if (글 !== null && 파일모듈.has(글)) return void 틀림.push(`${줄(n)} — 파일을 읽는다(${글}). ${안내}`);
    if (글 !== null && 자료글().test(글)) return void 틀림.push(`${줄(n)} — 작성 자료(${글})를 가리킨다. ${안내}`);
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 틀림;
}

/** 스모크 케이스 수 — `defineCase` 의 `smoke: true` 글자만 센다. 프로시저 파일은 케이스마다 센다 */
export function 스모크수(글들: readonly string[]): number {
  return 글들.flatMap((글) => (글.includes('smoke') ? 명세글들(읽기(글)) : [])).filter((명세) => {
    let 값 = 속성(명세, 'smoke')?.initializer;
    while (값 !== undefined && (ts.isAsExpression(값) || ts.isSatisfiesExpression(값) || ts.isParenthesizedExpression(값))) 값 = 값.expression;
    return 값?.kind === ts.SyntaxKind.TrueKeyword;
  }).length;
}
