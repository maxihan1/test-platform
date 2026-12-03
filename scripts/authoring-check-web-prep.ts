// 웹 준비 도우미 검사. 손본 준비 도우미가 표본 실행에서 Pass 했나 · 부르는 경로가 애플리케이션 지도 · 가이드에 있나 · 보류 전에 지도의 준비 후보를 봤나 (도메인/작성 §3.6 팬아웃 "만든 공용 부품은 표본 케이스로 거른다" · 2026-12-04 PRP-F4-01)
// 웹은 배우기 · 맵이 없어 준비 수단을 표본 실행 기록과 애플리케이션 지도로 본다. 지침만 두면 지키는지 못 본다(2026-12-03 사용자 "검사도구도 있어야해")
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import { 가이드경로들, 같은길, 경로칸, 부르는경로들 } from './authoring-check-app-prep.js';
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

/** helpers 파일이 내보낸 함수 가운데 몸에서 대상 서버 경로를 부르는 것(부르는경로들). 웹 도우미는 첫 인자가 page 라 인자로는 못 가른다 */
export function 준비도우미들(f: 파일글): 준비도우미[] {
  const sf = ts.createSourceFile('x.ts', f.글, ts.ScriptTarget.Latest, true);
  const 하나 = (이름: string, n: ts.Node): 준비도우미[] => {
    const 글 = n.getText(sf);
    const 줄 = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
    const 길들 = 부르는경로들(글).map((g) => ({ 주소: g.주소, 줄: 줄 + g.줄 - 1 }));
    return 길들.length === 0 ? [] : [{ 경로: f.경로, 이름, 줄, 글, 길들 }];
  };
  return sf.statements.flatMap((s) => {
    if (!ts.getModifiers(s as ts.HasModifiers)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) return [];
    if (ts.isFunctionDeclaration(s) && s.name !== undefined && s.body !== undefined) return 하나(s.name.text, s);
    if (ts.isVariableStatement(s)) return s.declarationList.declarations.flatMap((d) => (ts.isIdentifier(d.name) && d.initializer !== undefined && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer)) ? 하나(d.name.text, d) : []));
    return [];
  });
}

/** 이번에 손본 준비 도우미. 기준 글에 같은 이름 · 같은 글의 함수가 있으면 안 손본 것이다. 기준을 못 읽으면(null) 바뀐 파일의 준비 도우미 전부다 */
export function 손본준비도우미들(바뀐도우미: readonly 파일글[], 기준: ReadonlyMap<string, string> | null): 준비도우미[] {
  return 바뀐도우미.flatMap((f) => {
    const 기준글 = 기준?.get(f.경로);
    const 옛 = new Map(기준글 === undefined ? [] : 준비도우미들({ 경로: f.경로, 글: 기준글 }).map((d) => [d.이름, d.글]));
    return 준비도우미들(f).filter((d) => 옛.get(d.이름) !== d.글);
  });
}

/** 케이스 파일이 맨이름으로 부르는 함수 이름(`await 글만들기(page, …)`) */
export function 부른이름들(글: string): Set<string> {
  const sf = ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true);
  const 이름들 = new Set<string>();
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) 이름들.add(n.expression.text);
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 이름들;
}

const 초록판 = (p: 돌린판): boolean => p.상태들.includes('expected') && !p.상태들.includes('unexpected');

/**
 * 손본 준비 도우미 가운데 그 도우미를 부르는 케이스가 도우미를 마지막으로 손본 뒤의 실행(한번 · 보조 한 판 · 마지막)에서 Pass 한 기록이 없는 것.
 * 케이스 경로 · 판 열쇠는 tests 기준(케이스파일읽기 · 판들읽기와 같다). 부르는 케이스가 없는 도우미는 표본으로 실행할 수 없어 안 본다
 */
