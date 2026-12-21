// 케이스 파일이 가져오는 화면 파일과 그 파일의 화면 주소 값으로 지도 ②(케이스 ↔ 화면 파일 ↔ 화면 주소)를 다시 채운다 (카탈로그 §3.1 「지도」)

import { readFile } from 'node:fs/promises';
import { join, posix, sep } from 'node:path';

import type { CaseSpec } from '@platform/kit';
import type { Pool } from 'pg';
import ts from 'typescript';

import { 프로시저읽기 } from './procedure.js';

export interface 화면줄 {
  tcId: string;
  file: string;
  screenUrl: string | null;
  /** 화면 파일 클래스 이름(`게시판목록화면`) — 목록이 주소 · 영문 파일 이름 대신 보인다 (PRD-F9-18) */
  name: string | null;
  /** 화면 파일 안 이동이 여는 다른 주소 틀(`/board/:n/edit`) — 미검증 화면 셈이 화면 주소와 같이 본다 (WEB-F6-03) */
  openUrls: string[];
}

// helpers/ 는 넣지 않는다 — 로그인 · 계정 · 데이터 도구는 거의 모든 케이스가 써서, 넣으면 「모든 케이스가 그 화면에 닿는다」가 된다 (작성 §3.6 「지도」).
// 경로는 E2E 판별(steps.ts)처럼 앞뒤로 못 박는다 — `../` 로 남의 폴더 파일을 끌어와도 지도에 안 든다
const 화면파일 = /^\.\/((?:pages\/[a-z][a-z0-9-]{0,40}\.page)|(?:components\/[a-z][a-z0-9-]{0,40}\.component))(?:\.js)?$/;

function 타입만인가(clause: ts.ImportClause | undefined): boolean {
  if (clause === undefined) return false;
  if (clause.isTypeOnly) return true;
  const 묶음 = clause.namedBindings;
  // `import { type 화면 }` 처럼 이름마다 type 을 단 것도 값은 하나도 안 가져온다
  return clause.name === undefined && 묶음 !== undefined && ts.isNamedImports(묶음) && 묶음.elements.length > 0 && 묶음.elements.every((e) => e.isTypeOnly);
}

// 가져온 이름마다 그 화면 파일(케이스 파일 자리 기준 `pages/<이름>.page.ts`). 타입만 가져오면 화면을 건드리지 않는다
function 가져온이름(sf: ts.SourceFile): Map<string, string> {
  const 이름 = new Map<string, string>();
  for (const stmt of sf.statements) {
    if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier) || 타입만인가(stmt.importClause)) continue;
    const m = 화면파일.exec(stmt.moduleSpecifier.text);
    if (m === null) continue;
    const 파일 = `${m[1]}.ts`;
    const 절 = stmt.importClause;
    const 묶음 = 절?.namedBindings;
    const 들 = [
      ...(절?.name === undefined ? [] : [절.name.text]),
      ...(묶음 === undefined ? [] : ts.isNamedImports(묶음) ? 묶음.elements.filter((e) => !e.isTypeOnly).map((e) => e.name.text) : [묶음.name.text]),
    ];
    // 이름 없이 가져온 것(`import './pages/a.page.js'`)도 파일은 센다 — 글에 나올 수 없는 이름으로 넣어 둔다
    for (const n of 들.length > 0 ? 들 : [`\0${파일}`]) 이름.set(n, 파일);
  }
  return 이름;
}

/** 케이스 파일이 가져오는 화면 파일(케이스 파일 자리 기준 `pages/<이름>.page.ts`). 타입만 가져오면 화면을 건드리지 않는다 */
export function 가져온화면파일(케이스글: string): string[] {
  return [...new Set(가져온이름(ts.createSourceFile('case.spec.ts', 케이스글, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS)).values())];
}

// 선언이 묶는 이름들 — `const a = …` · `const { a, b } = …` · `const [a] = …`
function 묶인이름(n: ts.BindingName): string[] {
  return ts.isIdentifier(n) ? [n.text] : n.elements.flatMap((e) => (ts.isBindingElement(e) ? 묶인이름(e.name) : []));
}

