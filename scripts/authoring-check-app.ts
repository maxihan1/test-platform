// 빠른 검사의 앱 갈래 — 케이스 · 화면 객체 · 도우미의 요소 주소와 직접 호출 · 작성 자료 읽기 · 스모크 0건 · 화면 객체 주소를 작성 자료와 대조 (공통/2-명세선언 "Android 앱 케이스" · 도메인/러너 §5.2 "목록 안 요소")
// 게임의 authoring-check-game.ts 와 같은 자리에서 불린다. 앱 작성이 아니면(자료 폴더 환경값이 없으면) null 이다

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import { 앱맞대기자리 } from './authoring-app-compare.js';
import { 앱배움자리, 이번화면들, 지금배운것 } from './authoring-app-learned.js';
import { 맵읽기 } from './authoring-app-route.js';
import { 앱자료환경 } from './authoring-check-app-held.js';
import { 스모크수, 자료읽는자리 } from './authoring-check-common.js';
import type { 파일글 } from './authoring-check-proc.js';
import { 읽기, 줄번호 } from './authoring-check-smell.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

const 부른이름 = (c: ts.CallExpression): string => (ts.isPropertyAccessExpression(c.expression) ? c.expression.name.text : ts.isIdentifier(c.expression) ? c.expression.text : '');
const 글자 = (n: ts.Node): string | null => (ts.isStringLiteralLike(n) ? n.text : ts.isTemplateExpression(n) ? n.head.text : null);

const 누르기 = /^(tap|click|press|longPress|doubleTap|touch|touchAction|swipe|drag)$/i;
/** 숫자나 x · y 이름 — 좌표 자리에 흔히 오는 것 */
const 좌표값 = (e: ts.Expression): boolean => ts.isNumericLiteral(e) || (ts.isIdentifier(e) && /^[xy]$/i.test(e.text));

