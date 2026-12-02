// 게임 빠른 검사의 값 표 필드 누락 짚기. 값 파일 종류별 기대 표가 요구사항 필드를 다 담았나 · verify.element 기대를 함수로 줄여 넘기나 (도메인/게임 §3.10 "작성 — 한 바퀴" 6 · 2026-12-03 16139)
// 16139 는 실행 중 채워지는 칸이 풀의 꺼진 인스턴스에서 0 으로 읽혀 Fail 나자 비교 칸을 줄여 Pass 로 만들었다. 요구사항 필드 22% 를 안 보고 커버로 셌다

import ts from 'typescript';

import { 받는이유, type 지도줄 } from './authoring-game-find.js';
import { 값줄들 } from './authoring-game-values.js';
import type { 판기록 } from './authoring-learn-check.js';
import { 들었나, 부른이름 } from './authoring-check-game-walk.js';

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/**
 * 값 파일 종류마다 요구사항 필드 — 숫자 칸 가운데 그 종류 값 줄 data.안옮김칸 에 받는 이유가 없는 것.
 * 종류 통째 안옮김(그 종류 자기 줄의 data.안옮김)이면 요구사항이 아니라 뺀다 (authoring-game-fields 필드빠짐 과 같은 기준)
 */
export function 요구필드표(줄들: readonly Pick<지도줄, 'kind' | 'key' | 'name' | 'learned'>[], 값파일기록: readonly 판기록[]): Map<string, Set<string>> {
  const 표 = new Map<string, Set<string>>();
  for (const r of 값파일기록) {
    if (r.값파일 === undefined) continue;
    const { 종류, 칸 } = r.값파일;
    const 값줄 = 값줄들(줄들, 종류);
    if (값줄.some((x) => x.key.split(':').at(-1) === 종류 && 받는이유(객체(x.learned!.data).안옮김))) continue;
    const 뺀 = (k: string) => 값줄.some((x) => 받는이유(객체(객체(x.learned!.data).안옮김칸)[k]));
    // 같은 종류 파일이 둘이면 칸을 모은다
    const 들 = 표.get(종류) ?? new Set<string>();
    for (const [k, v] of Object.entries(칸)) if (typeof v === 'number' && !뺀(k)) 들.add(k);
    표.set(종류, 들);
  }
  return 표;
}

