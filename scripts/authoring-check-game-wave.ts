// 게임 빠른 검사의 웨이브 넘기기 짚기. setupCall 로 넘긴 뒤 waitForValue 로 번호가 앞+N 과 같아지길 기다리는 형태를 kit 웨이브넘기기로 바꾸게 한다 (도메인/게임 §3.10 "작성 — 한 바퀴" 6 · 2026-12-03 16139)

import ts from 'typescript';

import { 들었나, 부른이름, 함수인가, 함수이름 } from './authoring-check-game-walk.js';

const 벗기기 = (e: ts.Expression): ts.Expression => (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) ? 벗기기(e.expression) : e);
const 하나늘림 = (e: ts.Expression | undefined): boolean => {
  const n = e === undefined ? undefined : 벗기기(e);
  return n !== undefined && ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken && ts.isNumericLiteral(벗기기(n.right));
};

/**
 * 넘기기 call(setupCall, 또는 setupCall 을 부르는 같은 파일 함수)을 부르는 함수 안에서 waitForValue 셋째 인자가 `앞 + 수` 인 자리.
 * 출현기는 그 웨이브 몬스터를 다 낸 뒤에 번호를 올려 한 웨이브가 30초를 넘기도 하고, 투표 웨이브는 2 오른다(2026-12-03 16139 · 17건 Fail).
 * ponytail: 다른 파일에서 가져온 넘기기 함수는 안 따라간다
 */
export function 웨이브직접자리(sf: ts.SourceFile): string[] {
  const 넘기는함수 = new Set<string>();
  들었나(sf, (x) => {
    const 이름 = 함수인가(x) ? 함수이름(x) : undefined;
    if (이름 !== undefined && 들었나(x, (y) => ts.isCallExpression(y) && 부른이름(y) === 'setupCall')) 넘기는함수.add(이름);
    return false;
  });
  const 틀림 = new Set<string>();
  들었나(sf, (x) => {
    if (!함수인가(x) || !들었나(x, (y) => ts.isCallExpression(y) && (부른이름(y) === 'setupCall' || (ts.isIdentifier(y.expression) && 넘기는함수.has(y.expression.text))))) return false;
    들었나(x, (y) => {
      if (ts.isCallExpression(y) && 부른이름(y) === 'waitForValue' && 하나늘림(y.arguments[2]))
        틀림.add(`${sf.getLineAndCharacterOfPosition(y.getStart(sf)).line + 1} — 넘기기 call 뒤 waitForValue 로 번호가 앞+N 과 같아지길 기다린다. 출현기는 그 웨이브 몬스터를 다 낸 뒤에 번호를 올려 30초를 넘기도 하고 2 오르기도 한다. kit \`@platform/kit/parts\` 의 웨이브넘기기(game, { 넘기기, 웨이브 }, 나왔나)로 넘기고 서비스 도우미는 넘기기 call 과 웨이브 번호 주소만 들고 있는다`);
      return false;
    });
    return false;
  });
  return [...틀림];
}
