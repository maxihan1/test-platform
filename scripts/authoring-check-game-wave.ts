// 게임 빠른 검사의 웨이브 넘기기 짚기. setupCall 로 넘긴 뒤 waitForValue 로 번호가 앞+1 과 같아지길 기다리거나 반복문 안에서 넘기기 call 을 부르는 형태를 kit 웨이브넘기기로 바꾸게 한다 (도메인/게임 §3.10 "작성 — 한 바퀴" 6 · 2026-12-03 16139 · 16142)

import ts from 'typescript';

import { 들었나, 반복인가, 부른이름, 함수인가, 함수이름 } from './authoring-check-game-walk.js';

const 벗기기 = (e: ts.Expression): ts.Expression => (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isAwaitExpression(e) ? 벗기기(e.expression) : e);
const 하나 = (e: ts.Expression) => ts.isNumericLiteral(벗기기(e)) && Number((벗기기(e) as ts.NumericLiteral).text) === 1;

/** `앞 + 1` · `1 + 앞` 의 앞 이름 */
function 하나더한이름(e: ts.Expression): string | undefined {
  const n = 벗기기(e);
  if (!ts.isBinaryExpression(n) || n.operatorToken.kind !== ts.SyntaxKind.PlusToken) return undefined;
  const 다른 = 하나(n.right) ? 벗기기(n.left) : 하나(n.left) ? 벗기기(n.right) : undefined;
  return 다른 !== undefined && ts.isIdentifier(다른) ? 다른.text : undefined;
}

/**
 * 넘기기 call(setupCall, 또는 setupCall 을 부르는 같은 파일 함수) 앞에서 `앞 = get(주소, 칸)` 으로 읽고, 그 뒤에 `waitForValue(주소, 칸, 앞 + 1)` 로 기다리는 자리.
 * 출현기는 그 웨이브 몬스터를 다 낸 뒤에 번호를 올려 한 웨이브가 30초를 넘기도 하고, 투표 웨이브는 2 오른다(2026-12-03 16139 · 17건 Fail).
 * 같은 칸을 넘기기 앞에서 읽어 하나 더한 값만 본다. 골드를 더하고 기다리는 준비처럼 넘기기와 상관없는 기다림은 안 걸린다.
 * ponytail: 다른 파일에서 가져온 넘기기 함수 · 함수 인자로 받은 앞 값은 안 따라간다
 */
export function 웨이브직접자리(sf: ts.SourceFile): string[] {
  const 넘기는함수 = new Set<string>();
  들었나(sf, (x) => {
    const 이름 = 함수인가(x) ? 함수이름(x) : undefined;
    if (이름 !== undefined && 들었나(x, (y) => ts.isCallExpression(y) && 부른이름(y) === 'setupCall')) 넘기는함수.add(이름);
    return false;
  });
  const 넘김인가 = (y: ts.Node) => ts.isCallExpression(y) && (부른이름(y) === 'setupCall' || (ts.isIdentifier(y.expression) && 넘기는함수.has(y.expression.text)));
  const 칸글 = (c: ts.CallExpression) => c.arguments.slice(0, 2).map((a) => a.getText(sf)).join('|');
  const 틀림 = new Set<string>();
  들었나(sf, (f) => {
    if (!함수인가(f)) return false;
    const 초깃값 = new Map<string, ts.VariableDeclaration>();
    const 넘김자리: number[] = [];
    들었나(f, (y) => (ts.isVariableDeclaration(y) && ts.isIdentifier(y.name) && y.initializer !== undefined && 초깃값.set(y.name.text, y), 넘김인가(y) && 넘김자리.push(y.getStart(sf)), false));
    들었나(f, (w) => {
      if (!ts.isCallExpression(w) || 부른이름(w) !== 'waitForValue' || w.arguments[2] === undefined) return false;
      // 미리 더해 둔 변수(const 다음 = 앞 + 1)는 한 번 따라간다
      let 값 = 벗기기(w.arguments[2]);
      if (ts.isIdentifier(값) && 초깃값.has(값.text) && 하나더한이름(초깃값.get(값.text)!.initializer!) !== undefined) 값 = 초깃값.get(값.text)!.initializer!;
      const 앞 = 하나더한이름(값);
      const 선언 = 앞 === undefined ? undefined : 초깃값.get(앞);
      const 읽기 = 선언 === undefined ? false : 들었나(선언.initializer!, (g) => ts.isCallExpression(g) && 부른이름(g) === 'get' && 칸글(g) === 칸글(w));
      if (읽기 && 넘김자리.some((p) => p > 선언!.getStart(sf) && p < w.getStart(sf)))
        틀림.add(`${sf.getLineAndCharacterOfPosition(w.getStart(sf)).line + 1} — 넘기기 call 뒤 waitForValue 로 번호가 앞+1 과 같아지길 기다린다. 출현기는 그 웨이브 몬스터를 다 낸 뒤에 번호를 올려 30초를 넘기도 하고 2 오르기도 한다. kit \`@platform/kit/parts\` 의 웨이브넘기기(game, { 넘기기, 웨이브, 적수 }, 나왔나)로 넘기고 서비스 도우미는 넘기기 call 과 웨이브 번호 주소만 들고 있는다`);
      return false;
    });
    return false;
  });
  for (const 줄 of 반복넘김자리(sf)) 틀림.add(줄);
  return [...틀림];
}

