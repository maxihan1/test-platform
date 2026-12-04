// 앱 도우미 코드 읽기 — helpers 폴더에서 API 를 부르는 도우미와 도우미가 부르는 경로를 가린다 (도메인/작성 §3.6 "★ 앱 배우기" "앱 작성 개선" 10)
// 도우미의 형태를 정해 두고 보면 실제 케이스를 놓친다. MTA 도우미는 계정을 첫 인자로 받고 감싼 함수로 불러 케이스 파일 78건에서 본 것이 0건이었다(2026-12-04 PRP-F3 리뷰)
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

/**
 * 앱 도우미 파일이 부르는 경로. 메서드 부르기(`request.post('/…')`) · `new URL('/…', …)` · `fetch('/…')` 의 첫 인자와,
 * 감싼 함수에 넘긴 경로다. 감싼 함수는 HTTP 방법 글자를 같이 넘긴 부르기(`api(누구, 'POST', '/…')`)와 API 를 부른다고 가린 함수(`API함수들` — `부르기(통, '/auth/sign_in')`)다.
 * 앱 도우미는 사용자 토큰을 받아 전역 fetch 를 감싼 함수로 부르기도 해서다. 웹 · API 검사가 쓰는 `부르는경로들` 은 그대로 둔다
 */
export function 앱부르는경로들(글: string, API함수들: ReadonlySet<string> = new Set()): { 주소: string; 줄: number }[] {
  const sf = 파싱(글);
  const 들: { 주소: string; 줄: number }[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
      const 인자들 = [...(n.arguments ?? [])];
      const 부름 = n.expression;
      const 첫인자만 = ts.isNewExpression(n)
        ? ts.isIdentifier(부름) && 부름.text === 'URL'
        : (ts.isPropertyAccessExpression(부름) && HTTP방법.has(부름.name.text)) || (ts.isIdentifier(부름) && 부름.text === 'fetch');
      const 감싼함수 = ts.isCallExpression(n) && ((ts.isIdentifier(부름) && API함수들.has(부름.text)) || 인자들.some((a) => ts.isStringLiteral(a) && 방법글자.test(a.text)));
      for (const a of 첫인자만 ? 인자들.slice(0, 1) : 감싼함수 ? 인자들 : []) {
        const 값 = 글자값(a, sf);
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
  /** 근거를 보는 도우미. `*.helper.ts` 가 내보내고 API 를 부르며 디바이스 없이 부를 수 있는 것이다 */
  대상: Set<string>;
  /** API 를 부르는 함수 전부(안 내보낸 것 포함). 이 함수에 넘긴 경로를 본다 */
  부른다: Set<string>;
  /** 디바이스 객체(driver · page · 화면 객체)를 받는 함수. 불러 보기 명령이 못 부른다 */
  디바이스: Set<string>;
}

/**
 * helpers 폴더의 도우미 코드를 읽어 API 를 부르는 함수를 가린다. 직접 부르는 것(전역 fetch · request/admin 의 메서드)과 그런 함수를 거쳐 부르는 것이다.
 * 돌려주는 함수 안의 부르기는 세지 않는다. 그 도우미를 불러도 API 는 안 불린다(`로그인된채켜기` 가 돌려주는 함수). 감싼 함수(`재시도(async …)`)로 내보낸 것은 못 알아본다.
 * ponytail: 함수는 이름으로만 잇는다. 다른 파일의 같은 이름 함수를 가르지 않는다. 같은 이름이 둘이 되면 import 를 따라가게 넓힌다
 */
export function 도우미읽기(도우미글들: readonly 바뀐글[]): 읽은도우미 {
  const 함수들 = new Map<string, { 직접: boolean; 부름: Set<string> }>();
  const 디바이스 = new Set<string>();
  const 내보낸: [바깥: string, 안: string][] = [];
  for (const { 경로, 글 } of 도우미글들) {
    const sf = 파싱(글);
    const 도우미파일 = 경로.endsWith('.helper.ts');
    const 가져온 = new Map<string, string>();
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
      const 앞 = 함수들.get(이름);
      함수들.set(이름, { 직접: 직접 || 앞?.직접 === true, 부름: new Set([...(앞?.부름 ?? []), ...부름]) });
      const 받는이름 = (p: ts.ParameterDeclaration): string => (ts.isIdentifier(p.name) ? p.name.text : '');
      if (함수.parameters.some((p) => 받는이름(p) === 'driver' || 받는이름(p) === 'page' || (!준비첫인자.has(받는이름(p)) && 디바이스타입(p.type, 가져온)))) 디바이스.add(이름);
      if (내보냄 && 도우미파일) 내보낸.push([이름, 이름]);
    };
    for (const s of sf.statements) {
      const 내보냄 = ts.canHaveModifiers(s) && ts.getModifiers(s)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) === true;
      if (ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier)) {
        const 묶음 = s.importClause?.namedBindings;
        if (s.importClause?.name !== undefined) 가져온.set(s.importClause.name.text, s.moduleSpecifier.text);
        if (묶음 !== undefined && ts.isNamedImports(묶음)) for (const e of 묶음.elements) 가져온.set(e.name.text, s.moduleSpecifier.text);
      } else if (ts.isFunctionDeclaration(s) && s.name !== undefined) 적기(s.name.text, s, 내보냄);
      else if (ts.isVariableStatement(s)) {
        for (const d of s.declarationList.declarations) {
          if (ts.isIdentifier(d.name) && d.initializer !== undefined && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer))) 적기(d.name.text, d.initializer, 내보냄);
        }
      } else if (도우미파일 && ts.isExportDeclaration(s) && s.moduleSpecifier === undefined && s.exportClause !== undefined && ts.isNamedExports(s.exportClause)) {
        for (const e of s.exportClause.elements) 내보낸.push([e.name.text, (e.propertyName ?? e.name).text]);
      }
    }
  }
  const 부른다 = new Set([...함수들].filter(([, f]) => f.직접).map(([이름]) => 이름));
  for (let 늘었다 = true; 늘었다; ) {
    늘었다 = false;
    for (const [이름, f] of 함수들) {
      if (!부른다.has(이름) && [...f.부름].some((b) => 부른다.has(b))) {
        부른다.add(이름);
        늘었다 = true;
      }
    }
  }
  return { 대상: new Set(내보낸.filter(([, 안]) => 부른다.has(안) && !디바이스.has(안)).map(([바깥]) => 바깥)), 부른다, 디바이스 };
}

