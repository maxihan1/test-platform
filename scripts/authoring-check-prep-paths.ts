// 웹 · API 준비 도우미가 부르는 경로 읽기. HTTP 메서드에 바로 넘긴 경로와, 경로를 매개변수로 받아 HTTP 메서드에 넘기는 감싼 함수에 넘긴 경로다
// 앱 검사(authoring-check-app-helpers.ts 앱부르는경로들)와 따로 둔다. 웹 · API 도우미는 첫 인자로 디바이스 · 계정을 가르지 않는다
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import { API아닌부르기, 경로형태, 주소값, 줄번호, 파싱 } from './authoring-check-app-helpers.js';

const HTTP메서드 = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch']);

/** 경로를 매개변수로 받아 HTTP 메서드에 넘기는 함수 이름 → 그 매개변수 자리 · 쓰는 메서드(POST · PUT · PATCH · DELETE)를 감쌌는지 · 경로 앞에 붙이는 글자 */
export type 감싼API = ReadonlyMap<string, { 자리: number; 쓰기: boolean; 앞: string }>;

const 쓰는HTTP = new Set(['post', 'put', 'patch', 'delete']);
// 매개변수로 받은 Map · Set 의 get · delete 는 요청이 아니다(보이는 const 는 API아닌부르기가 가린다)
const 맵타입 = /^(?:Readonly)?(?:Map|WeakMap|Set|ReadonlyMap|ReadonlySet|URLSearchParams|Headers|FormData)\b/;

/** fetch 의 두 번째 인자 method. 글자가 아니면(매개변수로 받으면) 쓸 수도 있다고 본다 */
function fetch쓰기(둘째: ts.Expression | undefined): boolean {
  if (둘째 === undefined || !ts.isObjectLiteralExpression(둘째)) return false;
  const m = 둘째.properties.find((x): x is ts.PropertyAssignment => ts.isPropertyAssignment(x) && x.name.getText() === 'method');
  if (m === undefined) return false;
  return ts.isStringLiteralLike(m.initializer) ? 쓰는HTTP.has(m.initializer.text.toLowerCase()) : true;
}

/**
 * 도우미 파일들에서 경로를 매개변수로 받아 HTTP 메서드의 첫 인자로 넘기는 함수(`apiPost(page, 경로)` · `${경로}/${대상}` · `/api/v1${경로}` 처럼 붙인 것도).
 * 그런 함수에 경로를 넘기는 함수도 감싼 함수다. MTW 도우미는 경로를 이런 함수에 넘겨 불러서 경로 38곳 중 30곳을 못 읽었다(2026-12-04 LEFT-F1-39).
 * 파일을 가르지 않고 이름으로 잇는다. 객체 · 클래스 메서드로 감싼 것은 안 본다(진행판 LEFT)
 */