// 반복마다 다시 도는 자리. for 의 초깃값 · for-of 의 대상은 한 번만 돈다
const 되푸는자리 = (n: ts.Node): (ts.Node | undefined)[] =>
  ts.isForStatement(n) ? [n.condition, n.incrementor, n.statement] : ts.isForOfStatement(n) || ts.isForInStatement(n) ? [n.statement] : ts.isWhileStatement(n) || ts.isDoStatement(n) ? [n.expression, n.statement] : [];

/**
 * 반복문 안에서 넘기기 call 을 부르는 자리. setupCall 은 배우기가 웨이브 넘기기에서 불러 본 함수만 쓰니(authoring-check-game-setup.ts) 되풀이해 부르면 웨이브 넘기기를 직접 짠 것이다.
 * 16142 는 1초마다 남은 적 치우기 · 5초마다 넘기기를 원하는 적이 나왔는지 안 보고 되풀이해, 값을 읽을 적이 살아 있는 순간을 놓치고 케이스마다 마지막 웨이브까지 갔다.
 * 그 도우미는 setupCall 을 객체 속성 함수(`넘기기: async () => …`)에 담아 다른 함수의 반복문에서 `곳.넘기기()` 로 불렀다. 그래서 같은 파일 함수 · 속성 함수를 여러 겹 따라간다.
 * kit 웨이브넘기기를 부르는 함수는 따라가지 않는다. 종류마다 kit 을 부르는 반복은 지침대로 쓴 것이다.
 * ponytail: 다른 파일에서 가져온 함수 · forEach 같은 콜백 반복 · 재귀는 안 따라간다. 속성 함수는 받는 객체를 안 보고 이름으로만 맞춘다
 */
function 반복넘김자리(sf: ts.SourceFile): string[] {
  const 이름함수 = new Set<string>();
  const 속성함수 = new Set<string>();
  const 닿나 = (y: ts.Node) =>
    ts.isCallExpression(y) && (부른이름(y) === 'setupCall' || (ts.isIdentifier(y.expression) ? 이름함수 : ts.isPropertyAccessExpression(y.expression) ? 속성함수 : new Set<string>()).has(부른이름(y)));
  // 넘기기를 몇 겹 감싼 함수도 다 찾을 때까지 되풀이한다
  for (let 늘었다 = true; 늘었다; ) {
    늘었다 = false;
    들었나(sf, (x) => {
      const 이름 = 함수인가(x) ? 함수이름(x) : undefined;
      if (이름 === undefined) return false;
      const 모음 = ts.isFunctionDeclaration(x) || ts.isVariableDeclaration(x.parent) ? 이름함수 : 속성함수;
      if (!모음.has(이름) && 들었나(x, 닿나) && !들었나(x, (y) => ts.isCallExpression(y) && 부른이름(y) === '웨이브넘기기')) {
        모음.add(이름);
        늘었다 = true;
      }
      return false;
    });
  }
  const 틀림 = new Set<string>();
  들었나(sf, (n) => {
    for (const 자리 of 반복인가(n) ? 되푸는자리(n) : [])
      if (자리 !== undefined)
        들었나(자리, (y) => {
          if (닿나(y))
            틀림.add(`${sf.getLineAndCharacterOfPosition(y.getStart(sf)).line + 1} — 반복문 안에서 넘기기 call(setupCall)을 부른다. 웨이브 번호 · 적 수가 오르길 기다리지 않고 넘기기 · 남은 적 치우기를 되풀이하면 나왔는지 보더라도 읽을 적이 살아 있는 순간을 놓치고 마지막 웨이브까지 간다. kit \`@platform/kit/parts\` 의 웨이브넘기기(game, { 넘기기, 웨이브, 적수 }, 나왔나)로 넘기고 원하는 적은 나왔나로 본다`);
          return false;
        }, false);
    return false;
  });
  return [...틀림];
}