export function 표본없는준비(준비: readonly 준비도우미[], 케이스들: readonly 파일글[], 판들: ReadonlyMap<string, 돌린판[]>, 도우미때: ReadonlyMap<string, number>): string[] {
  const 부른 = 케이스들.map((c) => ({ 경로: c.경로, 이름들: 부른이름들(c.글) }));
  return 준비.flatMap((d) => {
    const 쓰는 = 부른.filter((c) => c.이름들.has(d.이름)).map((c) => c.경로);
    if (쓰는.length === 0) return [];
    const 때 = 도우미때.get(d.경로.replace(/^tests\//, '')) ?? Number.POSITIVE_INFINITY;
    const 초록 = [...판들].some(([열쇠, 판]) => 쓰는.includes(열쇠.split('\0')[0]!) && 판.some((p) => p.시작 >= 때 && 초록판(p)));
    return 초록 ? [] : [`${d.경로}:${String(d.줄)} 준비 도우미 ${d.이름} — 손본 뒤 표본 실행에서 Pass 한 기록이 없다. 쓰는 케이스로 npm run -s authoring:run -- 한번 <묶음> tests/${쓰는[0]!} 를 실행해 Pass 를 본 뒤 쓴다`];
  });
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
      return [`${d.경로}:${String(줄)} ${주소.slice(0, 80)} — 애플리케이션 지도에도 애플리케이션 가이드에도 없는 경로다. 경로를 짐작하지 않는다. 지도 · 가이드에 있는 경로로 변경하거나 그 준비가 필요한 케이스는 보류한다`];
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
    const 까닭 = /보류 — (.+)$/.exec(줄['출처'] ?? '')?.[1];
    if (까닭 === undefined || /계정 미등록/.test(까닭) || (볼 !== undefined && !볼.has(tcId))) return [];
    return [`요구 ${줄['요구'] ?? '?'}(${tcId}) — 보류 전에 애플리케이션 지도(${지도이름})의 만들기 · 변경 · 삭제 줄 ${String(후보)}개를 준비 후보로 봤는지 확인한다. 그 데이터를 만드는 줄이 있으면 준비 도우미로 만들어 표본 실행한 뒤 케이스를 쓴다`];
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
  바뀐: string[] | { 까닭: string } | null,
  폴더: string,
  접두사: string,
  자료: string,
  결과폴더: string | undefined,
  기준읽기: (경로들: string[]) => Map<string, string> | { 까닭: string },
  볼?: ReadonlySet<string>,
): 결과[] {
  if (바뀐 === null || '까닭' in 바뀐) return [{ 이름: '웹 준비 도우미', ok: true, 경고: true, 줄들: [`바뀐 파일을 못 읽어 건너뛰었다${바뀐 === null ? '' : ` — ${바뀐.까닭}`}`] }];
  const 도우미경로 = 바뀐.filter((f) => f.startsWith(`tests/${폴더}/helpers/`) && f.endsWith('.ts') && !f.endsWith('.test.ts') && existsSync(join(트리, f)));
  const 기준 = 기준읽기(도우미경로);
  const 못가림 = !(기준 instanceof Map);
  const 준비 = 손본준비도우미들(도우미경로.map((f) => ({ 경로: f, 글: readFileSync(join(트리, f), 'utf8') })), 기준 instanceof Map ? 기준 : null);
  const 결과들: 결과[] = [];
  if (결과폴더 === undefined || 결과폴더 === '') {
    결과들.push({ 이름: '웹 준비 도우미 표본 실행', ok: true, 경고: true, 줄들: ['실행 기록 자리(AUTHORING_GATE3_DIR)가 없어 건너뛰었다'] });
  } else if (준비.length > 0) {
    const 파일들 = 케이스파일읽기(트리, 폴더, 결과폴더);
    const 판들 = 판들읽기([...돌린기록들(결과폴더, /^once-/), ...돌린기록들(결과폴더)], true)?.판들 ?? new Map<string, 돌린판[]>();
    const 케이스들 = 파일들.filter((f) => f.경로.endsWith('.spec.ts'));
    const 없음 = 표본없는준비(준비, 케이스들, 판들, new Map(파일들.map((f) => [f.경로, f.때])));
    결과들.push({ 이름: '웹 준비 도우미 표본 실행', ok: 없음.length === 0 || 못가림, 경고: 없음.length > 0 && 못가림, 줄들: 없음 });
  }
  const 지도글 = 안전히읽기(자료, 지도이름, 8_000_000) ?? '';
  const 가이드 = join(트리, 'docs', 'cases', `${접두사}.guide.md`);
  const 아는 = [...가이드경로들(자료, existsSync(가이드) ? readFileSync(가이드, 'utf8') : null), ...지도줄들(지도글).map((r) => r.칸)];
  const 경로밖 = 지도밖경로(준비, 아는);
  const 경로경고 = 아는.length === 0 || 못가림;
  if (준비.length > 0) 결과들.push({ 이름: '웹 준비 도우미 경로', ok: 경로밖.length === 0 || 경로경고, 경고: 경로밖.length > 0 && 경로경고, 줄들: 경로밖 });
  const 표 = join(트리, 'docs', 'cases', `${접두사}.md`);
  const 보류 = existsSync(표) ? 후보있는보류(readFileSync(표, 'utf8'), 지도글, 볼) : [];
  if (보류.length > 0) 결과들.push({ 이름: '웹 보류 전 준비 후보', ok: true, 경고: true, 줄들: 보류 });
  return 결과들;
}