/** helpers 폴더에서 근거를 보는 API 도우미 이름 */
export const API도우미들 = (도우미글들: readonly 바뀐글[]): Set<string> => 도우미읽기(도우미글들).대상;

/**
 * 케이스 파일에서 준비 도우미 부름. API 를 부르는 도우미(`API도우미들`)는 첫 인자와 상관없이 보고, 그 밖에는 첫 인자가 request · admin 인 부르기(`글만들기(request, …)`)를 본다.
 * 맨이름 부르기 · 이름을 변경해 가져온 것(`import { 글쓰기 as 글 }`) · 도우미 파일을 통째로 가져온 이름(`import * as 도`)으로 부른 것(`도.글쓰기(…)`)이다. 화면 객체 메서드는 이름이 같아도 아니다
 */
export function 준비부름들(글: string, API이름들: ReadonlySet<string> = new Set()): { 이름: string; 줄: number }[] {
  const sf = 파싱(글);
  const 통째 = new Set<string>();
  const 원래이름 = new Map<string, string>();
  for (const s of sf.statements) {
    const 묶음 = ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier) && /\/helpers\//.test(s.moduleSpecifier.text) ? s.importClause?.namedBindings : undefined;
    if (묶음 === undefined) continue;
    if (ts.isNamespaceImport(묶음)) 통째.add(묶음.name.text);
    else for (const e of 묶음.elements) if (e.propertyName !== undefined) 원래이름.set(e.name.text, e.propertyName.text);
  }
  const 들: { 이름: string; 줄: number }[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n)) {
      const 부름 = n.expression;
      const 적힌 = ts.isIdentifier(부름) ? 부름.text : ts.isPropertyAccessExpression(부름) && ts.isIdentifier(부름.expression) && 통째.has(부름.expression.text) ? 부름.name.text : null;
      const 이름 = 적힌 === null ? null : (원래이름.get(적힌) ?? 적힌);
      const 첫 = n.arguments[0];
      if (이름 !== null && (API이름들.has(이름) || (첫 !== undefined && ts.isIdentifier(첫) && 준비첫인자.has(첫.text)))) 들.push({ 이름, 줄: 줄번호(n, sf) });
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 들;
}
