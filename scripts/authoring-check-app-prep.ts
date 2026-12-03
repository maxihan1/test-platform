// 앱 준비 도우미 검사 — 케이스가 부르는 준비 도우미는 불러 본 기록이나 확인된 데이터 세팅 행이 있고, 도우미가 부르는 경로는 애플리케이션 가이드 · 앱 조작 맵에 있다 (도메인/작성 §3.6 "★ 앱 배우기" "앱 작성 개선" 10 · 2026-12-04 PRP-F3-01)
// 지침만 있던 동안 앱 작성 AI 는 불러 보지 않은 준비 도우미를 케이스에 넣고 가이드에 없는 경로를 짐작했다(2026-12-03 사용자 "검사도구도 있어야해")
import { readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

import ts from 'typescript';

import { 맵읽기 } from './authoring-app-route.js';
import { 앱맵파일 } from './authoring-app-screen.js';
import { 앱기록자리 } from './authoring-app-state.js';
import { 가이드폴더 } from './authoring-guide.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

/** 준비 도우미 첫 인자 — 앱 케이스 몸통의 request · admin(어드민 키 헤더를 실은 request) */
const 준비첫인자 = new Set(['request', 'admin']);
const 읽기상한 = 8_000_000;
const 맵이름 = basename(앱맵파일('.'));

export interface 바뀐글 {
  경로: string;
  글: string;
}

/** 케이스 파일에서 준비 도우미 부름 — 첫 인자가 request · admin 인 맨이름 함수 부르기(`글올리기(request, …)`) */
export function 준비부름들(글: string): { 이름: string; 줄: number }[] {
  const sf = ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true);
  const 들: { 이름: string; 줄: number }[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
      const 첫 = n.arguments[0];
      if (첫 !== undefined && ts.isIdentifier(첫) && 준비첫인자.has(첫.text)) 들.push({ 이름: n.expression.text, 줄: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 });
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 들;
}

/** 근거가 되는 도우미 이름 — 받은 맵의 확인된 데이터 세팅 행(괄호 앞까지) · 이번 작성의 불러 본 기록 가운데 던지지 않은 것. 해 본 기록 명령이 부른 불러 보기도 같은 기록을 남긴다 */
export function 근거도우미들(자료: string): Set<string> {
  const 이름들 = new Set<string>();
  for (const r of 맵읽기(안전히읽기(자료, 맵이름, 읽기상한) ?? '')) {
    if (r.kind === 'SETUP' && r.status === 'OK' && r.도우미 !== null) 이름들.add(r.도우미.split('(')[0]!.trim());
  }
  const 폴더 = join(자료, 앱기록자리);
  let 파일들: string[] = [];
  try {
    파일들 = readdirSync(폴더).filter((f) => f.endsWith('.json'));
  } catch {
    // 불러 본 적이 없다
  }
  for (const f of 파일들) {
    try {
      const 몸 = JSON.parse(안전히읽기(폴더, f, 1_000_000) ?? 'null') as { 함수?: unknown; 오류?: unknown } | null;
      if (typeof 몸?.함수 === 'string' && 몸.오류 === undefined) 이름들.add(몸.함수);
    } catch {
      // 깨진 기록은 근거가 아니다
    }
  }
  return 이름들;
}

/**
 * 이번에 바뀐 케이스 파일이 부르는 준비 도우미 가운데 근거가 없는 것. 도우미인가는 그 이름을 helpers/*.helper.ts 가 내보내나다 —
 * kit 부품 · 케이스 안 함수는 불러 보기 명령이 못 불러 근거를 만들 수 없어 안 본다
 */
export function 근거없는준비(케이스들: readonly 바뀐글[], 근거: ReadonlySet<string>, 폴더: string, 도우미인가: (이름: string) => boolean): string[] {
  return 케이스들.flatMap((c) => {
    const 본 = new Set<string>();
    return 준비부름들(c.글).flatMap(({ 이름, 줄 }) => {
      if (근거.has(이름) || 본.has(이름) || !도우미인가(이름)) return [];
      본.add(이름);
      return [`${c.경로}:${String(줄)} ${이름} — 불러 본 기록도 확인된 데이터 세팅 행도 없다. npx tsx scripts/authoring-app-state.ts ${폴더} ${이름} '<인자 JSON 배열>' 로 불러 본 뒤 쓴다(첫 인자가 admin 이면 --admin)`];
    });
  });
}

const 동적칸 = /\*|^:|^\{.*\}$|^<.*>$|^\d+$|^[0-9a-f]{16,}$|^[0-9a-f-]{36}$/i;

/** 경로를 칸 목록으로 — 바뀌는 칸(`${…}` · `:id` · `{id}` · 숫자 · 긴 16진 · uuid)은 * 다. 앱 조작 맵 API 줄의 주소 틀(apiMap.ts API틀)과 같이 물음표 뒤는 뺀다 */
export function 경로칸(주소: string): string[] | null {
  // 앞머리가 `${base}` 인 주소는 그 뒤가 경로다
  const 길 = 주소.replace(/^\$\{[^}]*\}(?=\/)/, '').replace(/\$\{[^}]*\}/g, '*').replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0]!;
  if (!길.startsWith('/')) return null;
  return 길.split('/').filter((x) => x !== '').map((x) => (동적칸.test(x) ? '*' : x));
}

