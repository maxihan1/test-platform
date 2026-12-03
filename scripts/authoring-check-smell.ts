// 케이스 코드 냄새 검사(종류 공통) — 박아 넣은 계정 · 기기 주소(막음)와 안 쓰는 도우미 · 늘어난 오류 삼키기 · 정해진 횟수 누르기 · 화면 확인 없이 키 목록 누르기(경고) (도메인/작성 §3.6 「프로시저 짜기」 · AIM-F4-01)
// 파일 글 목록을 받아 줄 목록만 돌려주는 순수 함수다. 종류마다 다른 냄새는 authoring-check-smell-kind.ts 가 본다

import ts from 'typescript';

import type { 파일글 } from './authoring-check-proc.js';

export const 읽기 = (f: 파일글): ts.SourceFile => ts.createSourceFile(f.경로, f.글, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
export const 줄번호 = (n: ts.Node): number => n.getSourceFile().getLineAndCharacterOfPosition(n.getStart()).line + 1;
/** 도우미(화면 객체 · 도우미 함수)가 사는 폴더 — 케이스 파일 밖에서 기기 · 플레이 동작을 다루는 자리로 정해 둔 곳 */
export const 도우미자리 = (경로: string): boolean => /\/(pages|helpers|components)\//.test(경로);

const 글자들 = (sf: ts.SourceFile): { 글: string; 노드: ts.Node }[] => {
  const 모음: { 글: string; 노드: ts.Node }[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isStringLiteralLike(n)) 모음.push({ 글: n.text, 노드: n });
    else if (ts.isTemplateExpression(n)) 모음.push({ 글: [n.head.text, ...n.templateSpans.map((s) => s.literal.text)].join(''), 노드: n });
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 모음;
};

// 제조사 전용 리소스 id — `sem_…`(삼성 One UI) · `com.<제조사>.….:id/…`. 시험 대상 앱이 제조사 앱일 수도 있어 패키지 이름만으로는 안 본다
const 제조사주소 = /\bsem_[A-Za-z0-9_]+|\bcom\.(samsung|sec|miui|huawei|coloros|oppo|vivo)\.[\w.]*:id\//;

/** 환경 계정 아이디 목록 — 에이전트가 넘긴 `PLATFORM_ACCOUNTS` 의 loginId 와 `TARGET_LOGIN_ID`. 3글자 아래는 아무 글자에나 걸려 뺀다 */
export function 환경계정아이디들(env: NodeJS.ProcessEnv): string[] {
  let 줄들: unknown = [];
  try {
    줄들 = JSON.parse(env.PLATFORM_ACCOUNTS || '[]');
  } catch {
    // 못 읽은 계정 목록은 비밀번호 점검이 먼저 짚는다 — 여기서는 아이디 검사만 건너뛴다
    줄들 = [];
  }
  const 아이디들 = [...(Array.isArray(줄들) ? 줄들.map((a: unknown) => (a as { loginId?: unknown } | null)?.loginId) : []), env.TARGET_LOGIN_ID];
  return [...new Set(아이디들.filter((x): x is string => typeof x === 'string' && x.length >= 3))];
}

/**
 * 아이디가 단어 하나로 선 자리 — 앞에 영문 · 숫자 · `_` · `.` · `-` 가 없고, 뒤에 그 글자나 `/` 가 이어지지 않는다.
 * 부분 일치로 보면 아이디가 admin · user 같은 흔한 말일 때 `/admin/users` · `username` 도 막는다.
 * 앞의 `/` · `@` 와 뒤의 `@` 는 허용한다 — 프로필 주소(`/@아이디` · `/users/아이디`)와 이메일은 박아 넣은 계정이다.
 * 앞이 `@` · `/users/` 이면 뒤 `/` · `.` 도 허용한다 — `/@아이디/113456789` · `/users/아이디/followers` · `/@아이디.rss` 도 프로필 주소다
 */
const 아이디자리 = (x: string) => {
  const e = x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\w.-])${e}(?![\\w./-])|(?:@|/users/)${e}(?=[/.])`, 'u');
};

/** 계정 아이디가 글자로 박힌 곳 · 제조사 전용 리소스 id. 아이디 값은 줄에 싣지 않는다 */
export function 박은것(파일들: readonly 파일글[], 아이디들: readonly string[]): string[] {
  const 자리들 = 아이디들.map(아이디자리);
  return 파일들.flatMap((f) =>
    글자들(읽기(f)).flatMap(({ 글, 노드 }) => {
      const 자리 = `${f.경로}:${줄번호(노드)}`;
      if (자리들.some((r) => r.test(글))) return [`${자리} 환경 계정 아이디가 글자로 들어 있다 — 계정은 params 의 계정 칸(secret · account)으로 받는다`];
      if (제조사주소.test(글)) return [`${자리} 제조사 전용 주소 「${제조사주소.exec(글)![0]}」 를 박았다 — 기기마다 다르다. 접근성 이름 · 글자 · 공통 id 로 찾는다`];
      return [];
    }),
  );
}

// ── 경고 ────────────────────────────────────────────────────────

const 던지나 = (n: ts.Node): boolean => {
  let 찾음 = false;
  const 걷기 = (x: ts.Node): void => {
    if (ts.isThrowStatement(x)) 찾음 = true;
    // 안쪽 함수의 throw 는 이 오류를 다시 던지는 것이 아니다
    else if (!ts.isFunctionLike(x)) ts.forEachChild(x, 걷기);
  };
  ts.forEachChild(n, 걷기);
  return 찾음;
};

const 누르기이름 = /click|tap|press|누르|탭|클릭/i;

const 부른이름 = (c: ts.CallExpression): string => (ts.isPropertyAccessExpression(c.expression) ? c.expression.name.text : ts.isIdentifier(c.expression) ? c.expression.text : '');

/** 오류를 삼키는 곳 — 다시 던지지 않는 `catch` 와 던지지 않는 함수를 넘긴 `.catch(…)`. 줄 번호를 돌려준다 */
export function 삼키기자리(글: string): number[] {
  const sf = 읽기({ 경로: 'x.ts', 글 });
  const 줄들: number[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCatchClause(n) && !던지나(n.block)) 줄들.push(줄번호(n));
    else if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'catch') {
      const 처리 = n.arguments[0];
      if (처리 !== undefined && (ts.isArrowFunction(처리) || ts.isFunctionExpression(처리)) && !던지나(처리.body)) 줄들.push(줄번호(n));
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 줄들;
}

/** 숫자 리터럴 횟수만큼 도는 for 루프 안에서 누르는 곳 — 줄 번호 */
export function 횟수누르기자리(글: string): number[] {
  const sf = 읽기({ 경로: 'x.ts', 글 });
  const 줄들: number[] = [];
  const 누름있나 = (n: ts.Node): boolean => {
    let 찾음 = false;
    const 걷기 = (x: ts.Node): void => {
      if (ts.isCallExpression(x) && 누르기이름.test(부른이름(x))) 찾음 = true;
      ts.forEachChild(x, 걷기);
    };
    걷기(n);
    return 찾음;
  };
  const 걷기 = (n: ts.Node): void => {
    if (ts.isForStatement(n) && n.condition !== undefined && ts.isBinaryExpression(n.condition) && (ts.isNumericLiteral(n.condition.right) || ts.isNumericLiteral(n.condition.left)) && 누름있나(n.statement)) 줄들.push(줄번호(n));
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 줄들;
}

// 게임 키 누르기(`key` · `keyDown`)와 `눌러` 로 지은 도우미도 누르기다
const 키누르기이름 = /^key|눌/;
// 반복 안에서 이것을 부르면 누를 때마다 화면 · 상태를 본 것으로 친다
const 상태보기이름 = /^(waitFor\w*|find\w*|get|text|members|exists|isVisible)$|기다|확인|장면|나왔|걷힐/;

/**
 * 키 · 주소 글자 배열(같은 파일 상수 포함)을 for…of 로 돌며 누르고, 반복 안에서 화면 · 상태를 기다리거나 읽지 않는 곳 — 줄 번호.
 * 16144 는 2인 진입 키 15개를 1~1.5초 간격으로 누르기만 해 한 번 어긋나면 뒤가 다 틀어졌고 [캐릭터 선택]에서 3번 막혔다
 * ponytail: 같은 파일 함수만 따라간다. 다른 파일에서 가져온 도우미 안의 누르기 · 확인은 이름으로만 본다
 */
export function 키목록누르기자리(글: string): number[] {
  const sf = 읽기({ 경로: 'x.ts', 글 });
  const 몸통 = new Map<string, ts.Node>();
  const 글배열 = new Set<string>();
  const 벗기기 = (e: ts.Expression): ts.Expression => (ts.isAsExpression(e) || ts.isParenthesizedExpression(e) || ts.isSatisfiesExpression(e) ? 벗기기(e.expression) : e);
  const 글배열인가 = (e: ts.Expression): boolean => {
    const n = 벗기기(e);
    return ts.isIdentifier(n) ? 글배열.has(n.text) : ts.isArrayLiteralExpression(n) && n.elements.length > 0 && n.elements.every(ts.isStringLiteralLike);
  };
  const 모으기 = (n: ts.Node): void => {
    if (ts.isFunctionDeclaration(n) && n.name !== undefined && n.body !== undefined) 몸통.set(n.name.text, n.body);
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer !== undefined) {
      const 값 = 벗기기(n.initializer);
      if (ts.isArrowFunction(값) || ts.isFunctionExpression(값)) 몸통.set(n.name.text, 값.body);
      else if (글배열인가(값)) 글배열.add(n.name.text);
    }
    ts.forEachChild(n, 모으기);
  };
  모으기(sf);
  // 기다리거나 읽는 이름을 부르거나, await 한 결과를 쓰면(`const 끝 = await 위치(game)`) 화면 · 상태를 본 것이다. 다른 파일 도우미로 읽는 반복을 안 짚으려고 결과를 쓰는지도 본다
  // 같은 파일 함수는 몸통까지 들어가 본다(누르고 기다리는 도우미를 부르는 반복은 안 짚는다)
  const 부르나 = (n: ts.Node, 맞나: (이름: string) => boolean, 결과도 = false, 본 = new Set<string>()): boolean => {
    if (결과도 && ts.isAwaitExpression(n) && !ts.isExpressionStatement(n.parent)) return true;
    if (ts.isCallExpression(n)) {
      const 이름 = 부른이름(n);
      if (맞나(이름)) return true;
      const 안 = 몸통.get(이름);
      if (안 !== undefined && !본.has(이름) && 부르나(안, 맞나, 결과도, new Set([...본, 이름]))) return true;
    }
    return ts.forEachChild(n, (c) => 부르나(c, 맞나, 결과도, 본) || undefined) ?? false;
  };
  const 줄들: number[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isForOfStatement(n) && 글배열인가(n.expression) && 부르나(n.statement, (x) => 누르기이름.test(x) || 키누르기이름.test(x)) && !부르나(n.statement, (x) => 상태보기이름.test(x), true)) 줄들.push(줄번호(n));
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 줄들;
}

/** 이름 앞뒤가 식별자 글자가 아닌 곳만 센다 — 한글 이름도 단어로 본다 */
const 쓴수 = (이름: string, 글: string): number => (글.match(new RegExp(`(?<![\\p{L}\\p{N}_$])${이름.replace(/[$]/g, '\\$')}(?![\\p{L}\\p{N}_$])`, 'gu')) ?? []).length;

/** 안쪽 export 이름 — 함수 · 상수 · 클래스 */
function 내보낸이름들(sf: ts.SourceFile): { 이름: string; 줄: number }[] {
  return sf.statements.flatMap((s) => {
    if (!ts.getModifiers(s as ts.HasModifiers)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) return [];
    if ((ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s)) && s.name !== undefined) return [{ 이름: s.name.text, 줄: 줄번호(s) }];
    if (ts.isVariableStatement(s)) return s.declarationList.declarations.flatMap((d) => (ts.isIdentifier(d.name) ? [{ 이름: d.name.text, 줄: 줄번호(d) }] : []));
    return [];
  });
}

/**
 * 안 쓰는 도우미 — 바뀐 도우미 파일의 export 가운데 폴더 어디서도 이름이 안 나오는 것, 아무도 가져다 쓰지 않는 도우미 파일.
 * 폴더글들은 그 서비스 폴더의 모든 ts 파일이다(이름이 몇 번 나오는지 센다)
 */
export function 안쓰는도우미(바뀐: readonly 파일글[], 폴더글들: readonly 파일글[]): string[] {
  const 전체 = 폴더글들.map((f) => f.글).join('\n');
  return 바뀐.flatMap((f) => {
    if (f.경로.endsWith('.spec.ts') || f.경로.endsWith('.d.ts')) return [];
    const 파일이름 = f.경로.split('/').pop()!.replace(/\.ts$/, '');
    const 가져옴 = new RegExp(`(from\\s+|import\\(\\s*|require\\(\\s*)['"][^'"]*/${파일이름.replace(/[.]/g, '\\.')}(\\.js|\\.ts)?['"]`);
    if (!폴더글들.some((o) => o.경로 !== f.경로 && 가져옴.test(o.글))) return [`${f.경로}:1 아무 파일도 가져다 쓰지 않는 파일이다 — 지운다`];
    return 내보낸이름들(읽기(f))
      .filter((e) => 쓴수(e.이름, 전체) <= 1)
      .map((e) => `${f.경로}:${e.줄} 안 쓰는 도우미 ${e.이름} — 어디서도 부르지 않는다. 지운다`);
  });
}

/** 기준 글보다 늘어난 곳의 수 — 기준이 없으면(새 파일) 지금 수 전체 */
const 늘었나 = (지금: number, 기준: number | undefined): number => 지금 - (기준 ?? 0);

/**
 * 품질 경고 줄 — 이번 작성이 늘린 오류 삼키기 · 정해진 횟수 누르기, 안 쓰는 도우미.
 * 기준글들이 null 이면 기준 글을 못 읽은 것이라 지금 수 전체를 센다(머리에서 밝힌다)
 */
export function 품질경고(바뀐: readonly 파일글[], 폴더글들: readonly 파일글[], 기준글들: ReadonlyMap<string, string> | null): string[] {
  const 줄들: string[] = [];
  for (const f of 바뀐) {
    const 기준 = 기준글들?.get(f.경로);
    for (const [이름, 자리, 고침] of [
      ['오류 삼키기', 삼키기자리, '잡았으면 문맥을 붙여 다시 던지거나 반환 값에 실어 보낸다'],
      ['정해진 횟수만큼 누르기 반복', 횟수누르기자리, '화면이 바뀐 것을 기다렸다가 누르거나 목표 상태까지 도는 반복으로 바꾼다'],
      ['키 목록을 화면 확인 없이 차례로 누르기', 키목록누르기자리, '누를 때마다 바뀌는 화면 · 칸을 기다렸다가 다음을 누른다'],
    ] as const) {
      const 지금 = 자리(f.글).length;
      const 늘어 = 늘었나(지금, 기준 === undefined ? undefined : 자리(기준).length);
      if (늘어 > 0) 줄들.push(`${f.경로}:${자리(f.글)[0]} ${이름} — ${기준글들 === null ? `지금 ${지금}곳이다` : `기준보다 ${늘어}곳 늘었다(지금 ${지금}곳)`}. ${고침}`);
    }
  }
  return [...줄들, ...안쓰는도우미(바뀐, 폴더글들)];
}
