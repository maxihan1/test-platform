// 앱 도우미 코드 읽기 — helpers 폴더에서 API 를 부르는 도우미와 도우미가 부르는 경로를 가린다 (도메인/작성 §3.6 "★ 앱 배우기" "앱 작성 개선" 10)
// 도우미의 형태를 정해 두고 보면 실제 케이스를 놓친다. MTA 도우미는 계정을 첫 인자로 받고 감싼 함수로 불러 케이스 파일 78건에서 본 것이 0건이었다(2026-12-04 PRP-F3 리뷰)
import { posix } from 'node:path';

import ts from 'typescript';

export interface 바뀐글 {
  경로: string;
  글: string;
}

/** 준비 도우미 첫 인자 — 앱 케이스 몸통의 request · admin(어드민 키 헤더를 실은 request) */
export const 준비첫인자 = new Set(['request', 'admin']);
const HTTP방법 = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch']);
const 방법글자 = /^(?:GET|POST|PUT|PATCH|DELETE|HEAD)$/i;
export const 경로형태 = /^(?:\/|https?:\/\/|\$\{[^}]*\}\/)/;

export const 파싱 = (글: string): ts.SourceFile => ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true);
export const 줄번호 = (n: ts.Node, sf: ts.SourceFile): number => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
export const 글자값 = (n: ts.Node, sf: ts.SourceFile): string | null =>
  ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : ts.isTemplateExpression(n) ? n.getText(sf).slice(1, -1) : null;

/** 그 자리에서 보이는 이름의 선언을 안쪽부터 찾는다. 매개변수 · let · var · 함수로 가려지면 못 읽는다(null) */
function 상수찾기(이름: string, 자리: ts.Node): ts.Expression | null {
  for (let p: ts.Node | undefined = 자리.parent; p !== undefined; p = p.parent) {
    if (ts.isFunctionLike(p) && p.parameters.some((a) => ts.isIdentifier(a.name) && a.name.text === 이름)) return null;
    if (!ts.isBlock(p) && !ts.isSourceFile(p)) continue;
    for (const s of p.statements) {
      if (ts.isFunctionDeclaration(s) && s.name?.text === 이름) return null;
      if (!ts.isVariableStatement(s)) continue;
      const d = s.declarationList.declarations.find((x) => ts.isIdentifier(x.name) && x.name.text === 이름);
      if (d === undefined) continue;
      return s.declarationList.flags & ts.NodeFlags.Const && d.initializer !== undefined ? d.initializer : null;
    }
  }
  return null;
}

/**
 * 주소 식의 글자 값. 글자가 아니면 보이는 const 글자(`const 경로 = '/…'`) · 글자 인자가 하나뿐인 감싼 부르기(`주소(서버, '/api/login')`) · `new URL('/…', …)` · 글자 이어 붙이기를 따라간다(2026-12-04 LEFT-F1-19).
 * 매개변수로 받은 주소나 한쪽을 못 읽는 이어 붙이기는 못 읽어 null 이다. 웹 · API 검사의 `부르는경로들` 과 앱 검사의 `앱부르는경로들` 이 같이 쓴다
 */
export function 주소값(n: ts.Expression, sf: ts.SourceFile, 깊이 = 0): string | null {
  const 글자 = 글자값(n, sf);
  if (글자 !== null || 깊이 > 5) return 글자;
  const 값 = (e: ts.Expression): string | null => 주소값(e, sf, 깊이 + 1);
  if (ts.isIdentifier(n)) {
    const 초기 = 상수찾기(n.text, n);
    return 초기 === null ? null : 값(초기);
  }
  if (ts.isParenthesizedExpression(n) || ts.isAwaitExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n)) return 값(n.expression);
  // `new URL('/…', base)` · `.href` · 인자 없는 `.toString()` 은 안쪽 주소다. 인자가 있는 메서드(join · replace)는 결과를 몰라 안 읽는다
  if (ts.isPropertyAccessExpression(n)) return 값(n.expression);
  if (ts.isNewExpression(n)) return ts.isIdentifier(n.expression) && n.expression.text === 'URL' && n.arguments?.[0] !== undefined ? 값(n.arguments[0]) : null;
  if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)) return n.arguments.length === 0 ? 값(n.expression.expression) : null;
  if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
    const 글자들 = n.arguments.map(값).filter((v): v is string => v !== null);
    return 글자들.length === 1 ? 글자들[0]! : null;
  }
  if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const 왼 = 값(n.left);
    const 오른 = 값(n.right);
    return 왼 === null || 오른 === null ? null : 왼 + 오른;
  }
  return null;
}