export const 같은길 = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((x, i) => x === '*' || b[i] === '*' || x === b[i]);

/** 도우미 파일이 부르는 경로 — 받는 쪽 이름(request · admin · req …)과 상관없이 HTTP 메서드의 첫 인자가 / · http · ${…}/ 로 시작하는 글자일 때만 */
export function 부르는경로들(글: string): { 주소: string; 줄: number }[] {
  const 들: { 주소: string; 줄: number }[] = [];
  for (const m of 글.matchAll(/\.\s*(?:get|post|put|patch|delete|head|fetch)\s*\(\s*(['"`])((?:\/|https?:\/\/|\$\{[^}]*\}\/)[^'"`\n]*?)\1/g)) {
    들.push({ 주소: m[2]!, 줄: 글.slice(0, m.index).split('\n').length });
  }
  return 들;
}

/** 애플리케이션 가이드 요약 · 자료 폴더 가이드 원본(첨부 글자본 포함) 글의 경로. 웹 준비 도우미 검사도 같이 쓴다 */
export function 가이드경로들(자료: string, 가이드글: string | null): string[][] {
  const 글들: string[] = 가이드글 === null ? [] : [가이드글];
  const 가이드 = 가이드폴더(자료);
  try {
    for (const f of readdirSync(가이드)) {
      const 글 = 안전히읽기(가이드, f, 읽기상한);
      if (글 !== null) 글들.push(글);
    }
  } catch {
    // 가이드 원본이 없다
  }
  const 길들 = 글들.flatMap((g) => [...g.matchAll(/(?:\b(GET|POST|PUT|PATCH|DELETE|HEAD)\s+)?(?:https?:\/\/[^\s/'"`)]+)?(\/[\w\-./:{}<>$*%]+)/g)].map((m) => ({ 메서드: m[1] !== undefined, 길: m[2]! })));
  // 가이드 글은 날짜(2026/12/04) · and/or 같은 잡음이 섞인다 — 칸 둘 이상(메서드를 앞에 적은 `POST /reset` 은 한 칸도)이고 첫 칸이 고정 글자인 것만 경로로 친다
  return 길들.flatMap(({ 메서드, 길 }) => {
    const 칸 = 경로칸(길.replace(/[.,:;)]+$/, ''));
    return 칸 !== null && (칸.length >= 2 || (메서드 && 칸.length === 1)) && 칸[0] !== '*' ? [칸] : [];
  });
}

/** 아는 경로 — 애플리케이션 가이드 경로와 앱 조작 맵 API 줄(받은 맵 · 이번 줄) */
export function 아는경로들(자료: string, 가이드글: string | null): string[][] {
  const 맵 = 맵읽기(안전히읽기(자료, 맵이름, 읽기상한) ?? '').filter((r) => r.kind === 'API').map((r) => r.action.split(' ')[1] ?? '');
  let 이번: string[] = [];
  try {
    const rows = (JSON.parse(안전히읽기(자료, 'app-route.json', 4_000_000) ?? '{}') as { rows?: { kind?: unknown; action?: unknown }[] }).rows ?? [];
    이번 = rows.filter((r) => r.kind === 'API' && typeof r.action === 'string').map((r) => String(r.action).split(' ')[1] ?? '');
  } catch {
    // 이번 줄 파일이 깨졌으면 받은 맵 · 가이드로만 본다
  }
  return [...가이드경로들(자료, 가이드글), ...[...맵, ...이번].map(경로칸).filter((x): x is string[] => x !== null && x.length > 0)];
}

/** 이번에 바뀐 도우미 파일이 부르는 경로 가운데 가이드 · 맵에 없는 것 */
export function 가이드밖경로(도우미들: readonly 바뀐글[], 아는: readonly string[][]): string[] {
  return 도우미들.flatMap((d) =>
    부르는경로들(d.글).flatMap(({ 주소, 줄 }) => {
      const 칸 = 경로칸(주소);
      if (칸 === null || 아는.some((a) => 같은길(칸, a))) return [];
      return [`${d.경로}:${String(줄)} ${주소.slice(0, 80)} — 애플리케이션 가이드에도 앱 조작 맵 API 줄에도 없는 경로다. 경로를 짐작하지 않는다. 가이드 · 맵에 있는 경로로 변경하거나 그 준비가 필요한 케이스는 보류한다`];
    }),
  );
}
