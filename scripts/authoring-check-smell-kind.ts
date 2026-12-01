// 케이스 코드 냄새 검사(종류별 경고) — 웹 · 앱 · 게임이 각자 잘 빠지는 꼴을 짚는다 (도메인/작성 §3.6 「프로시저 짜기」 · AIM-F4-01)
// 줄만 낸다. 확신이 없는 꼴이라 종료 코드에는 넣지 않고 경고로만 쓴다

import ts from 'typescript';

import { 기본역할 } from '@platform/kit/accounts';

import type { 파일글 } from './authoring-check-proc.js';
import { 도우미자리, 읽기, 줄번호 } from './authoring-check-smell.js';

export type 서비스종류 = '웹' | '앱' | '게임' | 'API';

const 부른이름 = (c: ts.CallExpression): string => (ts.isPropertyAccessExpression(c.expression) ? c.expression.name.text : ts.isIdentifier(c.expression) ? c.expression.text : '');

/** 글 안의 모든 노드를 돌며 f 를 부른다 */
function 훑기(sf: ts.SourceFile, f: (n: ts.Node) => void): void {
  const 걷기 = (n: ts.Node): void => {
    f(n);
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
}

// ── 웹 ──────────────────────────────────────────────────────────

/** 프로시저 파일이 `.meta({ secret: true, account: '역할' })` 로 받는 역할 계정. 칸에 역할이 없는 일반 회원은 서비스 로그인 계정 하나라 다 같이 쓰는 것이 정상이라 뺀다 */
function 쓴역할들(sf: ts.SourceFile): Set<string> {
  const 역할들 = new Set<string>();
  훑기(sf, (n) => {
    if (!ts.isCallExpression(n) || 부른이름(n) !== 'meta') return;
    const 칸 = n.arguments[0];
    if (칸 === undefined || !ts.isObjectLiteralExpression(칸)) return;
    const 값 = (키: string) => 칸.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === 키)?.initializer;
    const 역할 = 값('account');
    if (값('secret')?.kind === ts.SyntaxKind.TrueKeyword && 역할 !== undefined && ts.isStringLiteralLike(역할) && 역할.text !== 기본역할) 역할들.add(역할.text);
  });
  return 역할들;
}

