// 앱 준비 도우미 검사 — 케이스가 부르는 준비 도우미는 불러 본 기록이나 확인된 데이터 세팅 행이 있고, 도우미가 부르는 경로는 애플리케이션 가이드 · 앱 조작 맵에 있다 (도메인/작성 §3.6 "★ 앱 배우기" "앱 작성 개선" 10 · 2026-12-04 PRP-F3-01)
// 지침만 있던 동안 앱 작성 AI 는 불러 보지 않은 준비 도우미를 케이스에 넣고 가이드에 없는 경로를 짐작했다(2026-12-03 사용자 "검사도구도 있어야해")
// 도우미의 형태를 정해 두고 보면 실제 케이스를 놓친다. MTA 도우미는 계정을 첫 인자로 받고 감싼 함수로 불러 케이스 파일 78건에서 본 것이 0건이었다(2026-12-04 PRP-F3 리뷰). 도우미 코드를 읽어 API 를 부르는 것을 가린다
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import ts from 'typescript';

import { 맵읽기 } from './authoring-app-route.js';
import { 앱맵파일 } from './authoring-app-screen.js';
import { 도우미찾기, 앱기록자리 } from './authoring-app-state.js';
import { 가이드폴더 } from './authoring-guide.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

/** 준비 도우미 첫 인자 — 앱 케이스 몸통의 request · admin(어드민 키 헤더를 실은 request) */
const 준비첫인자 = new Set(['request', 'admin']);
const 읽기상한 = 8_000_000;
const 맵이름 = basename(앱맵파일('.'));
const HTTP방법 = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch']);
const 방법글자 = /^(?:GET|POST|PUT|PATCH|DELETE|HEAD)$/i;
const 경로형태 = /^(?:\/|https?:\/\/|\$\{[^}]*\}\/)/;

export interface 바뀐글 {
  경로: string;
  글: string;
}

const 줄번호 = (n: ts.Node, sf: ts.SourceFile): number => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
const 글자값 = (n: ts.Node, sf: ts.SourceFile): string | null =>
  ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : ts.isTemplateExpression(n) ? n.getText(sf).slice(1, -1) : null;

/**
 * 앱 도우미 파일이 부르는 경로. 메서드 부르기(`request.post('/…')`)에 더해 감싼 함수에 HTTP 방법 글자와 같이 넘긴 경로(`api(누구, 'POST', '/…')`) · `new URL('/…', …)` · `fetch('/…')` 도 본다.
 * 앱 도우미는 사용자 토큰을 받아 전역 fetch 를 감싼 함수로 부르기도 해서다. 웹 · API 검사가 쓰는 `부르는경로들` 은 그대로 둔다
 */
export function 앱부르는경로들(글: string): { 주소: string; 줄: number }[] {
  const sf = ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true);
  const 들: { 주소: string; 줄: number }[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
      const 인자들 = [...(n.arguments ?? [])];
      const 부름 = n.expression;
      const 첫인자만 = ts.isNewExpression(n)
        ? ts.isIdentifier(부름) && 부름.text === 'URL'
        : (ts.isPropertyAccessExpression(부름) && HTTP방법.has(부름.name.text)) || (ts.isIdentifier(부름) && 부름.text === 'fetch');
      const 방법있음 = ts.isCallExpression(n) && 인자들.some((a) => ts.isStringLiteral(a) && 방법글자.test(a.text));
      for (const a of 첫인자만 ? 인자들.slice(0, 1) : 방법있음 ? 인자들 : []) {
        const 값 = 글자값(a, sf);
        if (값 !== null && 경로형태.test(값)) 들.push({ 주소: 값, 줄: 줄번호(a, sf) });
      }
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 들;
}

/**
 * helpers 폴더에서 API 를 부르는 도우미 이름. 직접 부르는 것(전역 fetch · request/admin 의 메서드 · 경로를 넘기는 부르기)과 그런 함수를 거쳐 부르는 것이다.
 * `*.helper.ts` 가 내보내고 driver · page 를 받지 않는 것만 돌려준다. 불러 보기 명령이 디바이스 없이 부를 수 있는 것이 그것이다. 감싼 함수(`재시도(async …)`)로 내보낸 것은 못 알아본다.
 * ponytail: 함수는 이름으로만 잇는다. 다른 파일의 같은 이름 함수를 가르지 않는다. 같은 이름이 둘이 되면 import 를 따라가게 넓힌다
 */
