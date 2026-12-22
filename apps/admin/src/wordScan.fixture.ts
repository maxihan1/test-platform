// 서버 · 테스트 실행기 · kit · 성능 에이전트 · 작성 스크립트 코드에서 사람에게 나갈 수 있는 한글 글을 뽑는다 — serverWords.test.ts 와 fixedWords.test.ts 가 같이 쓴다
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

export interface 글줄 {
  줄: number;
  글: string;
}

// 개발자만 보는 로그다. `표.로그(…)`(성능 「실행 로그」)는 화면에 나가서 여기 안 든다 — 맨 이름 `로그(…)` 만 정기 실행의 로그 콜백이다
const 로그호출 = /^(?:console|콘솔)\.|(?:^|\.)log\.\w+$|^로그(?:\.\w+)?$|stderr\.write$/u;
// 글을 찾거나 비교하는 데 쓰는 인자 — 사람에게 나가지 않는다
const 비교하는함수 = new Set(['includes', 'startsWith', 'endsWith', 'indexOf', 'has', 'get', 'delete', 'split', 'test', 'match', 'localeCompare']);
const 찾아바꾸는함수 = new Set(['replace', 'replaceAll']);
const 같은지 = new Set([
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
  ts.SyntaxKind.EqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsToken,
]);
const SQL = /\b(?:SELECT|INSERT INTO|UPDATE|DELETE FROM|CREATE TABLE|ALTER TABLE)\b/u;

function 글자열인가(n: ts.Node): n is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral | ts.TemplateExpression {
  return ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n);
}

/**
 * 끼워 넣는 값(`${…}`)은 `{}` 로 줄인다 — 그 안의 글은 따로 걸린다.
 * 서버가 만들어 내는 CSS · k6 스크립트 안의 주석은 사람에게 안 나가서 뺀다
 */
function 보이는글(n: ts.StringLiteral | ts.NoSubstitutionTemplateLiteral | ts.TemplateExpression): string {
  const 글 = ts.isTemplateExpression(n) ? n.head.text + n.templateSpans.map((s) => `{}${s.literal.text}`).join('') : n.text;
  return 글.replace(/\/\*[\s\S]*?\*\//gu, '').replace(/^\s*\/\/.*$/gmu, '');
}

function 안나가는자리(n: ts.Node): boolean {
  const 부모 = n.parent;
  if (ts.isPropertyAssignment(부모) && 부모.name === n) return true;
  if (ts.isElementAccessExpression(부모) && 부모.argumentExpression === n) return true;
  if (ts.isComputedPropertyName(부모) || ts.isCaseClause(부모)) return true;
  if (ts.isBinaryExpression(부모) && 같은지.has(부모.operatorToken.kind)) return true;
  if (ts.isCallExpression(부모) && ts.isPropertyAccessExpression(부모.expression)) {
    const 이름 = 부모.expression.name.text;
    if (비교하는함수.has(이름)) return true;
    if (찾아바꾸는함수.has(이름) && 부모.arguments[0] === n) return true;
  }
  return false;
}

/**
 * 서버 코드 한 파일에서 사람에게 나갈 수 있는 한글 글을 뽑는다.
 * 빼는 것 — 로그 호출 · 타입 · 열쇠 · 비교 · SQL · 띄어쓰기 없는 단어 하나(값이나 이름이다).
 * 잡는 쪽으로 틀리게 짰다: 새 폴더 · 새 도우미 함수가 생겨도 목록을 고칠 일이 없다
 */
export function 서버글(경로: string, 원문: string, 자리: (n: ts.Node) => boolean = () => true): 글줄[] {
  const sf = ts.createSourceFile(경로, 원문, ts.ScriptTarget.Latest, true);
  const 결과: 글줄[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n) || ts.isImportDeclaration(n)) return;
    if (ts.isCallExpression(n) && 로그호출.test(n.expression.getText(sf))) return;
    if (글자열인가(n) && !안나가는자리(n) && 자리(n)) {
      const 글 = 보이는글(n);
      if (/[가-힣]/u.test(글) && /\s/u.test(글.trim()) && !SQL.test(글)) {
        결과.push({ 줄: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, 글 });
      }
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 결과;
}

export function 파일들(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return 파일들(p);
    return /(?<!\.test|\.d|[Ff]ixture)\.ts$/u.test(e.name) ? [p] : [];
  });
}


const 사유이름 = new Set(['이유', 'reason', 'error', 'detail', '사유']);
const 사유함수 = /실패|끝낸다|그만|알린다|되돌리기|^분석$|^분석보내기$/u;
// 사람이 PR · 커밋 · Issue Bunker 댓글 · Figma 댓글로 읽는 글을 짓는 함수 · 변수 — 그 안의 글 전부를 본다(2026-12-01 사용자)
const 사람글함수 = /PR본문|PR제목|커밋메시지|커밋글|본문처리줄|피그마댓글요청/u;

const 함수이름 = (e: ts.Expression): string => (ts.isIdentifier(e) ? e.text : ts.isPropertyAccessExpression(e) ? e.name.text : '');

/** 사람에게 나가는 사유 자리 — 사유 이름 속성 · `new XxxError(…)` 인자 · 이름에 실패 · 끝낸다 · 그만 · 알린다 · 되돌리기 · 분석 이 든 함수 호출의 인자(글에서 4단계 위까지) · PR · 커밋 · 댓글 글을 짓는 함수 안의 글 */
export function 사유자리(n: ts.Node): boolean {
  let a: ts.Node | undefined = n.parent;
  for (let i = 0; i < 4 && a; i += 1, a = a.parent) {
    if (ts.isPropertyAssignment(a) && (ts.isIdentifier(a.name) || ts.isStringLiteral(a.name)) && 사유이름.has(a.name.text)) return true;
    if (ts.isNewExpression(a) && /Error$/u.test(함수이름(a.expression))) return true;
    if (ts.isCallExpression(a) && 사유함수.test(함수이름(a.expression))) return true;
  }
  for (let b: ts.Node | undefined = n.parent; b; b = b.parent) {
    if (ts.isFunctionDeclaration(b) && b.name !== undefined && 사람글함수.test(b.name.text)) return true;
    if (ts.isVariableDeclaration(b) && ts.isIdentifier(b.name) && 사람글함수.test(b.name.text)) return true;
  }
  return false;
}
