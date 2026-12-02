// 게임 빠른 검사의 웨이브 넘기기 짚기. setupCall 로 넘긴 뒤 waitForValue 로 번호가 앞+1 과 같아지길 기다리는 형태를 kit 웨이브넘기기로 바꾸게 한다 (도메인/게임 §3.10 "작성 — 한 바퀴" 6 · 2026-12-03 16139)

import ts from 'typescript';

import { 들었나, 부른이름, 함수인가, 함수이름 } from './authoring-check-game-walk.js';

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
  return [...틀림];
}
