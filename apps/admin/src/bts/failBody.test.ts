// BTS 이슈 본문 · 꼬리표 · 크기 상한 (도메인/BTS 「버그 바퀴」)

import { describe, expect, it } from 'vitest';

import { 같은곳에서깨짐, 꼬리표고르기, 또실패댓글, 본문상한, 이슈본문, 이슈제목, 제목상한, type 실패재료 } from './failBody.js';
import { 게임오류줄, 폰로그상한 } from './failLog.js';

const 재료 = (덮어쓰기: Partial<실패재료> = {}): 실패재료 => ({
  애플리케이션: '데모마켓 웹',
  tcId: 'MKW-FN-012',
  tcName: '비밀번호 10자 미만 오류',
  env: 'qa',
  build: 'a1b2c3d-202610311530',
  device: null,
  steps: [
    { title: '가입 화면을 연다', status: 'PASS' },
    { title: '비밀번호에 9자를 넣는다', status: 'FAIL' },
  ],
  reqs: [{ reqId: 'MKW-REQ-012', text: '비밀번호는 10자 이상이어야 한다' }],
  확인: { statement: '오류 문구가 보인다', expected: '10자 이상 입력하세요', actual: null },
  원인: '기대 결과와 다릅니다',
  네트워크: ['POST /api/signup → 500'],
  콘솔: [],
  폰로그: null,
  결과주소: 'https://qahub.example.com/runs/812',
  꼬리표: '결함 가능성 높음',
  화면: null,
  둘째: null,
  프로시저: null,
  닫기절: [],
  ...덮어쓰기,
});

const 모바일재료 = {
  steps: [
    { title: '가입 화면을 연다', status: 'PASS' as const },
    { title: '메뉴를 펼친다', status: 'FAIL' as const },
  ],
  확인: { statement: '메뉴가 열린다', expected: '열림', actual: '닫힘' },
  원인: '기대 결과와 다릅니다',
  네트워크: [],
  콘솔: ['[error] menu is undefined'],
};

const 근거없음 = { 판정: null, 작성다름: false, 같은빌드Pass: false };

describe('꼬리표', () => {
  it('앞 실행들에 Pass 와 Fail 이 섞였거나 흔들림으로 판정됐거나 같은 빌드에서 Pass 한 적이 있으면 다른 근거보다 먼저 흔들림 같음이다', () => {
    expect(꼬리표고르기('mismatch', ['FAIL', 'PASS', 'FAIL'], { ...근거없음, 판정: 'BUG', 작성다름: true })).toBe('흔들림 같음');
    expect(꼬리표고르기('notFound', ['PASS', 'FAIL'], 근거없음)).toBe('흔들림 같음');
    expect(꼬리표고르기('mismatch', [], { ...근거없음, 판정: 'FLAKY' })).toBe('흔들림 같음');
    expect(꼬리표고르기('mismatch', [], { ...근거없음, 같은빌드Pass: true, 작성다름: true })).toBe('흔들림 같음');
  });

  it('화면이 맞음 · 테스트 문제로 판정됐으면 작성 때 기획서와 다름이 있어도 테스트 문제 같음이다', () => {
    expect(꼬리표고르기('mismatch', [], { ...근거없음, 판정: 'SCREEN', 작성다름: true })).toBe('테스트 문제 같음');
    expect(꼬리표고르기('mismatch', [], { ...근거없음, 판정: 'TEST', 작성다름: true })).toBe('테스트 문제 같음');
  });

  it('결함으로 판정됐으면 실패 유형과 상관없이 결함 가능성 높음이고, 값 Fail 은 작성 때 기획서와 다름일 때만 결함 가능성 높음이다', () => {
    expect(꼬리표고르기('timeout', [], { ...근거없음, 판정: 'BUG' })).toBe('결함 가능성 높음');
    expect(꼬리표고르기('mismatch', ['PASS', 'PASS'], { ...근거없음, 작성다름: true })).toBe('결함 가능성 높음');
    expect(꼬리표고르기('notFound', [], { ...근거없음, 작성다름: true })).toBe('테스트 문제 같음');
  });

  it('근거가 없으면 값 Fail 도 테스트 문제 같음이다 · 환경 문제 · 중복 판정은 꼬리표를 정하지 않는다', () => {
    expect(꼬리표고르기('mismatch', ['PASS', 'PASS', 'PASS'], 근거없음)).toBe('테스트 문제 같음');
    expect(꼬리표고르기('mismatch', ['FAIL'], { ...근거없음, 판정: 'ENV', 작성다름: true })).toBe('결함 가능성 높음');
    expect(꼬리표고르기('mismatch', ['FAIL'], { ...근거없음, 판정: 'DUPLICATE' })).toBe('테스트 문제 같음');
    expect(꼬리표고르기('timeout', [], 근거없음)).toBe('테스트 문제 같음');
    expect(꼬리표고르기('environment', ['FAIL', 'NA'], 근거없음)).toBe('테스트 문제 같음');
  });
});

