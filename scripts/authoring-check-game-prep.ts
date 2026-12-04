// 게임 함수 준비 행 검사 — 상태 설정 행의 게임 함수는 앞뒤 비교를 경고 칸에 적고, 효과가 남는 준비는 정리에서 되돌리고, 준비로 만든 값은 판정하지 않는다 (도메인/게임 §3.10 "게임 함수 준비" · 사용자 2026-12-04 "판정은 환경을 만드는데만")
// 경고 칸 형태는 함수 부르기(authoring-game-call)가 찍는 "<컴포넌트.칸> <앞> → <뒤>" 를 " · " 로 이은 것이고, 효과가 남으면 끝에 "되돌림 <도우미>" 를 단다
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import { 게임자료환경 } from './authoring-check-game.js';
import { 게임함수행인가, 불러본함수 } from './authoring-check-game-setup.js';
import { 부름읽기 } from './authoring-game-info-args.js';
import { 게임자리 } from './authoring-game.js';
import { type 맵행, 맵읽기, 맵행읽기 } from './authoring-game-route-map.js';
import { 읽기 } from './authoring-held-apply.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

export interface 경고풀이 {
  /** 앞뒤 비교한 칸 — 준비가 바꾼 값이라 판정하지 않는다 */
  칸들: string[];
  /** 효과가 남는 준비를 끄는 도우미 — 없으면 효과가 남지 않는 준비다 */
  되돌림: string | null;
}

/** 경고 칸을 비교 항목 · 되돌림으로 가른다 */
export function 경고읽기(warning: string | null): 경고풀이 {
  const 칸들: string[] = [];
  let 되돌림: string | null = null;
  for (const 항목 of (warning ?? '').split(' · ').map((x) => x.trim())) {
    const 되 = /^되돌림 (\S+)$/.exec(항목);
    if (되 !== null) 되돌림 = 되[1]!;
    // 함수 부르기가 찍는 형태만 — 칸은 점 경로(컴포넌트.칸), 앞뒤 값은 빈 글일 수 있다("웨이브 1 → 2 넘긴 뒤" 같은 글은 비교가 아니다)
    const 비교 = /^(\S+\.\S+) (.*) → (.*)$/.exec(항목);
    if (비교 !== null && 되 === null) 칸들.push(비교[1]!);
  }
  return { 칸들, 되돌림 };
}

const 함수행 = (r: { kind: string; status: string; action: string }): boolean => r.kind === 'SETUP' && r.status === 'OK' && 게임함수행인가(r.action);
const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/**
 * 이번 작성이 적은 게임 함수 행(game-route.json)의 필드 검사 — 함수 부르기 기록이 있고, 도우미 이름 · 앞뒤 비교가 있고, 되돌림 도우미가 확인된 게임 함수 행에 있나.
 * 받은 맵(game-route.txt)에 같은 행(종류 · 출발 · 동작)이 이미 있으면 안 본다 — 테스트 수정이 빌드만 달아 다시 올리는 행이다
 */