function 웹냄새(파일들: readonly 파일글[]): string[] {
  const 줄들: string[] = [];
  const 역할파일 = new Map<string, string[]>();
  for (const f of 파일들) {
    const sf = 읽기(f);
    훑기(sf, (n) => {
      if (ts.isCallExpression(n) && 부른이름(n) === 'waitForTimeout') 줄들.push(`${f.경로}:${줄번호(n)} waitForTimeout 으로 시간만 기다린다 — 기다릴 화면 상태(요소 · 글자 · 주소)를 기다린다`);
      else if (ts.isCallExpression(n) && 부른이름(n) === 'nth') 줄들.push(`${f.경로}:${줄번호(n)} nth() 순서 선택자를 쓴다 — 순서가 바뀌면 다른 것을 누른다. 글자 · 역할 · 테스트 id 로 찾는다`);
      else if (ts.isStringLiteralLike(n) && /:nth-(child|of-type)\(|\bnth=/.test(n.text)) 줄들.push(`${f.경로}:${줄번호(n)} 순서 선택자 「${n.text.slice(0, 40)}」 를 쓴다 — 글자 · 역할 · 테스트 id 로 찾는다`);
    });
    if (f.글.includes('defineProcedure')) for (const 역할 of 쓴역할들(sf)) 역할파일.set(역할, [...(역할파일.get(역할) ?? []), f.경로]);
  }
  // 한 프로시저 안 케이스끼리 같은 계정을 쓰는 것은 정상이라 파일이 둘 이상일 때만 짚는다
  for (const [역할, 경로들] of 역할파일) if (경로들.length > 1) 줄들.push(`${경로들[0]}:1 역할 「${역할}」 계정을 프로시저 ${경로들.length}개가 같이 쓴다(${경로들.join(' · ')}) — 한 계정은 한 프로시저가 쓴다. 따로 계정을 받는다`);
  return 줄들;
}

// ── 앱 ──────────────────────────────────────────────────────────

const 기기분기 = /samsung|삼성|xiaomi|huawei|\boppo\b|\bvivo\b|pixel|galaxy|제조사|기기\s*모델|manufacturer|deviceModel|getDeviceModel|SM-[A-Z]\d{3}/i;
// kit 앱비우기 · 앱다시깔기가 지침이 정한 길이다(tpx-author app.md §3 「앱 생명 주기」 — clearApp 을 직접 쓰지 않는다). import 만 하고 안 부르면 안 비운다
const 앱초기화 = /(?:앱비우기|앱다시깔기)\s*\(|clearApp|pm\s+clear|clear-data|resetApp|앱\s*데이터\s*(초기화|지우)|앱초기화|데이터초기화/;
const 눌러서짝 = new Set(['sort', 'toSorted', 'findIndex', 'reduce']);
const 누르기 = /^(tap|click|press|longPress|doubleTap|touch|touchAction|swipe|drag)$/i;

/** 숫자나 x · y 이름 — 좌표 자리에 흔히 오는 것 */
const 좌표값 = (e: ts.Expression): boolean => ts.isNumericLiteral(e) || (ts.isIdentifier(e) && /^[xy]$/i.test(e.text));

function 앱냄새(파일들: readonly 파일글[], 폴더글들: readonly 파일글[]): string[] {
  const 줄들: string[] = [];
  for (const f of 파일들) {
    const sf = 읽기(f);
    훑기(sf, (n) => {
      // 폰마다 갈라지는 분기는 도우미 안에 가둔다 — 케이스 파일에 퍼지면 폰이 바뀔 때 다 고쳐야 한다
      const 조건 = ts.isIfStatement(n) || ts.isSwitchStatement(n) ? n.expression : ts.isConditionalExpression(n) ? n.condition : undefined;
      if (조건 !== undefined && !도우미자리(f.경로) && 기기분기.test(조건.getText())) 줄들.push(`${f.경로}:${줄번호(n)} 기기 모델 · 제조사로 갈라지는 코드가 도우미 밖에 있다 — pages · helpers 안으로 옮긴다`);
      if (ts.isPropertyAccessExpression(n) && n.name.text === 'y') {
        const 짝 = ts.findAncestor(n, (a) => (ts.isBinaryExpression(a) && [ts.SyntaxKind.LessThanToken, ts.SyntaxKind.GreaterThanToken, ts.SyntaxKind.LessThanEqualsToken, ts.SyntaxKind.GreaterThanEqualsToken, ts.SyntaxKind.MinusToken].includes(a.operatorToken.kind)) || (ts.isCallExpression(a) && 눌러서짝.has(부른이름(a))));
        if (짝 !== undefined) 줄들.push(`${f.경로}:${줄번호(n)} 화면 y 좌표로 요소를 견주거나 짝짓는다 — 요소의 접근성 이름 · 글자로 찾는다`);
      }
      if (ts.isCallExpression(n) && 누르기.test(부른이름(n))) {
        const 객체좌표 = n.arguments.some((a) => ts.isObjectLiteralExpression(a) && ['x', 'y'].every((k) => a.properties.some((p) => (ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p)) && ts.isIdentifier(p.name) && p.name.text === k)));
        if (객체좌표 || (n.arguments.length >= 2 && 좌표값(n.arguments[0]!) && 좌표값(n.arguments[1]!))) 줄들.push(`${f.경로}:${줄번호(n)} 좌표로 누른다 — 요소를 찾아 누른다`);
      }
    });
    if (f.글.includes('defineProcedure')) {
      // 앱 데이터 초기화는 가져다 쓰는 도우미 안에 있어도 된다 — 한 단계만 따라간다
      const 가져온것 = sf.statements.flatMap((s) => (ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier) ? [s.moduleSpecifier.text.replace(/\.(js|ts)$/, '').split('/').pop()!] : []));
      const 들 = [f, ...폴더글들.filter((o) => 가져온것.some((이름) => o.경로.replace(/\.ts$/, '').endsWith(`/${이름}`)))];
      if (!들.some((o) => 앱초기화.test(o.글))) 줄들.push(`${f.경로}:1 케이스 앞 앱 데이터 초기화(kit "앱비우기")가 없다 — 앞 실행이 남긴 로그인 · 설정에 기대지 않게 시작 상태를 비운다`);
    }
  }
  // 한 줄에 `.y` 가 둘이면(a.y - b.y) 같은 줄이 두 번 나온다
  return [...new Set(줄들)];
}

// ── 게임 ────────────────────────────────────────────────────────

const 플레이동작 = /걷|줍|이동|누르|누름|공격|점프|walk|pick|move|press|tap|click|attack|jump/i;

function 게임냄새(파일들: readonly 파일글[]): string[] {
  const 정의 = new Map<string, { 경로: string; 줄: number }[]>();
  for (const f of 파일들) {
    훑기(읽기(f), (n) => {
      const 이름 = ts.isFunctionDeclaration(n) && n.name !== undefined ? n.name.text : ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer !== undefined && (ts.isArrowFunction(n.initializer) || ts.isFunctionExpression(n.initializer)) ? n.name.text : undefined;
      if (이름 !== undefined && 플레이동작.test(이름)) 정의.set(이름, [...(정의.get(이름) ?? []), { 경로: f.경로, 줄: 줄번호(n) }]);
    });
  }
  const 줄들: string[] = [];
  for (const [이름, 자리들] of 정의) {
    for (const 자리 of 자리들.filter((x) => !도우미자리(x.경로))) 줄들.push(`${자리.경로}:${자리.줄} 플레이 동작 ${이름} 을 도우미 밖에서 새로 만들었다 — 이 서비스 도우미(pages · helpers)에 있는 것을 쓰거나 거기에 더한다`);
    const 파일수 = new Set(자리들.map((x) => x.경로)).size;
    if (파일수 > 1 && 자리들.every((x) => 도우미자리(x.경로))) 줄들.push(`${자리들[0]!.경로}:${자리들[0]!.줄} 플레이 동작 ${이름} 이 ${파일수}개 파일에 따로 있다 — 하나만 두고 나머지는 가져다 쓴다`);
  }
  return 줄들;
}

/** 서비스 종류에 맞는 냄새 줄 — API 는 화면이 없어 볼 것이 없다 */
export function 종류냄새(종류: 서비스종류, 바뀐: readonly 파일글[], 폴더글들: readonly 파일글[]): string[] {
  if (종류 === '웹') return 웹냄새(바뀐);
  if (종류 === '앱') return 앱냄새(바뀐, 폴더글들);
  if (종류 === '게임') return 게임냄새(바뀐);
  return [];
}
