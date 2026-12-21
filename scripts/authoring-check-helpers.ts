// 도우미 인수인계 검사. 도우미 목록을 안 보고 도우미를 쓰거나 손봤나 · 보조의 draft 도우미가 남았나 · 도우미 가이드가 비었나 막고, 이미 있는 도우미 이름을 품거나 본문이 같은 신규 도우미를 짚는다
// 이름만 넘겨 CGP 는 맵 들어가기 함수가 약 20개가 됐다(2026-12-03 사용자 "지침을 제대로 지키는지 검사도구도 있어야해"). 정본은 도메인/작성 §3.6 팬아웃 공용 도우미 줄
import { appendFileSync, existsSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import type { 파일글 } from './authoring-check-proc.js';
import { 내보낸이름들, 읽기, 줄번호 } from './authoring-check-smell.js';
import { 폴더인가 } from './authoring-screens-keep-io.js';

/** 도우미 목록 명령이 실행될 때마다 자료 폴더에 한 줄씩 남기는 파일. 이 검사가 목록을 봤나 확인한다 */
export const 목록표시 = 'helper-list.log';

/** 목록 명령이 부른다. 자료 폴더가 없거나 링크면, 표시 파일이 링크면 남기지 않는다. 못 남겨도 목록은 그대로라 이유만 돌려준다 */
export function 목록표시남기기(자료: string | undefined, 폴더: string, 지금 = new Date()): string | null {
  try {
    if (!자료 || !폴더인가(자료)) return null;
    const 파일 = join(자료, 목록표시);
    if (lstatSync(파일, { throwIfNoEntry: false })?.isSymbolicLink()) return '표시 파일이 링크다';
    appendFileSync(파일, `${지금.toISOString()} ${폴더}\n`);
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

const 도우미파일 = (경로: string): boolean => /\/(helpers|components)\/[^/]+\.ts$/.test(경로) && !경로.endsWith('.test.ts');
const 함수도우미파일 = (경로: string): boolean => /\/helpers\/[^/]+\.ts$/.test(경로) && !경로.endsWith('.test.ts') && !/\/helpers\/draft-/.test(경로);
const 이름최소 = 4;

/** 막음. 이번에 도우미 파일을 쓰거나 손봤는데 이 작성에서 그 폴더의 도우미 목록을 한 번도 안 봤다. 자료 폴더를 모르면(사람 세션) 못 가려 안 본다 */
export function 목록안봄(바뀐: readonly 파일글[], 자료: string | undefined, 폴더: string): string[] {
  if (!자료) return [];
  const 도우미 = 바뀐.filter((f) => 도우미파일(f.경로));
  if (도우미.length === 0) return [];
  const 파일 = join(자료, 목록표시);
  const 본폴더 = existsSync(파일) ? readFileSync(파일, 'utf8').split('\n').some((줄) => 줄.split(' ')[1] === 폴더) : false;
  if (본폴더) return [];
  return [`${도우미[0]!.경로}:1 이번 작성에서 도우미 목록을 한 번도 안 보고 도우미 파일 ${도우미.length}개를 쓰거나 손봤다. npx tsx scripts/authoring-helper-list.ts ${폴더} 로 같은 일을 하는 도우미가 있는지 보고 맞춘다`];
}

/** 막음. 이번 작성이 만든 draft 도우미가 합친 뒤에도 남았다(fanout.md ⑥ · 정해 둔 도우미 파일로 옮기고 지운다). 앞 작성이 남긴 것은 이번 작성 것이 아니라 안 본다 */
export function 남은draft(바뀐: readonly 파일글[]): string[] {
  return 바뀐.filter((f) => /\/helpers\/draft-[^/]+\.helper\.ts$/.test(f.경로)).map((f) => `${f.경로}:1 보조가 남긴 draft 도우미가 남았다. 정해 둔 도우미 파일로 옮기고 지운다`);
}

/**
 * 경고. 이번에 생긴 도우미 이름이 이미 있는 도우미 이름을 품거나 그 안에 들어간다(맵들어가기 · 셋째맵들어가기).
 * 같은 일이면 있는 것을 인자로 넓혀 쓴다(tpx-cases game.md §3). 기준 글을 못 읽으면 무엇이 생겼나 몰라 안 본다.
 * 이번에 생긴 둘끼리는 긴 이름 쪽에서 한 번만 짚는다
 */
export function 겹친이름(바뀐: readonly 파일글[], 폴더글들: readonly 파일글[], 기준글들: ReadonlyMap<string, string> | null): string[] {
  if (기준글들 === null) return [];
  const 바뀐경로 = new Set(바뀐.map((f) => f.경로));
  const 이름들 = (f: 파일글) => 내보낸이름들(읽기(f));
  const 있던: { 이름: string; 경로: string }[] = [];
  const 생긴: { 이름: string; 경로: string; 줄: number }[] = [];
  for (const f of 폴더글들.filter((x) => 도우미파일(x.경로))) {
    if (!바뀐경로.has(f.경로)) {
      있던.push(...이름들(f).map((e) => ({ 이름: e.이름, 경로: f.경로 })));
      continue;
    }
    const 기준 = 기준글들.get(f.경로);
    const 기준이름 = new Set(기준 === undefined ? [] : 이름들({ 경로: f.경로, 글: 기준 }).map((e) => e.이름));
    for (const e of 이름들(f)) (기준이름.has(e.이름) ? 있던 : 생긴).push({ ...e, 경로: f.경로 });
  }
  const 겹치나 = (a: string, b: string) => a !== b && Math.min(a.length, b.length) >= 이름최소 && (a.includes(b) || b.includes(a));
  return 생긴.flatMap((n) => {
    const 짝 = 있던.find((e) => 겹치나(n.이름, e.이름)) ?? 생긴.find((e) => 겹치나(n.이름, e.이름) && n.이름.includes(e.이름));
    return 짝 === undefined ? [] : [`${n.경로}:${n.줄} 신규 도우미 ${n.이름} 의 이름이 ${짝.이름}(${짝.경로})과 겹친다. 같은 일이면 있는 것을 인자로 넓혀 쓴다`];
  });
}

/** 도우미 가이드 한 칸. 언제(준비 · 단계 · 정리) · 어디서(부르기 전 화면 · 장면) · 완료(완료 뒤 화면 · 반환값 · 못 하면) */
export interface 가이드칸 {
  언제?: string;
  어디서?: string;
  완료?: string;
}
export const 가이드칸이름 = ['언제', '어디서', '완료'] as const;

/** 도우미 가이드 파일 자리. 요구사항 표 · 서비스 가이드 옆이다. 접두사가 아니라 폴더를 따른다(폴더는 애플리케이션끼리 같이 쓸 수 있고 도우미도 폴더에 있다 · 2026-12-04 LEFT-F1-19) */
export const 가이드경로 = (폴더: string): string => join('docs', 'cases', `${폴더.toUpperCase()}.helpers.md`);

/** `## 이름` 아래 `- 언제: …` · `- 어디서: …` · `- 완료: …` 줄을 읽는다 */
export function 가이드읽기(글: string): Map<string, 가이드칸> {
  const 결과 = new Map<string, 가이드칸>();
  let 지금: 가이드칸 | undefined;
  for (const 줄 of 글.split('\n')) {
    // 제목 줄이면 앞 항목을 닫는다. 이름 형식이 아닌 제목(띄어쓰기 · 괄호 · 백틱) 아래 칸이 앞 항목을 덮지 않게
    if (줄.startsWith('#')) {
      const 머리 = /^##\s+([\p{L}\p{N}_$]+)\s*$/u.exec(줄);
      지금 = 머리 === null ? undefined : {};
      if (머리 !== null) 결과.set(머리[1]!, 지금!);
      continue;
    }
    const 칸 = /^-\s*(언제|어디서|완료)\s*:\s*(.*\S)\s*$/u.exec(줄);
    if (칸 !== null && 지금 !== undefined) 지금[칸[1] as (typeof 가이드칸이름)[number]] = 칸[2]!;
  }
  return 결과;
}

/** 파일 맨 위의 함수 선언과 화살표 · 함수 식을 담은 const. 자리는 줄 번호를 읽을 노드다. 오버로드는 선언마다 나온다 */
type 최상위함수 = { 이름: string; 함수: ts.FunctionDeclaration | ts.ArrowFunction | ts.FunctionExpression; 자리: ts.Node; 내보냄: boolean };
function 최상위함수들(sf: ts.SourceFile): 최상위함수[] {
  return sf.statements.flatMap((s): 최상위함수[] => {
    const 내보냄 = ts.getModifiers(s as ts.HasModifiers)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) === true;
    if (ts.isFunctionDeclaration(s) && s.name !== undefined) return [{ 이름: s.name.text, 함수: s, 자리: s, 내보냄 }];
    if (ts.isVariableStatement(s))
      return s.declarationList.declarations.flatMap((d) => (ts.isIdentifier(d.name) && d.initializer !== undefined && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer)) ? [{ 이름: d.name.text, 함수: d.initializer, 자리: d, 내보냄 }] : []));
    return [];
  });
}