export function 함수행틀림(자료: string, 행들: readonly 맵행[]): string[] {
  const 글 = 안전히읽기(자료, 게임자리.새맵행, 4_000_000);
  if (글 === null) return [];
  let 새행: Record<string, unknown>[];
  try {
    const rows = (JSON.parse(글) as { rows?: unknown }).rows;
    새행 = (Array.isArray(rows) ? rows : []).map(객체);
  } catch {
    return [];
  }
  const 열쇠 = (kind: unknown, from: unknown, action: unknown): string => JSON.stringify([kind, from, action]);
  const 받은 = new Set(맵읽기(안전히읽기(자료, 게임자리.맵, 4_000_000) ?? '').map((r) => 열쇠(r.kind, r.from, r.action)));
  const 주소함수 = (c: string): string | null => {
    const b = 부름읽기(c);
    return b === null ? null : `${b.주소}|${b.메서드}`;
  };
  const 불러본 = new Set(불러본함수(자료).배운.map(주소함수));
  const 도우미들 = new Set(행들.filter(함수행).map((r) => /(?:^| · )도우미 ([^ ]+)/.exec(r.line)?.[1]).filter((x): x is string => x !== undefined));
  const 틀림: string[] = [];
  for (const [i, r] of 새행.entries()) {
    const action = typeof r.action === 'string' ? r.action : '';
    if (r.kind !== 'SETUP' || r.status !== 'OK' || !게임함수행인가(action) || 받은.has(열쇠(r.kind, r.fromKey, action))) continue;
    const 자리 = `${게임자리.새맵행} rows.${String(i)} (${action})`;
    if (!불러본.has(주소함수(action))) 틀림.push(`${자리} — 함수 부르기 기록이 없다. npx tsx scripts/authoring-game-call.ts 로 불러 본 뒤 행으로 남긴다`);
    if (typeof r.helper !== 'string' || r.helper.trim() === '') 틀림.push(`${자리} — 게임 함수 행은 helper 필드에 그 함수를 감싼 도우미 이름을 적는다. 케이스는 도우미로 부른다`);
    const 풀이 = 경고읽기(typeof r.warning === 'string' ? r.warning : null);
    if (풀이.칸들.length === 0) 틀림.push(`${자리} — 게임 함수 행은 warning 필드에 앞뒤 비교("<컴포넌트.칸> <앞> → <뒤>")를 적는다. npx tsx scripts/authoring-game-call.ts 에 --read 로 바뀌는 칸을 주고 불러 보면 적을 글을 찍어 준다`);
    if (풀이.되돌림 !== null && !도우미들.has(풀이.되돌림)) 틀림.push(`${자리} — 되돌림 ${풀이.되돌림} 은 확인된 게임 함수 행의 도우미가 아니다. 끄는 함수도 불러 보고 행으로 남긴다`);
  }
  return 틀림;
}

const 줄 = (sf: ts.SourceFile, n: ts.Node): number => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
const 부른이름 = (n: ts.CallExpression): string | null => (ts.isIdentifier(n.expression) ? n.expression.text : ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : null);
/** 판정 — verify(...) 와 verify.element(...) · verify.log(...) 같은 verify.<무엇>(...) */
const 판정부름인가 = (n: ts.CallExpression): boolean =>
  (ts.isIdentifier(n.expression) && n.expression.text === 'verify') || (ts.isPropertyAccessExpression(n.expression) && ts.isIdentifier(n.expression.expression) && n.expression.expression.text === 'verify');
const 정리부름인가 = (n: ts.Node): boolean => ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'cleanup' && ts.isIdentifier(n.expression.expression) && n.expression.expression.text === 'test';
// watch 도 get 처럼 지금 값을 준다
const 값읽기인가 = (n: ts.Node, 칸: string): boolean =>
  ts.isCallExpression(n) && ['get', 'waitForValue', 'watch', 'watchStatic'].includes(부른이름(n) ?? '') && n.arguments.some((a) => ts.isStringLiteralLike(a) && a.text === 칸);
