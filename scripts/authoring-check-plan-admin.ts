// 나누기 계획 검사의 관리 API 줄 — 케이스 몸통 admin 으로 서버 데이터를 변경하는 줄은 writes 가 있어야 한다 (작성 §3.6 "★ 멀티 디바이스" "검증" 1 · 2026-12-04 LEFT-F1-34)
// 지침에만 있던 규칙이다. admin 으로 읽기만 하는 줄(게임 `접속자(admin)` 같은 상태 조회)은 데이터를 안 바꿔 writes 를 요구하지 않는다
import ts from 'typescript';

import { type 나누기계획, 줄번호 } from '../apps/admin/src/catalog/devicePlan.js';

const 쓰기메서드 = /^(?:post|put|patch|delete)$/;
const 쓰기글자 = /^(?:POST|PUT|PATCH|DELETE)$/i;

/** admin 의 쓰기 메서드 부르기(`admin.post(…)`)나 쓰기 방법 글자(`보내기(admin, 'POST', …)`)가 있나 */
function 쓰기있나(n: ts.Node): boolean {
  let 있음 = false;
  const 걷기 = (x: ts.Node): void => {
    if (ts.isCallExpression(x)) {
      const e = x.expression;
      if (ts.isPropertyAccessExpression(e) && ts.isIdentifier(e.expression) && e.expression.text === 'admin' && 쓰기메서드.test(e.name.text)) 있음 = true;
      if (x.arguments.some((a) => ts.isStringLiteral(a) && 쓰기글자.test(a.text))) 있음 = true;
    }
    if (!있음) ts.forEachChild(x, 걷기);
  };
  걷기(n);
  return 있음;
}

/**
 * helpers 파일에서 몸에 쓰기 부르기가 있는 함수 이름(맨 위 function · const 화살표 함수).
 * ponytail: 한 단계만 본다. 쓰는 도우미를 감싼 도우미(`글올리기 → 보내기(admin, 'POST')` 를 부르는 `준비하기`)는 못 센다. 그런 줄이 빠지면 두 단계로 넓힌다
 */
export function 쓰는도우미들(도우미글들: readonly string[]): Set<string> {
  const 이름들 = new Set<string>();
  for (const 글 of 도우미글들) {
    for (const s of ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true).statements) {
      if (ts.isFunctionDeclaration(s) && s.name !== undefined && 쓰기있나(s)) 이름들.add(s.name.text);
      else if (ts.isVariableStatement(s)) {
        for (const d of s.declarationList.declarations) if (ts.isIdentifier(d.name) && d.initializer !== undefined && 쓰기있나(d.initializer)) 이름들.add(d.name.text);
      }
    }
  }
  return 이름들;
}

/** 케이스가 admin 으로 데이터를 변경하나. admin 쓰기 메서드를 직접 부르거나, 쓰는 도우미에 admin 을 넘긴 것이다. 글자 · 주석 안의 admin 은 안 센다 */
function 관리쓰기(글: string, 쓰는: ReadonlySet<string>): boolean {
  let 있음 = false;
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n)) {
      const e = n.expression;
      const 이름 = ts.isIdentifier(e) ? e.text : ts.isPropertyAccessExpression(e) ? e.name.text : null;
      if (ts.isPropertyAccessExpression(e) && ts.isIdentifier(e.expression) && e.expression.text === 'admin' && 쓰기메서드.test(e.name.text)) 있음 = true;
      if (이름 !== null && 쓰는.has(이름) && n.arguments.some((a) => ts.isIdentifier(a) && a.text === 'admin')) 있음 = true;
    }
    if (!있음) ts.forEachChild(n, 걷기);
  };
  걷기(ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true));
  return 있음;
}

/** 이번에 쓰거나 고친 케이스 파일 가운데 admin 으로 데이터를 변경하는데 계획 줄의 writes 가 빈 것 */
export function 관리준비빈writes(계획: 나누기계획 | null, 글들: readonly string[], 쓰는: ReadonlySet<string> = new Set()): string[] {
  if (계획 === null) return [];
  const 빈 = new Set(계획.units.filter((u) => u.writes.length === 0).map((u) => u.id));
  const 번호들 = 글들.filter((글) => 관리쓰기(글, 쓰는)).flatMap((글) => 줄번호(글) ?? []);
  return [...new Set(번호들)].filter((id) => 빈.has(id)).map((id) => `${id} 는 관리 API(admin)로 데이터를 변경하는데 writes 가 비었다. 변경하는 데이터를 writes 에 적는다`);
}
