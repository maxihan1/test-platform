// 웹 · API 준비 도우미가 부르는 경로 읽기. HTTP 메서드에 바로 넘긴 경로와, 경로를 매개변수로 받아 HTTP 메서드에 넘기는 감싼 함수에 넘긴 경로다
// 앱 검사(authoring-check-app-helpers.ts 앱부르는경로들)와 따로 둔다. 웹 · API 도우미는 첫 인자로 디바이스 · 계정을 가르지 않는다
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix, sep } from 'node:path';

import ts from 'typescript';

import { API아닌부르기, 경로형태, 주소값, 줄번호, 파싱 } from './authoring-check-app-helpers.js';

const HTTP메서드 = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch']);

/**
 * 경로를 매개변수로 받아 HTTP 메서드에 넘기는 함수 이름 → 그 매개변수 자리 · 쓰는 메서드(POST · PUT · PATCH · DELETE)를 감쌌는지 · 경로 앞에 붙이는 글자 ·
 * HTTP 메서드를 부르는 요청 도구 매개변수 자리(`page.request.post` 면 page 자리. 매개변수가 아니라 못 읽으면 -1)
 */
export type 감싼API = ReadonlyMap<string, 감싼항목>;

const 쓰는HTTP = new Set(['post', 'put', 'patch', 'delete']);
// 매개변수로 받은 Map · Set 의 get · delete 는 요청이 아니다(보이는 const 는 API아닌부르기가 가린다)
const 맵타입 = /^(?:Readonly)?(?:Map|WeakMap|Set|ReadonlyMap|ReadonlySet|URLSearchParams|Headers|FormData)\b/;

/** 쓰는 요청인가. 방법은 method 를 받는 매개변수 자리로, 있으면 부르는 쪽이 넘긴 글자로 정한다 */
type 쓰기판정 = { 쓰기: boolean; 방법?: number };

/** method 값. 글자(보이는 const 포함)면 그 글자로 정하고, 매개변수면 그 자리를 남긴다. 그 밖은 쓸 수도 있다고 본다 */
function 방법값(e: ts.Expression, 매개: readonly string[], sf: ts.SourceFile): 쓰기판정 {
  const 자리 = ts.isIdentifier(e) ? 매개.indexOf(e.text) : -1;
  if (자리 >= 0) return { 쓰기: false, 방법: 자리 };
  const 글 = 주소값(e, sf);
  return { 쓰기: 글 === null || 쓰는HTTP.has(글.toLowerCase()) };
}

/**
 * fetch 의 두 번째 인자 method. 줄여 쓴 `{ method }` 도 본다. DMO 도우미 `부름` 이 이렇게 써서 쓰기 감싼 함수로 안 잡혔다(2026-12-05 LEFT-F1-61).
 * 옵션을 통째로 받거나(`fetch(url, init)`) 펼쳐 넘기고 method 가 안 보이면 쓸 수도 있다고 본다
 */
function fetch쓰기(둘째: ts.Expression | undefined, 매개: readonly string[], sf: ts.SourceFile): 쓰기판정 {
  if (둘째 === undefined) return { 쓰기: false };
  if (!ts.isObjectLiteralExpression(둘째)) return { 쓰기: true };
  const m = 둘째.properties.find(
    (x): x is ts.PropertyAssignment | ts.ShorthandPropertyAssignment => (ts.isPropertyAssignment(x) || ts.isShorthandPropertyAssignment(x)) && (ts.isIdentifier(x.name) || ts.isStringLiteral(x.name)) && x.name.text === 'method',
  );
  if (m === undefined) return { 쓰기: 둘째.properties.some(ts.isSpreadAssignment) };
  return 방법값(ts.isPropertyAssignment(m) ? m.initializer : m.name, 매개, sf);
}

/** 감싼 함수 부르기의 쓰기 판정. method 를 매개변수로 받는 감싼 함수는 부르는 쪽이 넘긴 값으로 정한다. 안 넘기면 fetch 기본인 GET 이다 */
function 넘긴쓰기(항목: 감싼항목, n: ts.CallExpression, 매개: readonly string[]): 쓰기판정 {
  if (항목.쓰기 || 항목.방법 === undefined) return { 쓰기: 항목.쓰기 };
  const a = n.arguments[항목.방법];
  return a === undefined ? { 쓰기: false } : 방법값(a, 매개, n.getSourceFile());
}

/** 도우미의 감싼 함수 부르기가 쓰는 요청인가. `부름(page, 'GET', …)` 은 읽기다 */
export const 감싼쓰기 = (항목: 감싼항목, n: ts.CallExpression): boolean => 넘긴쓰기(항목, n, []).쓰기;

export type 감싼항목 = { 자리: number; 쓰기: boolean; 앞: string; 도구: number; 방법?: number };
type 함수 = ts.SignatureDeclaration & { body?: ts.Node };

