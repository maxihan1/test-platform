// 웹 · API 준비 도우미가 부르는 경로 읽기. HTTP 메서드에 바로 넘긴 경로와, 경로를 매개변수로 받아 HTTP 메서드에 넘기는 감싼 함수에 넘긴 경로다
// 앱 검사(authoring-check-app-helpers.ts 앱부르는경로들)와 따로 둔다. 웹 · API 도우미는 첫 인자로 디바이스 · 계정을 가르지 않는다
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import { API아닌부르기, 경로형태, 주소값, 줄번호, 파싱 } from './authoring-check-app-helpers.js';

const HTTP메서드 = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch']);

/** 경로를 매개변수로 받아 HTTP 메서드에 넘기는 함수 이름 → 그 매개변수 자리와 쓰는 메서드(POST · PUT · PATCH · DELETE)를 감쌌는지 */
export type 감싼API = ReadonlyMap<string, { 자리: number; 쓰기: boolean }>;

const 쓰는HTTP = new Set(['post', 'put', 'patch', 'delete']);

/**
 * 도우미 파일들에서 경로를 매개변수로 받아 HTTP 메서드의 첫 인자로 넘기는 함수(`apiPost(page, 경로)` · `${경로}/${대상}` 처럼 앞에 붙인 것도).
 * MTW 도우미는 경로를 이런 함수에 넘겨 불러서 경로 약 38곳 중 30곳을 못 읽었다(2026-12-04 LEFT-F1-39). 파일을 가르지 않고 이름으로 잇는다
 */
export function 감싼API들(글들: readonly string[]): Map<string, { 자리: number; 쓰기: boolean }> {
  const 표 = new Map<string, { 자리: number; 쓰기: boolean }>();
  const 적기 = (이름: string, f: ts.SignatureDeclaration & { body?: ts.Node }): void => {
    const 매개 = f.parameters.map((p) => (ts.isIdentifier(p.name) ? p.name.text : ''));
    const 걷기 = (n: ts.Node): void => {
      const 첫 = ts.isCallExpression(n) ? n.arguments[0] : undefined;
      if (첫 !== undefined && ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && HTTP메서드.has(n.expression.name.text) && !API아닌부르기(n.expression)) {
        const 머리 = ts.isTemplateExpression(첫) && 첫.head.text === '' ? 첫.templateSpans[0]!.expression : 첫;
        const 자리 = ts.isIdentifier(머리) ? 매개.indexOf(머리.text) : -1;
        if (자리 >= 0) 표.set(이름, { 자리, 쓰기: 표.get(이름)?.쓰기 === true || 쓰는HTTP.has(n.expression.name.text) });
      }
      ts.forEachChild(n, 걷기);
    };
    if (f.body !== undefined) 걷기(f.body);
  };
  for (const 글 of 글들) {
    for (const s of 파싱(글).statements) {
      if (ts.isFunctionDeclaration(s) && s.name !== undefined) 적기(s.name.text, s);
      if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) if (ts.isIdentifier(d.name) && d.initializer !== undefined && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer))) 적기(d.name.text, d.initializer);
    }
  }
  return 표;
}

/** helpers 폴더 도우미 전부의 감싼 API 함수. 앞 작성이 만든 감싼 함수를 이번 도우미가 부른다 */
export function 폴더감싼API(트리: string, 폴더: string): 감싼API {
  const 곳 = join(트리, 'tests', 폴더, 'helpers');
  if (!existsSync(곳)) return new Map();
  return 감싼API들(readdirSync(곳).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).map((f) => readFileSync(join(곳, f), 'utf8')));
}

/**
 * 도우미 파일이 부르는 경로. 받는 쪽 이름(request · admin · req …)과 상관없이 HTTP 메서드의 첫 인자가 / · http · ${…}/ 로 시작할 때와,
 * 감싼 API 함수(`감싼API들`)의 경로 자리에 넘긴 것이다(2026-12-04 LEFT-F1-39). Map · Headers 의 get · delete 는 안 본다(앱 검사와 같다).
 * 글자가 아니면 `주소값` 이 const · 감싼 부르기 · `new URL` · 이어 붙이기를 따라간다(2026-12-04 LEFT-F1-19). 매개변수로 받은 주소나 한쪽을 못 읽는 이어 붙이기는 못 읽어 안 본다
 */
export function 부르는경로들(글: string, 감싼: 감싼API = new Map()): { 주소: string; 줄: number }[] {
  const sf = 파싱(글);
  const 들: { 주소: string; 줄: number }[] = [];
  const 담기 = (a: ts.Expression | undefined, 줄: number): void => {
    const 주소 = a === undefined ? null : 주소값(a, sf);
    if (주소 !== null && 경로형태.test(주소)) 들.push({ 주소, 줄 });
  };
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && HTTP메서드.has(n.expression.name.text) && !API아닌부르기(n.expression)) 담기(n.arguments[0], 줄번호(n.expression.name, sf));
    else if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && 감싼.has(n.expression.text)) {
      const a = n.arguments[감싼.get(n.expression.text)!.자리];
      if (a !== undefined) 담기(a, 줄번호(a, sf));
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 들;
}