/**
 * 프로시저 파일의 케이스마다(cases 차례대로) 그 케이스의 자기 구간(케이스 앞 문 + test.case)에서 쓴 화면 파일 (카탈로그 §3.1 「케이스 구간」).
 * 파일 단위로 이으면 프로시저의 모든 케이스가 모든 화면에 붙어 호환성의 화면 덮기 고르기가 흐려진다.
 * 가져온 이름뿐 아니라 그 이름이 든 식으로 만든 변수 · 함수의 이름도 그 화면을 가리킨다(`const 글쓰기 = await 글쓰기화면.열기(driver)` 뒤의 `글쓰기.게시()`).
 * `const 글쓰기 = new 글쓰기화면(driver)` 처럼 만들어 두기만 한 줄은 쓴 것이 아니다 — 그 객체를 쓴 구간이 그 화면을 지난다.
 * 정리(test.cleanup)에서만 쓰는 화면은 어느 케이스에도 안 잇는다.
 * 프로시저 파일이 아니거나 구간을 못 가르면 null 이다. 가져온 화면 가운데 쓴 자리를 하나도 못 찾은 것이 있어도 null 이다 —
 * 이름을 따라가지 못한 것이라 부르는 쪽이 옛 형태처럼 파일이 가져온 것 전부를 잇는다(빠뜨리느니 넓게 잇는다)
 */
export function 구간별화면파일(글: string): string[][] | null {
  const sf = ts.createSourceFile('case.spec.ts', 글, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const 읽은 = 프로시저읽기(sf);
  if (읽은 === null || 읽은.구간 === null) return null;
  const 가져온 = 가져온이름(sf);
  const 닿는 = new Map<string, Set<string>>([...가져온].map(([이름, 파일]) => [이름, new Set([파일])]));
  const 만든줄 = new Set<ts.Node>();
  const 든파일 = (n: ts.Node, 모음 = new Set<string>()): Set<string> => {
    if (만든줄.has(n)) return 모음;
    // 점 뒤 이름(`화면.게시`)은 속성이지 가져온 이름이 아니다
    if (ts.isIdentifier(n) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n)) for (const 파일 of 닿는.get(n.text) ?? []) 모음.add(파일);
    n.forEachChild((c) => void 든파일(c, 모음));
    return 모음;
  };
  const 번지기 = (n: ts.Node): void => {
    const [이름들, 값] =
      ts.isVariableDeclaration(n) && n.initializer !== undefined ? [묶인이름(n.name), n.initializer]
        : ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isIdentifier(n.left) ? [[n.left.text], n.right]
          : ts.isFunctionDeclaration(n) && n.name !== undefined && n.body !== undefined ? [[n.name.text], n.body]
            : [[], undefined];
    if (값 !== undefined) {
      const 파일 = 든파일(값);
      for (const 이름 of 파일.size === 0 ? [] : 이름들) 닿는.set(이름, new Set([...(닿는.get(이름) ?? []), ...파일]));
      if (ts.isVariableDeclaration(n) && ts.isNewExpression(값) && ts.isIdentifier(값.expression) && 가져온.has(값.expression.text)) 만든줄.add(n);
    }
    n.forEachChild(번지기);
  };
  // 두 번 돈다 — 뒤에서 선언한 함수가 앞에서 만든 객체를 쓰는 것까지 번지게
  번지기(sf);
  번지기(sf);
  const 구간별 = 읽은.구간.map((c) => [...c.준비, c.부름].reduce((모음, 문) => 든파일(문, 모음), new Set<string>()));
  const 찾은 = new Set([...구간별.flatMap((쓴) => [...쓴]), ...읽은.정리.flatMap((문) => [...든파일(문)])]);
  return [...가져온.values()].every((파일) => 찾은.has(파일)) ? 구간별.map((쓴) => [...쓴]) : null;
}

