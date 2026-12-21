// 케이스 코드 냄새 검사(종류 공통). 박아 넣은 계정 · 기기 주소 · 이번 작성이 쓴 화면 확인 없는 키 목록 누르기는 막고, 안 쓰는 도우미 · 늘어난 오류 삼키기 · 정해진 횟수 누르기 · 게임 시간 초과 빈 반환은 경고한다(도메인/작성 §3.6 「프로시저 짜기」 · AIM-F4-01)
// 파일 글 목록을 받아 줄 목록만 돌려주는 순수 함수다. 종류마다 다른 냄새는 authoring-check-smell-kind.ts 가 본다

import ts from 'typescript';

import type { 파일글 } from './authoring-check-proc.js';
import { 빈손시간초과자리 } from './authoring-check-smell-wait.js';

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

// 게임 키 한 번 누르기(`key`)와 `눌러` 로 지은 도우미도 누르기다. keyDown · keyUp 은 붙잡기 · 놓기라 차례 누르기가 아니다
const 키누르기이름 = /^key$|눌/;
// 반복 안에서 이것을 부르면 누를 때마다 화면 · 상태를 본 것으로 친다. 한글 도우미 이름은 끝말로만 본다(장면넘기기 · 확인눌러 같은 누르기 도우미가 섞이지 않게)
const 상태보기이름 = /^(waitFor\w*|find\w*|get|text|members|exists|isVisible)$|(기다리기|기다림|확인|나왔나|까지)$/;
// 시간으로 쉬는 부름. 이것 없이 누르기만 하는 반복(글자 하나씩 입력)은 화면이 바뀌길 기다릴 일이 없다
const 쉬기이름 = /^(쉬기|sleep|delay|waitForTimeout|pause)$/;
const 벗기기 = (e: ts.Expression): ts.Expression => (ts.isAsExpression(e) || ts.isParenthesizedExpression(e) || ts.isSatisfiesExpression(e) ? 벗기기(e.expression) : e);
// `expect(…).toBeVisible()` · `verify.element(…)` 의 맨 앞 이름
const 뿌리이름 = (e: ts.Expression): string => (ts.isCallExpression(e) || ts.isPropertyAccessExpression(e) ? 뿌리이름(e.expression) : ts.isIdentifier(e) ? e.text : '');
// await 한 값을 담거나 비교하면 화면 · 상태를 읽은 것이다. 화살표 몸통 · return 은 넘겨줄 뿐이라 안 친다
const 결과를쓰나 = (n: ts.AwaitExpression): boolean => !ts.isExpressionStatement(n.parent) && !ts.isArrowFunction(n.parent) && !ts.isReturnStatement(n.parent);

/**
 * 키 · 주소 글자 배열(같은 파일 맨 위 상수 포함)을 for…of 로 돌며 쉬어 가며 누르고, 반복 안에서 화면 · 상태를 기다리거나 읽지 않는 곳 — 줄 번호.
 * 16144 는 2인 진입 키 15개를 1~1.5초 간격으로 누르기만 해 한 번 어긋나면 뒤가 다 틀어졌고 [캐릭터 선택]에서 3번 막혔다
 * ponytail: 같은 파일 맨 위 함수만 따라간다. 다른 파일 도우미 · 클래스 메서드 안의 누르기 · 확인은 이름으로만 본다
 */
export const 키목록누르기자리 = (글: string): number[] => 키목록반복들(글).map((r) => 줄번호(r.노드));

const 빈칸줄임 = (n: ts.Node): string => n.getText().replace(/\s+/g, ' ');

