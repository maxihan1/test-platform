// 빠른 검사 앱 지침 검사 — kit 부품 대신 짠 스크롤 · 토스트 읽기, 금방 사라지는 문구 확인의 서버 근거, 기획서에만 항목의 해 본 기록, 기획서와 다름 문장을 쓴 시작 상태 확인 (도메인/작성-앱-배우기 "앱 작성 개선" 11)
// MDA #16262 Fail · NA 의 원인 다섯은 지침에 있거나 kit 부품이 있는데 안 지킨 것이었다. 지침을 더해도 앞 작성이 쓴 도우미는 그대로라 kit 부품 규칙은 폴더 전체를 본다(원인 5)

import { 사라지는문구확인인가 } from './authoring-vanishing.js';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import { type 맞대기표, 맞대기표읽기, 앱맞대기자리, 환경까닭 } from './authoring-app-compare.js';
import { 다름읽기 } from './authoring-app-differs.js';
import { type 해본기록, 결과본기록인가, 해본기록읽기 } from './authoring-app-try.js';
import { API도우미들 } from './authoring-check-app-helpers.js';
import type { 파일글 } from './authoring-check-proc.js';
import { 도우미자리, 읽기, 줄번호 } from './authoring-check-smell.js';
import { 백틱벗기기, 표읽기 } from './authoring-md-table.js';
import { 케이스조각들 } from './authoring-proc-pieces.js';
import { 새맵줄이름 } from './authoring-app-route.js';
import { 앱맵거절줄 } from './authoring-route-reject.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

const 부른이름 = (c: ts.CallExpression): string => (ts.isPropertyAccessExpression(c.expression) ? c.expression.name.text : ts.isIdentifier(c.expression) ? c.expression.text : '');
/** 글자 · 템플릿의 글 — 템플릿은 `${…}` 까지 원문 그대로 */
const 글값 = (n: ts.Node): string | null => (ts.isStringLiteralLike(n) ? n.text : ts.isTemplateExpression(n) ? n.getText().slice(1, -1) : null);

function 훑기(n: ts.Node, f: (x: ts.Node) => boolean | void): void {
  if (f(n) === false) return;
  ts.forEachChild(n, (c) => 훑기(c, f));
}

// 웹뷰 구간 안은 웹 순서를 따른다(authoring-check-app.ts 와 같다)
const 웹뷰구간 = (n: ts.Node): boolean => ts.isCallExpression(n) && 부른이름(n) === '웹뷰에서';

// 시스템 토스트 · 앱이 그린 스낵바 — 뜬 뒤 몇 초면 사라져 찾은 뒤 글을 읽기 전에 요소가 없어진다(MDA TP-232 · 235 stale element 36건)
const 토스트주소 = /android\.widget\.Toast|snackbar/i;
// 따로 찾아 글을 읽는 부름. `$` · `$$` 는 바로 글을 읽을 때만이다. 누르기 · 뜨기만 보는 것(뜰때까지 · 먼저뜨는것 · 보이나 · 사라질때까지)과 kit 토스트글은 된다
const 글읽는요소메서드 = new Set(['getText', 'getAttribute']);

/** 토스트 · 스낵바 주소를 담은 초기값 — 글 · 템플릿이거나 글을 넘긴 부름(`앱id('snackbar_text')`). await 결과(읽은 글)는 아니다 */
const 토스트초기값 = (e: ts.Expression): boolean => {
  const 글 = 글값(e);
  if (글 !== null) return 토스트주소.test(글);
  return ts.isCallExpression(e) && e.arguments.some((a) => 토스트주소.test(글값(a) ?? ''));
};

/** `$(…)` 바로 뒤에 글 읽기가 이어지나 — `driver.$(x).getText()` */
const 바로글읽기 = (n: ts.CallExpression): boolean => ts.isPropertyAccessExpression(n.parent) && n.parent.expression === n && 글읽는요소메서드.has(n.parent.name.text);