const 안에있나 = (n: ts.Node, 맞나: (x: ts.Node) => boolean): boolean => 맞나(n) || (ts.forEachChild(n, (c) => (안에있나(c, 맞나) ? true : undefined)) ?? false);
const blocker인가 = (n: ts.CallExpression): boolean =>
  n.arguments.some((a) => ts.isObjectLiteralExpression(a) && a.properties.some((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'blocker' && p.initializer.kind === ts.SyntaxKind.TrueKeyword));

/**
 * 케이스 · 도우미 파일의 준비 검사 — 게임 함수 행의 도우미를 정리 밖에서 부른 파일은
 * ① 경고에 되돌림이 있으면 켜는 도우미보다 앞에 test.cleanup 을 걸고 그 안에서 되돌림 도우미를 부른다 ② 경고가 비교한 칸을 판정(blocker 가 아닌 verify)하지 않는다.
 * test.cleanup 은 선언한 자리에서 한 번(시작 정리) · 프로시저 몸통이 끝난 뒤 한 번(끝 정리) 돈다. 켠 뒤에 걸면 시작 정리가 그 자리에서 꺼 버리고, 끝 정리는 판정 뒤라 kit 이 판정 전 시작 정리에서만 받는 setupCall 이 그 자리에서 던질 수도 있다.
 * ponytail: 파일 하나씩 본다 — 켜기 · 정리 · 판정이 여러 파일에 나뉜 프로시저는 잘못 짚을 수 있다. 지침이 한 프로시저 몸통에 같이 쓰게 하고, 틀리게 짚는 일이 나오면 프로시저 단위로 모은다
 * 판정은 verify 인자에 그 칸을 읽는 get · waitForValue · watch(그 칸을 watch 한 파일은 changes 도)가 있거나, 그 읽기로 값을 받은 변수가 있으면이다
 */
export function 준비행틀림(파일들: readonly { 경로: string; 글: string }[], 행들: readonly 맵행[]): string[] {
  const 준비들 = 행들
    .filter(함수행)
    .map((r) => ({ 도우미: /(?:^| · )도우미 ([^ ]+)/.exec(r.line)?.[1], ...경고읽기(r.warning) }))
    .filter((x): x is { 도우미: string } & 경고풀이 => x.도우미 !== undefined);
  if (준비들.length === 0) return [];
  const 틀림: string[] = [];
  for (const f of 파일들) {
    if (!준비들.some((x) => f.글.includes(x.도우미))) continue;
    const sf = 읽기(f.글);
    // 그 칸을 watch 한 파일은 changes 기록도 그 칸 값이다
    const 읽나 = (c: ts.Node, 칸: string): boolean =>
      값읽기인가(c, 칸) || (ts.isCallExpression(c) && 부른이름(c) === 'changes' && 안에있나(sf, (w) => 값읽기인가(w, 칸) && ['watch', 'watchStatic'].includes(부른이름(w as ts.CallExpression) ?? '')));
    const 부름: { 이름: string; 정리: boolean; 자리: number }[] = [];
    const 판정: ts.CallExpression[] = [];
    const 변수칸 = new Map<string, string[]>();
    const 걷기 = (n: ts.Node, 정리: boolean): void => {
      if (ts.isCallExpression(n)) {
        const 이름 = 부른이름(n);
        if (이름 !== null) 부름.push({ 이름, 정리, 자리: n.getStart(sf) });
        if (판정부름인가(n) && !정리 && !blocker인가(n)) 판정.push(n);
      }
      if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer !== undefined) {
        const 칸들 = 준비들.flatMap((x) => x.칸들).filter((칸) => 안에있나(n.initializer!, (c) => 읽나(c, 칸)));
        if (칸들.length > 0) 변수칸.set(n.name.text, 칸들);
      }
      ts.forEachChild(n, (c) => 걷기(c, 정리 || 정리부름인가(n)));
    };
    걷기(sf, false);
    for (const x of 준비들) {
      const 켬 = 부름.filter((p) => p.이름 === x.도우미 && !p.정리).map((p) => p.자리);
      if (켬.length === 0) continue;
      if (x.되돌림 !== null && !부름.some((p) => p.이름 === x.되돌림 && p.정리 && p.자리 < Math.min(...켬))) {
        틀림.push(`${f.경로} — ${x.도우미} 도우미로 켠 준비가 다음 프로시저까지 남는다. ${x.도우미} 를 부르기 전에 test.cleanup 을 걸고 그 안에서 ${x.되돌림} 도우미를 부른다(경고 되돌림 · 켠 뒤에 걸면 시작 정리가 그 자리에서 끈다)`);
      }
      for (const v of 판정) {
        const 칸 = x.칸들.find((k) => v.arguments.some((a) => 안에있나(a, (c) => 읽나(c, k) || (ts.isIdentifier(c) && (변수칸.get(c.text) ?? []).includes(k)))));
        if (칸 !== undefined) 틀림.push(`${f.경로}:${줄(sf, v)} — ${x.도우미} 도우미가 준비로 바꾼 ${칸} 값을 판정한다. 준비로 만든 값은 시작 상태 확인({ blocker: true })으로만 본다`);
      }
    }
  }
  return 틀림;
}

