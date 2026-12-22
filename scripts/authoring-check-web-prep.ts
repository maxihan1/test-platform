// 웹 준비 도우미 검사. 손본 준비 도우미가 표본 실행에서 Pass 했나 · 부르는 경로가 애플리케이션 지도 · 가이드에 있나 · 보류 전에 지도의 준비 후보를 봤나 (도메인/작성 §3.6 팬아웃 "만든 공용 부품은 표본 케이스로 거른다" · 2026-12-04 PRP-F4-01)
// 웹은 배우기 · 맵이 없어 준비 수단을 표본 실행 기록과 애플리케이션 지도로 본다. 지침만 두면 지키는지 못 본다(2026-12-03 사용자 "검사도구도 있어야해")
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';

import ts from 'typescript';

import { 가이드경로들, 같은길, 경로칸, 기획서경로들 } from './authoring-check-app-prep.js';
import { 제외안내 } from './authoring-check-precondition.js';
import { type 감싼API, 감싼API들, 감싼쓰기, 부르는경로들, 폴더도우미글들 } from './authoring-check-prep-paths.js';
import { type 돌린판, 돌린기록들, 케이스파일읽기, 판들읽기 } from './authoring-gate3.js';
import { 백틱벗기기, 표읽기 } from './authoring-md-table.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

/** 에이전트가 웹 작성의 자식에게 주는 자료 폴더. 도우미 목록 표시 · 애플리케이션 지도(api-map.txt) · 가이드 원본이 있다 */
export const 웹자료환경 = 'AUTHORING_WEB_DIR';
const 지도이름 = 'api-map.txt';

export interface 파일글 {
  경로: string;
  글: string;
}

/** 준비 도우미 하나. 경로는 저장소 기준, 글은 그 함수의 글 */
export interface 준비도우미 {
  경로: string;
  이름: string;
  줄: number;
  글: string;
  길들: { 주소: string; 줄: number }[];
}

/** 데이터를 만들거나 변경 · 삭제하는 요청. 읽기만 하는 GET · HEAD 도우미는 준비 도우미가 아니다 */
const 쓰는요청 = /\.\s*(?:post|put|patch|delete)\s*\(|method\s*:\s*['"`](?:POST|PUT|PATCH|DELETE)['"`]/i;

/** 몸에서 쓰는 메서드를 감싼 API 함수(`apiPost(page, '/…')`)를 부르나. 이것만 부르는 MTW 도우미는 쓰는요청 글자가 없어 준비 도우미로 안 보였다(2026-12-04 LEFT-F1-39) */
function 감싼쓰기부름(n: ts.Node, 감싼: 감싼API): boolean {
  if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
    const 항목 = 감싼.get(n.expression.text);
    if (항목 !== undefined && 감싼쓰기(항목, n)) return true;
  }
  return ts.forEachChild(n, (c) => 감싼쓰기부름(c, 감싼) || undefined) === true;
}

/**
 * helpers 파일이 내보낸 함수 가운데 몸에서 대상 서버에 쓰는 요청을 보내는 것(쓰는 메서드를 감싼 API 함수를 부르는 것도). 웹 도우미는 첫 인자가 page 라 인자로는 못 가른다.
 * 길들은 파일 전체에서 읽어 같은 파일의 const 주소 · 감싼 함수에 넘긴 경로도 푼다(부르는경로들)
 */
export function 준비도우미들(f: 파일글, 감싼: 감싼API = new Map()): 준비도우미[] {
  const sf = ts.createSourceFile('x.ts', f.글, ts.ScriptTarget.Latest, true);
  const 파일길들 = 부르는경로들(f.글, 감싼);
  const 하나 = (이름: string, n: ts.Node): 준비도우미[] => {
    const 글 = n.getText(sf);
    const 줄 = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
    const 끝줄 = sf.getLineAndCharacterOfPosition(n.getEnd()).line + 1;
    if (!쓰는요청.test(글) && !감싼쓰기부름(n, 감싼)) return [];
    return [{ 경로: f.경로, 이름, 줄, 글, 길들: 파일길들.filter((g) => g.줄 >= 줄 && g.줄 <= 끝줄) }];
  };
  return sf.statements.flatMap((s) => {
    if (!ts.getModifiers(s as ts.HasModifiers)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) return [];
    if (ts.isFunctionDeclaration(s) && s.name !== undefined && s.body !== undefined) return 하나(s.name.text, s);
    if (ts.isVariableStatement(s)) return s.declarationList.declarations.flatMap((d) => (ts.isIdentifier(d.name) && d.initializer !== undefined && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer)) ? 하나(d.name.text, d) : []));
    return [];
  });
}