/**
 * helpers 파일에서 가이드를 바라는 함수 이름(함수 선언과 화살표 · 함수 식을 담은 const). 상수 · 타입 · 클래스는 빼고 오버로드는 한 번만 센다.
 * 도우미 목록도 이 함수로 가이드 줄을 붙일지 정해 둘이 같은 것을 바란다. 감싼 함수(재시도(async …))는 못 알아본다
 */
export function 내보낸함수들(f: 파일글): { 이름: string; 줄: number }[] {
  const 본 = new Set<string>();
  return 최상위함수들(읽기(f)).flatMap((x) => (!x.내보냄 || 본.has(x.이름) ? [] : (본.add(x.이름), [{ 이름: x.이름, 줄: 줄번호(x.자리) }])));
}

const 같은본문기준 = 0.8;
const 토큰최소 = 40;

/**
 * 함수 본문의 토큰을 4개씩 묶은 집합. 매개변수 · 지역 변수 이름은 $v, 글자는 $s, 숫자는 $n 으로 두고 타입은 건너뛴다.
 * 그래서 이름이나 누르는 글자 · 기다리는 시간만 다른 함수는 같은 본문이 된다. 토큰이 40개 미만이면 짧아서 우연히 같을 수 있어 null 이다
 */
function 본문묶음(sf: ts.SourceFile, 함수: 최상위함수['함수']): Set<string> | null {
  const 지역 = new Set<string>();
  const 이름모으기 = (n: ts.Node): void => {
    if ((ts.isParameter(n) || ts.isVariableDeclaration(n) || ts.isBindingElement(n)) && ts.isIdentifier(n.name)) 지역.add(n.name.text);
    ts.forEachChild(n, 이름모으기);
  };
  이름모으기(함수);
  const 토큰: string[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isTypeNode(n)) return;
    if (ts.isIdentifier(n)) 토큰.push(지역.has(n.text) ? '$v' : n.text);
    else if (ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n) || ts.isRegularExpressionLiteral(n)) 토큰.push('$s');
    else if (ts.isNumericLiteral(n)) 토큰.push('$n');
    else if (n.getChildCount(sf) === 0) 토큰.push(n.getText(sf));
    else for (const c of n.getChildren(sf)) 걷기(c);
  };
  if (함수.body !== undefined) 걷기(함수.body);
  if (토큰.length < 토큰최소) return null;
  const 묶음 = new Set<string>();
  for (let i = 0; i + 4 <= 토큰.length; i += 1) 묶음.add(토큰.slice(i, i + 4).join(' '));
  return 묶음;
}