// Map · URLSearchParams · Headers 도 get · delete 를 가져 `토큰들.get('/x/y')` 를 경로로 읽었다. 받는 객체가 그런 것으로 보이면 안 본다(2026-12-04 LEFT-F1-34).
// 보이는 const 가 `new Map(…)` 같은 것이거나 속성 이름이 headers · searchParams 같은 것일 때다. 그 밖(api · ctx · this.request)은 전처럼 본다
const 맵메서드 = new Set(['get', 'delete']);
const 맵생성자 = /^(?:Map|WeakMap|Set|URLSearchParams|Headers|FormData)$/;
const 맵속성 = /^(?:headers|searchParams|params|query|cookies)$/;
function API아닌받는것(받는: ts.Expression): boolean {
  if (ts.isPropertyAccessExpression(받는)) return 맵속성.test(받는.name.text);
  if (!ts.isIdentifier(받는)) return false;
  const 초기 = 상수찾기(받는.text, 받는);
  return 초기 !== null && ts.isNewExpression(초기) && ts.isIdentifier(초기.expression) && 맵생성자.test(초기.expression.text);
}

/** `토큰들.get(…)` 처럼 Map · Headers 같은 것의 get · delete 부르기. 웹 · API 검사의 `부르는경로들` 도 같이 쓴다(2026-12-04 LEFT-F1-39) */
export const API아닌부르기 = (e: ts.PropertyAccessExpression): boolean => 맵메서드.has(e.name.text) && API아닌받는것(e.expression);

/**
 * 앱 도우미 · 케이스 파일이 부르는 경로. 메서드 부르기(`request.post('/…')`) · `new URL('/…', …)` · `fetch('/…')` 의 첫 인자와,
 * 감싼 함수에 넘긴 경로다. 감싼 함수는 HTTP 방법 글자를 같이 넘긴 부르기(`api(누구, 'POST', '/…')`)와 API 를 부른다고 가린 함수(`API함수들` — `부르기(통, '/auth/sign_in')`)다.
 * 앱 도우미는 사용자 토큰을 받아 전역 fetch 를 감싼 함수로 부르기도 해서다. 경로 글자는 `주소값` 으로 읽어 const · 이어 붙이기도 따라간다
 */
