// 게임 빠른 검사의 직선 걷기 짚기 — 도우미가 kit 길따라걷기 · 순서대로 없이 좌표로 곧게 걷는 함수를 만들었나 (도메인/게임 §3.10 「작성 — 한 바퀴」 6 · 2026-12-02 16138)

import ts from 'typescript';

export const 부른이름 = (c: ts.CallExpression): string => (ts.isPropertyAccessExpression(c.expression) ? c.expression.name.text : ts.isIdentifier(c.expression) ? c.expression.text : '');
// 걷는 입력 — 끌기 · 터치(조이스틱)와, 방향을 셈해 누르는 키(key · keyDown 의 첫 인자가 글자 그대로가 아니다). key('Q') 같은 던지기 · 공격 키는 아니다. pad 는 패드 종류만 정해 안 움직인다
const 걷는입력 = (x: ts.Node): boolean => {
  if (!ts.isCallExpression(x)) return false;
  const 이름 = 부른이름(x);
  if (이름 === 'drag' || 이름 === 'touchDown') return true;
  const 첫 = x.arguments[0];
  return (이름 === 'key' || 이름 === 'keyDown') && 첫 !== undefined && !ts.isStringLiteralLike(첫);
};
export const 반복인가 = (n: ts.Node): boolean => ts.isWhileStatement(n) || ts.isDoStatement(n) || ts.isForStatement(n) || ts.isForOfStatement(n) || ts.isForInStatement(n);
export const 함수인가 = (n: ts.Node): n is ts.FunctionLikeDeclaration => ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n) || ts.isArrowFunction(n) || ts.isFunctionExpression(n);
export const 함수이름 = (n: ts.FunctionLikeDeclaration): string | undefined => {
  if ((ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n)) && n.name !== undefined) return n.name.getText();
  const 위 = n.parent;
  return ts.isVariableDeclaration(위) || ts.isPropertyDeclaration(위) || ts.isPropertyAssignment(위) ? 위.name.getText() : undefined;
};
/** 안 어딘가에 조건에 맞는 노드가 있나. 깊이가 false 면 안쪽 함수 몸통은 안 본다 */
export const 들었나 = (n: ts.Node, f: (x: ts.Node) => boolean, 깊이 = true): boolean =>
  f(n) || (ts.forEachChild(n, (c) => (!깊이 && 함수인가(c) ? undefined : 들었나(c, f, 깊이) ? true : undefined)) ?? false);