const 이름글 = (n: ts.PropertyName): string | undefined => (ts.isIdentifier(n) || ts.isStringLiteralLike(n) || ts.isNumericLiteral(n) ? n.text : undefined);
const 벗기기 = (e: ts.Expression): ts.Expression => (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isSatisfiesExpression(e) || ts.isNonNullExpression(e) ? 벗기기(e.expression) : e);
const 줄 = (sf: ts.SourceFile, n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;

const 고칠말 = '실행 중 채워지는 칸은 풀의 꺼진 인스턴스가 아니라 맵에 나와 활성화된 인스턴스에서 읽는다. 요구사항에서 뺄 칸은 지도 줄 data.안옮김칸 에 이유를 적는다';

/** 그 식이 `inactive: true` 를 든 객체 글자인가 — 같은 파일 변수는 초깃값을 한 번 따라간다 */
function 꺼진것도인가(sf: ts.SourceFile, e: ts.Expression): boolean {
  let 값 = 벗기기(e);
  if (ts.isIdentifier(값)) {
    const 이름 = 값.text;
    let 초깃값: ts.Expression | undefined;
    들었나(sf, (d) => (ts.isVariableDeclaration(d) && ts.isIdentifier(d.name) && d.name.text === 이름 && d.initializer !== undefined ? ((초깃값 = d.initializer), true) : false));
    if (초깃값 === undefined) return false;
    값 = 벗기기(초깃값);
  }
  return ts.isObjectLiteralExpression(값) && 값.properties.some((p) => ts.isPropertyAssignment(p) && 이름글(p.name) === 'inactive' && 벗기기(p.initializer).kind === ts.SyntaxKind.TrueKeyword);
}

/**
 * 꺼진 인스턴스에서 값을 읽는 자리 — `game.get` · `game.members` 에 `inactive: true` 를 넘긴다. 풀에 꺼져 있는 인스턴스는 나올 때 채우는 칸(최대 체력 · 반경)이 0 이라
 * 16139 악마 값 비교 31건이 두 칸만 0 으로 Fail 났다(2026-12-03 사용자 · 감시 세션). 옵션 없이 읽으면 꺼진 것은 못 찾아 오류가 나 0 이 값으로 섞이지 않는다.
 * 찾기(findAll · find · waitFor)의 inactive 는 나오길 기다리거나 세는 데 쓰여 안 본다
 */
export function 꺼진읽기자리(sf: ts.SourceFile): string[] {
  const 틀림: string[] = [];
  들었나(sf, (n) => {
    if (!ts.isCallExpression(n) || !ts.isPropertyAccessExpression(n.expression) || !['get', 'members'].includes(부른이름(n))) return false;
    if (n.arguments.some((a) => 꺼진것도인가(sf, a)))
      틀림.push(`${줄(sf, n)} — 꺼진 인스턴스에서 값을 읽는다(game.${부른이름(n)} … inactive: true). 꺼진 인스턴스는 나올 때 채우는 칸이 0 이다. ${고칠말.split('. ')[0]}. 맵 들어가기 · 웨이브 넘기기로 인스턴스가 나와 활성화될 때까지 기다린 뒤 옵션 없이 읽는다`);
    return false;
  });
  return 틀림;
}

/**
 * 값 표 — 이름이 값 파일 종류인 속성의 값이 칸 → 값 객체 글자이고, 그 칸 가운데 하나라도 값 파일에 있는 것. 요구사항 필드 가운데 표에 없는 칸이 있으면 틀림.
 * verify.element 넷째 인자(또는 그 인자를 초깃값으로 가진 변수)가 칸 객체 글자면 둘째 인자 열쇠 끝(`monster:<종류>`)의 종류로 같은 셈을 한다.
 * 기대 줄이기 — 넷째 인자가 값 표 항목을 통째로 받는 함수 호출이거나, 값 표 항목을 나머지(`...`) 구조 분해로 칸을 떼면 틀림. 표를 다 담아도 비교 직전에 줄이면 같은 일이다. 칸 하나를 꺼내 바꾸는 `Number(값.X[칸])` 은 안 본다.
 * ponytail: 다른 파일의 값 표 · 함수 인자로 받은 기대를 안에서 줄이기 · 반복 안 continue · 다시 대입은 안 따라간다(case-review 12 가 본다). 실행 결과 elementChecks 로 대조하는 길은 계약(ElementCheck)에 칸 목록이 없어 아직 안 쓴다
 */
export function 값표빠짐자리(sf: ts.SourceFile, 요구: ReadonlyMap<string, ReadonlySet<string>>): string[] {
  if (요구.size === 0) return [];
  const 틀림: string[] = [];
  const 표이름 = new Set<string>();
  const 칸이름들 = (o: ts.ObjectLiteralExpression) => new Set(o.properties.flatMap((p) => (ts.isPropertyAssignment(p) ? [이름글(p.name)].filter((x) => x !== undefined) : [])));
  const 빠진칸 = (n: ts.Node, 종류: string, 필드: ReadonlySet<string>, 칸들: ReadonlySet<string>): void => {
    const 빠짐 = [...필드].filter((k) => !칸들.has(k));
    if (빠짐.length > 0)
      틀림.push(`${줄(sf, n)} — ${종류} 값 표가 요구사항 필드 ${필드.size}건 중 ${빠짐.length}건(${빠짐.slice(0, 5).join(' · ')}${빠짐.length > 5 ? ` 외 ${빠짐.length - 5}건` : ''})을 빼고 비교한다. 요구사항 필드는 전부 비교한다. ${고칠말}`);
  };
  들었나(sf, (n) => {
    if (!ts.isPropertyAssignment(n)) return false;
    const 종류 = 이름글(n.name);
    const 필드 = 종류 === undefined ? undefined : 요구.get(종류);
    const 값 = 벗기기(n.initializer);
    if (필드 === undefined || !ts.isObjectLiteralExpression(값)) return false;
    const 칸들 = 칸이름들(값);
    if (![...칸들].some((k) => 필드.has(k))) return false;
    // 그 표를 담은 변수 이름 — 기대 줄이기 짚기가 쓴다
    let 위: ts.Node = n.parent;
    while (위 !== undefined && !ts.isVariableDeclaration(위) && !ts.isSourceFile(위)) 위 = 위.parent;
    if (위 !== undefined && ts.isVariableDeclaration(위) && ts.isIdentifier(위.name)) 표이름.add(위.name.text);
    빠진칸(n, 종류!, 필드, 칸들);
    return false;
  });
  // 값표['종류'] · 값표.종류 처럼 표 항목을 꺼내는 식
  const 표항목인가 = (e: ts.Node): boolean =>
    (ts.isElementAccessExpression(e) || ts.isPropertyAccessExpression(e)) && ts.isIdentifier(벗기기(e.expression)) && 표이름.has((벗기기(e.expression) as ts.Identifier).text);
  const 줄인호출 = (e: ts.Expression): boolean => {
    const c = 벗기기(e);
    return ts.isCallExpression(c) && c.arguments.some((a) => 표항목인가(벗기기(a)));
  };
  들었나(sf, (n) => {
    if (ts.isVariableDeclaration(n) && ts.isObjectBindingPattern(n.name) && n.initializer !== undefined && 표항목인가(벗기기(n.initializer)) && n.name.elements.some((e) => e.dotDotDotToken !== undefined))
      틀림.push(`${줄(sf, n)} — 값 표 항목에서 칸을 떼어 나머지(...)만 쓴다(${n.getText(sf).slice(0, 60)}). 값 표 항목을 그대로 넘겨 요구사항 필드를 전부 비교한다. ${고칠말}`);
    if (!ts.isCallExpression(n) || 부른이름(n) !== 'element' || n.arguments[3] === undefined) return false;
    let 기대 = 벗기기(n.arguments[3]);
    if (ts.isIdentifier(기대)) {
      const 이름 = 기대.text;
      let 선언: ts.VariableDeclaration | undefined;
      들었나(sf, (d) => (ts.isVariableDeclaration(d) && ts.isIdentifier(d.name) && d.name.text === 이름 && d.initializer !== undefined && d.getStart(sf) < n.getStart(sf) ? ((선언 = d), false) : false));
      if (선언 !== undefined) 기대 = 선언.initializer!;
    }
    const 열쇠 = n.arguments[1] === undefined ? undefined : 벗기기(n.arguments[1]);
    const 종류 = 열쇠 !== undefined && ts.isStringLiteralLike(열쇠) ? 열쇠.text.split(':').at(-1)! : undefined;
    const 필드 = 종류 === undefined ? undefined : 요구.get(종류);
    if (필드 !== undefined && ts.isObjectLiteralExpression(기대) && [...칸이름들(기대)].some((k) => 필드.has(k))) 빠진칸(n, 종류!, 필드, 칸이름들(기대));
    if (줄인호출(기대)) 틀림.push(`${줄(sf, n)} — verify.element 기대 결과를 값 표 항목을 받는 함수로 줄여 넘긴다(${기대.getText(sf).slice(0, 60)}). 값 표 항목을 그대로 넘겨 요구사항 필드를 전부 비교한다. ${고칠말}`);
    return false;
  });
  return 틀림;
}
