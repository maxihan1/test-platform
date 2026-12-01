// words-guard.mjs 훅을 실제로 돌려 시안 · 화면 문구의 「쓰지 않는 말」을 막는지 본다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const 훅 = fileURLToPath(new URL('./words-guard.mjs', import.meta.url));

/** 훅에 도구 호출 하나를 넣고 종료 코드와 stderr 를 받는다. 시안 파일은 tmpdir 아래에 둔다 */
function 돌려(tool_name, tool_input, 파일들 = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'words-guard-'));
  try {
    for (const [경로, 글] of Object.entries(파일들)) {
      mkdirSync(dirname(join(cwd, 경로)), { recursive: true });
      writeFileSync(join(cwd, 경로), 글);
    }
    const 입력 = { ...tool_input, ...(tool_input.file_path ? { file_path: join(cwd, tool_input.file_path) } : {}) };
    const r = spawnSync('node', ['--experimental-strip-types', '--no-warnings', 훅], {
      input: JSON.stringify({ tool_name, tool_input: 입력, cwd }), encoding: 'utf8',
    });
    return { 코드: r.status, 글: r.stderr };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

test('시안 파일에 쓰지 않는 말을 쓰면 줄 번호와 쓰는 말을 알리고 막는다', () => {
  const r = 돌려('Write', { file_path: 'mock/a.js', content: "const a = 1;\nconst 글 = '1번 돌려 보기를 시작합니다';\n" });
  assert.equal(r.코드, 2);
  assert.match(r.글, /2행 {2}"돌려" → 실행/u);
});

test('words-ok 를 단 줄 · 주석 · import 경로는 보지 않는다', () => {
  const 글 = [
    "import 돌려 from './돌려.js';",
    '// 기기에서 돌려 본다',
    "const 기록 = ['도우미를 스틱으로 바꿀게요']; // words-ok AI 기록 원문",
    "const 이름 = '디바이스 실행 확인';",
  ].join('\n');
  assert.equal(돌려('Write', { file_path: 'mock/a.js', content: 글 }).코드, 0);
});

test('HTML 은 주석 · CSS 주석을 빼고 글자와 <script> 안 문자열을 본다', () => {
  const 깨끗 = '<!-- 기기 -->\n<style>/* 바꾼 문구 */ .a::after { content: "전체 보기"; }</style>\n<p>디바이스 실행 확인</p>\n';
  assert.equal(돌려('Write', { file_path: 'mock/i.html', content: 깨끗 }).코드, 0);
  const r = 돌려('Write', { file_path: 'mock/i.html', content: `${깨끗}<script>\n// 요구\nconst t = '요구 목록';\n</script>\n` });
  assert.equal(r.코드, 2);
  assert.match(r.글, /6행 {2}"요구" → 요구사항/u);
});

test('말끝 줄은 화면 파일에만 건다 — 시안 설명 글과 Scout 문구는 해요체다', () => {
  assert.equal(돌려('Write', { file_path: 'mock/a.html', content: '<p>이 시안은 2차예요</p>' }).코드, 0);
  assert.equal(돌려('Write', { file_path: 'apps/admin/src/web/A.tsx', content: 'export const A = () => <p>저장했어요</p>;' }).코드, 2);
  assert.equal(돌려('Write', { file_path: 'apps/admin/src/web/Chat.tsx', content: "export const A = () => <p>{t('답이 도착했어요')}</p>;" }).코드, 0);
});

test('API 값(words.test.ts 와 같은 예외)은 화면 파일에 새로 써도 막지 않는다', () => {
  const 글 = "export const n = (판정: string) => (판정 === '새로깨짐' ? 1 : 0);\n";
  assert.equal(돌려('Write', { file_path: 'apps/admin/src/web/Zz.tsx', content: 글 }).코드, 0);
});

test('세션 폴더가 저장소 루트가 아니어도 화면 파일을 알아본다', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'words-guard-'));
  try {
    const r = spawnSync('node', ['--experimental-strip-types', '--no-warnings', 훅], {
      input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: '/repo/apps/admin/src/web/Zz.tsx', content: '<p>기기 선택</p>' }, cwd }), encoding: 'utf8',
    });
    assert.equal(r.status, 2);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('이미 걸려 있던 문장을 조금 고쳐도 새로 막지 않는다', () => {
  const 파일 = { 'apps/admin/src/web/A.tsx': "console.error('[설정] 고친 뒤 다시 읽지 못했다');\n" };
  const r = 돌려('Edit', { file_path: 'apps/admin/src/web/A.tsx', old_string: '다시 읽지', new_string: '다시 불러오지' }, 파일);
  assert.equal(r.코드, 0);
});