export function 앱부르는경로들(글: string, API함수들: ReadonlySet<string> = new Set()): { 주소: string; 줄: number }[] {
  const sf = 파싱(글);
  const 들: { 주소: string; 줄: number }[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
      const 인자들 = [...(n.arguments ?? [])];
      const 부름 = n.expression;
      const 메서드 = ts.isPropertyAccessExpression(부름) && HTTP방법.has(부름.name.text) && !API아닌부르기(부름);
      const 첫인자만 = ts.isNewExpression(n) ? ts.isIdentifier(부름) && 부름.text === 'URL' : 메서드 || (ts.isIdentifier(부름) && 부름.text === 'fetch');
      const 감싼함수 = ts.isCallExpression(n) && ((ts.isIdentifier(부름) && API함수들.has(부름.text)) || 인자들.some((a) => ts.isStringLiteral(a) && 방법글자.test(a.text)));
      for (const a of 첫인자만 ? 인자들.slice(0, 1) : 감싼함수 ? 인자들 : []) {
        // `fetch(new URL('/…'))` 의 new URL 은 따로 센다
        if (ts.isNewExpression(a)) continue;
        const 값 = 주소값(a, sf);
        if (값 !== null && 경로형태.test(값)) 들.push({ 주소: 값, 줄: 줄번호(a, sf) });
      }
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 들;
}

/** 매개변수 타입이 화면 객체(pages · components)나 패키지(kit · webdriverio)에서 가져온 이름이면 디바이스 객체다. request 타입은 아니다 */
function 디바이스타입(타입: ts.TypeNode | undefined, 가져온: ReadonlyMap<string, string>): boolean {
  if (타입 === undefined || /APIRequestContext/.test(타입.getText())) return false;
  let 맞음 = false;
  const 걷기 = (n: ts.Node): void => {
    const 온곳 = ts.isTypeReferenceNode(n) && ts.isIdentifier(n.typeName) ? 가져온.get(n.typeName.text) : undefined;
    if (온곳 !== undefined && (!온곳.startsWith('.') || /\/(?:pages|components)\//.test(온곳))) 맞음 = true;
    ts.forEachChild(n, 걷기);
  };
  걷기(타입);
  return 맞음;
}

export interface 읽은도우미 {
  /** 근거를 보는 도우미. `*.helper.ts` 가 내보내고 API 를 부르며 디바이스 없이 부를 수 있는 것이다. 한 파일에서라도 그러면 든다 */
  대상: Set<string>;
  /** API 를 부르는 함수 전부(안 내보낸 것 포함). 이 함수에 넘긴 경로를 본다 */
  부른다: Set<string>;
  /** 디바이스 객체(driver · page · 화면 객체)를 받는 함수. 불러 보기 명령이 못 부른다 */
  디바이스: Set<string>;
  /** 두 도우미 파일이 같은 이름을 내보내는데 한쪽만 대상인 이름 → 대상인 파일들. 케이스가 어느 파일에서 가져왔나로 가른다(`준비부름들`) */
  갈린: Map<string, Set<string>>;
}

/** 상대 경로 import 가 가리키는 파일(저장소 기준 · `.ts`). 패키지 import 는 null */
export const 가져온파일 = (경로: string, 곳: string): string | null =>
  곳.startsWith('.') ? `${posix.join(posix.dirname(경로), 곳).replace(/\.(?:js|ts)$/, '')}.ts` : null;

/**
 * helpers 폴더의 도우미 코드를 읽어 API 를 부르는 함수를 가린다. 직접 부르는 것(전역 fetch · request/admin 의 메서드)과 그런 함수를 거쳐 부르는 것이다.
 * 돌려주는 함수 안의 부르기는 세지 않는다. 그 도우미를 불러도 API 는 안 불린다(`로그인된채켜기` 가 돌려주는 함수). 감싼 함수(`재시도(async …)`)로 내보낸 것은 못 알아본다.
 * 함수는 파일마다 따로 적고 부르기는 같은 파일 선언 → 상대 경로 import 순서로 잇는다. 둘 다 아니면(import 없이 부름) 이름이 같은 함수에 잇는다.
 * 두 파일이 같은 이름을 내보내도 디바이스 것과 API 것이 섞이지 않는다(MTA `글읽기` 는 `app.helper.ts` 가 driver 를, `api.helper.ts` 가 계정을 받았다 · 2026-12-04 LEFT-F1-34)
 */
export function 도우미읽기(도우미글들: readonly 바뀐글[]): 읽은도우미 {
  const 열쇠 = (파일: string, 이름: string): string => `${파일}\0${이름}`;
  const 이름만 = (k: string): string => k.slice(k.indexOf('\0') + 1);
  const 함수들 = new Map<string, { 파일: string; 직접: boolean; 부름: Set<string> }>();
  const 디바이스 = new Set<string>();
  const 내보낸: [파일: string, 바깥: string, 안: string][] = [];
  const 가져온들 = new Map<string, Map<string, { 파일: string | null; 원래: string }>>();
  for (const { 경로, 글 } of 도우미글들) {
    const sf = 파싱(글);
    const 도우미파일 = 경로.endsWith('.helper.ts');
    const 가져온 = new Map<string, string>();
    const 가져온함수 = new Map<string, { 파일: string | null; 원래: string }>();
    가져온들.set(경로, 가져온함수);
    const 적기 = (이름: string, 함수: ts.SignatureDeclaration, 내보냄: boolean): void => {
      const 부름 = new Set<string>();
      let 직접 = false;
      const 걷기 = (n: ts.Node): void => {
        if (n !== 함수 && (ts.isArrowFunction(n) || ts.isFunctionExpression(n)) && (ts.isReturnStatement(n.parent) || (ts.isArrowFunction(n.parent) && n.parent.body === n))) return;
        if (ts.isCallExpression(n)) {
          const e = n.expression;
          if (ts.isIdentifier(e) && e.text !== 'fetch') 부름.add(e.text);
          else if (ts.isIdentifier(e) || (ts.isPropertyAccessExpression(e) && HTTP방법.has(e.name.text) && ts.isIdentifier(e.expression) && 준비첫인자.has(e.expression.text))) 직접 = true;
        }
        ts.forEachChild(n, 걷기);
      };
      걷기(함수);
      const k = 열쇠(경로, 이름);
      const 앞 = 함수들.get(k);
      함수들.set(k, { 파일: 경로, 직접: 직접 || 앞?.직접 === true, 부름: new Set([...(앞?.부름 ?? []), ...부름]) });
      const 받는이름 = (p: ts.ParameterDeclaration): string => (ts.isIdentifier(p.name) ? p.name.text : '');
      if (함수.parameters.some((p) => 받는이름(p) === 'driver' || 받는이름(p) === 'page' || (!준비첫인자.has(받는이름(p)) && 디바이스타입(p.type, 가져온)))) 디바이스.add(k);
      if (내보냄 && 도우미파일) 내보낸.push([경로, 이름, 이름]);
    };
    for (const s of sf.statements) {
      const 내보냄 = ts.canHaveModifiers(s) && ts.getModifiers(s)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) === true;
      if (ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier)) {
        const 묶음 = s.importClause?.namedBindings;
        const 곳 = s.moduleSpecifier.text;
        if (s.importClause?.name !== undefined) 가져온.set(s.importClause.name.text, 곳);
        if (묶음 !== undefined && ts.isNamedImports(묶음)) {
          for (const e of 묶음.elements) {
            가져온.set(e.name.text, 곳);
            가져온함수.set(e.name.text, { 파일: 가져온파일(경로, 곳), 원래: (e.propertyName ?? e.name).text });
          }
        }
      } else if (ts.isFunctionDeclaration(s) && s.name !== undefined) 적기(s.name.text, s, 내보냄);
      else if (ts.isVariableStatement(s)) {
        for (const d of s.declarationList.declarations) {
          if (ts.isIdentifier(d.name) && d.initializer !== undefined && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer))) 적기(d.name.text, d.initializer, 내보냄);
        }
      } else if (도우미파일 && ts.isExportDeclaration(s) && s.moduleSpecifier === undefined && s.exportClause !== undefined && ts.isNamedExports(s.exportClause)) {
        for (const e of s.exportClause.elements) 내보낸.push([경로, e.name.text, (e.propertyName ?? e.name).text]);
      }
    }
  }
  // 부르기 잇기 — 같은 파일 선언 → 가져온 파일의 선언 → (가져온 곳을 모르면) 같은 이름 전부. 패키지에서 가져온 이름은 도우미가 아니다
  const 잇기 = (파일: string, 이름: string): string[] => {
    if (함수들.has(열쇠(파일, 이름))) return [열쇠(파일, 이름)];
    const 온 = 가져온들.get(파일)?.get(이름);
    if (온 !== undefined && 온.파일 === null) return [];
    if (온?.파일 != null && 함수들.has(열쇠(온.파일, 온.원래))) return [열쇠(온.파일, 온.원래)];
    const 찾을 = 온?.원래 ?? 이름;
    return [...함수들.keys()].filter((k) => 이름만(k) === 찾을);
  };
  const 부른열쇠 = new Set([...함수들].filter(([, f]) => f.직접).map(([k]) => k));
  for (let 늘었다 = true; 늘었다; ) {
    늘었다 = false;
    for (const [k, f] of 함수들) {
      if (!부른열쇠.has(k) && [...f.부름].some((b) => 잇기(f.파일, b).some((x) => 부른열쇠.has(x)))) {
        부른열쇠.add(k);
        늘었다 = true;
      }
    }
  }
  const 대상인 = 내보낸.map(([파일, 바깥, 안]) => ({ 파일, 바깥, 맞음: 부른열쇠.has(열쇠(파일, 안)) && !디바이스.has(열쇠(파일, 안)) }));
  const 갈린 = new Map<string, Set<string>>();
  for (const 이름 of new Set(대상인.map((x) => x.바깥))) {
    const 들 = 대상인.filter((x) => x.바깥 === 이름);
    if (들.some((x) => x.맞음) && 들.some((x) => !x.맞음)) 갈린.set(이름, new Set(들.filter((x) => x.맞음).map((x) => x.파일)));
  }
  return {
    대상: new Set(대상인.filter((x) => x.맞음).map((x) => x.바깥)),
    부른다: new Set([...부른열쇠].map(이름만)),
    디바이스: new Set([...디바이스].map(이름만)),
    갈린,
  };
}