/** 두 묶음에서 같이 있는 것의 비율(Jaccard). 같이 있는 수 ÷ 어느 한쪽에라도 있는 수 */
function 같은비율(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  let 같음 = 0;
  for (const x of a) if (b.has(x)) 같음 += 1;
  return 같음 / (a.size + b.size - 같음);
}

/**
 * 경고. 이번에 생긴 도우미 함수의 본문이 이미 있는 도우미나 이번에 앞서 생긴 도우미와 80% 이상 같다(MDA `탭화면으로` · `탭줄로돌아가기` 는 9줄이 글자까지 같았다).
 * 내보내지 않은 함수도 본다(MDA prep-api.helper.ts 가 mastodon-api.helper.ts 의 `부르기` · `api` 를 옮겨 왔다). 화면 객체(pages) 메서드는 요소마다 하나씩 두는 것이 정상이라 안 본다.
 * 겹친이름은 이름이 서로 품지 않으면 못 잡는다(2026-12-17 측정. MDA 도우미끼리 80% 이상 같은 11쌍 중 10쌍). 비교 방법은 그 측정과 같다. 기준 글을 못 읽으면 무엇이 생겼나 몰라 안 본다.
 * 짝은 가장 같은 것 하나이고 비율이 같으면 이미 있던 함수다. 이번에 생긴 둘끼리는 뒤에 나온 함수에서 한 번만 짚는다
 */