test('HTML 앞쪽에 이모지가 있어도 <script> 줄 번호와 words-ok 가 맞는다', () => {
  const 글 = `<!-- ${'😀'.repeat(12)} -->\n<script>\nconst t = "기기"; // words-ok\nconst u = "기기";\n</script>\n`;
  const r = 돌려('Write', { file_path: 'mock/e.html', content: 글 });
  assert.equal(r.코드, 2);
  assert.match(r.글, /4행 {2}"기기"/u);
  assert.doesNotMatch(r.글, /3행/u);
});

test('화면 파일은 이번 고침으로 새로 생긴 말만 막는다', () => {
  const 전 = "const 값 = '새로깨짐';\nexport const A = () => <p>{t('저장')}</p>;\n";
  const 파일 = { 'apps/admin/src/web/A.tsx': 전 };
  assert.equal(돌려('Edit', { file_path: 'apps/admin/src/web/A.tsx', old_string: "t('저장')", new_string: "t('저장 완료')" }, 파일).코드, 0);
  const r = 돌려('Edit', { file_path: 'apps/admin/src/web/A.tsx', old_string: "t('저장')", new_string: "t('기기 선택')" }, 파일);
  assert.equal(r.코드, 2);
  assert.match(r.글, /"기기"/u);
  assert.doesNotMatch(r.글, /깨짐/u);
});

test('messages 표의 영어 값 · 자리표시 이름은 보지 않는다', () => {
  const 글 = "export const 표 = {\n  '{기기} 녹화 화면': 'Failed {기기} recording',\n};\n";
  assert.equal(돌려('Write', { file_path: 'apps/admin/src/web/messages/x.ts', content: 글 }).코드, 0);
});

test('Artifact 올리기는 시안 자리의 page 와 files 를 본다', () => {
  const 파일 = { 'mock/i.html': '<p>요약</p>', 'mock/v.js': "const s = '기기 목록';" };
  const r = 돌려('Artifact', { file_path: 'mock/i.html', files: { 'v.js': 'mock/v.js' } }, 파일);
  assert.equal(r.코드, 2);
  assert.match(r.글, /v\.js\n {2}1행 {2}"기기"/u);
  assert.equal(돌려('Artifact', { action: 'read', url: 'x' }, 파일).코드, 0);
});

test('docs/ 문서는 이번에 늘어난 쓰지 않는 말만 막는다 — 기존 말 · 코드 · 인용 · 경로 · 바꿈 표시 · 보관함 · WORDS.md 는 넘긴다', () => {
  const 옛 = '# 명세\n기존 줄에 기기가 있다\n';
  const r = 돌려('Edit', { file_path: 'docs/spec/a.md', old_string: '# 명세', new_string: '# 명세\n신규 줄에서 기기를 선택한다' }, { 'docs/spec/a.md': 옛 });
  assert.equal(r.코드, 2);
  assert.match(r.글, /docs\/spec\/a\.md\n {2}2행 {2}"기기" → 디바이스/u);
  assert.equal(돌려('Edit', { file_path: 'docs/spec/a.md', old_string: '기존 줄에', new_string: '기존 줄 끝에' }, { 'docs/spec/a.md': 옛 }).코드, 0);
  const 인용 = ['```', '기기 돌려', '```', '`기기` · "기기 선택" · [기기] 버튼 · apps/기기/a.ts · 기기 → 디바이스 <!-- 기기 -->', '말끝은 해요체여도 된다고 했어요'].join('\n');
  assert.equal(돌려('Write', { file_path: 'docs/b.md', content: 인용 }).코드, 0);
  assert.equal(돌려('Write', { file_path: 'docs/archive/c.md', content: '기기' }).코드, 0);
  assert.equal(돌려('Write', { file_path: 'docs/WORDS.md', content: '| 기기 · 폰 |' }).코드, 0);
});