export function 감싼API들(글들: readonly string[]): Map<string, { 자리: number; 쓰기: boolean; 앞: string }> {
  const 표 = new Map<string, { 자리: number; 쓰기: boolean; 앞: string }>();
  const 함수들: [string, ts.SignatureDeclaration & { body?: ts.Node }][] = [];
  for (const 글 of 글들) {
    for (const s of 파싱(글).statements) {
      if (ts.isFunctionDeclaration(s) && s.name !== undefined) 함수들.push([s.name.text, s]);
      if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) if (ts.isIdentifier(d.name) && d.initializer !== undefined && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer))) 함수들.push([d.name.text, d.initializer]);
    }
  }
  const 적기 = (이름: string, f: ts.SignatureDeclaration & { body?: ts.Node }): boolean => {
    const 매개들 = f.parameters.filter((p) => !(ts.isIdentifier(p.name) && p.name.text === 'this'));
    const 매개 = 매개들.map((p) => (ts.isIdentifier(p.name) ? p.name.text : ''));
    const 자리찾기 = (e: ts.Expression): { 자리: number; 앞: string } | null => {
      const [머리, 앞] = ts.isTemplateExpression(e) ? [e.templateSpans[0]!.expression, e.head.text] : [e, ''];
      const 자리 = ts.isIdentifier(머리) ? 매개.indexOf(머리.text) : -1;
      return 자리 < 0 ? null : { 자리, 앞 };
    };
    let 늘었다 = false;
    const 담기 = (찾음: { 자리: number; 앞: string } | null, 쓰기: boolean): void => {
      const 앞것 = 표.get(이름);
      if (찾음 === null || (앞것 !== undefined && (앞것.쓰기 || !쓰기))) return;
      표.set(이름, { 자리: 앞것?.자리 ?? 찾음.자리, 앞: 앞것?.앞 ?? 찾음.앞, 쓰기 });
      늘었다 = true;
    };
    const 걷기 = (n: ts.Node): void => {
      const 첫 = ts.isCallExpression(n) ? n.arguments[0] : undefined;
      if (첫 !== undefined && ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && HTTP메서드.has(n.expression.name.text) && !API아닌부르기(n.expression)) {
        const 받는 = n.expression.expression;
        const 맵매개 = ts.isIdentifier(받는) && 매개들.some((p) => ts.isIdentifier(p.name) && p.name.text === 받는.text && p.type !== undefined && 맵타입.test(p.type.getText()));
        const 방법 = n.expression.name.text;
        if (!맵매개) 담기(자리찾기(첫), 방법 === 'fetch' ? fetch쓰기(n.arguments[1]) : 쓰는HTTP.has(방법));
      } else if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text !== 이름 && 표.has(n.expression.text)) {
        const 안 = 표.get(n.expression.text)!;
        const a = n.arguments[안.자리];
        const 찾음 = a === undefined ? null : 자리찾기(a);
        담기(찾음 === null ? null : { 자리: 찾음.자리, 앞: 안.앞 + 찾음.앞 }, 안.쓰기);
      }
      ts.forEachChild(n, 걷기);
    };
    if (f.body !== undefined) 걷기(f.body);
    return 늘었다;
  };
  // 감싼 함수를 또 감싼 함수는 안쪽이 표에 든 뒤에야 보인다. 늘지 않을 때까지 다시 훑는다
  for (let 늘었다 = true; 늘었다; ) 늘었다 = 함수들.map(([이름, f]) => 적기(이름, f)).some(Boolean);
  return 표;
}

/** helpers 폴더(하위 폴더 포함) 도우미 전부의 감싼 API 함수. 앞 작성이 만든 감싼 함수를 이번 도우미가 부른다 */
export function 폴더감싼API(트리: string, 폴더: string): 감싼API {
  const 곳 = join(트리, 'tests', 폴더, 'helpers');
  if (!existsSync(곳)) return new Map();
  return 감싼API들(readdirSync(곳, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).map((f) => readFileSync(join(곳, f), 'utf8')));
}

/**
 * 도우미 파일이 부르는 경로. 받는 쪽 이름(request · admin · req …)과 상관없이 HTTP 메서드의 첫 인자가 / · http · ${…}/ 로 시작할 때와,
 * 감싼 API 함수(`감싼API들`)의 경로 자리에 넘긴 것이다(2026-12-04 LEFT-F1-39). Map · Headers 의 get · delete 는 안 본다(앱 검사와 같다).
 * 글자가 아니면 `주소값` 이 const · 감싼 부르기 · `new URL` · 이어 붙이기를 따라간다(2026-12-04 LEFT-F1-19). 매개변수로 받은 주소나 한쪽을 못 읽는 이어 붙이기는 못 읽어 안 본다
 */
export function 부르는경로들(글: string, 감싼: 감싼API = new Map()): { 주소: string; 줄: number }[] {
  const sf = 파싱(글);
  const 들: { 주소: string; 줄: number }[] = [];
  const 담기 = (a: ts.Expression | undefined, 줄: number, 앞 = ''): void => {
    const 값 = a === undefined ? null : 주소값(a, sf);
    const 주소 = 값 === null ? null : 앞 + 값;
    if (주소 !== null && 경로형태.test(주소)) 들.push({ 주소, 줄 });
  };
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && HTTP메서드.has(n.expression.name.text) && !API아닌부르기(n.expression)) 담기(n.arguments[0], 줄번호(n.expression.name, sf));
    else if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && 감싼.has(n.expression.text)) {
      const { 자리, 앞 } = 감싼.get(n.expression.text)!;
      const a = n.arguments[자리];
      if (a !== undefined) 담기(a, 줄번호(a, sf), 앞);
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 들;
}