// 시스템 토스트는 id 도 이름표도 없어 XPath 가 유일한 길이다(tpx-author app.md §5 · §7). 웹뷰 구간 안은 웹 케이스의 순서를 따라 XPath 가 남는다
const 토스트 = /^(?:xpath=)?\(?\/\/android\.widget\.Toast\b/;
const 엑스패스 = (글: string): boolean => /^(?:xpath=|\(?\/\/)/.test(글) && !토스트.test(글);
/** 글자로만 고르는 주소 — `text=` 와 부모 id · 클래스 없는 UiSelector 글자. 뜨는 창 형태(클래스 + 글자)와 부모 안 childSelector 는 된다 */
const 부모없는글자 = (글: string): boolean => /^text=/.test(글) || (/^android=new UiSelector\(\)/.test(글) && /\.text\w*\(/.test(글) && !/\.(?:resourceId|className)\(/.test(글));

/** 앱 케이스 · 화면 객체 · 도우미 코드에서 오류로 막는 형태 — `경로:줄 — 이유` */
export function 앱코드오류(파일들: readonly 파일글[]): string[] {
  const 틀림: string[] = [];
  for (const f of 파일들) {
    const sf = 읽기(f);
    const 적기 = (n: ts.Node, 글: string) => 틀림.push(`${f.경로}:${줄번호(n)} — ${글}`);
    const 걷기 = (n: ts.Node, 다른창 = false): void => {
      // 웹뷰 구간 안은 웹 순서를 따른다. XPath · 글자 주소를 안 본다
      if (ts.isCallExpression(n) && 부른이름(n) === '웹뷰에서') return;
      // 다른 창은 UiSelector 로 안 보여 XPath 만 된다 (도메인/러너 §5.2 "앱 공용 부품"). 좌표 · 직접 호출은 그대로 본다
      const 창안 = 다른창 || (ts.isCallExpression(n) && 부른이름(n) === '모든창에서');
      const 글 = 글자(n)?.trim();
      if (글 !== undefined && 엑스패스(글) && !창안) 적기(n, `XPath "${글.slice(0, 40)}" 로 요소를 고른다. 이름표(~) · id= · 부모 id 안 UiSelector 를 쓴다. 시스템 토스트 //android.widget.Toast 와 모든창에서 구간 안만 XPath 가 된다`);
      else if (글 !== undefined && 부모없는글자(글)) 적기(n, `부모 없는 글자 주소 "${글.slice(0, 40)}" 는 화면 어디서나 같은 글자가 걸린다. 부모 id 안 childSelector · 줄찾기 · 뜨는 창의 클래스 + 글자 형태를 쓴다`);
      if (ts.isCallExpression(n)) {
        const 이름 = 부른이름(n);
        const 첫 = n.arguments[0] === undefined ? undefined : 글자(n.arguments[0])?.trim();
        if ((이름 === 'execute' || 이름 === 'executeScript') && 첫 !== undefined && /^mobile:/.test(첫)) 적기(n, `${이름}('${첫.slice(0, 40)}') 를 직접 부른다. kit 부품(@platform/kit/parts)이 막힌 명령 안내와 되돌리기를 맡는다. 부품이 없는 동작은 보류한다`);
        if (이름 === 'updateSettings') 적기(n, 'updateSettings 를 직접 부른다. 드라이버 설정은 kit 이 연결에서 맞춘다');
        if (누르기.test(이름)) {
          const 객체좌표 = n.arguments.some((a) => ts.isObjectLiteralExpression(a) && ['x', 'y'].every((k) => a.properties.some((p) => (ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p)) && ts.isIdentifier(p.name) && p.name.text === k)));
          if (객체좌표 || (n.arguments.length >= 2 && 좌표값(n.arguments[0]!) && 좌표값(n.arguments[1]!))) 적기(n, '좌표로 누른다. 요소를 골라 누른다');
        }
      }
      ts.forEachChild(n, (c) => 걷기(c, 창안));
    };
    걷기(sf);
  }
  return 틀림;
}

// 앱 작성 자료 폴더 안의 파일 · 폴더 이름 — 앱 배운 것 · 조작 맵 · 기획서 비교하기 · 탐색 · 해 본 기록 · 작업 폴더의 appium-cli 스냅샷
const 자료이름들 = [...Object.values(앱배움자리), ...Object.values(앱맞대기자리), 'app-route.txt', 'app-route.json', 'app-explore.json', 'app-explore.done', 'app-link.txt', 'app-screen.txt', 'app-strings.txt', '.appium-cli'];
const 앱자료글 = new RegExp(`(?:^|[\\\\/])(?:${[...new Set(자료이름들.map((v) => v.split('/')[0]!.replace(/\.[a-z]+$/, '')))].map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?=$|[\\\\/.])`);
const 앱에서읽기 = '앱 케이스는 작성 때 남긴 자료를 읽지 않는다. 화면 값은 실행 때 드라이버로 읽고 기대 결과는 요구사항 항목 값만 쓴다';

/** 이번 작성 자료가 아는 앱 화면 키 — crawl 목록 · 맵 줄 · 해 본 기록 · 앱 조작 맵 글 · 배운 줄의 화면 칸 */
export function 앱화면키들(자료: string): Set<string> {
  const 키들 = new Set(이번화면들(자료));
  for (const r of 맵읽기(안전히읽기(자료, 'app-route.txt', 64 * 1024 * 1024) ?? '')) for (const k of [r.from, r.to]) if (k?.startsWith('app:') === true) 키들.add(k);
  for (const x of 지금배운것(자료)) if (x.screen !== null) 키들.add(x.screen);
  return 키들;
}

/** 화면 객체 `static readonly 주소 = '…'` — 값이 글자가 아니면 안 센다 */
function 화면주소들(f: 파일글): { 글: string; 줄: number }[] {
  const 들: { 글: string; 줄: number }[] = [];
  const 걷기 = (n: ts.Node): void => {
    if (ts.isPropertyDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === '주소' && n.initializer !== undefined && ts.isStringLiteralLike(n.initializer)) 들.push({ 글: n.initializer.text, 줄: 줄번호(n) });
    ts.forEachChild(n, 걷기);
  };
  걷기(읽기(f));
  return 들;
}

/** 화면 객체 주소가 작성 자료의 화면 키에 있나 — 지어낸 키는 스캔이 화면을 못 맞춘다(app.md §2) */
export function 화면주소틀림(파일들: readonly 파일글[], 키들: ReadonlySet<string>): string[] {
  return 파일들.filter((f) => /\/pages\/[^/]+\.page\.ts$/.test(f.경로)).flatMap((f) =>
    화면주소들(f).filter((a) => !키들.has(a.글)).map((a) => `${f.경로}:${a.줄} — 화면 객체 주소 "${a.글}" 가 이번 작성 자료의 화면 키(crawl 목록 · 앱 조작 맵 · 배운 줄)에 없다. crawl 목록의 주소 열이나 probe screen 이 찍은 키를 글자 그대로 옮긴다`));
}

/** 빠른 검사가 부른다. 앱 작성이 아니면 null. 폴더를 주면(이번 작성이 폴더를 다 썼을 때) 스모크도 폴더 전체로 센다 */
export function 앱검사(트리: string, 경로들: readonly string[], env: NodeJS.ProcessEnv, 폴더?: string, 경고만 = false): { 이름: string; ok: boolean; 줄들: string[]; 머리?: string; 경고?: boolean } | null {
  const 자료 = env[앱자료환경];
  if (!자료) return null;
  const 파일들 = 경로들.filter((p) => p.startsWith('tests/') && p.endsWith('.ts') && existsSync(join(트리, p))).map((p) => ({ 경로: p, 글: readFileSync(join(트리, p), 'utf8') }));
  const 틀림 = 앱코드오류(파일들);
  for (const f of 파일들) for (const 줄 of 자료읽는자리(읽기(f), () => 앱자료글, 앱에서읽기)) 틀림.push(`${f.경로}:${줄}`);

  const 키들 = 앱화면키들(자료);
  if (키들.size > 0) 틀림.push(...화면주소틀림(파일들, 키들));

  const 자리 = 폴더 === undefined ? undefined : join(트리, 'tests', 폴더);
  const 케이스글들 = 자리 !== undefined && existsSync(자리) ? readdirSync(자리).filter((n) => n.endsWith('.spec.ts')).map((n) => readFileSync(join(자리, n), 'utf8')) : [];
  // 케이스 파일이 하나도 없으면 스모크를 세지 않는다. 화면만 쓰는 작성에는 스모크를 달 케이스가 없다
  const 수 = 케이스글들.length > 0 ? 스모크수(케이스글들) : null;
  if (수 === 0) 틀림.push(`tests/${폴더} — 스모크 케이스(smoke: true)가 0건이다. 다 합친 뒤 핵심 경로(로그인 → 주요 기능 하나 → 로그아웃)를 앱 화면으로 지나는 정상 기능 케이스 5~10건에 단다`);
  return {
    이름: '앱 케이스 형식',
    ok: 경고만 || 틀림.length === 0,
    ...(경고만 && 틀림.length > 0 ? { 경고: true } : {}),
    줄들: 틀림,
    머리: `${경고만 ? '바뀐 파일 목록이 없어 폴더 전체를 봤다. 앞 작성의 파일은 이 검사 전에 쓴 것이라 경고로만 낸다 · ' : ''}본 파일 ${파일들.length}개 · 화면 키 ${키들.size > 0 ? `${키들.size}개` : '자료 없음, 화면 객체 주소 대조를 건너뛰었다'}${수 === null ? '' : ` · 스모크 ${수}건`}`,
  };
}