const 이름들 = (n: ts.Node): string[] => (ts.isIdentifier(n) ? [n.text] : ts.isObjectBindingPattern(n) || ts.isArrayBindingPattern(n) ? n.elements.flatMap((e) => (ts.isBindingElement(e) ? 이름들(e.name) : [])) : []);
// 좌표가 될 수 있는 인자 — 수 · 점 · 배열 타입이나 수 · 배열 기본값. 주소 · 키 이름(글자) 인자는 아니다
const 좌표인자 = (p: ts.ParameterDeclaration): boolean =>
  p.type !== undefined ? /number|점|\[/.test(p.type.getText()) : p.initializer !== undefined && (ts.isNumericLiteral(p.initializer) || ts.isArrayLiteralExpression(p.initializer));

/** 목표 좌표 — 좌표 인자와 그 인자로 셈한 변수(게임에서 읽은 값은 빼고). 「막힐 때까지 한 방향으로 걷기」처럼 움직였나만 재는 거리는 안 걸린다 */
function 목표값들(f: ts.FunctionLikeDeclaration): Set<string> {
  const 값 = new Set(f.parameters.filter(좌표인자).flatMap((p) => 이름들(p.name)));
  const 선언들: ts.VariableDeclaration[] = [];
  들었나(f, (x) => (ts.isVariableDeclaration(x) && x.initializer !== undefined && !들었나(x.initializer, ts.isAwaitExpression) && 선언들.push(x), false));
  for (let 늘었다 = true; 늘었다; ) {
    늘었다 = false;
    for (const d of 선언들) {
      if (!들었나(d.initializer!, (x) => ts.isIdentifier(x) && 값.has(x.text))) continue;
      for (const 이름 of 이름들(d.name)) if (!값.has(이름)) (값.add(이름), (늘었다 = true));
    }
  }
  return 값;
}

/** 거리를 재는 자리 — Math.hypot · sqrt, 이름에 거리가 든 함수, 제곱(a * a · a ** 2) */
const 거리인가 = (x: ts.Node): boolean =>
  (ts.isCallExpression(x) && (/^Math\.(hypot|sqrt)$/.test(x.expression.getText()) || /거리|dist/i.test(부른이름(x)))) ||
  (ts.isBinaryExpression(x) && (x.operatorToken.kind === ts.SyntaxKind.AsteriskAsteriskToken || (x.operatorToken.kind === ts.SyntaxKind.AsteriskToken && x.left.getText() === x.right.getText())));

/** kit 에서 가져온 원래들(길따라걷기 · 순서대로 · 가림이걷힐때까지 …)을 부르는 이름 → 원래 이름. import 별칭까지 본다. 같은 이름의 다른 함수는 안 본다 */
export function kit에서가져온(sf: ts.SourceFile, 원래들: ReadonlySet<string>): Map<string, string> {
  const 이름 = new Map<string, string>();
  for (const s of sf.statements) {
    if (!ts.isImportDeclaration(s) || !ts.isStringLiteral(s.moduleSpecifier) || !s.moduleSpecifier.text.startsWith('@platform/kit')) continue;
    const 묶음 = s.importClause?.namedBindings;
    if (묶음 === undefined || !ts.isNamedImports(묶음)) continue;
    for (const x of 묶음.elements) {
      const 원래 = (x.propertyName ?? x.name).text;
      if (원래들.has(원래)) 이름.set(x.name.text, 원래);
    }
  }
  return 이름;
}

const 벗기기 = (e: ts.Expression): ts.Expression => {
  let n = e;
  while (ts.isAsExpression(n) || ts.isParenthesizedExpression(n) || ts.isNonNullExpression(n) || ts.isSatisfiesExpression(n) || ts.isTypeAssertionExpression(n)) n = n.expression;
  return n;
};
const 이름글 = (n: ts.PropertyName | undefined): string | undefined => (n !== undefined && (ts.isIdentifier(n) || ts.isStringLiteral(n)) ? n.text : undefined);

/**
 * 길이 비었나 본다. 길따라걷기는 길이 없으면 목표로 곧게 한 번 가서 직선 걷기와 같다(2026-12-02 16139. 길에 undefined 를 넘겨 검사만 지났다).
 * 변수는 파일 안 초깃값 한 단계까지, 감싼 함수의 선택 인자(`길?`)로 넘긴 길도 빈 길로 본다
 */
function 길보기(sf: ts.SourceFile) {
  const 초깃값 = new Map<string, ts.Expression>();
  들었나(sf, (x) => (ts.isVariableDeclaration(x) && ts.isIdentifier(x.name) && x.initializer !== undefined && 초깃값.set(x.name.text, x.initializer), false));
  const 선택인자 = (자리: ts.Node, 이름: string): boolean => {
    for (let n: ts.Node | undefined = 자리.parent; n !== undefined; n = n.parent) {
      if (!함수인가(n)) continue;
      const p = n.parameters.find((q) => ts.isIdentifier(q.name) && q.name.text === 이름);
      if (p !== undefined) return p.questionToken !== undefined || (p.initializer !== undefined && 빈값(p.initializer, 0));
    }
    return false;
  };
  const 풀기 = (e: ts.Expression, 깊이: number): ts.Expression => {
    const n = 벗기기(e);
    return 깊이 < 3 && ts.isIdentifier(n) && 초깃값.has(n.text) ? 풀기(초깃값.get(n.text)!, 깊이 + 1) : n;
  };
  // 조건식은 어느 한쪽이라도 비면 빈 값이다(격자 ? 길 : undefined 도 곧게 갈 수 있다)
  function 빈값(e: ts.Expression, 깊이: number): boolean {
    const n = 풀기(e, 깊이);
    if (n.kind === ts.SyntaxKind.NullKeyword || ts.isVoidExpression(n) || (ts.isIdentifier(n) && n.text === 'undefined')) return true;
    if (ts.isArrayLiteralExpression(n)) return n.elements.length === 0;
    if (ts.isConditionalExpression(n)) return 빈값(n.whenTrue, 깊이) || 빈값(n.whenFalse, 깊이);
    return ts.isIdentifier(n) && 선택인자(e, n.text);
  }
  const 빈길 = (e: ts.Expression | undefined): boolean => {
    if (e === undefined || 빈값(e, 0)) return true;
    const n = 풀기(e, 0);
    if (!ts.isArrowFunction(n) && !ts.isFunctionExpression(n)) return false;
    if (!ts.isBlock(n.body)) return 빈값(n.body, 0);
    const 돌려줌: ts.ReturnStatement[] = [];
    들었나(n.body, (x) => (ts.isReturnStatement(x) && 돌려줌.push(x), false), false);
    return 돌려줌.every((r) => r.expression === undefined || 빈값(r.expression, 0));
  };
  /** 순서대로 자료에 격자가 없나. 객체 글자나 그 글자를 담은 변수만 본다. 펼친 객체(...)가 든 글자는 못 본다 */
  const 격자없음 = (e: ts.Expression | undefined): boolean => {
    const n = e === undefined ? undefined : 풀기(e, 0);
    if (n === undefined || !ts.isObjectLiteralExpression(n)) return false;
    const 칸 = n.properties.find((p) => 이름글(p.name) === '격자');
    if (칸 === undefined) return !n.properties.some(ts.isSpreadAssignment);
    if (ts.isShorthandPropertyAssignment(칸)) return 빈값(칸.name, 0);
    return ts.isPropertyAssignment(칸) && 빈값(칸.initializer, 0);
  };
  return { 초깃값, 빈길, 격자없음 };
}
/** 손동작 객체의 걷기(`{ 걷기([x, z]) {…} }`) — 조작 도우미 · kit 순서대로가 격자길로 거쳐 갈 점마다 부르는 약속이다(game-learn-play.md 판 함수) */
const 손걷기인가 = (n: ts.Node): boolean =>
  (ts.isMethodDeclaration(n) && ts.isObjectLiteralExpression(n.parent) && n.name.getText() === '걷기') ||
  ((ts.isArrowFunction(n) || ts.isFunctionExpression(n)) && ts.isPropertyAssignment(n.parent) && n.parent.name.getText() === '걷기');

const 내보냄 = (f: ts.FunctionLikeDeclaration): boolean => {
  // 함수 선언은 제 자리, 화살표는 변수 → 선언 목록 → 변수문
  const 선언 = ts.isFunctionDeclaration(f) ? f : f.parent?.parent?.parent;
  return 선언 !== undefined && ts.canHaveModifiers(선언) && (ts.getModifiers(선언)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ?? false);
};

/**
 * 좌표로 곧게 걷는 함수 — 한 반복 안에서 걷는 입력을 하며 인자로 받은 목표 좌표까지 거리를 잰다. 물 · 벽 앞에서 막힌다.
 * 같은 파일에서 kit 길따라걷기에 넘기고 export 하지 않아야 지난다 — 다른 파일이 곧게 걷기를 바로 부르지 못하게(2026-12-02 16138 — 도우미 14개가 직선 걷기를 그대로 불렀고 kit 걷기를 쓴 파일은 0개).
 * 이름이 아니라 모양으로 본다. ponytail: 클래스 메서드는 export 를 안 본다 — 메서드로 곧게 걷기를 내보내는 일이 생기면 private 을 본다
 */
export function 곧게걷는자리(sf: ts.SourceFile): string[] {
  // 순서대로는 안에서 격자길로 걷는다
  const 따라 = kit에서가져온(sf, new Set(['길따라걷기', '순서대로']));
  const 넘긴이름 = new Set<string>();
  const 틀림: string[] = [];
  const 줄 = (n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const 담기 = (n: ts.Node): boolean => 들었나(n, (y) => (ts.isIdentifier(y) && 넘긴이름.add(y.text), false));
  // 넘긴 인자가 변수면(const 손 = { 걷기: … }) 그 초깃값까지 본다
  const { 초깃값, 빈길, 격자없음 } = 길보기(sf);
  들었나(sf, (x) => {
    const 원래 = ts.isCallExpression(x) ? 따라.get(부른이름(x)) : undefined;
    if (원래 !== undefined && ts.isCallExpression(x)) {
      for (const a of x.arguments) (담기(a), ts.isIdentifier(a) && 초깃값.has(a.text) && 담기(초깃값.get(a.text)!));
      const 길 = x.arguments[1];
      if (원래 === '길따라걷기' ? 빈길(길) : 격자없음(길)) {
        const 넣기 = 원래 === '길따라걷기' ? '둘째 인자에 kit 격자길(격자자료)로 만든 길을 넘긴다' : '자료의 격자 칸에 격자자료를 그대로 넣는다(순서대로가 격자길을 만든다)';
        틀림.push(`${줄(x)} — ${원래}에 길을 안 넘겼다(${길?.getText(sf).slice(0, 40) ?? '없음'}). 길이 없으면 목표로 곧게 가서 물 · 벽 앞에서 막힌다. ${넣기}. 격자자료는 authoring-game-path.ts <자료 폴더> <곳> --case 가 찍는다`);
      }
    }
    if (손걷기인가(x)) 담기(x);
    return false;
  });
  const 걷기 = (n: ts.Node): void => {
    const 이름 = 함수인가(n) ? 함수이름(n) : undefined;
    if (이름 !== undefined && 함수인가(n) && !손걷기인가(n)) {
      const 목표 = 목표값들(n);
      // 안쪽에서 정의해 반복 안에서 부르는 누르기 감싸기도 입력이다
      const 누르는함수 = new Set<string>();
      들었나(n, (x) => {
        const k = 함수인가(x) && x !== n && 들었나(x, 걷는입력) ? 함수이름(x) : undefined;
        if (k !== undefined) 누르는함수.add(k);
        return false;
      });
      const 걷나 =
        목표.size > 0 &&
        들었나(n, (x) =>
          반복인가(x) &&
          들었나(x, (y) => 걷는입력(y) || (ts.isCallExpression(y) && 누르는함수.has(부른이름(y))), false) &&
          들었나(x, (y) => 거리인가(y) && 들었나(y, (z) => ts.isIdentifier(z) && 목표.has(z.text)), false), false);
      if (걷나) {
        if (!넘긴이름.has(이름) || 내보냄(n)) {
          const 왜 = 넘긴이름.has(이름) ? '를 내보냈다. 다른 파일이 바로 부르면' : '를 직접 만들었다.';
          틀림.push(`${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1} — 좌표로 곧게 걷는 함수 ${이름} ${왜} 물 · 벽 앞에서 막힌다. 이 함수는 export 하지 않고 같은 파일에서 kit \`@platform/kit/parts\` 의 길따라걷기에 넘겨(길은 격자길) 걷는다`);
        }
        return;
      }
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 틀림;
}