/** 짚힌 반복과 그 글. 맨 위 상수 배열을 돌면 상수 값도 글에 붙여 키만 변경해도 다른 반복으로 본다 */
function 키목록반복들(글: string): { 노드: ts.ForOfStatement; 글: string }[] {
  const sf = 읽기({ 경로: 'x.ts', 글 });
  const 몸통 = new Map<string, ts.Node>();
  const 글배열 = new Map<string, string>();
  const 글배열인가 = (e: ts.Expression): boolean => {
    const n = 벗기기(e);
    return ts.isIdentifier(n) ? 글배열.has(n.text) : ts.isArrayLiteralExpression(n) && n.elements.length > 0 && n.elements.every(ts.isStringLiteralLike);
  };
  // 이름만으로 맞추니 안쪽 범위의 같은 이름과 섞이지 않게 맨 위 선언만 모은다
  for (const s of sf.statements) {
    if (ts.isFunctionDeclaration(s) && s.name !== undefined && s.body !== undefined) 몸통.set(s.name.text, s.body);
    if (!ts.isVariableStatement(s)) continue;
    for (const d of s.declarationList.declarations) {
      if (!ts.isIdentifier(d.name) || d.initializer === undefined) continue;
      const 값 = 벗기기(d.initializer);
      if (ts.isArrowFunction(값) || ts.isFunctionExpression(값)) 몸통.set(d.name.text, 값.body);
      else if (글배열인가(값)) 글배열.set(d.name.text, 빈칸줄임(값));
    }
  }
  // 같은 파일 함수는 몸통까지 들어가 본다(누르고 기다리는 도우미를 부르는 반복은 안 짚는다). 확인은 이름 · expect · verify · 결과를 쓴 await 로 본다
  const 부르나 = (n: ts.Node, 맞나: (이름: string) => boolean, 확인도 = false, 본 = new Set<string>()): boolean => {
    if (확인도 && ts.isAwaitExpression(n) && 결과를쓰나(n)) return true;
    if (ts.isCallExpression(n)) {
      const 이름 = 부른이름(n);
      if (맞나(이름) || (확인도 && /^(expect|verify)$/.test(뿌리이름(n.expression)))) return true;
      const 안 = 몸통.get(이름);
      if (안 !== undefined && !본.has(이름) && 부르나(안, 맞나, 확인도, new Set([...본, 이름]))) return true;
    }
    return ts.forEachChild(n, (c) => 부르나(c, 맞나, 확인도, 본) || undefined) ?? false;
  };
  const 반복들: { 노드: ts.ForOfStatement; 글: string }[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (
      ts.isForOfStatement(n) &&
      글배열인가(n.expression) &&
      부르나(n.statement, (x) => 누르기이름.test(x) || 키누르기이름.test(x)) &&
      부르나(n.statement, (x) => 쉬기이름.test(x)) &&
      !부르나(n.statement, (x) => 상태보기이름.test(x), true)
    )
    {
      const 목록 = 벗기기(n.expression);
      반복들.push({ 노드: n, 글: `${빈칸줄임(n)}${ts.isIdentifier(목록) ? ` = ${글배열.get(목록.text)}` : ''}` });
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 반복들;
}

/**
 * 이번 작성이 신규로 쓰거나 변경한 키 목록 누르기 반복의 자리. 기준 글에서 같은 글(빈칸 무시)로 짚히던 반복 수만큼은 있던 것으로 치고, 넘는 것은 신규다.
 * 경고로만 두니 16143 · 16144 의 AI 가 넘어가 같은 2인 진입 도우미로 [캐릭터 선택]에서 또 막혔다(2026-12-03)
 * ponytail: 기준은 같은 경로로만 찾는다. 이름을 바꾸거나 옮긴 파일의 반복은 신규로 막힌다
 */
export function 키목록새자리(바뀐: readonly 파일글[], 기준글들: ReadonlyMap<string, string>): string[] {
  return 바뀐.flatMap((f) => {
    const 있던 = new Map<string, number>();
    for (const r of 키목록반복들(기준글들.get(f.경로) ?? '')) 있던.set(r.글, (있던.get(r.글) ?? 0) + 1);
    return 키목록반복들(f.글).flatMap((r) => {
      const 남은 = 있던.get(r.글) ?? 0;
      if (남은 > 0) return (있던.set(r.글, 남은 - 1), []);
      return [`${f.경로}:${줄번호(r.노드)} 키 목록을 화면 확인 없이 차례로 누르는 반복을 이번 작성이 쓰거나 변경했다. 누를 때마다 바뀌는 화면 · 값을 기다렸다가 다음을 누른다`];
    });
  });
}

/** 이름 앞뒤가 식별자 글자가 아닌 곳만 센다 — 한글 이름도 단어로 본다 */
const 쓴수 = (이름: string, 글: string): number => (글.match(new RegExp(`(?<![\\p{L}\\p{N}_$])${이름.replace(/[$]/g, '\\$')}(?![\\p{L}\\p{N}_$])`, 'gu')) ?? []).length;

/** 안쪽 export 이름 — 함수 · 상수 · 클래스 */
export function 내보낸이름들(sf: ts.SourceFile): { 이름: string; 줄: number }[] {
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
 * 게임이면 시간 초과 빈 반환도 본다. 웹 · 앱의 보이나 같은 참/거짓 도우미는 부른 쪽이 갈라 써서 안 본다.
 * 기준글들이 null 이면 기준 글을 못 읽은 것이라 지금 수 전체를 센다(머리에서 밝힌다)
 */
export function 품질경고(바뀐: readonly 파일글[], 폴더글들: readonly 파일글[], 기준글들: ReadonlyMap<string, string> | null, 게임 = false, 키목록은막음 = false): string[] {
  const 줄들: string[] = [];
  for (const f of 바뀐) {
    const 기준 = 기준글들?.get(f.경로);
    for (const [이름, 자리, 고침] of [
      ['오류 삼키기', 삼키기자리, '잡았으면 문맥을 붙여 다시 던지거나 반환 값에 실어 보낸다'],
      ['정해진 횟수만큼 누르기 반복', 횟수누르기자리, '화면이 바뀐 것을 기다렸다가 누르거나 목표 상태까지 도는 반복으로 바꾼다'],
      ['키 목록을 화면 확인 없이 차례로 누르기', 키목록누르기자리, '누를 때마다 바뀌는 화면 · 값을 기다렸다가 다음을 누른다'],
      ['시간 초과 때 빈 값만 반환', 빈손시간초과자리, '마지막으로 본 값(가장 가까운 거리 · 대상 수 · 상태)을 오류 글에 실어 던진다(game-control.md §3)'],
    ] as const) {
      if (자리 === 빈손시간초과자리 && !게임) continue;
      // 키 목록 누르기를 막는 쪽(품질검사들 · 키목록새자리)이 보면 여기서는 안 센다
      if (자리 === 키목록누르기자리 && 키목록은막음) continue;
      const 지금 = 자리(f.글).length;
      const 늘어 = 늘었나(지금, 기준 === undefined ? undefined : 자리(기준).length);
      if (늘어 > 0) 줄들.push(`${f.경로}:${자리(f.글)[0]} ${이름} — ${기준글들 === null ? `지금 ${지금}곳이다` : `기준보다 ${늘어}곳 늘었다(지금 ${지금}곳)`}. ${고침}`);
    }
  }
  return [...줄들, ...안쓰는도우미(바뀐, 폴더글들)];
}