test('맡기기 · 남기기 · 숨기기 · 넘기기 · 벗기기는 디바이스 뜻의 기기로 보지 않는다', () => {
  assert.equal(돌려('Write', { file_path: 'docs/b.md', content: '보조 AI 에게 나눠 맡기기를 한다. 기록 남기기와 버튼 숨기기도 한다. 페이지 넘기기 · 포장 벗기기도 있다.\n' }).코드, 0);
  assert.equal(돌려('Write', { file_path: 'docs/b.md', content: '남은 기기를 할당한다\n' }).코드, 2);
});

test('매기기 · 당기기 · 이기기처럼 같은 형태의 동사도 디바이스 뜻의 기기로 보지 않는다 — 실기기 · 전자기기 같은 명사는 본다', () => {
  for (const 줄 of ['번호 매기기', '당기기로 새로고침', '보스를 이기기 전에', '연결이 끊기기 전에', '내용이 담기기 전에', '자리를 뺏기기 전에', '굶기기', '웃기기', '감기기', '안기기', '씻기기', '빼앗기기', '쫓기기', '찢기기', '뜯기기']) {
    assert.equal(돌려('Write', { file_path: 'docs/b.md', content: `${줄}\n` }).코드, 0, 줄);
  }
  for (const 줄 of ['실기기에서 실행한다', '전자기기', '해당 기기', '해당기기에서 실행한다', '보안기기']) {
    assert.equal(돌려('Write', { file_path: 'docs/b.md', content: `${줄}\n` }).코드, 2, 줄);
  }
});

test('문서의 클릭 경로 화살표 · 링크 글 · 한글 빗금 짝은 본다 — 빼는 것은 옛말 → 새말 기록 · 버튼 이름 · 영문 경로뿐이다', () => {
  for (const 줄 of ['확인: 로그인 → 기기 선택 → 저장', '자세한 건 [기기 관리](./x.md) 참고', '기기/폰 선택']) {
    assert.equal(돌려('Write', { file_path: 'docs/b.md', content: 줄 }).코드, 2, 줄);
  }
  assert.equal(돌려('Write', { file_path: 'docs/b.md', content: '도메인/러너 §3 · [기기 관리] 버튼' }).코드, 0);
});

test('작업 폴더(.claude/worktrees/…) 안의 docs/ 도 본다', () => {
  assert.equal(돌려('Write', { file_path: '.claude/worktrees/x/docs/spec/a.md', content: '기기를 선택한다' }).코드, 2);
});

test('있던 줄을 조금 고치고 같은 말이 든 줄을 더하면 더한 줄을 알린다', () => {
  const 옛 = '# 명세\n기존 기기 줄\n';
  const r = 돌려('Edit', { file_path: 'docs/a.md', old_string: '기존 기기 줄', new_string: '기존 기기 줄입니다\n\n신규 기기 줄' }, { 'docs/a.md': 옛 });
  assert.equal(r.코드, 2);
  assert.match(r.글, /4행 {2}"기기"/u);
  assert.doesNotMatch(r.글, /2행/u);
});