/**
 * 이번에 손본 준비 도우미. 도우미들은 helpers 폴더 전부, 바뀐은 이번 작성이 변경한 도우미 경로, 기준은 그 경로들의 기준 글이다.
 * 기준 시점의 도우미 글(바뀐 파일은 기준 글, 나머지는 지금 글)과 그때의 감싼 함수로 읽은 함수 가운데 같은 이름 · 같은 글 · 같은 경로가 있으면 안 손본 것이다.
 * 파일 위 const 주소나 부르는 감싼 함수만 변경해도(GET → POST · 앞 경로) 손본 것이다(2026-12-04 LEFT-F1-51).
 * 기준을 못 읽으면(null) 바뀐 파일을 새 파일로 본다. 바뀐 파일의 준비 도우미 전부와, 그 파일의 감싼 함수를 부르는 다른 파일 도우미도 나온다(2026-12-05 LEFT-F1-60)
 */
export function 손본준비도우미들(도우미들: readonly 파일글[], 바뀐: ReadonlySet<string>, 기준: ReadonlyMap<string, string> | null): 준비도우미[] {
  const 지금 = 감싼API들(도우미들);
  const 지금것들 = (f: 파일글): 준비도우미[] => 준비도우미들(f, 지금.get(f.경로));
  const 옛글들 = 도우미들.flatMap((f) => {
    const 글 = 바뀐.has(f.경로) ? 기준?.get(f.경로) : f.글;
    return 글 === undefined ? [] : [{ 경로: f.경로, 글 }];
  });
  const 옛감싼 = 감싼API들(옛글들);
  const 지문 = (d: 준비도우미): string => `${d.경로}\0${d.이름}\0${d.글}\0${d.길들.map((g) => g.주소).join('\0')}`;
  const 옛 = new Set(옛글들.flatMap((f) => 준비도우미들(f, 옛감싼.get(f.경로)).map(지문)));
  return 도우미들.flatMap(지금것들).filter((d) => !옛.has(지문(d)));
}

const 모듈열쇠 = (경로: string): string => 경로.replace(/^tests\//, '').replace(/\.(?:js|ts)$/, '');

/**
 * 파일 하나가 부르는 도우미(`<모듈>#<내보낸 이름>`)와 가져온 모듈. 모듈은 tests 기준 경로에서 확장자를 뺀 것이다.
 * 이름 import · 별칭(`as`) · 이름공간(`도우미.글만들기()`) 부르기를 센다. 같은 이름이라도 다른 파일에서 가져온 함수는 다른 도우미다
 */
const 부른표 = new WeakMap<파일글, { 부름: Set<string>; 가져옴: Set<string> }>();

export function 부른도우미들(f: 파일글): { 부름: Set<string>; 가져옴: Set<string> } {
  const 있던 = 부른표.get(f);
  if (있던 !== undefined) return 있던;
  const sf = ts.createSourceFile('x.ts', f.글, ts.ScriptTarget.Latest, true);
  const 이름표 = new Map<string, string>();
  const 공간표 = new Map<string, string>();
  const 가져옴 = new Set<string>();
  for (const s of sf.statements) {
    if (!ts.isImportDeclaration(s) || !ts.isStringLiteral(s.moduleSpecifier) || !s.moduleSpecifier.text.startsWith('.')) continue;
    const 모듈 = 모듈열쇠(posix.join(posix.dirname(f.경로), s.moduleSpecifier.text));
    가져옴.add(모듈);
    const 묶음 = s.importClause?.namedBindings;
    if (묶음 !== undefined && ts.isNamespaceImport(묶음)) 공간표.set(묶음.name.text, 모듈);
    if (묶음 !== undefined && ts.isNamedImports(묶음)) for (const e of 묶음.elements) 이름표.set(e.name.text, `${모듈}#${(e.propertyName ?? e.name).text}`);
  }
  const 부름 = new Set<string>();
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n)) {
      const x = n.expression;
      if (ts.isIdentifier(x) && 이름표.has(x.text)) 부름.add(이름표.get(x.text)!);
      if (ts.isPropertyAccessExpression(x) && ts.isIdentifier(x.expression) && 공간표.has(x.expression.text)) 부름.add(`${공간표.get(x.expression.text)!}#${x.name.text}`);
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  부른표.set(f, { 부름, 가져옴 });
  return { 부름, 가져옴 };
}