describe('이슈 본문', () => {
  it('재현 단계 · 기대(PRD 요구) · 실제 · 네트워크 · 실행 결과 고리가 든다', () => {
    const 글 = 이슈본문(재료());
    expect(글).toContain('1. 가입 화면을 연다');
    expect(글).toContain('2. 비밀번호에 9자를 넣는다 ← 여기서 실패');
    expect(글).toContain('- MKW-REQ-012 비밀번호는 10자 이상이어야 한다');
    expect(글).toContain('- 실패한 확인: 오류 문구가 보인다');
    expect(글).toContain('- 요청: POST /api/signup → 500');
    expect(글).toContain('- 콘솔 오류 없음');
    expect(글).toContain('빌드 a1b2c3d-202610311530');
    expect(글).toContain('https://qahub.example.com/runs/812');
  });

  it('trace 를 아직 안 풀었으면 네트워크 · 콘솔 자리에 실행 결과를 보라고 적는다', () => {
    expect(이슈본문(재료({ 네트워크: null, 콘솔: null }))).toContain('네트워크 · 콘솔 기록은 Test Commander 실행 결과에서 보세요');
  });

  it('바이트 상한을 넘으면 재현 단계를 뒤에서부터 덜고 남은 수를 적는다 · 기대와 고리는 남는다', () => {
    const steps = Array.from({ length: 400 }, (_, i) => ({ title: `${String(i)}번째 단계 ${'가'.repeat(30)}`, status: 'PASS' as const }));
    const 글 = 이슈본문(재료({ steps }));
    expect(Buffer.byteLength(글, 'utf8')).toBeLessThanOrEqual(본문상한);
    expect(글).toMatch(/이하 \d+단계는 Test Commander 실행 결과에서/);
    expect(글).toContain('MKW-REQ-012');
    expect(글).toContain('https://qahub.example.com/runs/812');
  });

  it('단계를 다 빼도 넘으면 끝을 잘라 상한 안에 들고 실행 결과 고리는 남긴다', () => {
    const reqs = Array.from({ length: 50 }, (_, i) => ({ reqId: `R-${String(i)}`, text: '나'.repeat(300) }));
    const 글 = 이슈본문(재료({ reqs }));
    expect(Buffer.byteLength(글, 'utf8')).toBeLessThanOrEqual(본문상한);
    expect(글.endsWith('…\n\nTest Commander 실행 결과 — https://qahub.example.com/runs/812')).toBe(true);
  });

  it('닫기 안내는 실행 결과 고리 바로 위에 두고, 끝을 자를 때도 고리와 같이 남긴다', () => {
    const 닫기절 = ['', '### 닫을 때', '- 환경 문제: 다음 Fail 은 신규 이슈를 만들지 않고 이 이슈에 댓글로 이어 적습니다'];
    const 꼬리 = `${닫기절.join('\n')}\n\nTest Commander 실행 결과 — https://qahub.example.com/runs/812`;
    expect(이슈본문(재료({ 닫기절 })).endsWith(`- 콘솔 오류 없음\n${꼬리}`)).toBe(true);
    const 긴글 = 이슈본문(재료({ 닫기절, reqs: Array.from({ length: 50 }, (_, i) => ({ reqId: `R-${String(i)}`, text: '나'.repeat(300) })) }));
    expect(Buffer.byteLength(긴글, 'utf8')).toBeLessThanOrEqual(본문상한);
    expect(긴글.endsWith(`…\n${꼬리}`)).toBe(true);
  });
});