test('저장소 안 일반 파일(진행판 · 서버 코드)은 단어 검사를 하지 않는다 — 꺾쇠 따옴표 검사만 한다', () => {
  const r = spawnSync('node', ['--experimental-strip-types', '--no-warnings', 훅], {
    input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: '/repo/apps/admin/src/x.ts', content: "'기기'" }, cwd: '/repo' }), encoding: 'utf8',
  });
  assert.equal(r.status, 0);
});

test('저장소 문서 · 코드에 꺾쇠 따옴표가 든 새 줄이 생기면 막는다 — 기존 줄 · words-ok 줄 · tests/** 는 넘긴다', () => {
  const 옛 = '# 제목\n기존 \u300c인용\u300d 줄\n';
  const r = 돌려('Edit', { file_path: 'docs/a.md', old_string: '# 제목', new_string: '# 제목\n새 \u300c다른 인용\u300d 줄' }, { 'docs/a.md': 옛 });
  assert.equal(r.코드, 2);
  assert.match(r.글, /docs\/a\.md\n {2}2행 {2}새 \u300c다른 인용\u300d 줄/u);
  assert.doesNotMatch(r.글, /기존 \u300c인용/u);
  assert.equal(돌려('Edit', { file_path: 'docs/a.md', old_string: '# 제목', new_string: '# 큰 제목' }, { 'docs/a.md': 옛 }).코드, 0);
  assert.equal(돌려('Edit', { file_path: 'docs/a.md', old_string: '기존 \u300c인용\u300d 줄', new_string: '기존 \u300c인용\u300d 줄에 설명 추가' }, { 'docs/a.md': 옛 }).코드, 0);
  assert.equal(돌려('Edit', { file_path: 'docs/a.md', old_string: '# 제목', new_string: '# 제목\n새 "인용" 줄 · [저장] 버튼' }, { 'docs/a.md': 옛 }).코드, 0);
  assert.equal(돌려('Write', { file_path: 'scripts/x.ts', content: "const 꼴 = /^\u300c(.+)\u300d$/; // words-ok 기존 문구 읽기\n" }).코드, 0);
  assert.equal(돌려('Write', { file_path: 'tests/app/a.spec.ts', content: "name: '\u300c저장\u300d'\n" }).코드, 0);
});

test('요구사항 표(docs/cases/*.md)는 단어 검사를 하지 않는다 — 표 헤더 · 제외 종류 · 대상 앱 말을 코드가 이름으로 읽는다', () => {
  const 표 = [
    '**덮는 범위** — 원장: 요구 3 → 케이스 2 · 제외 1 · 빠짐 0',
    '',
    '| 요구 | 축 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |',
    '|---|---|---|---|---|---|---|---|',
    '| 1 | 정상 | 상점 화면이 떠 있다 | 쿠폰 받기를 누른다 | 쿠폰함에 쿠폰이 하나 들어간다 | NEW-REQ-001 | NEW-FN-001 | 2026-12-01 |',
    '',
    '| 요구 | 종류 | 사유 |',
    '|---|---|---|',
    '| NEW-REQ-003 | 요구 아님 | 머리말이다 |',
  ].join('\n');
  assert.equal(돌려('Write', { file_path: 'docs/cases/NEW.md', content: 표 }).코드, 0);
  assert.equal(돌려('Write', { file_path: '.claude/worktrees/x/docs/cases/NEW.md', content: 표 }).코드, 0);
  const 꺾쇠줄 = `새 ${String.fromCharCode(0x300c)}인용${String.fromCharCode(0x300d)} 줄`;
  assert.equal(돌려('Write', { file_path: 'docs/cases/NEW.md', content: 꺾쇠줄 }).코드, 2);
});

test('Artifact 올리기는 꺾쇠 따옴표를 보지 않는다 — 다시 올리는 옛 페이지 글은 그대로 둔다', () => {
  assert.equal(돌려('Artifact', { file_path: 'mock/i.html' }, { 'mock/i.html': '<p>\u300c저장\u300d 버튼</p>' }).코드, 0);
});