/** helpers 폴더에서 근거를 보는 API 도우미 이름 */
export const API도우미들 = (도우미글들: readonly 바뀐글[]): Set<string> => 도우미읽기(도우미글들).대상;

/**
 * 케이스 파일에서 준비 도우미 부름. API 를 부르는 도우미(`API도우미들`)는 첫 인자와 상관없이 보고, 그 밖에는 첫 인자가 request · admin 인 부르기(`글만들기(request, …)`)를 본다.
 * 맨이름 부르기 · 이름을 변경해 가져온 것(`import { 글쓰기 as 글 }`) · 도우미 파일을 통째로 가져온 이름(`import * as 도`)으로 부른 것(`도.글쓰기(…)`)이다. 화면 객체 메서드는 이름이 같아도 아니다.
 * `갈린` 이름(두 도우미 파일이 내보내고 한쪽만 대상)은 케이스 `경로` 에서 import 가 가리키는 파일이 대상 쪽일 때만 본다. 가져온 곳을 모르면 안 본다.
 * `확인빼기` 면 verify · expect 인자 안에서 부른 것은 뺀다(데이터 세팅 줄 검사 — 확인용 읽기에 세팅 줄을 요구하지 않게)
 */
export function 준비부름들(
  글: string,
  API이름들: ReadonlySet<string> = new Set(),
  갈린: ReadonlyMap<string, ReadonlySet<string>> = new Map(),
  경로 = '',
  확인빼기 = false,
): { 이름: string; 줄: number }[] {
  const sf = 파싱(글);
  const 통째 = new Map<string, string | null>();
  const 원래이름 = new Map<string, string>();
  const 온파일 = new Map<string, string | null>();
  for (const s of sf.statements) {
    if (!ts.isImportDeclaration(s) || !ts.isStringLiteral(s.moduleSpecifier) || !/\/helpers\//.test(s.moduleSpecifier.text)) continue;
    const 묶음 = s.importClause?.namedBindings;
    if (묶음 === undefined) continue;
    const 파일 = 가져온파일(경로, s.moduleSpecifier.text);
    if (ts.isNamespaceImport(묶음)) 통째.set(묶음.name.text, 파일);
    else {
      for (const e of 묶음.elements) {
        if (e.propertyName !== undefined) 원래이름.set(e.name.text, e.propertyName.text);
        온파일.set(e.name.text, 파일);
      }
    }
  }
  const 들: { 이름: string; 줄: number }[] = [];
  const 걷기 = (n: ts.Node): void => {
    // 확인빼기면 verify · expect 인자 안의 부르기(확인용 읽기)는 준비가 아니라 안 본다
    if (확인빼기 && ts.isCallExpression(n) && ts.isIdentifier(n.expression) && (n.expression.text === 'verify' || n.expression.text === 'expect')) return;
    if (ts.isCallExpression(n)) {
      const 부름 = n.expression;
      const 통 = ts.isPropertyAccessExpression(부름) && ts.isIdentifier(부름.expression) && 통째.has(부름.expression.text) ? 부름.expression.text : null;
      const 적힌 = ts.isIdentifier(부름) ? 부름.text : 통 !== null ? (부름 as ts.PropertyAccessExpression).name.text : null;
      const 이름 = 적힌 === null ? null : (원래이름.get(적힌) ?? 적힌);
      const 첫 = n.arguments[0];
      const 파일 = 통 !== null ? 통째.get(통) : 적힌 === null ? null : 온파일.get(적힌);
      const 다른쪽 = 이름 !== null && 갈린.has(이름) && !(파일 != null && 갈린.get(이름)!.has(파일));
      if (이름 !== null && !다른쪽 && (API이름들.has(이름) || (첫 !== undefined && ts.isIdentifier(첫) && 준비첫인자.has(첫.text)))) 들.push({ 이름, 줄: 줄번호(n, sf) });
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 들;
}