describe('웹 화면', () => {
  it('두 화면 다 깨졌으면 환경 아래에 둘 다라고 적는다', () => {
    const 글 = 이슈본문(재료({ 화면: { 깨짐: ['desktop', 'mobile'], 통과: [] } }));
    expect(글).toMatch(/\*\*환경\*\* — [^\n]+\n\*\*화면\*\* — PC · 모바일 둘 다\n/);
  });

  it('한 화면만 깨졌으면 통과한 화면도 적는다', () => {
    expect(이슈본문(재료({ 화면: { 깨짐: ['mobile'], 통과: ['desktop'] } }))).toContain('**화면** — 모바일만(PC 는 Pass)');
    expect(이슈본문(재료({ 화면: { 깨짐: ['desktop'], 통과: ['mobile'] } }))).toContain('**화면** — PC 만(모바일은 Pass)');
  });

  it('한 화면만 돌았으면 그 화면만 적는다', () => {
    expect(이슈본문(재료({ 화면: { 깨짐: ['mobile'], 통과: [] } }))).toContain('**화면** — 모바일\n');
  });

  it('Android 앱 · 게임은 화면 줄이 없다', () => {
    expect(이슈본문(재료())).not.toContain('**화면**');
  });

  it('두 화면이 다른 곳에서 깨졌으면 재현 단계 · 실제 · 네트워크 · 콘솔을 화면마다 싣는다', () => {
    const 글 = 이슈본문(재료({ 화면: { 깨짐: ['desktop', 'mobile'], 통과: [] }, 둘째: 모바일재료 }));
    expect(글).toContain('### 재현 단계 — PC\n1. 가입 화면을 연다\n2. 비밀번호에 9자를 넣는다 ← 여기서 실패');
    expect(글).toContain('### 재현 단계 — 모바일\n1. 가입 화면을 연다\n2. 메뉴를 펼친다 ← 여기서 실패');
    expect(글).toContain('### 실제 — PC\n- 실패한 확인: 오류 문구가 보인다');
    expect(글).toContain('### 실제 — 모바일\n- 실패한 확인: 메뉴가 열린다');
    expect(글).toContain('### 네트워크 · 콘솔 — PC\n- 요청: POST /api/signup → 500');
    expect(글).toContain('### 네트워크 · 콘솔 — 모바일\n- 실패한 네트워크 요청 없음\n- 콘솔: [error] menu is undefined');
  });

  it('같은 곳에서 깨졌으면 한 번만 싣는다', () => {
    const 글 = 이슈본문(재료({ 화면: { 깨짐: ['desktop', 'mobile'], 통과: [] } }));
    expect(글).toContain('### 재현 단계\n');
    expect(글).not.toContain('### 재현 단계 —');
    expect(글).not.toContain('### 실제 —');
  });

  it('두 화면 단계가 길면 두 화면 다 뒤에서부터 덜어 상한 안에 든다', () => {
    const steps = Array.from({ length: 300 }, (_, i) => ({ title: `${String(i)}번째 단계 ${'가'.repeat(30)}`, status: 'PASS' as const }));
    const 글 = 이슈본문(재료({ steps, 화면: { 깨짐: ['desktop', 'mobile'], 통과: [] }, 둘째: { ...모바일재료, steps } }));
    expect(Buffer.byteLength(글, 'utf8')).toBeLessThanOrEqual(본문상한);
    expect(글.match(/이하 \d+단계는 Test Commander 실행 결과에서/g)).toHaveLength(2);
    expect(글).toContain('### 실제 — 모바일');
  });

  it('실패한 단계와 확인 문장이 같으면 실제 값이 달라도 같은 곳에서 깨진 것이다', () => {
    const 첫 = 재료();
    expect(같은곳에서깨짐(첫, { ...첫, 확인: { ...첫.확인!, actual: '375px' }, 네트워크: [] })).toBe(true);
    expect(같은곳에서깨짐(첫, { ...첫, 확인: { ...첫.확인!, statement: '다른 확인' } })).toBe(false);
    expect(같은곳에서깨짐(첫, 모바일재료)).toBe(false);
  });

  it('또 실패 댓글도 깨진 화면을 적는다', () => {
    expect(또실패댓글(재료({ 화면: { 깨짐: ['mobile'], 통과: ['desktop'] } }), 813).split('\n')[0]).toBe(
      'Test Commander 실행 #813 에서 또 실패했습니다 — 대상 서버 qa · 빌드 a1b2c3d-202610311530 · 화면 모바일만(PC 는 Pass)',
    );
  });
});

describe('이슈 본문 — 앱 · 게임 항목', () => {
  it('폰 로그가 있으면 네트워크 · 콘솔 절 대신 「폰 로그(logcat)」 절에 오류 줄과 못 실은 수를 싣는다', () => {
    const 글 = 이슈본문(재료({ 네트워크: null, 콘솔: null, 폰로그: { 줄: ['11-04 E DemoApp: 주문 저장 실패'], 더: 3 } }));
    expect(글).toContain('### 디바이스 로그(logcat)\n```\n11-04 E DemoApp: 주문 저장 실패\n```');
    expect(글).toContain('나머지 오류 줄 3개는 Test Commander 실행 결과의 logcat 에서 보세요');
    expect(글).not.toContain('네트워크 · 콘솔');
  });

  it('줄은 500자에서 자르고 줄 안의 ``` 는 바꿔 코드 블록이 안 닫히게 한다', () => {
    const 글 = 이슈본문(재료({ 폰로그: { 줄: ['E App: 본문 ```json {}```', `E App: ${'y'.repeat(600)}`], 더: 0 } }));
    expect(글).toContain("E App: 본문 '''json {}'''");
    expect(글).toContain(`E App: ${'y'.repeat(493)}…\n\`\`\``);
  });

  it('오류 줄이 없으면 「앱 오류 줄 없음」, 받아 둔 logcat 이 없으면 없다고 적는다', () => {
    expect(이슈본문(재료({ 폰로그: { 줄: [], 더: 0 } }))).toContain('### 디바이스 로그(logcat)\n- 앱 오류 줄 없음');
    expect(이슈본문(재료({ 폰로그: '없음' }))).toContain('### 디바이스 로그(logcat)\n이 항목은 받아 둔 디바이스 로그가 없습니다');
  });
});