/** 그 도우미(여럿이면 어느 하나)에 닿는 케이스 파일(tests 기준). 케이스가 직접 부르거나, 가져온 화면 객체 · 도우미 파일이 (몇 단계를 거쳐서라도) 부르면 닿는다 */
export function 닿는케이스들(도우미: string | readonly string[], 파일들: readonly 파일글[]): string[] {
  const 대상 = typeof 도우미 === 'string' ? [도우미] : 도우미;
  const 표 = new Map(파일들.map((f) => [모듈열쇠(f.경로), 부른도우미들(f)]));
  const 기억 = new Map<string, boolean>();
  const 닿나 = (모듈: string, 본: Set<string>): boolean => {
    if (기억.has(모듈)) return 기억.get(모듈)!;
    const 글 = 표.get(모듈);
    if (글 === undefined || 본.has(모듈)) return false;
    본.add(모듈);
    const 답 = 대상.some((x) => 글.부름.has(x)) || [...글.가져옴].some((m) => 닿나(m, 본));
    기억.set(모듈, 답);
    return 답;
  };
  return 파일들.filter((f) => f.경로.endsWith('.spec.ts') && 닿나(모듈열쇠(f.경로), new Set())).map((f) => f.경로);
}

/** 같은 파일 안에서 그 함수를 (몇 단계를 거쳐서라도) 부르는 맨 위 함수 이름. 부르기(`import`) 를 안 거쳐 부른도우미들이 못 센다 */
export function 파일안부르는것들(글: string, 이름: string): string[] {
  const sf = ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true);
  const 몸들 = new Map<string, ts.Node>();
  for (const s of sf.statements) {
    if (ts.isFunctionDeclaration(s) && s.name !== undefined) 몸들.set(s.name.text, s);
    if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) if (ts.isIdentifier(d.name) && d.initializer !== undefined) 몸들.set(d.name.text, d.initializer);
  }
  const 부르나 = (몸: ts.Node, 대상: ReadonlySet<string>): boolean => {
    let 답 = false;
    const 걷기 = (n: ts.Node): void => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && 대상.has(n.expression.text)) 답 = true;
      if (!답) ts.forEachChild(n, 걷기);
    };
    걷기(몸);
    return 답;
  };
  const 닿음 = new Set([이름]);
  for (let 늘었나 = true; 늘었나; ) {
    늘었나 = false;
    for (const [다른, 몸] of 몸들) {
      if (!닿음.has(다른) && 부르나(몸, 닿음)) {
        닿음.add(다른);
        늘었나 = true;
      }
    }
  }
  닿음.delete(이름);
  return [...닿음];
}