/**
 * 상태 설정 행 없이 부른 게임 함수 — 케이스 · 도우미의 setupCall 주소 · 함수가 확인된 게임 함수 행의 동작에도, 웨이브 넘기기로 불러 본 함수에도 없으면 짚는다.
 * 함수 부르기 기록만 있는 함수를 행 없이 쓰면 앞뒤 비교 · 되돌림 검사를 안 받는다. 글자가 아닌 주소 · 함수는 준비 함수 검사(authoring-check-game-setup)가 짚는다
 */
export function 행없는함수틀림(파일들: readonly { 경로: string; 글: string }[], 행들: readonly 맵행[], 웨이브: readonly string[]): string[] {
  const 주소함수 = (c: string): string | null => {
    const b = 부름읽기(c);
    return b === null ? null : `${b.주소}|${b.메서드}`;
  };
  const 있는 = new Set([...행들.filter(함수행).map((r) => r.action), ...웨이브].map(주소함수));
  const 틀림: string[] = [];
  for (const f of 파일들) {
    if (!f.글.includes('setupCall')) continue;
    const sf = 읽기(f.글);
    const 걷기 = (n: ts.Node): void => {
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'setupCall') {
        const [주소, 함수] = n.arguments;
        if (주소 !== undefined && 함수 !== undefined && ts.isStringLiteralLike(주소) && ts.isStringLiteralLike(함수) && !있는.has(`${주소.text}|${함수.text}`)) {
          틀림.push(`${f.경로}:${줄(sf, n)} — setupCall 로 부른 ${주소.text}|${함수.text} 는 확인된 상태 설정 행이 없다. 게임 함수 준비는 상태 설정 행(helper · warning)으로 남기고 그 도우미 안에서 부른다`);
        }
      }
      ts.forEachChild(n, 걷기);
    };
    걷기(sf);
  }
  return 틀림;
}

/** 빠른 검사가 부른다 — 게임 작성이 아니거나 게임 함수 행 · setupCall 이 없으면 null. 행 필드 검사는 마지막 모드만(행은 메인이 적어 보조가 못 고친다) */
export function 준비행검사(트리: string, 경로들: readonly string[], env: NodeJS.ProcessEnv, 행칸도: boolean): { 이름: string; ok: boolean; 줄들: string[]; 머리: string } | null {
  const 자료 = env[게임자료환경];
  if (!자료) return null;
  const 맵 = 맵행읽기(자료);
  const 행들 = 맵?.행들 ?? [];
  const 수 = 행들.filter(함수행).length;
  const 칸틀림 = 행칸도 ? 함수행틀림(자료, 행들) : [];
  const 파일들 = 경로들.filter((p) => p.startsWith('tests/') && p.endsWith('.ts') && existsSync(join(트리, p))).map((p) => ({ 경로: p, 글: readFileSync(join(트리, p), 'utf8') }));
  if (수 === 0 && 칸틀림.length === 0 && !파일들.some((f) => f.글.includes('setupCall'))) return null;
  const 줄들 = [...칸틀림, ...행없는함수틀림(파일들, 행들, 불러본함수(자료).웨이브), ...준비행틀림(파일들, 행들)];
  return { 이름: '게임 함수 준비 행', ok: 줄들.length === 0, 줄들, 머리: `확인된 게임 함수 행 ${수}개` };
}