/** 화면 파일 클래스의 `static readonly 주소 = '/cart'` 값. 글자 그대로가 아니면(계산식) 모른다 — 짐작한 주소로 잇느니 비워 둔다 */
export function 화면주소(화면글: string): string | null {
  const sf = ts.createSourceFile('screen.page.ts', 화면글, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
  for (const stmt of sf.statements) {
    if (!ts.isClassDeclaration(stmt)) continue;
    for (const m of stmt.members) {
      if (
        ts.isPropertyDeclaration(m) &&
        ts.isIdentifier(m.name) &&
        m.name.text === '주소' &&
        (ts.getCombinedModifierFlags(m) & ts.ModifierFlags.Static) !== 0 &&
        m.initializer !== undefined &&
        (ts.isStringLiteral(m.initializer) || ts.isNoSubstitutionTemplateLiteral(m.initializer))
      ) {
        return m.initializer.text;
      }
    }
  }
  return null;
}

/**
 * 화면 파일 안 이동(`page.goto`)이 여는 주소 틀 — 글자 그대로이거나 `${…}` 자리를 `:n` 으로 바꾼 템플릿, `/` 로 시작하는 것만. 조건식은 두 분기 다.
 * `수정열기` 의 `/board/${번호}/edit` 처럼 화면 파일 하나가 여는 두 번째 화면이다. 앞이 계산식(`${화면.주소}?…`)이면 짐작하지 않고 뺀다 (도메인/작성 §3.6 「세는 방식」)
 */
export function 여는주소들(화면글: string): string[] {
  const sf = ts.createSourceFile('screen.page.ts', 화면글, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const 모음 = new Set<string>();
  const 값 = (n: ts.Expression): void => {
    if (ts.isParenthesizedExpression(n)) return 값(n.expression);
    if (ts.isConditionalExpression(n)) {
      값(n.whenTrue);
      값(n.whenFalse);
      return;
    }
    const 글 =
      ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text
        : ts.isTemplateExpression(n) ? n.head.text + n.templateSpans.map((s) => `:n${s.literal.text}`).join('')
          : null;
    if (글?.startsWith('/') === true) 모음.add(글);
  };
  const 훑기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'goto' && n.arguments[0] !== undefined) 값(n.arguments[0]);
    ts.forEachChild(n, 훑기);
  };
  훑기(sf);
  // 게임 화면 파일은 주소가 장면(`game:CharSelect` — 창 경로가 붙기도 한다)이고 케이스가 보는 것은 장면 뿌리부터 적은 파일 안 요소 주소다.
  // 찾은 화면 열쇠가 장면과 요소를 이은 형태라 장면 부분만 떼어 잇고, 크롤 열쇠처럼 같은 이름 형제 순번(`[0]`)을 뗀다.
  // 장면 주소만으로 그 아래를 다 덮지 않는다 — 로비 케이스 하나가 로비 전체를 덮는다. 계산식 · `/` 한 글자 · `//` 찾기 식은 짐작하지 않고 뺀다 (도메인/작성 §3.6 「세는 방식」)
  const 장면 = /^game:[^/]+/.exec(화면주소(화면글) ?? '')?.[0];
  if (장면 !== undefined) {
    // 파일 맨 위 문자열 상수만 이은 템플릿(`${책}/Chapter01`)은 글자 그대로와 같다. 상수를 잇지 않으면 그 요소가 든 창(가이드북 장)이 미커버로 남는다(2026-12-07 CAT)
    const 상수 = new Map<string, ts.Expression>();
    for (const s of sf.statements) {
      if (!ts.isVariableStatement(s) || (s.declarationList.flags & ts.NodeFlags.Const) === 0) continue;
      for (const d of s.declarationList.declarations) if (ts.isIdentifier(d.name) && d.initializer !== undefined) 상수.set(d.name.text, d.initializer);
    }
    // 함수 인자나 안쪽 선언이 같은 이름을 쓰면 그 상수가 아니다
    const 가려짐 = (id: ts.Identifier): boolean => {
      const 같은이름 = (d: ts.VariableDeclaration | ts.ParameterDeclaration) => ts.isIdentifier(d.name) && d.name.text === id.text;
      for (let p: ts.Node | undefined = id.parent; p !== undefined && !ts.isSourceFile(p); p = p.parent) {
        if (ts.isFunctionLike(p) && p.parameters.some(같은이름)) return true;
        if (ts.isBlock(p) && p.statements.some((s) => ts.isVariableStatement(s) && s.declarationList.declarations.some(같은이름))) return true;
      }
      return false;
    };
    const 글자 = (n: ts.Node, 깊이 = 0): string | null => {
      if (깊이 > 5) return null;
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
      if (ts.isAsExpression(n) || ts.isSatisfiesExpression(n) || ts.isParenthesizedExpression(n)) return 글자(n.expression, 깊이);
      if (ts.isIdentifier(n)) return 상수.has(n.text) && !가려짐(n) ? 글자(상수.get(n.text)!, 깊이 + 1) : null;
      if (!ts.isTemplateExpression(n)) return null;
      let 이은 = n.head.text;
      for (const s of n.templateSpans) {
        const 값 = 글자(s.expression, 깊이 + 1);
        if (값 === null) return null;
        이은 += 값 + s.literal.text;
      }
      return 이은;
    };
    const 요소 = (n: ts.Node): void => {
      const 값 = ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n) ? 글자(n) : null;
      if (값 !== null && /^\/[^/]/.test(값) && !값.includes('//')) 모음.add(장면 + 값.replace(/\[\d+\]/g, ''));
      ts.forEachChild(n, 요소);
    };
    요소(sf);
  }
  return [...모음];
}