/** kit 부품을 두고 다시 짠 형태 — 막는다. 폴더 전체 파일을 받는다(화면 객체의 스낵바 주소를 도우미가 쓴다) */
export function kit부품어김(파일들: readonly 파일글[]): string[] {
  const 읽은 = 파일들.map((f) => ({ f, sf: 읽기(f) }));
  // 상수는 그 파일 안에서만, 화면 객체 static 속성은 `클래스.속성` 으로 폴더 전체에서 잇는다. 이름만 같은 다른 파일 값을 토스트로 보지 않게 한다
  const 속성들 = new Set<string>();
  const 상수들 = new Map<string, Set<string>>();
  for (const { f, sf } of 읽은) {
    const 이파일 = new Set<string>();
    상수들.set(f.경로, 이파일);
    훑기(sf, (n) => {
      if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer !== undefined && 토스트초기값(n.initializer)) 이파일.add(n.name.text);
      if (ts.isPropertyDeclaration(n) && ts.isIdentifier(n.name) && n.initializer !== undefined && 토스트초기값(n.initializer) && ts.isClassDeclaration(n.parent) && n.parent.name !== undefined) 속성들.add(`${n.parent.name.text}.${n.name.text}`);
    });
  }
  const 틀림: string[] = [];
  for (const { f, sf } of 읽은) {
    const 이파일 = 상수들.get(f.경로)!;
    const 토스트인가 = (e: ts.Expression): boolean => {
      const 글 = 글값(e);
      if (글 !== null) return 토스트주소.test(글);
      return (ts.isIdentifier(e) && 이파일.has(e.text)) || (ts.isPropertyAccessExpression(e) && 속성들.has(`${e.expression.getText(sf)}.${e.name.text}`));
    };
    훑기(sf, (n) => {
      if (웹뷰구간(n)) return false;
      const 글 = 글값(n);
      if (글 !== null && /new UiScrollable\(/.test(글)) 틀림.push(`${f.경로}:${줄번호(n)} — UiScrollable 주소로 직접 스크롤한다. 목록에서 찾기는 kit 스크롤해서찾기 · 줄찾기(@platform/kit/parts)를 쓴다. 찾을 때까지 굴리고 못 찾으면 던진다`);
      if (!ts.isCallExpression(n)) return;
      const 이름 = 부른이름(n);
      // 주소 자리는 $ 가 첫째, 글자들 이 둘째(driver 다음)다
      const 읽음 = 이름 === '글자들' || ((이름 === '$' || 이름 === '$$') && 바로글읽기(n));
      if (읽음 && n.arguments.some(토스트인가)) 틀림.push(`${f.경로}:${줄번호(n)} — 토스트 · 스낵바를 ${이름}(…) 로 따로 찾아 읽는다. 찾은 뒤 글을 읽기 전에 사라진다. kit 토스트글(driver, 상자 주소)로 한 번에 읽는다`);
    });
  }
  return 틀림;
}

const 밀기부름 = new Set(['요소안에서밀기', 'swipe']);
const 반복문 = (n: ts.Node): n is ts.IterationStatement => ts.isForStatement(n) || ts.isForOfStatement(n) || ts.isForInStatement(n) || ts.isWhileStatement(n) || ts.isDoStatement(n);

/** 정상인 쓰임도 있는 형태 — 경고만 한다. 순서 주소는 앞 케이스가 줄 · 스위치를 하나 더하면 다른 요소를 고른다(MDA TP-223) */
export function 앱주소경고(파일들: readonly 파일글[]): string[] {
  const 줄들: string[] = [];
  for (const f of 파일들)
    훑기(읽기(f), (n) => {
      if (웹뷰구간(n)) return false;
      const 글 = 글값(n);
      if (글 !== null && /\.instance\(\s*(?!0\s*\))/.test(글)) 줄들.push(`${f.경로}:${줄번호(n)} — instance(N) 순서로 요소를 고른다. 앞 케이스가 줄 · 스위치를 하나 더하면 다른 요소가 걸린다. 줄찾기 · 그 줄에만 있는 글자 · id 로 찾는다`);
      if (반복문(n)) {
        let 밂 = false;
        훑기(n.statement, (x) => void (밂 ||= ts.isCallExpression(x) && 밀기부름.has(부른이름(x))));
        if (밂) {
          줄들.push(`${f.경로}:${줄번호(n)} — 반복문으로 밀기를 되풀이한다. 목록에서 찾으면 kit 스크롤해서찾기 · 줄찾기, 가로 목록 개수는 밀 때마다 새로 보인 것만 더해 끝까지 집계한다`);
          return false;
        }
      }
    });
  return 줄들;
}

const 로그부름 = /logcat|getLogs|앱로그/i;
const 단계인가 = (n: ts.Node): n is ts.CallExpression =>
  ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'step' && n.expression.expression.getText() === 'test';

/**
 * 사라지는 문구를 확인하는 `test.step` 에 서버 · 로그 근거(API 도우미 부르기 · `request` / `admin` 부르기 · logcat 읽기)와 `verify.unread` 가 둘 다 있나.
 * 문구를 못 잡으면 그 확인 문장은 못 읽음(NA)으로 남기고, 동작이 일어났는지는 따로 확인 문장으로 판정한다(tpx-cases 5-stable-app.md "기다림").
 * `verify.note` 로 같은 문장을 Pass 로 두던 12-08 규칙은 QA 리포트에 "스낵바 노출 Pass" 로 보여 뒤집었다(2026-12-09 사용자 · MDA 34건)
 */
