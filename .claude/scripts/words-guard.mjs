#!/usr/bin/env node
// 시안 파일 · 화면 문구 · 명세와 문서(docs/)에 docs/WORDS.md §1 "쓰지 않는 말"이 들어가면 막는 훅. Write/Edit 직전과 Artifact 올리기 직전에 돈다
// .ts 인 표 읽기(wordTable.fixture.ts)를 같이 쓰려고 `node --experimental-strip-types` 로 부른다(settings.json)
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { Scout말 } from '../../apps/admin/src/web/messages/scout.ts';
import { 낱말표, 정본, 화면예외 } from '../../apps/admin/src/wordTable.fixture.ts';

// 일부러 남기는 줄(AI 기록 원문 · 옛 문구 비교)에 적는 표시. 주석 안에 적어도 된다 (WORDS.md 「어디」 표)
export const 제외표시 = 'words-ok';

/** 화면 문구 — 세션 폴더가 어디든(앱 폴더 · 다른 작업 폴더) 경로로 본다. 화면 테스트 · fixture 는 옛 문구가 없는지 찾는 글이 있어 뺀다 */
export const 화면파일 = (경로) =>
  /(?:^|\/)apps\/admin\/src\/web\/(?:.+\.tsx|messages\/[^/]+\.ts)$/u.test(경로) && !/\.(?:test|fixture)\.tsx?$/u.test(경로);

/** 시안 자리 — 배경 세션 임시 폴더 · scratchpad · 시스템 임시 폴더 · 저장소 루트의 `.○○-canvas/` */
export function 시안파일(abs) {
  if (!/\.(?:html?|jsx?|tsx)$/u.test(abs)) return false;
  return /\/\.claude\/jobs\/[^/]+\/tmp\/|\/scratchpad\/|(?:^|\/)\.[\w-]*canvas\//u.test(abs)
    || /^\/(?:private\/)?tmp\//u.test(abs) || abs.startsWith(`${tmpdir()}/`);
}

/**
 * 명세 · 문서 — 저장소 `docs/` 의 마크다운(2026-12-01 사용자). 보관함과 단어 표 자신(쓰지 않는 말을 적어 두는 곳)은 뺀다.
 * 케이스 목록 `docs/cases/` 도 뺀다. 표 칸은 대상 앱 말을 적는 §3 이고(WORDS.md 적용 범위 표), 헤더 · 제외 종류는 코드가 이름으로 읽어서 바꿀 수 없다
 * 결정 기록에 남은 옛 말이 많아 이번에 늘어난 말만 막는다(아래 실행부의 수 비교)
 */
export const 문서파일 = (rel) =>
  !rel.startsWith('..') && /(?:^|\/)docs\/.+\.md$/u.test(rel) && !/(?:^|\/)(?:node_modules\/|docs\/(?:archive\/|cases\/|WORDS\.md$))/u.test(rel);

/**
 * 꺾쇠 따옴표를 볼 저장소 파일 — 문서 · 코드 · 스크립트. 케이스(tests/**)는 "케이스 모양" 검사가 따로 본다.
 * 2026-12-01 사용자: 기존 글은 두고 앞으로 쓰는 글에만 쓰지 않는다. 인용과 문구는 " ", 버튼 · 메뉴 · 화면 이름은 [ ]
 */
export const 꺾쇠볼파일 = (rel) =>
  !rel.startsWith('..') && !rel.startsWith('/') && !/(?:^|\/)(?:node_modules|tests|docs\/archive)\//u.test(rel)
  && /\.(?:md|mdx|ts|tsx|js|jsx|mjs|cjs|html?|css|sh|py|ya?ml)$/u.test(rel);

// 감싼 조각 하나(짝이 안 맞으면 따옴표 글자 하나)를 한 단위로 센다
const 꺾쇠조각 = /\u300c[^\u300c\u300d\n]*\u300d|[\u300c\u300d]/gu;

/**
 * 쓰기 전 글에 없던 꺾쇠 따옴표 조각이 든 줄 [줄 번호, 줄]. 조각 단위로 세서, 기존 줄을 수정해도 그 줄에 있던 조각은 넘긴다.
 * 제외 표시를 단 줄은 뺀다
 */
export function 꺾쇠새줄(전, 글) {
  const 있던 = new Map();
  for (const [조각] of 전.matchAll(꺾쇠조각)) 있던.set(조각, (있던.get(조각) ?? 0) + 1);
  const 새 = [];
  글.split('\n').forEach((줄, i) => {
    if (줄.includes(제외표시)) return;
    let 걸림 = false;
    for (const [조각] of 줄.matchAll(꺾쇠조각)) {
      const 남은 = 있던.get(조각) ?? 0;
      if (남은 > 0) 있던.set(조각, 남은 - 1);
      else 걸림 = true;
    }
    if (걸림) 새.push([i + 1, 줄.trim()]);
  });
  return 새;
}