export function API도우미들(도우미글들: readonly 바뀐글[]): Set<string> {
  const 함수들 = new Map<string, { 직접: boolean; 디바이스: boolean; 부름: Set<string> }>();
  const 내보낸: [바깥: string, 안: string][] = [];
  for (const { 경로, 글 } of 도우미글들) {
    const sf = ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true);
    const 도우미파일 = 경로.endsWith('.helper.ts');
    const 적기 = (이름: string, 함수: ts.SignatureDeclaration, 내보냄: boolean): void => {
      const 매개 = 함수.parameters.map((p) => (ts.isIdentifier(p.name) ? p.name.text : ''));
      const 부름 = new Set<string>();
      let 직접 = 앱부르는경로들(함수.getText(sf)).length > 0;
      const 걷기 = (n: ts.Node): void => {
        if (ts.isCallExpression(n)) {
          const e = n.expression;
          if (ts.isIdentifier(e) && e.text !== 'fetch') 부름.add(e.text);
          else if (ts.isIdentifier(e) || (ts.isPropertyAccessExpression(e) && HTTP방법.has(e.name.text) && ts.isIdentifier(e.expression) && 준비첫인자.has(e.expression.text))) 직접 = true;
        }
        ts.forEachChild(n, 걷기);
      };
      걷기(함수);
      const 앞 = 함수들.get(이름);
      함수들.set(이름, { 직접: 직접 || 앞?.직접 === true, 디바이스: 매개.some((m) => m === 'driver' || m === 'page') || 앞?.디바이스 === true, 부름: new Set([...(앞?.부름 ?? []), ...부름]) });
      if (내보냄 && 도우미파일) 내보낸.push([이름, 이름]);
    };
    for (const s of sf.statements) {
      const 내보냄 = ts.canHaveModifiers(s) && ts.getModifiers(s)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) === true;
      if (ts.isFunctionDeclaration(s) && s.name !== undefined) 적기(s.name.text, s, 내보냄);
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
  return new Set(내보낸.filter(([, 안]) => 부른다.has(안) && 함수들.get(안)?.디바이스 !== true).map(([바깥]) => 바깥));
}

/**
 * 케이스 파일에서 준비 도우미 부름. API 를 부르는 도우미(`API도우미들`)는 첫 인자와 상관없이 보고, 그 밖에는 첫 인자가 request · admin 인 부르기(`글만들기(request, …)`)를 본다.
 * 맨이름 부르기와 도우미 파일을 통째로 가져온 이름(`import * as 도 from './helpers/…'`)으로 부른 것(`도.글쓰기(…)`)이다. 화면 객체 메서드는 이름이 같아도 아니다
 */
export function 준비부름들(글: string, API이름들: ReadonlySet<string> = new Set()): { 이름: string; 줄: number }[] {
  const sf = ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true);
  const 통째 = new Set(
    sf.statements.flatMap((s) => {
      const 묶음 = ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier) && /\/helpers\//.test(s.moduleSpecifier.text) ? s.importClause?.namedBindings : undefined;
      return 묶음 !== undefined && ts.isNamespaceImport(묶음) ? [묶음.name.text] : [];
    }),
  );
  const 들: { 이름: string; 줄: number }[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n)) {
      const 부름 = n.expression;
      const 이름 = ts.isIdentifier(부름) ? 부름.text : ts.isPropertyAccessExpression(부름) && ts.isIdentifier(부름.expression) && 통째.has(부름.expression.text) ? 부름.name.text : null;
      const 첫 = n.arguments[0];
      if (이름 !== null && (API이름들.has(이름) || (첫 !== undefined && ts.isIdentifier(첫) && 준비첫인자.has(첫.text)))) 들.push({ 이름, 줄: 줄번호(n, sf) });
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 들;
}