export function 닮은도우미(바뀐: readonly 파일글[], 폴더글들: readonly 파일글[], 기준글들: ReadonlyMap<string, string> | null): string[] {
  if (기준글들 === null) return [];
  const 바뀐경로 = new Set(바뀐.map((f) => f.경로));
  type 본문 = { 이름: string; 경로: string; 줄: number; 묶음: Set<string> };
  const 있던: 본문[] = [];
  const 생긴: 본문[] = [];
  for (const f of 폴더글들.filter((x) => 도우미파일(x.경로))) {
    const sf = 읽기(f);
    const 기준 = 바뀐경로.has(f.경로) ? 기준글들.get(f.경로) : undefined;
    const 기준이름 = new Set(기준 === undefined ? [] : 최상위함수들(읽기({ 경로: f.경로, 글: 기준 })).map((x) => x.이름));
    for (const x of 최상위함수들(sf)) {
      const 묶음 = 본문묶음(sf, x.함수);
      if (묶음 === null) continue;
      (!바뀐경로.has(f.경로) || 기준이름.has(x.이름) ? 있던 : 생긴).push({ 이름: x.이름, 경로: f.경로, 줄: 줄번호(x.자리), 묶음 });
    }
  }
  return 생긴.flatMap((n, i) => {
    let 짝: { 본문: 본문; 비율: number } | undefined;
    for (const e of [...있던, ...생긴.slice(0, i)]) {
      const 비율 = 같은비율(n.묶음, e.묶음);
      if (비율 >= 같은본문기준 && (짝 === undefined || 비율 > 짝.비율)) 짝 = { 본문: e, 비율 };
    }
    return 짝 === undefined ? [] : [`${n.경로}:${n.줄} 신규 도우미 ${n.이름} 의 본문이 ${짝.본문.이름}(${짝.본문.경로}:${짝.본문.줄})과 ${Math.floor(짝.비율 * 100)}% 같다. 같은 일이면 있는 것을 쓰고, 글자 · 숫자만 다르면 있는 것을 인자로 넓혀 쓴다`];
  });
}

/**
 * 막음. 이번에 쓰거나 손본 helpers 파일의 함수가 도우미 가이드에 없거나 칸이 비었다 · 가이드에 있는데 코드에서 사라진 이름이 있다.
 * 가이드글이 null 이면 파일이 없는 것이다. 도우미를 안 건드린 작성은 안 본다(기존 도우미는 손볼 때 채운다)
 */
export function 가이드빠짐(바뀐: readonly 파일글[], 폴더글들: readonly 파일글[], 가이드글: string | null, 가이드자리: string, 가이드바뀜 = false): string[] {
  const 손본 = 바뀐.filter((f) => 함수도우미파일(f.경로));
  if (손본.length === 0 && !가이드바뀜) return [];
  const 가이드 = 가이드읽기(가이드글 ?? '');
  const 줄들: string[] = [];
  for (const f of 손본) {
    for (const 함수 of 내보낸함수들(f)) {
      const 칸 = 가이드.get(함수.이름);
      const 빈칸 = 가이드칸이름.filter((k) => !칸?.[k]);
      if (빈칸.length > 0) 줄들.push(`${f.경로}:${함수.줄} 도우미 ${함수.이름} 의 가이드 ${칸 === undefined ? '항목이 없다' : `칸(${빈칸.join(' · ')})이 비었다`}. ${가이드자리} 에 "## ${함수.이름}" 아래 언제 · 어디서 · 완료를 적는다`);
    }
  }
  // 사라진 이름은 넓게 본다. helpers · components · draft 가 내보낸 이름 어디에도 없을 때만 막는다(감싼 함수 · 옮기는 중인 draft 를 막지 않게)
  const 있는이름 = new Set(폴더글들.filter((f) => 도우미파일(f.경로)).flatMap((f) => 내보낸이름들(읽기(f)).map((x) => x.이름)));
  for (const 이름 of 가이드.keys()) if (!있는이름.has(이름)) 줄들.push(`${가이드자리}:1 가이드의 ${이름} 은 helpers · components 에 없는 이름이다. 코드에서 지웠으면 가이드에서도 지운다`);
  return 줄들;
}