/**
 * 파일 경로 → 그 파일에서 부를 수 있는 감싼 API 함수. 경로를 매개변수로 받아 HTTP 메서드의 첫 인자로 넘기는 함수(`apiPost(page, 경로)` · `${경로}/${대상}` · `/api/v1${경로}` 처럼 붙인 것도)다.
 * 그런 함수에 경로를 넘기는 함수도 감싼 함수다. MTW 도우미는 경로를 이런 함수에 넘겨 불러서 경로 38곳 중 30곳을 못 읽었다(2026-12-04 LEFT-F1-39).
 * 이름은 그 파일에 만든 함수, 없으면 상대 경로로 import 한 파일(목록 안)의 함수로 잇는다. 다른 파일의 같은 이름 함수와 섞이지 않게다(2026-12-04 LEFT-F1-51).
 * 객체 · 클래스 메서드로 감싼 것은 안 본다(진행판 LEFT)
 */
export function 감싼API들(파일들: readonly { 경로: string; 글: string }[]): Map<string, Map<string, 감싼항목>> {
  const 있는 = new Set(파일들.map((f) => f.경로));
  const 속 = new Map<string, { 함수들: Map<string, 함수>; 가져온: Map<string, { 경로: string; 이름: string }>; 전부넘긴: string[] }>();
  for (const { 경로, 글 } of 파일들) {
    const 함수들 = new Map<string, 함수>();
    // import 한 이름과 다시 내보낸 이름(`export { a as b } from`). 다시 내보낸 이름은 그 파일에서 부를 수 없지만 표에 있어도 해가 없다
    const 가져온 = new Map<string, { 경로: string; 이름: string }>();
    const 전부넘긴: string[] = [];
    for (const s of 파싱(글).statements) {
      if (ts.isFunctionDeclaration(s) && s.name !== undefined) 함수들.set(s.name.text, s);
      if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) if (ts.isIdentifier(d.name) && d.initializer !== undefined && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer))) 함수들.set(d.name.text, d.initializer);
      if (!(ts.isImportDeclaration(s) || ts.isExportDeclaration(s)) || s.moduleSpecifier === undefined || !ts.isStringLiteral(s.moduleSpecifier) || !s.moduleSpecifier.text.startsWith('.')) continue;
      const 기본 = posix.join(posix.dirname(경로), s.moduleSpecifier.text).replace(/\.[jt]s$/, '');
      const 곳 = [`${기본}.ts`, `${기본}/index.ts`].find((p) => 있는.has(p));
      const 묶음 = ts.isImportDeclaration(s) ? s.importClause?.namedBindings : s.exportClause;
      if (곳 === undefined) continue;
      if (묶음 !== undefined && (ts.isNamedImports(묶음) || ts.isNamedExports(묶음))) for (const e of 묶음.elements) 가져온.set(e.name.text, { 경로: 곳, 이름: (e.propertyName ?? e.name).text });
      else if (ts.isExportDeclaration(s) && 묶음 === undefined) 전부넘긴.push(곳);
    }
    속.set(경로, { 함수들, 가져온, 전부넘긴 });
  }
  const 열쇠 = (경로: string, 이름: string): string => `${경로}\0${이름}`;
  const 찾기 = (경로: string, 이름: string, 깊이 = 0): string | undefined => {
    const 곳 = 속.get(경로);
    if (곳 === undefined || 깊이 > 20) return undefined;
    if (곳.함수들.has(이름)) return 열쇠(경로, 이름);
    const 온곳 = 곳.가져온.get(이름);
    if (온곳 !== undefined) return 찾기(온곳.경로, 온곳.이름, 깊이 + 1);
    for (const 넘긴곳 of 곳.전부넘긴) {
      const 찾음 = 찾기(넘긴곳, 이름, 깊이 + 1);
      if (찾음 !== undefined) return 찾음;
    }
    return undefined;
  };
  const 표 = new Map<string, 감싼항목>();
  const 적기 = (경로: string, 이름: string, f: 함수): boolean => {
    const 나 = 열쇠(경로, 이름);
    const 매개들 = f.parameters.filter((p) => !(ts.isIdentifier(p.name) && p.name.text === 'this'));
    const 매개 = 매개들.map((p) => (ts.isIdentifier(p.name) ? p.name.text : ''));
    const 자리찾기 = (e: ts.Expression): { 자리: number; 앞: string } | null => {
      const [머리, 앞] = ts.isTemplateExpression(e) ? [e.templateSpans[0]!.expression, e.head.text] : [e, ''];
      const 자리 = ts.isIdentifier(머리) ? 매개.indexOf(머리.text) : -1;
      return 자리 < 0 ? null : { 자리, 앞 };
    };
    // 요청 도구는 속성 접근의 맨 앞 이름이다(`page.request.post` 면 page)
    const 도구찾기 = (e: ts.Expression | undefined): number => {
      let 머리 = e;
      while (머리 !== undefined && ts.isPropertyAccessExpression(머리)) 머리 = 머리.expression;
      return 머리 !== undefined && ts.isIdentifier(머리) ? 매개.indexOf(머리.text) : -1;
    };
    let 늘었다 = false;
    const 담기 = (찾음: { 자리: number; 앞: string } | null, 판정: 쓰기판정, 도구: number): void => {
      const 앞것 = 표.get(나);
      if (찾음 === null) return;
      // 요청 도구가 둘 이상(`a.get(경로); b.post(경로)`)이면 한 자리로 못 정해 아무 자리나 본다
      const 새도구 = 앞것 === undefined || 앞것.도구 === 도구 ? 도구 : -1;
      // method 를 받는 매개변수가 둘 이상이면 한 자리로 못 정해 쓸 수도 있다고 본다
      const 방법들 = new Set([앞것?.방법, 판정.방법].filter((x): x is number => x !== undefined));
      const 쓰기 = (앞것?.쓰기 ?? false) || 판정.쓰기 || 방법들.size > 1;
      const 방법 = 쓰기 ? undefined : [...방법들][0];
      if (앞것 !== undefined && 앞것.쓰기 === 쓰기 && 앞것.방법 === 방법 && 앞것.도구 === 새도구) return;
      표.set(나, { 자리: 앞것?.자리 ?? 찾음.자리, 앞: 앞것?.앞 ?? 찾음.앞, 쓰기, 도구: 새도구, ...(방법 === undefined ? {} : { 방법 }) });
      늘었다 = true;
    };
    const 걷기 = (n: ts.Node): void => {
      const 첫 = ts.isCallExpression(n) ? n.arguments[0] : undefined;
      const 안열쇠 = ts.isCallExpression(n) && ts.isIdentifier(n.expression) ? 찾기(경로, n.expression.text) : undefined;
      const 안 = 안열쇠 === undefined || 안열쇠 === 나 ? undefined : 표.get(안열쇠);
      if (첫 !== undefined && ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && HTTP메서드.has(n.expression.name.text) && !API아닌부르기(n.expression)) {
        const 받는 = n.expression.expression;
        const 맵매개 = ts.isIdentifier(받는) && 매개들.some((p) => ts.isIdentifier(p.name) && p.name.text === 받는.text && p.type !== undefined && 맵타입.test(p.type.getText()));
        const 방법 = n.expression.name.text;
        if (!맵매개) 담기(자리찾기(첫), 방법 === 'fetch' ? fetch쓰기(n.arguments[1], 매개, n.getSourceFile()) : { 쓰기: 쓰는HTTP.has(방법) }, 도구찾기(받는));
      } else if (안 !== undefined && ts.isCallExpression(n)) {
        const a = n.arguments[안.자리];
        const 찾음 = a === undefined ? null : 자리찾기(a);
        담기(찾음 === null ? null : { 자리: 찾음.자리, 앞: 안.앞 + 찾음.앞 }, 넘긴쓰기(안, n, 매개), 안.도구 < 0 ? -1 : 도구찾기(n.arguments[안.도구]));
      }
      ts.forEachChild(n, 걷기);
    };
    if (f.body !== undefined) 걷기(f.body);
    return 늘었다;
  };
  // 감싼 함수를 또 감싼 함수는 안쪽이 표에 든 뒤에야 보인다. 늘지 않을 때까지 다시 훑는다
  for (let 늘었다 = true; 늘었다; ) 늘었다 = [...속].flatMap(([경로, { 함수들 }]) => [...함수들].map(([이름, f]) => 적기(경로, 이름, f))).some(Boolean);
  return new Map(
    [...속].map(([경로, { 가져온 }]) => [
      경로,
      new Map([
        ...[...표].filter(([k]) => k.startsWith(열쇠(경로, ''))).map(([k, v]) => [k.slice(열쇠(경로, '').length), v] as const),
        ...[...가져온.keys()].flatMap((이름) => {
          const 항목 = 표.get(찾기(경로, 이름) ?? '');
          return 항목 === undefined ? [] : [[이름, 항목] as const];
        }),
      ]),
    ]),
  );
}

/** helpers 폴더(하위 폴더 포함) 도우미 파일 전부. 경로는 저장소 기준이다. 앞 작성이 만든 감싼 함수를 이번 도우미가 부른다 */
export function 폴더도우미글들(트리: string, 폴더: string): { 경로: string; 글: string }[] {
  const 곳 = join(트리, 'tests', 폴더, 'helpers');
  if (!existsSync(곳)) return [];
  return readdirSync(곳, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
    .map((f) => ({ 경로: posix.join('tests', 폴더, 'helpers', ...f.split(sep)), 글: readFileSync(join(곳, f), 'utf8') }));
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