/** 근거가 되는 도우미 이름 — 받은 맵의 확인된 데이터 세팅 행(괄호 앞까지) · 이번 작성의 불러 본 기록 가운데 던지지 않은 것. 해 본 기록 명령이 부른 불러 보기도 같은 기록을 남긴다 */
export function 근거도우미들(자료: string): Set<string> {
  const 이름들 = new Set<string>();
  for (const r of 맵읽기(안전히읽기(자료, 맵이름, 읽기상한) ?? '')) {
    if (r.kind === 'SETUP' && r.status === 'OK' && r.도우미 !== null) 이름들.add(r.도우미.split('(')[0]!.trim());
  }
  const 폴더 = join(자료, 앱기록자리);
  let 파일들: string[] = [];
  try {
    파일들 = readdirSync(폴더).filter((f) => f.endsWith('.json'));
  } catch {
    // 불러 본 적이 없다
  }
  for (const f of 파일들) {
    try {
      const 몸 = JSON.parse(안전히읽기(폴더, f, 1_000_000) ?? 'null') as { 함수?: unknown; 오류?: unknown } | null;
      if (typeof 몸?.함수 === 'string' && 몸.오류 === undefined) 이름들.add(몸.함수);
    } catch {
      // 깨진 기록은 근거가 아니다
    }
  }
  return 이름들;
}

/**
 * 이번에 바뀐 케이스 파일이 부르는 준비 도우미 가운데 근거가 없는 것. 도우미인가는 그 이름을 helpers/*.helper.ts 가 내보내나다 —
 * kit 부품 · 케이스 안 함수는 불러 보기 명령이 못 불러 근거를 만들 수 없어 안 본다.
 * 기준 글에 이미 있던 부르기는 앞 작성 것이라 안 본다. 파일을 조금 손봤다고 그 파일의 옛 도우미를 다 불러 보게 하지 않는다
 */
export function 근거없는준비(
  케이스들: readonly 바뀐글[],
  근거: ReadonlySet<string>,
  폴더: string,
  도우미인가: (이름: string) => boolean,
  API이름들: ReadonlySet<string> = new Set(),
  기준글들: ReadonlyMap<string, string> | null = null,
): string[] {
  // 도우미 하나는 처음 부른 자리 한 번만 짚는다. 한 번 불러 보면 다른 파일의 부르기도 풀린다
  const 짚은 = new Set<string>();
  return 케이스들.flatMap((c) => {
    const 기준글 = 기준글들?.get(c.경로);
    const 있던 = new Set(기준글 === undefined ? [] : 준비부름들(기준글, API이름들).map((b) => b.이름));
    return 준비부름들(c.글, API이름들).flatMap(({ 이름, 줄 }) => {
      if (근거.has(이름) || 있던.has(이름) || 짚은.has(이름) || !(API이름들.has(이름) || 도우미인가(이름))) return [];
      짚은.add(이름);
      return [`${c.경로}:${String(줄)} ${이름} — 불러 본 기록도 확인된 데이터 세팅 행도 없다. npx tsx scripts/authoring-app-state.ts ${폴더} ${이름} '<인자 JSON 배열>' 로 불러 본 뒤 쓴다(계정 값은 "$loginId" · "$loginPassword" 로 적는다)`];
    });
  });
}

const 동적칸 = /\*|^:|^\{.*\}$|^<.*>$|^\d+$|^[0-9a-f]{16,}$|^[0-9a-f-]{36}$/i;

/** 경로를 칸 목록으로 — 바뀌는 칸(`${…}` · `:id` · `{id}` · 숫자 · 긴 16진 · uuid)은 * 다. 앱 조작 맵 API 줄의 주소 틀(apiMap.ts API틀)과 같이 물음표 뒤는 뺀다 */
export function 경로칸(주소: string): string[] | null {
  // 앞머리가 `${base}` 인 주소는 그 뒤가 경로다
  const 길 = 주소.replace(/^\$\{[^}]*\}(?=\/)/, '').replace(/\$\{[^}]*\}/g, '*').replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0]!;
  if (!길.startsWith('/')) return null;
  return 길.split('/').filter((x) => x !== '').map((x) => (동적칸.test(x) ? '*' : x));
}

export const 같은길 = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((x, i) => x === '*' || b[i] === '*' || x === b[i]);