/** 화면 파일이 내보내는 첫 클래스 이름 — 작성 규칙이 한글 이름(`게시판목록화면` · `머리글`)으로 짓는다. 없으면 모른다 */
export function 화면이름(화면글: string): string | null {
  const sf = ts.createSourceFile('screen.page.ts', 화면글, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
  for (const stmt of sf.statements) {
    if (ts.isClassDeclaration(stmt) && stmt.name !== undefined && (ts.getCombinedModifierFlags(stmt) & ts.ModifierFlags.Export) !== 0) return stmt.name.text;
  }
  return null;
}

/** 읽어 낸 케이스마다 가져온 화면 파일과 그 주소 · 이름을 잇는다. `file` 은 저장소 뿌리 기준(`tests/<폴더>/pages/<이름>.page.ts`)이다 */
export async function 화면지도줄들(root: string, specs: CaseSpec[]): Promise<화면줄[]> {
  const 파일들 = new Map<string, Omit<화면줄, 'tcId' | 'file'>>();
  const 줄들: 화면줄[] = [];
  // 프로시저 파일은 케이스 여럿이 한 파일이라 한 번만 읽는다 — 케이스마다 자기 구간에서 쓴 화면만 잇고, 구간을 못 가르면 옛 형태처럼 파일이 가져온 것 전부다
  const 프로시저 = new Map<string, { 전부: string[]; 구간별: string[][] | null }>();
  const 가져온 = async (spec: CaseSpec): Promise<string[]> => {
    if (spec.procSeq === undefined) return 가져온화면파일(await readFile(join(root, spec.filePath), 'utf8'));
    if (!프로시저.has(spec.filePath)) {
      const 글 = await readFile(join(root, spec.filePath), 'utf8');
      프로시저.set(spec.filePath, { 전부: 가져온화면파일(글), 구간별: 구간별화면파일(글) });
    }
    const { 전부, 구간별 } = 프로시저.get(spec.filePath)!;
    return 구간별?.[spec.procSeq - 1] ?? 전부;
  };
  for (const spec of specs) {
    const 자리 = posix.dirname(spec.filePath.split(sep).join('/'));
    for (const 상대 of await 가져온(spec)) {
      const 경로 = posix.join(자리, 상대);
      if (!파일들.has(경로)) {
        const 글 = await readFile(join(root, 경로), 'utf8');
        // 화면 조각은 여러 화면에 나오므로 주소가 없다 — 값을 적어 둬도 넣지 않는다 (공통/4-데이터모델 case_screen)
        const 화면 = 상대.startsWith('pages/');
        const screenUrl = 화면 ? 화면주소(글) : null;
        파일들.set(경로, { screenUrl, name: 화면이름(글), openUrls: 화면 ? 여는주소들(글).filter((u) => u !== screenUrl) : [] });
      }
      줄들.push({ tcId: spec.tcId, file: `tests/${경로}`, ...파일들.get(경로)! });
    }
  }
  return 줄들;
}

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

/**
 * 그 서비스 케이스 부분을 지우고 다시 채운다(사본이라 손으로 안 고친다). 넣는 tcId 는 방금 저장한 케이스라 늘 카탈로그에 있다.
 * 케이스 파일을 다 읽지 못했으면(`전부읽음` 이 거짓) 읽은 케이스 부분만 바꾼다 — 비활성 처리를 건너뛰는 것과 같은 이유다(무엇이 정말 사라졌는지 모른다).
 * 파일을 못 읽으면 던진다 — 부르는 쪽이 옛 지도를 둔 채 스캔 문제로 남긴다
 */
export async function 화면지도채우기(
  serviceId: number,
  prefix: string,
  root: string,
  specs: CaseSpec[],
  전부읽음: boolean,
): Promise<number> {
  const 줄들 = await 화면지도줄들(root, specs);

  const client = await (await db()).connect();
  try {
    await client.query('BEGIN');
    // 기동 스캔과 「다시 스캔」이 겹치면 뒤엣것의 넣기가 앞엣것이 넣은 줄과 부딪힌다. 서비스마다 차례로 세운다 (지도 ① 과 같다)
    await client.query("SELECT pg_advisory_xact_lock(hashtext('case_screen'), $1::int)", [serviceId]);
    await client.query('DELETE FROM case_screen WHERE tc_id LIKE $1 AND ($2::boolean OR tc_id = ANY($3::text[]))', [
      `${prefix}-%`,
      전부읽음,
      specs.map((s) => s.tcId),
    ]);
    // 여는 주소는 줄마다 길이가 달라 unnest 로 못 펴서 JSON 으로 넘긴다
    await client.query(
      `INSERT INTO case_screen (tc_id, file, screen_url, name, open_urls)
       SELECT x."tcId", x.file, x."screenUrl", x.name, ARRAY(SELECT json_array_elements_text(x."openUrls"))
         FROM json_to_recordset($1) AS x("tcId" text, file text, "screenUrl" text, name text, "openUrls" json)`,
      [JSON.stringify(줄들)],
    );
    await client.query('COMMIT');
    return 줄들.length;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