export function 문구근거없음(케이스파일들: readonly 파일글[], API이름들: ReadonlySet<string>): string[] {
  const 줄들: string[] = [];
  for (const f of 케이스파일들)
    훑기(읽기(f), (n) => {
      if (!단계인가(n)) return;
      const 몸 = n.arguments[1];
      if (몸 === undefined) return;
      const 걸린: { 문장: string; 줄: number }[] = [];
      let 근거 = false;
      let 못읽음 = false;
      // 안쪽 단계는 따로 본다. 바깥 단계의 준비 부르기가 안쪽 확인의 근거가 되지 않게 한다
      훑기(몸, (x) => {
        if (단계인가(x)) return false;
        if (!ts.isCallExpression(x)) return;
        const 이름 = 부른이름(x);
        const 받는 = ts.isPropertyAccessExpression(x.expression) ? x.expression.expression.getText() : '';
        if (API이름들.has(이름) || 받는 === 'request' || 받는 === 'admin' || 로그부름.test(이름)) 근거 = true;
        if (이름 === 'unread' && 받는 === 'verify') 못읽음 = true;
        const 첫 = x.arguments[0] === undefined ? null : 글값(x.arguments[0]);
        if (ts.isIdentifier(x.expression) && 이름 === 'verify' && 첫 !== null && 사라지는문구확인인가(첫)) 걸린.push({ 문장: 첫, 줄: 줄번호(x) });
      });
      const 빠진 = !근거 && !못읽음 ? '서버 · 로그 근거와 verify.unread 가' : !근거 ? '서버 · 로그 근거가' : !못읽음 ? 'verify.unread 가' : null;
      if (빠진 !== null)
        for (const g of 걸린)
          줄들.push(`${f.경로}:${g.줄} — "${g.문장.slice(0, 50)}" 은 금방 사라지는 문구인데 같은 단계에 ${빠진} 없다. 동작이 서버에 반영됐는지(API 도우미 · logcat)를 따로 확인 문장으로 판정하고, 문구를 못 읽으면 그 확인 문장은 verify.unread 로 남긴다. verify.note 로 Pass 처리하지 않는다`);
    });
  return 줄들;
}

/**
 * 기획서에만 항목(배운 줄 없음)을 보류 없이 쓴 케이스 가운데 결과를 본 해 본 기록이 없는 것. 디바이스에서 이미 Pass 한 케이스는 그것이 근거라 뺀다.
 * 해 본 기록이 실패로 멈췄거나 조건을 못 만든 채로 케이스를 써서 영영 Fail · NA 였다(MDA TP-201 · 207 · 234 · 244)
 */
export function 기획서에만근거없음(표글: string, 표: 맞대기표, 기록읽기: (이름: string) => 해본기록 | null, 볼?: ReadonlySet<string>, 통과?: ReadonlySet<string>): string[] {
  const 줄들 = 표읽기(표글, '요구사항');
  return 표.항목.flatMap((x) => {
    if (x.갈래 !== '기획서에만' || (x.까닭 !== undefined && 환경까닭.test(x.까닭))) return [];
    if (x.해본것.some((이름) => { const r = 기록읽기(이름); return r !== null && 결과본기록인가(r); })) return [];
    return 줄들.flatMap((줄) => {
      const 출처 = 줄['출처'] ?? '';
      const tcId = 백틱벗기기(줄['tcId'] ?? '');
      if (출처.includes('보류 — ') || !출처.split(/\s*·\s*/).includes(x.요구) || !/^[A-Z][A-Z0-9]*-[A-Z]/.test(tcId)) return [];
      if ((볼 !== undefined && !볼.has(tcId)) || 통과?.has(tcId) === true) return [];
      return [`요구 ${x.요구}(${tcId}) — 기획서에만 항목인데 앱에서 결과를 본 해 본 기록이 없다(댄 기록 ${x.해본것.length === 0 ? '없음' : x.해본것.slice(0, 3).join(' · ')}). 끝까지 실행하고 마지막 동작 뒤 화면을 읽은 기록이 있어야 케이스로 쓴다. 디바이스에서 다시 해 보고 결과가 안 나오면 출처를 "보류 — <이유> (해 본 것: …)"로 둔다`];
    });
  });
}