// u 깃발을 쓰지 않는다 — 이모지 한 글자(UTF-16 둘)를 빈칸 하나로 바꾸면 길이가 줄어 <script> 자리가 어긋난다
const 빈칸으로 = (s) => s.replace(/[^\n]/g, ' ');
const 줄수 = (s) => s.split('\n').length - 1;

/** JS · TS 의 문자열 · 템플릿 · JSX 글 조각 [줄 번호, 글]. 코드 · 주석 · import 경로는 안 나온다 */
function 스크립트조각(src, 이름, ts, 앞줄 = 0) {
  const 종류 = /\.[jt]sx$/u.test(이름) ? ts.ScriptKind.TSX : /\.tsx?$/u.test(이름) ? ts.ScriptKind.TS : ts.ScriptKind.JS;
  const sf = ts.createSourceFile(이름, src, ts.ScriptTarget.Latest, true, 종류);
  const 조각 = [];
  const 담기 = (a, b) => {
    const 첫줄 = sf.getLineAndCharacterOfPosition(a).line;
    src.slice(a, b).split('\n').forEach((글, i) => 조각.push([앞줄 + 첫줄 + i + 1, 글]));
  };
  const 걷기 = (n) => {
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier) {
      n.forEachChild((c) => c !== n.moduleSpecifier && 걷기(c));
      return;
    }
    if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(n.expression) && n.expression.text === 'require'))) return;
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) 담기(n.getStart(sf), n.end);
    else if (ts.isJsxText(n)) 담기(n.pos, n.end);
    n.forEachChild(걷기);
  };
  걷기(sf);
  return 조각;
}

/** HTML 은 주석을 빼고 줄마다 본다. <script> 안은 스크립트로 읽고 <style> 안은 CSS 주석만 뺀다. 태그 · 속성 이름은 영문이라 그대로 둔다 */
function html조각(src, ts) {
  const 스크립트 = [];
  const 남은 = src
    .replace(/<!--[\s\S]*?-->/gu, 빈칸으로)
    .replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/giu, (전체, 열기, 안, 닫기, 자리) => {
      스크립트.push(...스크립트조각(안, 'x.js', ts, 줄수(src.slice(0, 자리 + 열기.length))));
      return 열기 + 빈칸으로(안) + 닫기;
    })
    .replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/giu, (_, 열기, 안, 닫기) => 열기 + 안.replace(/\/\*[\s\S]*?\*\//gu, 빈칸으로) + 닫기);
  return [...남은.split('\n').map((글, i) => [i + 1, 글]), ...스크립트];
}

/**
 * 마크다운은 줄마다 본다. 코드 블록 · HTML 주석 · 백틱 · 인용(" " · [ ] · 옛 꺾쇠 인용) · 주소 · 경로 · "옛말 → 새말" 표시는 빼고 본다 —
 * 화면 문구 · 코드 이름 · 바꿈 기록을 원문 그대로 옮긴 자리다(scripts/authoring-words.ts 인용빼기와 같다)
 */