/** 준비 도우미에 닿는 케이스. 같은 파일의 다른 함수를 거쳐 부르는 케이스도 센다(2026-12-04 LEFT-F1-19 · 30). 파일들 경로는 tests 기준이다 */
export function 준비에닿는케이스들(d: Pick<준비도우미, '경로' | '이름'>, 파일들: readonly 파일글[]): string[] {
  const 모듈 = 모듈열쇠(d.경로);
  const 글 = 파일들.find((f) => f.경로 === d.경로.replace(/^tests\//, ''))?.글;
  const 이름들 = [d.이름, ...(글 === undefined ? [] : 파일안부르는것들(글, d.이름))];
  return 닿는케이스들(이름들.map((n) => `${모듈}#${n}`), 파일들);
}

const 초록판 = (p: 돌린판): boolean => p.상태들.includes('expected') && !p.상태들.includes('unexpected');

/**
 * 손본 준비 도우미 가운데 그 도우미에 닿는 케이스가 도우미를 마지막으로 손본 뒤의 실행(한번 · 보조 한 판 · 마지막)에서 Pass 한 기록이 없는 것(막음).
 * 닿는 케이스를 못 찾은 도우미는 경고로 짚는다(부르는 곳이 없다). 파일 경로 · 판 열쇠는 tests 기준이다(케이스파일읽기 · 판들읽기와 같다)
 */
export function 표본없는준비(준비: readonly 준비도우미[], 파일들: readonly 파일글[], 판들: ReadonlyMap<string, 돌린판[]>, 도우미때: ReadonlyMap<string, number>): { 막음: string[]; 경고: string[] } {
  const 막음: string[] = [];
  const 경고: string[] = [];
  for (const d of 준비) {
    const 쓰는 = 준비에닿는케이스들(d, 파일들);
    if (쓰는.length === 0) {
      경고.push(`${d.경로}:${String(d.줄)} 준비 도우미 ${d.이름}. 이 도우미에 닿는 케이스를 못 찾아 표본 실행 기록을 못 봤다. 쓰지 않는 도우미면 삭제하고, 쓰면 그 케이스를 한번 으로 실행해 Pass 를 본다`);
      continue;
    }
    const 때 = 도우미때.get(d.경로.replace(/^tests\//, '')) ?? Number.POSITIVE_INFINITY;
    const 초록 = [...판들].some(([열쇠, 판]) => 쓰는.includes(열쇠.split('\0')[0]!) && 판.some((p) => p.시작 >= 때 && 초록판(p)));
    if (!초록) 막음.push(`${d.경로}:${String(d.줄)} 준비 도우미 ${d.이름}. 손본 뒤 표본 실행에서 Pass 한 기록이 없다. 쓰는 케이스로 npm run -s authoring:run -- 한번 <묶음> tests/${쓰는[0]!} 를 실행해 Pass 를 본 뒤 쓴다`);
  }
  return { 막음, 경고 };
}

/**
 * 도우미 목록의 웹 준비 도우미 실행 기록 필드. 도우미 파일을 마지막으로 손본(때) 뒤 닿는 케이스의 표본 실행(once-*) · 돌려 보기 기록 수와 가장 새 기록의 Pass 여부다.
 * 표본없는준비와 같은 기록만 센다(2026-12-04 LEFT-F1-19 · 31). 기록이 없으면 undefined
 */
export function 웹표본기록(d: Pick<준비도우미, '경로' | '이름'>, 파일들: readonly 파일글[], 판들: ReadonlyMap<string, 돌린판[]>, 때 = Number.NEGATIVE_INFINITY): { 건수: number; 오류: number; 결과: string } | undefined {
  const 쓰는 = new Set(준비에닿는케이스들(d, 파일들));
  const 들 = [...판들].filter(([열쇠]) => 쓰는.has(열쇠.split('\0')[0]!)).flatMap(([, 판]) => 판.filter((p) => p.시작 >= 때));
  if (들.length === 0) return undefined;
  const 새것 = 들.reduce((a, b) => (b.시작 > a.시작 ? b : a));
  return { 건수: 들.length, 오류: 들.filter((p) => !초록판(p)).length, 결과: `표본 실행 마지막 ${초록판(새것) ? 'Pass' : 'Fail'}` };
}

/** 애플리케이션 지도 줄(`POST host/path · 케이스 …`)의 메서드와 경로 칸 */
export function 지도줄들(지도글: string): { 메서드: string; 칸: string[] }[] {
  return 지도글.split('\n').flatMap((줄) => {
    const m = /^([A-Z]+)\s+\S*?(\/\S*)/.exec(줄);
    const 칸 = m === null ? null : 경로칸(m[2]!);
    return 칸 === null ? [] : [{ 메서드: m![1]!, 칸 }];
  });
}

/** 손본 준비 도우미가 부르는 경로 가운데 애플리케이션 지도에도 가이드에도 없는 것 */
export function 지도밖경로(준비: readonly 준비도우미[], 아는: readonly string[][]): string[] {
  return 준비.flatMap((d) =>
    d.길들.flatMap(({ 주소, 줄 }) => {
      const 칸 = 경로칸(주소);
      if (칸 === null || 아는.some((a) => 같은길(칸, a))) return [];
      return [`${d.경로}:${String(줄)} ${주소.slice(0, 80)}. 애플리케이션 지도에도 애플리케이션 가이드에도 기획서 확정 항목에도 없는 경로다. 경로를 짐작하지 않는다. 지도 · 가이드 · 기획서에 있는 경로로 변경하거나, 만들 경로가 없으면 ${제외안내}`];
    }),
  );
}

const 쓰는메서드 = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * 경고. 이번에 바뀐 보류 줄인데 애플리케이션 지도에 만들기 · 변경 · 삭제 줄이 있다. 그 가운데 준비 후보가 있는지 프로그램은 못 가려 짚기만 한다(2026-10-26 결정. 남은 보류는 막지 않는다).
 * 계정 미등록 보류는 지도로 풀 수 없어 뺀다
 */
export function 후보있는보류(표글: string, 지도글: string, 볼?: ReadonlySet<string>): string[] {
  const 후보 = 지도줄들(지도글).filter((r) => 쓰는메서드.has(r.메서드)).length;
  if (후보 === 0) return [];
  return 표읽기(표글, '요구사항').flatMap((줄) => {
    const tcId = 백틱벗기기(줄['tcId'] ?? '');
    const 이유 = /보류 — (.+)$/.exec(줄['출처'] ?? '')?.[1];
    if (이유 === undefined || /계정 미등록/.test(이유) || (볼 !== undefined && !볼.has(tcId))) return [];
    return [`요구 ${줄['요구'] ?? '?'}(${tcId}). 보류 전에 애플리케이션 지도(${지도이름})의 만들기 · 변경 · 삭제 줄 ${String(후보)}개를 준비 후보로 봤는지 확인한다. 그 데이터를 만드는 줄이 있으면 준비 도우미로 만들어 표본 실행한 뒤 케이스를 쓴다`];
  });
}

interface 결과 {
  이름: string;
  ok: boolean;
  줄들: string[];
  경고?: boolean;
}

/**
 * 빠른 검사 `마지막` 의 웹 줄 셋. 바뀐 파일을 못 읽으면 앞 작성 것이 섞여 건너뛴다. 기준 글을 못 읽으면 손본 도우미를 못 가려 표본 · 경로는 경고로만 낸다.
 * 아는 경로가 하나도 없으면(지도를 못 받았고 가이드가 그림뿐) 경로 대조는 경고로만 낸다
 */
export function 웹준비결과(
  트리: string,
  바뀐: string[] | { 이유: string } | null,
  폴더: string,
  접두사: string,
  자료: string,
  결과폴더: string | undefined,
  기준읽기: (경로들: string[]) => Map<string, string> | { 이유: string },
  볼?: ReadonlySet<string>,
): 결과[] {
  if (바뀐 === null || '이유' in 바뀐) return [{ 이름: '웹 준비 도우미', ok: true, 경고: true, 줄들: [`바뀐 파일을 못 읽어 건너뛰었다${바뀐 === null ? '' : `. ${바뀐.이유}`}`] }];
  const 도우미경로 = 바뀐.filter((f) => f.startsWith(`tests/${폴더}/helpers/`) && f.endsWith('.ts') && !f.endsWith('.test.ts') && existsSync(join(트리, f)));
  const 기준 = 기준읽기(도우미경로);
  const 못가림 = !(기준 instanceof Map);
  const 준비 = 손본준비도우미들(폴더도우미글들(트리, 폴더), new Set(도우미경로), 기준 instanceof Map ? 기준 : null);
  const 결과들: 결과[] = [];
  if (준비.length > 0 && (결과폴더 === undefined || 결과폴더 === '')) {
    결과들.push({ 이름: '웹 준비 도우미 표본 실행', ok: true, 경고: true, 줄들: ['실행 기록 자리(AUTHORING_GATE3_DIR)가 없어 건너뛰었다'] });
  } else if (준비.length > 0 && 결과폴더 !== undefined) {
    const 파일들 = 케이스파일읽기(트리, 폴더, 결과폴더);
    const 판들 = 판들읽기([...돌린기록들(결과폴더, /^once-/), ...돌린기록들(결과폴더)], true)?.판들 ?? new Map<string, 돌린판[]>();
    const { 막음, 경고 } = 표본없는준비(준비, 파일들, 판들, new Map(파일들.map((f) => [f.경로, f.때])));
    결과들.push({ 이름: '웹 준비 도우미 표본 실행', ok: 막음.length === 0 || 못가림, 경고: (막음.length > 0 && 못가림) || 경고.length > 0, 줄들: [...막음, ...경고] });
  }
  const 지도글 = 안전히읽기(자료, 지도이름, 8_000_000) ?? '';
  const 가이드 = join(트리, 'docs', 'cases', `${접두사}.guide.md`);
  const 아는 = [...가이드경로들(자료, existsSync(가이드) ? readFileSync(가이드, 'utf8') : null), ...지도줄들(지도글).map((r) => r.칸)];
  // 기획서 확정 항목 경로도 아는 경로지만, 지도 · 가이드가 비면 지금처럼 경고로만 낸다
  const 경로밖 = 지도밖경로(준비, [...아는, ...기획서경로들(자료)]);
  const 경로경고 = 아는.length === 0 || 못가림;
  if (준비.length > 0) 결과들.push({ 이름: '웹 준비 도우미 경로', ok: 경로밖.length === 0 || 경로경고, 경고: 경로밖.length > 0 && 경로경고, 줄들: 경로밖 });
  const 표 = join(트리, 'docs', 'cases', `${접두사}.md`);
  const 보류 = existsSync(표) ? 후보있는보류(readFileSync(표, 'utf8'), 지도글, 볼) : [];
  if (보류.length > 0) 결과들.push({ 이름: '웹 보류 전 준비 후보', ok: true, 경고: true, 줄들: 보류 });
  return 결과들;
}