/** 도우미 파일이 부르는 경로 — 받는 쪽 이름(request · admin · req …)과 상관없이 HTTP 메서드의 첫 인자가 / · http · ${…}/ 로 시작하는 글자일 때만 */
export function 부르는경로들(글: string): { 주소: string; 줄: number }[] {
  const 들: { 주소: string; 줄: number }[] = [];
  for (const m of 글.matchAll(/\.\s*(?:get|post|put|patch|delete|head|fetch)\s*\(\s*(['"`])((?:\/|https?:\/\/|\$\{[^}]*\}\/)[^'"`\n]*?)\1/g)) {
    들.push({ 주소: m[2]!, 줄: 글.slice(0, m.index).split('\n').length });
  }
  return 들;
}

/** 애플리케이션 가이드 요약 · 자료 폴더 가이드 원본(첨부 글자본 포함) 글의 경로. 웹 준비 도우미 검사도 같이 쓴다 */
export function 가이드경로들(자료: string, 가이드글: string | null): string[][] {
  const 글들: string[] = 가이드글 === null ? [] : [가이드글];
  const 가이드 = 가이드폴더(자료);
  try {
    for (const f of readdirSync(가이드)) {
      const 글 = 안전히읽기(가이드, f, 읽기상한);
      if (글 !== null) 글들.push(글);
    }
  } catch {
    // 가이드 원본이 없다
  }
  const 길들 = 글들.flatMap((g) => [...g.matchAll(/(?:\b(GET|POST|PUT|PATCH|DELETE|HEAD)\s+)?(?:https?:\/\/[^\s/'"`)]+)?(\/[\w\-./:{}<>$*%]+)/g)].map((m) => ({ 메서드: m[1] !== undefined, 길: m[2]! })));
  // 가이드 글은 날짜(2026/12/04) · and/or 같은 잡음이 섞인다 — 칸 둘 이상(메서드를 앞에 적은 `POST /reset` 은 한 칸도)이고 첫 칸이 고정 글자인 것만 경로로 친다
  return 길들.flatMap(({ 메서드, 길 }) => {
    const 칸 = 경로칸(길.replace(/[.,:;)]+$/, ''));
    return 칸 !== null && (칸.length >= 2 || (메서드 && 칸.length === 1)) && 칸[0] !== '*' ? [칸] : [];
  });
}

/** 아는 경로 — 애플리케이션 가이드 경로와 앱 조작 맵 API 줄(받은 맵 · 이번 줄) */
export function 아는경로들(자료: string, 가이드글: string | null): string[][] {
  const 맵 = 맵읽기(안전히읽기(자료, 맵이름, 읽기상한) ?? '').filter((r) => r.kind === 'API').map((r) => r.action.split(' ')[1] ?? '');
  let 이번: string[] = [];
  try {
    const rows = (JSON.parse(안전히읽기(자료, 'app-route.json', 4_000_000) ?? '{}') as { rows?: { kind?: unknown; action?: unknown }[] }).rows ?? [];
    이번 = rows.filter((r) => r.kind === 'API' && typeof r.action === 'string').map((r) => String(r.action).split(' ')[1] ?? '');
  } catch {
    // 이번 줄 파일이 깨졌으면 받은 맵 · 가이드로만 본다
  }
  return [...가이드경로들(자료, 가이드글), ...[...맵, ...이번].map(경로칸).filter((x): x is string[] => x !== null && x.length > 0)];
}

/** 이번에 바뀐 도우미 파일이 부르는 경로 가운데 가이드 · 맵에 없는 것. 기준 글에 이미 있던 경로는 앞 작성 것이라 안 본다 */
export function 가이드밖경로(도우미들: readonly 바뀐글[], 아는: readonly string[][], 기준글들: ReadonlyMap<string, string> | null = null): string[] {
  return 도우미들.flatMap((d) => {
    const 기준글 = 기준글들?.get(d.경로);
    const 있던 = 기준글 === undefined ? [] : 앱부르는경로들(기준글).map((p) => 경로칸(p.주소)).filter((x): x is string[] => x !== null);
    return 앱부르는경로들(d.글).flatMap(({ 주소, 줄 }) => {
      const 칸 = 경로칸(주소);
      if (칸 === null || 아는.some((a) => 같은길(칸, a)) || 있던.some((a) => 같은길(칸, a))) return [];
      return [`${d.경로}:${String(줄)} ${주소.slice(0, 80)} — 애플리케이션 가이드에도 앱 조작 맵 API 줄에도 없는 경로다. 경로를 짐작하지 않는다. 가이드 · 맵에 있는 경로로 변경하거나 그 준비가 필요한 케이스는 보류한다`];
    });
  });
}

interface 결과 {
  이름: string;
  ok: boolean;
  줄들: string[];
  경고?: boolean;
}

/**
 * 빠른 검사 `마지막` 의 앱 준비 도우미 줄 둘. 이번에 바뀐 케이스가 부르는 준비 도우미의 근거와 바뀐 도우미가 부르는 경로다 (작성 §3.6 "★ 앱 배우기" "앱 작성 개선" 10).
 * 바뀐 파일을 못 읽으면 앞 작성 케이스 · 도우미가 섞여 건너뛴다. 기준 글을 못 읽으면 앞 작성 부르기를 못 가려 경고로만 낸다. 아는 경로가 하나도 없으면(가이드가 그림 첨부뿐) 경로 대조도 경고로만 낸다
 */
export function 앱준비결과(
  트리: string,
  바뀐: string[] | { 까닭: string } | null,
  폴더: string,
  접두사: string,
  자료: string,
  기준읽기: (경로들: string[]) => Map<string, string> | { 까닭: string },
): 결과[] {
  if (바뀐 === null || '까닭' in 바뀐) return [{ 이름: '앱 준비 도우미', ok: true, 경고: true, 줄들: [`바뀐 파일을 못 읽어 건너뛰었다${바뀐 === null ? '' : ` — ${바뀐.까닭}`}`] }];
  const 읽기 = (경로들: readonly string[]): 바뀐글[] => 경로들.filter((f) => existsSync(join(트리, f))).map((f) => ({ 경로: f, 글: readFileSync(join(트리, f), 'utf8') }));
  const 도우미폴더 = join('tests', 폴더, 'helpers');
  const 도우미인가 = (f: string): boolean => f.startsWith(`${도우미폴더}/`) && f.endsWith('.ts') && !f.endsWith('.test.ts');
  const 케이스경로 = 바뀐.filter((f) => f.startsWith(`tests/${폴더}/`) && f.endsWith('.spec.ts'));
  const 도우미경로 = 바뀐.filter(도우미인가);
  const 기준 = 기준읽기([...케이스경로, ...도우미경로]);
  const 못가림 = !(기준 instanceof Map);
  const 기준글 = 기준 instanceof Map ? 기준 : null;
  // API 를 부르는 도우미는 폴더의 도우미 전부에서 가린다. 앞 작성이 쓴 도우미를 이번 케이스가 부른다
  const 폴더도우미 = existsSync(join(트리, 도우미폴더)) ? 읽기(readdirSync(join(트리, 도우미폴더)).map((f) => join(도우미폴더, f)).filter(도우미인가)) : [];
  const 근거없음 = 근거없는준비(읽기(케이스경로), 근거도우미들(자료), 폴더, (이름) => 도우미찾기(트리, 폴더, 이름) !== null, API도우미들(폴더도우미), 기준글);
  const 가이드 = join(트리, 'docs', 'cases', `${접두사}.guide.md`);
  const 아는 = 아는경로들(자료, existsSync(가이드) ? readFileSync(가이드, 'utf8') : null);
  const 경로밖 = 가이드밖경로(읽기(도우미경로), 아는, 기준글);
  const 경로경고 = 아는.length === 0 || 못가림;
  return [
    { 이름: '앱 준비 도우미 근거', ok: 근거없음.length === 0 || 못가림, 경고: 근거없음.length > 0 && 못가림, 줄들: 근거없음 },
    { 이름: '앱 준비 도우미 경로', ok: 경로밖.length === 0 || 경로경고, 경고: 경로밖.length > 0 && 경로경고, 줄들: 경로밖 },
  ];
}