interface 확인 { 문장: string; blocker: boolean; 줄: number }

function 확인들(sf: ts.SourceFile): 확인[] {
  const 들: 확인[] = [];
  훑기(sf, (n) => {
    if (!ts.isCallExpression(n) || !ts.isIdentifier(n.expression) || n.expression.text !== 'verify') return;
    const 첫 = n.arguments[0] === undefined ? null : 글값(n.arguments[0]);
    const 옵션 = n.arguments[3];
    const blocker = 옵션 !== undefined && ts.isObjectLiteralExpression(옵션) && 옵션.properties.some((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'blocker' && p.initializer.kind === ts.SyntaxKind.TrueKeyword);
    if (첫 !== null) 들.push({ 문장: 첫, blocker, 줄: 줄번호(n) });
  });
  return 들;
}

/**
 * 기획서와 다름으로 표시한 케이스(결과 폴더 spec-differs.txt)의 확인 문장을 다른 케이스가 시작 상태 확인(blocker)으로 쓴 자리.
 * 앱이 그렇게 안 되니 그 시작 상태에 기대는 케이스는 늘 NA 다(MDA TP-187 · 188 · 190 · 217)
 */
export function 다름에기댄시작(케이스파일들: readonly 파일글[], 다름: ReadonlySet<string>): string[] {
  if (다름.size === 0) return [];
  const 다름문장 = new Map<string, string>();
  for (const f of 케이스파일들)
    for (const c of 케이스조각들(f.글))
      if (다름.has(c.tcId)) for (const v of 확인들(읽기({ 경로: f.경로, 글: c.프로시저?.구간글 ?? c.글 }))) if (!v.blocker) 다름문장.set(v.문장, c.tcId);
  return 케이스파일들.flatMap((f) =>
    확인들(읽기(f)).flatMap((v) => {
      const 표시 = 다름문장.get(v.문장);
      return v.blocker && 표시 !== undefined ? [`${f.경로}:${v.줄} — 시작 상태 확인 "${v.문장.slice(0, 50)}" 은 기획서와 다름으로 표시한 ${표시} 의 확인 문장이다. 앱이 그렇게 안 돼 이 확인에 기대는 케이스는 늘 NA 다. 그 상태를 API · 딥링크로 따로 만들거나, 못 만들면 보류 등록 명령으로 보류를 단다`] : [];
    }),
  );
}

export interface 지침결과 { 이름: string; ok: boolean; 줄들: string[]; 머리?: string; 경고?: boolean }

/**
 * app-route.json 의 줄을 업로드 전에 서버와 같은 규칙으로 본다(앱맵거절줄) — 틀린 줄은 업로드에서 빠진다(MDA #16416 rows.20.fromKey). 파일이 없으면 null.
 * 비거나 빈칸뿐인 빌드는 업로드가 이 작성의 빌드로 채우니 빼고 본다 — 업로드가 받을 줄을 막지 않게
 */
function 맵줄형식(자료: string): 지침결과 | null {
  if (!existsSync(join(자료, 새맵줄이름))) return null;
  const 글 = 안전히읽기(자료, 새맵줄이름, 4 * 1024 * 1024);
  let 줄: string | null;
  try {
    const 몸 = JSON.parse(글 ?? '') as { rows?: unknown };
    const 빈빌드뺌 = (r: unknown) => (typeof r === 'object' && r !== null && typeof (r as { buildNo?: unknown }).buildNo === 'string' && (r as { buildNo: string }).buildNo.trim() === '' ? { ...r, buildNo: undefined } : r);
    줄 = 앱맵거절줄({ ...몸, ...(Array.isArray(몸.rows) ? { rows: 몸.rows.map(빈빌드뺌) } : {}) });
  } catch {
    줄 = `${새맵줄이름} 을 JSON 으로 못 읽었다(4MB 를 넘거나 깨졌다)`;
  }
  return { 이름: '앱 조작 맵 줄 형식', ok: 줄 === null, 줄들: 줄 === null ? [] : [줄] };
}


/**
 * 빠른 검사 `마지막` 모드가 앱 자료 폴더가 있을 때 부른다. kit 부품은 폴더 전체를 막고, 사라지는 문구는 이번에 변경된 케이스 파일만 막고 나머지는 경고한다.
 * 테스트 수정 묶음은 공용 파일을 수정하지 않으니(BTS 결정 28) kit 부품도 이번에 변경된 파일만 막고 나머지는 경고한다. 폴더 전체를 막으면 맡지 않은 도우미 하나로 묶음이 끝나지 못한다.
 * 변경 목록을 못 읽으면 문구 근거 · 기획서에만 근거도 경고만 낸다. 기획서에만 근거는 이번에 변경된 케이스(볼)만 본다.
 * 기획서와 다름은 이번 작성의 표시라 폴더 전체를 보되 경고만 한다. 표시한 케이스의 확인 문장 가운데 어느 것이 기획서와 달랐는지 모르기 때문이다
 */
export function 앱지침결과(트리: string, 표: string, 폴더: string, 바뀐: string[] | { 까닭: string } | null, 자료: string, 결과폴더: string | undefined, 볼: ReadonlySet<string> | undefined, 통과파일: ReadonlySet<string>, 테스트수정 = false): 지침결과[] {
  const 자리 = join(트리, 'tests', 폴더);
  const 파일들: 파일글[] = existsSync(자리)
    ? readdirSync(자리, { recursive: true, encoding: 'utf8' }).filter((p) => p.endsWith('.ts')).map((p) => ({ 경로: join('tests', 폴더, p), 글: readFileSync(join(자리, p), 'utf8') }))
    : [];
  const 케이스들 = 파일들.filter((f) => f.경로.endsWith('.spec.ts'));
  const 결과들: 지침결과[] = [];

  const 바뀐것들 = 바뀐 === null || '까닭' in 바뀐 ? null : new Set(바뀐);
  const 이번것 = (줄: string) => 바뀐것들?.has(줄.slice(0, 줄.indexOf(':'))) === true;

  const 부품 = kit부품어김(파일들);
  if (테스트수정 && 바뀐것들 !== null) {
    결과들.push({ 이름: '앱 kit 부품', ok: !부품.some(이번것), 줄들: 부품.filter(이번것), 머리: '테스트 수정이라 이번에 변경된 파일만 막는다. 공용 파일은 수정하지 않는다' });
    const 나머지 = 부품.filter((줄) => !이번것(줄));
    if (나머지.length > 0) 결과들.push({ 이름: '앱 kit 부품(이번에 변경하지 않은 파일)', ok: true, 경고: true, 줄들: 나머지 });
  } else {
    결과들.push({ 이름: '앱 kit 부품', ok: 부품.length === 0, 줄들: 부품, 머리: `폴더 전체 파일 ${파일들.length}개를 봤다. 앞 작성이 쓴 도우미도 같이 수정한다` });
  }

  const 문구 = 문구근거없음(케이스들, API도우미들(파일들.filter((f) => 도우미자리(f.경로))));
  결과들.push({ 이름: '사라지는 문구 근거', ok: !문구.some(이번것), 줄들: 문구.filter(이번것), ...(바뀐것들 === null ? { 머리: '변경 목록을 못 읽어 아래 경고로만 낸다' } : {}) });
  const 앞것 = 문구.filter((줄) => !이번것(줄));
  if (앞것.length > 0) 결과들.push({ 이름: '사라지는 문구 근거(앞 작성 케이스)', ok: true, 경고: true, 줄들: 앞것 });

  const 맞대기 = 맞대기표읽기(안전히읽기(자료, 앱맞대기자리.표, 1_000_000));
  if (typeof 맞대기 !== 'string' && existsSync(join(트리, 표))) {
    const 통과 = new Set(케이스들.filter((f) => 통과파일.has(f.경로)).flatMap((f) => 케이스조각들(f.글).map((c) => c.tcId)));
    const 없음 = 기획서에만근거없음(readFileSync(join(트리, 표), 'utf8'), 맞대기, 해본기록읽기(자료), 볼, 통과);
    const 못좁힘 = 볼 === undefined;
    결과들.push({ 이름: '기획서에만 항목의 해 본 기록', ok: 못좁힘 || 없음.length === 0, 줄들: 없음, ...(못좁힘 && 없음.length > 0 ? { 경고: true, 머리: '변경 목록을 못 읽어 앞 작성 케이스까지 섞여 경고로만 낸다' } : {}) });
  }

  const 다름 = 결과폴더 ? 다름읽기(결과폴더) : new Set<string>();
  const 기댐 = 다름에기댄시작(케이스들, 다름);
  if (기댐.length > 0) 결과들.push({ 이름: '기획서와 다름에 기댄 시작 상태', ok: true, 경고: true, 줄들: 기댐 });

  const 경고 = 앱주소경고(파일들);
  if (경고.length > 0) 결과들.push({ 이름: '앱 순서 주소 · 밀기 반복', ok: true, 경고: true, 줄들: 경고 });
  const 맵 = 맵줄형식(자료);
  if (맵 !== null) 결과들.push(맵);
  return 결과들;
}