function md조각(src, 표) {
  const 남은 = src.replace(/```[\s\S]*?```/gu, 빈칸으로).replace(/<!--[\s\S]*?-->/gu, 빈칸으로);
  const 쓰지않는말 = (글) => 표.some((z) => z.무늬.test(글));
  // 경로는 영문이 섞였거나 명세 장 이름(도메인/ · 공통/)으로 시작하는 것만 뺀다 — "기기/폰" 같은 글은 본다
  const 경로 = (토막) => (/[A-Za-z]/u.test(토막) || /^\(?(?:도메인|공통)\//u.test(토막) ? ' ' : 토막);
  return 남은.split('\n').map((줄, i) => [
    i + 1,
    줄
      // [ ] 는 버튼 · 화면 이름이다. 뒤에 (주소) 가 붙은 링크 글은 본다
      .replace(/`[^`\n]*`|"[^"\n]*"|“[^”\n]*”|\[[^\]\n]*\](?!\()|\u300c[^\u300d\n]*\u300d|https?:\/\/\S+/gu, ' ')
      .replace(/\]\([^)\n]*\)/gu, ']')
      .replace(/\S*\/\S*/gu, 경로)
      // "옛말 → 새말" 기록만 뺀다 — 왼쪽이 쓰지 않는 말이고 오른쪽은 아닐 때. 클릭 경로(로그인 → 기기 선택)는 본다
      .replace(/(\S+) → (\S+)/gu, (전체, 왼, 오) => (쓰지않는말(왼) && !쓰지않는말(오) ? ' ' : 전체)),
  ]);
}

/**
 * 걸린 곳 [줄 번호, 걸린 글자, 쓰는 말, 비교 열쇠]. 한글이 든 조각만 본다 — messages 표의 영어 값은 화면 낱말이 아니다.
 * words.test.ts 와 같은 예외를 쓴다 — API 값(화면예외)은 안 보고, 말끝 줄(「~합니다」)은 Scout 문구(Scout말 키)에 걸지 않는다.
 * 시안은 사용자에게 하는 설명 글이 해요체라 말끝 줄을 아예 걸지 않는다
 */
export async function 검사(src, 이름, 표 = 낱말표(readFileSync(정본, 'utf8'))) {
  const ts = (await import('typescript')).default;
  const 조각 = /\.md$/u.test(이름) ? md조각(src, 표) : /\.html?$/u.test(이름) ? html조각(src, ts) : 스크립트조각(src, 이름, ts);
  const 화면 = 화면파일(이름);
  const 원문줄 = src.split('\n');
  const 걸림 = [];
  for (const [n, 조각글] of 조각) {
    const 안글 = 조각글.trim().replace(/^['"`}]|(?:['"`]|\$\{)$/gu, '');
    if (화면예외.has(안글)) continue;
    // 자리표시 이름(`{덮음}`)은 화면에 안 나온다 (words.test.ts 「보이는글」)
    const 글 = 조각글.replace(/\{[^}]*\}/gu, '');
    if (!/[가-힣]/u.test(글) || 원문줄[n - 1]?.includes(제외표시)) continue;
    표.forEach((z, i) => {
      if (z.쓰는말 === '~합니다' && !(화면 && !(안글 in Scout말))) return;
      const m = z.무늬.exec(글);
      if (m) 걸림.push([n, m[0], z.쓰는말, `${i}\n${m[0]}`]);
    });
  }
  return 걸림;
}

/** Write · Edit · MultiEdit 가 쓰고 난 뒤의 글. 고칠 글을 못 찾으면 null — 도구가 스스로 실패한다 */
export function 쓴뒤(이름, 전, input) {
  if (이름 === 'Write') return input.content ?? '';
  const 고침들 = 이름 === 'MultiEdit' ? input.edits ?? [] : [input];
  let 글 = 전;
  for (const { old_string: 옛, new_string: 새, replace_all: 전부 } of 고침들) {
    if (!옛 || !글.includes(옛)) return null;
    글 = 전부 ? 글.split(옛).join(새) : 글.replace(옛, () => 새);
  }
  return 글;
}

/** 훅 입력에서 볼 것 [{이름, abs, 글, 전, 단어, 꺾쇠}] — 단어는 WORDS.md §1 검사, 꺾쇠는 꺾쇠 따옴표 새 줄 검사를 할지다 */
export function 볼것(ev) {
  const input = ev.tool_input ?? {};
  const cwd = ev.cwd ?? process.cwd();
  const 표시이름 = (abs) => (relative(cwd, abs).startsWith('..') ? abs : relative(cwd, abs));
  const 읽기 = (abs) => { try { return readFileSync(abs, 'utf8'); } catch { return null; } };
  if (ev.tool_name === 'Artifact') {
    if ((input.action ?? 'publish') !== 'publish' || input.asset) return [];
    const 뿌리 = input.root ? resolve(cwd, input.root) : cwd;
    const 원본 = Array.isArray(input.files)
      ? input.files.map((f) => f?.path)
      : Object.values(input.files ?? {}).map((v) => (typeof v === 'string' ? v : v?.from));
    return [
      ...(input.file_path ? [resolve(cwd, input.file_path)] : []),
      ...원본.filter((p) => typeof p === 'string').map((p) => resolve(뿌리, p)),
    ].filter(시안파일).map((abs) => ({ 이름: 표시이름(abs), abs, 글: 읽기(abs), 전: '', 단어: true, 꺾쇠: false })).filter((x) => x.글 !== null);
  }
  if (!['Write', 'Edit', 'MultiEdit'].includes(ev.tool_name) || !input.file_path) return [];
  const abs = resolve(cwd, input.file_path);
  const 이름 = 표시이름(abs);
  // 저장소 기준 경로로 본다 — 세션 폴더(apps/admin 등)가 저장소 루트가 아닐 때도 같은 파일을 본다
  const 저장소경로 = relative(process.env.CLAUDE_PROJECT_DIR || cwd, abs);
  const 단어 = 시안파일(abs) || 화면파일(abs) || 문서파일(저장소경로);
  const 꺾쇠 = 시안파일(abs) || 꺾쇠볼파일(저장소경로);
  if (!단어 && !꺾쇠) return [];
  const 전 = 읽기(abs) ?? '';
  const 글 = 쓴뒤(ev.tool_name, 전, input);
  return 글 === null ? [] : [{ 이름, abs, 글, 전, 단어, 꺾쇠 }];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let ev;
  try { ev = JSON.parse(readFileSync(0, 'utf8')); } catch { process.exit(0); }
  const 알림 = [];
  const 꺾쇠알림 = [];
  for (const { 이름, abs, 글, 전, 단어, 꺾쇠 } of 볼것(ev)) {
    if (꺾쇠) {
      const 새 = 꺾쇠새줄(전, 글);
      if (새.length) 꺾쇠알림.push(`${이름}\n${새.slice(0, 20).map(([n, 줄]) => `  ${n}행  ${줄.slice(0, 120)}`).join('\n')}${새.length > 20 ? `\n  … ${새.length - 20}줄 더` : ''}`);
    }
    if (!단어) continue;
    // 같은 무늬 · 같은 걸린 글자의 수가 늘었을 때만 새로 생긴 것으로 본다. 조각 글 전체로 비교하면 기존 문장을 조금만 손대도 새 걸림이 된다
    const 있던 = new Map();
    for (const x of await 검사(전, abs)) 있던.set(x[3], (있던.get(x[3]) ?? 0) + 1);
    // 전에도 있던 줄(그대로이거나 조금 고친 줄)의 걸림부터 기존 몫으로 센다 — 그래야 이번에 쓴 줄이 걸린 줄로 나온다
    const 전줄 = 전.split('\n').map((줄) => 줄.trim()).filter((줄) => 줄.length >= 4);
    const 전줄들 = new Set(전줄);
    const 글줄 = 글.split('\n');
    const 있던줄 = (x) => {
      const 줄 = (글줄[x[0] - 1] ?? '').trim();
      return 전줄들.has(줄) || 전줄.some((옛) => 줄.includes(옛) || (줄.length >= 4 && 옛.includes(줄)));
    };
    const 후보 = await 검사(글, abs);
    const 걸림 = [...후보.filter(있던줄), ...후보.filter((x) => !있던줄(x))]
      .filter((x) => {
        const 남은 = 있던.get(x[3]) ?? 0;
        있던.set(x[3], 남은 - 1);
        return 남은 <= 0;
      })
      .sort((a, b) => a[0] - b[0]);
    if (!걸림.length) continue;
    const 목록 = 걸림.slice(0, 40).map(([n, 글자, 쓰는말]) => `  ${n}행  "${글자}" → ${쓰는말}`);
    if (걸림.length > 40) 목록.push(`  … ${걸림.length - 40}건 더`);
    알림.push(`${이름}\n${목록.join('\n')}`);
  }
  if (!알림.length && !꺾쇠알림.length) process.exit(0);
  const 글들 = [];
  if (알림.length) {
    글들.push(`[차단] docs/WORDS.md §1 "쓰지 않는 말"이 있다. 화살표 오른쪽 말로 바꾼다.

${알림.join('\n\n')}

AI 기록 원문 · 옛 문구 비교처럼 일부러 남기는 줄은 그 줄에 \`${제외표시}\` 를 적는다(주석 안도 된다).
코드 주석 · import 경로는 보지 않는다. 문서는 코드 · 백틱 · " " · [ ] 인용 · 경로 · "옛말 → 새말" 표시를 보지 않고, 이번에 늘어난 말만 막는다.
표에 없는 번역투는 이 검사가 못 잡으니 따로 살핀다.`);
  }
  if (꺾쇠알림.length) {
    글들.push(`[차단] 앞으로 쓰는 글에는 꺾쇠 따옴표(U+300C · U+300D)를 쓰지 않는다. 인용과 문구는 " ", 버튼 · 메뉴 · 탭 · 팝업 · 화면 이름은 [ ] 로 쓴다(2026-12-01 사용자).

${꺾쇠알림.join('\n\n')}

기존 줄에 있던 꺾쇠 따옴표는 그대로 둬도 된다. 기존 문구를 그대로 읽어야 하는 코드처럼 꼭 필요한 줄은 그 줄에 \`${제외표시}\` 를 적는다.`);
  }
  console.error(글들.join('\n\n'));
  process.exit(2);
}