describe('이슈 본문 — 윈도우 PC 게임 항목', () => {
  const 파일 = [
    '# 게임 오류 13개',
    '# 케이스 도중 게임이 다시 켜졌습니다',
    '\n#1 2026-12-07T01:00:00Z Warning: 텍스처 늦음\n  at Loader ()',
    ...Array.from({ length: 12 }, (_, i) => `\n#${String(i + 2)} 2026-12-07T01:00:0${String(i % 10)}Z ${i % 2 === 0 ? 'Exception' : 'Error'}: 오류 ${String(i + 2)}\n  at Cat.Move () [0x0001]`),
    '',
  ].join('\n');

  it('game-errors.txt 에서 Exception · Error 의 첫 줄만 앞에서부터 10줄 싣고 나머지 수를 센다', () => {
    const 줄 = 게임오류줄(파일);
    expect(줄.줄).toHaveLength(폰로그상한);
    expect(줄.줄[0]).toBe('#2 2026-12-07T01:00:00Z Exception: 오류 2');
    expect(줄.줄[1]).toBe('#3 2026-12-07T01:00:01Z Error: 오류 3');
    expect(줄.줄.some((l) => l.includes('Warning') || l.includes('at Cat.Move'))).toBe(false);
    expect(줄.더).toBe(2);
    expect(게임오류줄('# 게임 Exception 0개 — 통과 항목이라 Exception 만 남겼습니다\n')).toEqual({ 줄: [], 더: 0 });
    expect(게임오류줄('#3  Error: 시각 없는 옛 SDK\n').줄).toEqual(['#3  Error: 시각 없는 옛 SDK']);
  });

  it('네트워크 · 콘솔 절 대신 「게임 오류 로그」 절이 나가고 프로시저 실행 단위면 머리에 실행 단위 전체라고 적는다', () => {
    const 글 = 이슈본문(재료({ 네트워크: null, 콘솔: null, 게임로그: { ...게임오류줄(파일), 단위전체: false } }));
    expect(글).toContain('### 게임 오류 로그(game-errors.txt)\n```\n#2 2026-12-07T01:00:00Z Exception: 오류 2');
    expect(글).toContain('나머지 오류 줄 2개는 Test Commander 실행 결과의 게임 로그에서 보세요');
    expect(글).not.toContain('네트워크 · 콘솔');
    expect(이슈본문(재료({ 게임로그: { 줄: ['#2 x Exception: y'], 더: 0, 단위전체: true } }))).toContain('### 게임 오류 로그(game-errors.txt · 실행 단위 전체 오류)');
    expect(이슈본문(재료({ 게임로그: '못읽음' }))).toContain('### 게임 오류 로그(game-errors.txt)\n이 항목의 게임 오류 기록을 읽지 못했습니다');
  });
});

it('제목은 [애플리케이션] 케이스 이름이고 BTS 상한을 넘지 않는다', () => {
  expect(이슈제목(재료())).toBe('[데모마켓 웹] 비밀번호 10자 미만 오류');
  expect(이슈제목(재료({ tcName: '긴'.repeat(400) })).length).toBe(제목상한);
});

it('또 실패 댓글은 실행 번호 · 실패 원인 · 고리를 단다', () => {
  expect(또실패댓글(재료(), 813)).toBe(
    'Test Commander 실행 #813 에서 또 실패했습니다 — 대상 서버 qa · 빌드 a1b2c3d-202610311530\n실패 원인: 기대 결과와 다릅니다\n꼬리표: 결함 가능성 높음\nhttps://qahub.example.com/runs/812',
  );
});

it('환경 문제로 닫힌 이슈에 이어 적는 댓글은 첫 줄 아래에 신규 이슈를 만들지 않은 이유를 적는다', () => {
  expect(또실패댓글(재료(), 813, true).split('\n').slice(0, 3)).toEqual([
    'Test Commander 실행 #813 에서 또 실패했습니다 — 대상 서버 qa · 빌드 a1b2c3d-202610311530',
    '환경 문제로 닫힌 이슈라 신규 이슈를 만들지 않고 이 이슈에 이어 적었습니다',
    '실패 원인: 기대 결과와 다릅니다',
  ]);
});
