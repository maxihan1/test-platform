// 빠른 검사 명령 검사 — 케이스 문장 읽기 · 케이스와 요구 목록 맞춰 보기 · 비밀번호 자리 (작성 §3.6 「빠른 검사 명령」)
import { execFileSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { 기준글묶기 } from './authoring-base-list.js';
import { 기준글이름 } from './authoring-base-text.js';
import { type 케이스문장, 끝코드, 맞춰보기, 묶은확인들, 실행, 원장줄나누기, 케이스문장읽기 } from './authoring-check.js';
import { 문장그대로, 참거짓문구들 } from './authoring-check-match.js';
import { 관리준비빈writes, 쓰는도우미들 } from './authoring-check-plan-admin.js';
import { 비밀자리들 } from './authoring-secret-spots.js';

// 마지막 모드는 타입 검사 · 형식 검사를 자식 프로세스로 돌린다 — 여기서는 곧바로 성공하는 가짜로 바꾼다. 원장 대조만 정해 둔 출력과 코드를 낸다
const 원장가짜 = vi.hoisted(() => ({ 글: '', 코드: 0 }));
vi.mock('node:child_process', async (원본) => ({
  ...(await 원본<typeof import('node:child_process')>()),
  spawn: (_명령: string, 인자: string[]) => {
    const 자식 = Object.assign(new EventEmitter(), { stdout: new EventEmitter(), stderr: new EventEmitter() });
    const 원장 = 인자.includes('check:ledger');
    setTimeout(() => {
      if (원장 && 원장가짜.글 !== '') 자식.stdout.emit('data', Buffer.from(원장가짜.글));
      자식.emit('close', 원장 ? 원장가짜.코드 : 0, null);
    }, 0);
    return 자식;
  },
}));

const 케이스글 = `import { defineCase, test, verify } from '@platform/kit';
export const spec = defineCase({
  tcId: 'MKT-FN-105',
  name: '비밀번호 4회 오입력 시 안내 문구가 노출된다',
  platforms: ['desktop'],
  precondition: ['신규 가입 회원 보유', '로그인 화면'],
  params: null,
  expected: null,
});
test(spec, async ({ page }) => {
  await test.step('신규 회원 생성', async () => {});
  await test.step('비밀번호 4회 오입력', async () => {
    await verify('안내 문구가 노출된다', await page.title(), 'x');
  });
  await test.step(\`템플릿 \${1} 제목\`, async () => {});
});
`;

describe('문장그대로 — 문장을 안 건드린 케이스', () => {
  it('기준 글과 name · 전제 · 절차 · 판정이 같은 tcId 만 돌려준다 — 기준에 없는 신규 케이스는 빠진다', () => {
    const 옛글 = 케이스글;
    const 지금 = [케이스문장읽기(케이스글), 케이스문장읽기(케이스글.replace('안내 문구가 노출된다', '안내 팝업이 노출된다')), 케이스문장읽기(케이스글.replace("'MKT-FN-105'", "'MKT-FN-106'"))].filter((c) => c !== null);
    expect([...문장그대로(지금.slice(0, 1), new Map([['a.spec.ts', 옛글]]))]).toEqual(['MKT-FN-105']);
    expect([...문장그대로(지금.slice(1), new Map([['a.spec.ts', 옛글]]))]).toEqual([]);
  });
});

describe('케이스문장읽기', () => {
  it('defineCase 의 tcId · name · precondition 과 test.step 제목 · verify 첫 인자를 읽는다 — 글자가 아닌 제목은 빠진다', () => {
    expect(케이스문장읽기(케이스글)).toEqual({
      tcId: 'MKT-FN-105',
      name: '비밀번호 4회 오입력 시 안내 문구가 노출된다',
      전제: ['신규 가입 회원 보유', '로그인 화면'],
      절차: ['신규 회원 생성', '비밀번호 4회 오입력'],
      판정: ['안내 문구가 노출된다'],
      묶은판정: [],
      참거짓문구: [],
      모양: [],
    });
  });

  it('따옴표로 적은 문구의 노출을 참/거짓으로 비교한 verify 를 참거짓문구에 넣는다. 글자 비교 · 없음 확인 · 확인 결과를 잇는 verify · 따옴표 없는 문장은 아니다', () => {
    const 글 = 케이스글.replace(
      "await verify('안내 문구가 노출된다', await page.title(), 'x');",
      [
        `await verify('"페이지를 찾을 수 없습니다" 문구가 노출된다', await 화면.안내.isVisible(), true);`,
        `await verify('[홈] 화면에 "환영합니다" 가 표시된다', await 보이나(driver, 주소), true);`,
        `await verify('"저장됨" 문구가 노출된다', await 화면.안내글(), '저장됨');`,
        `await verify('"오류" 문구가 노출되지 않는다', await 화면.오류.isVisible(), false);`,
        `await verify('"페이지를 찾을 수 없습니다" 문구와 [홈으로] 버튼이 노출된다', 안내 && 홈으로, true);`,
        `await verify('토스트가 노출된다', 떴다, true);`,
        `await verify('"알림 끄기" 스위치가 켜진다', await 스위치.isChecked(), true);`,
      ].join('\n'),
    );
    expect(케이스문장읽기(글)?.참거짓문구).toEqual(['"페이지를 찾을 수 없습니다" 문구가 노출된다', '[홈] 화면에 "환영합니다" 가 표시된다']);
  });

  it('실제 값을 배열 · 객체로 묶거나 묶은 배열을 every 로 줄인 verify 를 묶은판정에 넣는다 — 화면에서 읽은 목록 하나는 아니다', () => {
    const 글 = 케이스글.replace(
      "await verify('안내 문구가 노출된다', await page.title(), 'x');",
      [
        "await verify('배열', [await a(), b], [true, true]);",
        "await verify('객체', { 상태: 1, 본문: 2 }, { 상태: 1, 본문: 2 });",
        "await verify('every', ([a, b]).every(Boolean), true);",
        "await verify('목록 하나', await page.locator('li').allInnerTexts(), ['가', '나']);",
        "await verify('조건 하나', 글들.every((g) => g.ok), true);",
        "await verify('둘 중 하나', [200, 201].includes(res.status()), true);",
        "await verify('칸 하나', { 상태: res.status() }, { 상태: 200 });",
        "await verify('목록 복사', [...목록], ['가']);",
        "await verify('Promise.all', (await Promise.all([a(), b()])).every(Boolean), true);",
        "await verify('as const', [a, b] as const, [true, true]);",
      ].join('\n'),
    );
    expect(케이스문장읽기(글)?.묶은판정).toEqual(['배열', '객체', 'every', 'Promise.all', 'as const']);
  });

  it('held 가 글자면 같이 읽는다 — 남은 보류 경고의 재료', () => {
    const 글 = 케이스글.replace("tcId: 'MKT-FN-105',", "tcId: 'MKT-FN-105',\n  held: '보류 — 검증 실패: 안내 문구가 노출된다',");
    expect(케이스문장읽기(글)?.held).toBe('보류 — 검증 실패: 안내 문구가 노출된다');
    expect(케이스문장읽기(케이스글)?.held).toBeUndefined();
  });

  it('defineCase 가 없으면 null', () => {
    expect(케이스문장읽기('export const 화면 = 1;')).toBeNull();
  });
});

const 머리 = '## 요구사항\n\n| 요구 | 축 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |\n|---|---|---|---|---|---|---|---|\n';
const 줄 = (n: number, 전제: string, 조작: string, 결과: string, tcId: string) => `| ${n} | 정상 | ${전제} | ${조작} | ${결과} | R-${n} | ${tcId} | 2026-10-19 |\n`;
const 케이스 = (덧: Partial<케이스문장> & { tcId: string }): 케이스문장 => ({ name: null, 전제: [], 절차: [], 판정: [], 묶은판정: [], 참거짓문구: [], 모양: [], ...덧 });

describe('묶은확인들 — 확인 하나에 값 하나', () => {
  it('묶은 verify 를 tcId 와 문장으로 짚고, 볼 tcId 를 주면 그것만 본다', () => {
    const 들 = [케이스({ tcId: 'A-FN-001', 묶은판정: ['둘을 본다'] }), 케이스({ tcId: 'A-FN-002', 묶은판정: ['셋을 본다'] })];
    expect(묶은확인들(들)).toEqual(['A-FN-001 「둘을 본다」 — 값을 배열 · 객체로 묶어 비교한다. 값마다 verify 를 따로 쓴다', 'A-FN-002 「셋을 본다」 — 값을 배열 · 객체로 묶어 비교한다. 값마다 verify 를 따로 쓴다']);
    expect(묶은확인들(들, new Set(['A-FN-002']))).toHaveLength(1);
  });
});

describe('참거짓문구들 — 문구 확인은 글자 비교', () => {
  it('참/거짓으로 비교한 문구 확인을 tcId 와 문장으로 짚는다', () => {
    expect(참거짓문구들([케이스({ tcId: 'A-FN-001', 참거짓문구: ['"저장됨" 문구가 노출된다'] }), 케이스({ tcId: 'A-FN-002' })])).toEqual([
      `A-FN-001 ""저장됨" 문구가 노출된다" — 문구 노출을 참/거짓으로 비교한다. 화면에서 읽은 글을 verify(문장, 읽은 글, '기대 문구') 로 비교한다. Fail 줄에 화면 글이 남아 기획서와 다름을 바로 가른다`,
    ]);
  });
});

describe('맞춰보기 — 관문 2 (6-gates.md 「관문 2」)', () => {
  it('전제 · 조작 · 결과가 다 있고 혼자 쓰는 tcId 의 name 이 결과와 같으면 어긋남 없음', () => {
    const 표 = 머리 + 줄(1, '회원이다', '연다', 'A 가 보인다', 'T-1');
    expect(맞춰보기(표, [케이스({ tcId: 'T-1', name: 'A 가 보인다', 전제: ['회원이다'], 절차: ['준비', '연다'], 판정: ['준비됐다', 'A 가 보인다'] })])).toEqual([]);
  });

  it('칸마다 없는 문장을 짚는다 · 혼자 쓰는 tcId 는 name 도 본다', () => {
    const 표 = 머리 + 줄(7, '회원이다', '연다', 'A 가 보인다', 'T-1');
    expect(맞춰보기(표, [케이스({ tcId: 'T-1', name: '다른 이름', 전제: ['비회원이다'], 절차: ['열기'], 판정: ['A 가 보임'] })])).toEqual([
      'T-1 (목록 7번째 줄) 전제 「회원이다」 — precondition 에 없다',
      'T-1 (목록 7번째 줄) 조작 「연다」 — test.step 제목에 없다',
      'T-1 (목록 7번째 줄) 결과 「A 가 보인다」 — verify 문장에 없다',
      'T-1 (목록 7번째 줄) name 「다른 이름」 — 결과와 다르다',
    ]);
  });

  it('합친 케이스(R15)의 name 은 결과와 비교하지 않고, 결과 칸은 둘 다 verify 에 있어야 한다', () => {
    const 표 = 머리 + 줄(1, '회원이다', '연다', 'A 가 보인다', 'T-1') + 줄(2, '회원이다', '닫는다', 'B 가 사라진다', 'T-1');
    const c = 케이스({ tcId: 'T-1', name: '열고 닫으면 A 가 보이고 B 가 사라진다', 전제: ['회원이다'], 절차: ['연다', '닫는다'], 판정: ['A 가 보인다'] });
    expect(맞춰보기(표, [c])).toEqual(['T-1 (목록 2번째 줄) 결과 「B 가 사라진다」 — verify 문장에 없다']);
  });

  it('혼자 쓰는 tcId 의 name 이 「<어디> <조작> 시 <결과>」로 결과에서 끝나면 어긋남 없음', () => {
    const 표 = 머리 + 줄(1, '회원이다', '「열기」를 누른다', '창이 뜬다', 'T-FN-001');
    expect(맞춰보기(표, [케이스({ tcId: 'T-FN-001', name: '「열기」를 누르면 창이 뜬다', 전제: ['회원이다'], 절차: ['「열기」를 누른다'], 판정: ['창이 뜬다'] })])).toEqual([]);
  });

  it('전제 · 조작 · 결과가 모두 같은 줄과 같은 케이스 이름이 다른 케이스와 겹치면 짚는다 — 결과만 같으면 넘긴다', () => {
    const 표 = 머리 + 줄(1, '', '연다', 'A 가 보인다', 'T-FN-001') + 줄(2, '', '연다', 'A 가 보인다', 'T-FN-002') + 줄(3, '', '닫는다', 'C', 'T-FN-003') + 줄(4, '', '연다', 'D', 'T-FN-003') + 줄(5, '', '누른다', 'A 가 보인다', 'T-FN-004');
    const 틀림 = 맞춰보기(표, [
      케이스({ tcId: 'T-FN-001', name: '열면 A 가 보인다', 절차: ['연다'], 판정: ['A 가 보인다'] }),
      케이스({ tcId: 'T-FN-002', name: '열면 A 가 보인다', 절차: ['연다'], 판정: ['A 가 보인다'] }),
      케이스({ tcId: 'T-FN-003', name: '닫고 열면 C · D', 절차: ['닫는다', '연다'], 판정: ['C', 'D'] }),
      케이스({ tcId: 'T-FN-004', name: '누르면 A 가 보인다', 절차: ['누른다'], 판정: ['A 가 보인다'] }),
    ]);
    expect(틀림).toEqual(['전제 · 조작 · 결과가 모두 같은 줄이 겹친다 「A 가 보인다」 — T-FN-001 · T-FN-002', '케이스 이름이 겹친다 「열면 A 가 보인다」 — T-FN-001 · T-FN-002']);
  });

  it('한 케이스의 결과 문장이 다른 케이스에서 준비 판정이면 짚는다 — 그 케이스의 결과이기도 하면 아니다 (6-gates.md 「전제 판정 문장의 중복」)', () => {
    const 표 = 머리 + 줄(1, '', '연다', '종 아이콘이 보인다', 'T-1') + 줄(2, '', '누른다', '목록이 펼쳐진다', 'T-2') + 줄(3, '', '본다', '종 아이콘이 보인다', 'T-3');
    const 틀림 = 맞춰보기(표, [
      케이스({ tcId: 'T-1', name: '종 아이콘이 보인다', 절차: ['연다'], 판정: ['종 아이콘이 보인다'] }),
      케이스({ tcId: 'T-2', name: '목록이 펼쳐진다', 절차: ['누른다'], 판정: ['종 아이콘이 보인다', '목록이 펼쳐진다'] }),
      케이스({ tcId: 'T-3', name: '종 아이콘이 보인다', 절차: ['본다'], 판정: ['종 아이콘이 보인다'] }),
    ]);
    expect(틀림).toContain('결과 문장이 다른 케이스의 준비 판정이다 「종 아이콘이 보인다」 — 결과 T-1 · T-3 · 준비 T-2 — 결과 쪽을 고친다');
    expect(맞춰보기(표, [케이스({ tcId: 'T-2', name: '목록이 펼쳐진다', 절차: ['누른다'], 판정: ['종 아이콘이 보인다', '목록이 펼쳐진다'] })])).toEqual([]);
  });

  it('합친 케이스 안의 두 줄이 같은 결과 문장이면 조작이 달라도 짚는다 — 증적에 같은 확인 줄이 둘 뜬다', () => {
    const 표 = 머리 + 줄(1, '', '연다', 'A', 'T-1') + 줄(2, '', '닫는다', 'A', 'T-1');
    expect(맞춰보기(표, [케이스({ tcId: 'T-1', name: '열고 닫는다', 절차: ['연다', '닫는다'], 판정: ['A'] })])).toEqual(['같은 케이스 안에서 결과 문장이 겹친다 「A」 — T-1 2줄 — 무엇의 결과인지 주어를 적는다']);
  });

  it('UI · 옛 번호 케이스의 name 은 결과 그대로여야 한다 — 기능 케이스만 결과로 끝나면 된다', () => {
    const 표 = 머리 + 줄(1, '', '연다', '창이 뜬다', 'A-UI-001') + 줄(2, '', '연다', '창이 뜬다', 'A-FN-001');
    expect(맞춰보기(표, [케이스({ tcId: 'A-UI-001', name: '엉뚱한 화면을 열면 창이 뜬다', 절차: ['연다'], 판정: ['창이 뜬다'] }), 케이스({ tcId: 'A-FN-001', name: '열면 창이 뜬다', 절차: ['연다'], 판정: ['창이 뜬다'] })])).toEqual([
      'A-UI-001 (목록 1번째 줄) name 「엉뚱한 화면을 열면 창이 뜬다」 — 결과와 다르다',
      '전제 · 조작 · 결과가 모두 같은 줄이 겹친다 「창이 뜬다」 — A-FN-001 · A-UI-001',
    ]);
  });

  it('케이스 파일이 없는 tcId(제외 · 제거함)는 건너뛰고, 볼 tcId 를 주면 그것만 본다 · 칸 안의 \\| 는 | 로 읽는다', () => {
    const 표 = 머리 + 줄(1, '', '연다', 'A \\| B', 'T-1') + 줄(2, '', '연다', 'X', 'T-2') + 줄(3, '', '연다', 'Y', '제거함(T-9)');
    const 케이스들 = [케이스({ tcId: 'T-1', name: 'A | B', 절차: ['연다'], 판정: ['A | B'] }), 케이스({ tcId: 'T-2', name: '틀림', 절차: ['연다'], 판정: ['X'] })];
    expect(맞춰보기(표, 케이스들, new Set(['T-1']))).toEqual([]);
    expect(맞춰보기(표, 케이스들)).toEqual(['T-2 (목록 2번째 줄) name 「틀림」 — 결과와 다르다']);
  });
});

describe('비밀자리들 — 값은 안 돌려주고 파일:줄만', () => {
  it('원문 · JSON 이스케이프 형태를 줄마다, .json 은 푼 값에서도 찾는다 · 빈 비밀번호는 안 본다', () => {
    const 파일들 = [
      { 경로: 'tests/a.spec.ts', 글: "한 줄\nfill('pa\"ss')\n셋째" },
      { 경로: 'out/diffs.json', 글: '{"글":"pa\\"ss"}' },
      { 경로: 'docs/b.md', 글: '역할 비밀번호 role-pw 가 있다' },
      { 경로: 'docs/c.md', 글: '깨끗' },
    ];
    expect(비밀자리들(파일들, ['pa"ss', 'role-pw', ''])).toEqual(['tests/a.spec.ts:2', 'out/diffs.json:1', 'out/diffs.json (푼 값)', 'docs/b.md:1']);
    expect(비밀자리들(파일들, [''])).toEqual([]);
  });
});

describe('실행 — 잘못 부르면 2', () => {
  it('모드가 틀리거나 인자가 모자라면 아무것도 안 돌린다', async () => {
    expect(await 실행(['다시'], '/없는곳', {})).toBe(2);
    expect(await 실행(['마지막', 'ledger.json', 'MKT'], '/없는곳', {})).toBe(2);
    expect(await 실행(['보조'], '/없는곳', {})).toBe(2);
  });
});

describe('실행 마지막 — 업로드를 막는 원장 줄', () => {
  const 원장글 = [
    '원장: 요구 764 → 케이스 687 · 빠짐 26',
    ...Array.from({ length: 24 }, (_, i) => `형식 오류: 요구 줄의 tcId BRMO-FN-X-${i} 케이스 파일이 없다`),
    '빠짐: BRMO-REQ-052 · BRMO-REQ-089',
    '설계: 요구 764 중 항목 698',
    '설계 거절: BRMO-REQ-018 예외',
    '기법 어긋남: BRMO-FN-SAVE-005 — 「동등 분할」이어야 한다(지금 「동등 분할 · 상태 전이」)', // words-ok 원장 대조가 찍는 원문
    '커버리지: BRMO-REQ-1 경계 항목이 케이스에 없다',
  ];

  it('설계 칸 빠짐 · 설계 형식 오류 · 커버리지 · 기법 어긋남만 막는 줄로 떼고 원장의 형식 오류 · 빠짐 · 설계 거절은 남긴다', () => {
    const { 막는, 나머지 } = 원장줄나누기([...원장글, '설계 칸 빠짐: BRMO-REQ-9 경계', '설계 형식 오류: 기준 설계 항목 없음']);
    expect(막는).toEqual([원장글[28], 원장글[29], '설계 칸 빠짐: BRMO-REQ-9 경계', '설계 형식 오류: 기준 설계 항목 없음']);
    expect(나머지).toEqual(원장글.slice(0, 28));
  });

  it('막는 줄이 남으면 알려진 누락이 있어도 3 이고, 그 줄은 20줄 자르기와 상관없이 맨 앞 항목으로 찍힌다(#16830)', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'authoring-check-block-'));
    Object.assign(원장가짜, { 글: 원장글.join('\n'), 코드: 1 });
    const 찍은: string[] = [];
    const 원래 = console.log;
    console.log = (...a: unknown[]) => void 찍은.push(a.join(' '));
    try {
      mkdirSync(join(트리, 'tests', 'x'), { recursive: true });
      expect(await 실행(['마지막', 'ledger.json', 'X', 'x'], 트리, { AUTHORING_GATE3_DIR: 트리 })).toBe(3);
      Object.assign(원장가짜, { 글: 원장글.slice(0, 28).join('\n'), 코드: 1 });
      expect(await 실행(['마지막', 'ledger.json', 'X', 'x'], 트리, { AUTHORING_GATE3_DIR: 트리 })).toBe(1);
    } finally {
      console.log = 원래;
      Object.assign(원장가짜, { 글: '', 코드: 0 });
      rmSync(트리, { recursive: true, force: true });
    }
    const 첫출력 = 찍은.slice(0, 찍은.findIndex((l) => l.startsWith('긴 로그는')) + 1).join('\n');
    expect(첫출력).toMatch(/^\[업로드 막힘\] 2줄/);
    expect(첫출력).toMatch(/\[빠른 검사\] 업로드 막힘 어긋남 2줄 · 빠진 요구 검사 어긋남/);
    expect(첫출력).toContain('기법 어긋남: BRMO-FN-SAVE-005');
  });

  it('원장이 깨끗해도 돌려 보기 기록이 받아들임 기준을 넘으면 3 이다(BRMO #16840)', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'authoring-check-accept-'));
    const 결과폴더 = join(트리, 'tmp');
    const 찍은: string[] = [];
    const 원래 = console.log;
    console.log = (...a: unknown[]) => void 찍은.push(a.join(' '));
    try {
      mkdirSync(join(트리, 'tests', 'x'), { recursive: true });
      mkdirSync(결과폴더);
      const 번호들 = Array.from({ length: 12 }, (_, i) => `X-FN-${String(i + 1).padStart(3, '0')}`);
      for (const t of 번호들) writeFileSync(join(트리, 'tests', 'x', `${t}.spec.ts`), 케이스글.replace("'MKT-FN-105'", `'${t}'`));
      const suites = 번호들.map((t) => ({ file: `x/${t}.spec.ts`, specs: [{ tests: [{ projectName: 'desktop', status: 'unexpected', results: [{ duration: 5, error: { message: 'TimeoutError: 30000ms' } }] }] }] }));
      writeFileSync(join(결과폴더, 'gate3-final-1.json'), JSON.stringify({ config: { workers: 1 }, stats: { startTime: '2026-12-14T09:00:00.000Z' }, suites }));
      expect(await 실행(['마지막', '없음', 'X', 'x'], 트리, { AUTHORING_GATE3_DIR: 결과폴더 })).toBe(3);
    } finally {
      console.log = 원래;
      rmSync(트리, { recursive: true, force: true });
    }
    expect(찍은[0]).toMatch(/^\[업로드 막힘\] 1줄/);
    expect(찍은.join('\n')).toContain('돌려 보기에서 깨지거나 막힌 케이스가 많다 — 돈 케이스 12건 가운데 깨짐 12건');
  });

  it('비밀번호는 업로드가 보내는 파일(목록)에서 찾을 때만 3 이고, 업로드가 안 보내는 산출물에서 찾으면 1 이다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'authoring-check-secret-'));
    const env = { AUTHORING_GATE3_DIR: 트리, PLATFORM_ACCOUNTS: JSON.stringify([{ loginPassword: 'pw-secret-77' }]) };
    const 원래 = console.log;
    console.log = () => undefined;
    try {
      mkdirSync(join(트리, 'tests', 'x'), { recursive: true });
      mkdirSync(join(트리, 'out'));
      mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
      writeFileSync(join(트리, 'out', 'prd.json'), '{"memo":"pw-secret-77"}\n');
      writeFileSync(join(트리, 'docs', 'cases', 'X.md'), '## 요구사항\n');
      expect(await 실행(['마지막', '없음', 'X', 'x', 'out'], 트리, env)).toBe(1);
      writeFileSync(join(트리, 'docs', 'cases', 'X.md'), '## 요구사항\n비밀번호 pw-secret-77\n');
      expect(await 실행(['마지막', '없음', 'X', 'x', 'out'], 트리, env)).toBe(3);
    } finally {
      console.log = 원래;
      rmSync(트리, { recursive: true, force: true });
    }
  });

  it('끝 코드 — 막는 항목이 어긋나면 다른 어긋남보다 앞서 3', () => {
    expect(끝코드([{ 이름: 'a', ok: true, 줄들: [] }])).toBe(0);
    expect(끝코드([{ 이름: 'a', ok: false, 줄들: ['x'] }])).toBe(1);
    expect(끝코드([{ 이름: 'a', ok: false, 줄들: ['x'] }, { 이름: '업로드 막힘', ok: false, 막힘: true, 줄들: ['y'] }])).toBe(3);
  });
});

describe('실행 마지막 — 케이스 코드 품질 결과', () => {
  it('정리 구간이 없는 프로시저 파일이 있으면 「정리 없는 프로시저」 결과를 어긋남으로 찍고 1 을 돌려준다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'authoring-check-last-'));
    try {
      mkdirSync(join(트리, 'tests', 'x'), { recursive: true });
      writeFileSync(
        join(트리, 'tests', 'x', 'X-TP-001.spec.ts'),
        `import { defineCase, defineProcedure, test, verify } from '@platform/kit';
const 가 = defineCase({ tcId: 'X-FN-001', name: '가', platforms: ['android'], precondition: [], params: null, expected: null });
export const procedure = defineProcedure({ procId: 'X-TP-001', name: '흐름', platforms: ['android'], precondition: [], cases: [가] });
test(procedure, async ({ game }) => {
  await test.case(가, async () => {
    await test.step('연다', async () => {
      await verify('열려 있다', await game.열렸나(), true, { blocker: true });
    });
  });
});
`,
      );
      const 찍은: string[] = [];
      const 원래 = console.log;
      console.log = (...a: unknown[]) => void 찍은.push(a.join(' '));
      try {
        // 바뀐 파일 목록이 없어(AUTHORING_BASE_LIST 없음) 폴더 전체를 경고로 본다 — 어긋남 줄은 못 좁힘 머리와 함께 경고다
        expect(await 실행(['마지막', '없음', 'X', 'x'], 트리, { AUTHORING_GATE3_DIR: 트리 })).toBe(1);
      } finally {
        console.log = 원래;
      }
      expect(찍은.join('\n')).toMatch(/정리 없는 프로시저 경고 1줄/);
    } finally {
      rmSync(트리, { recursive: true, force: true });
    }
  });
});

describe('실행 보조 — 케이스 모양은 이번에 문장을 바꾼 케이스만', () => {
  it('맡은 파일의 옛 케이스는 문장이 기준과 같으면 문구 형태를 안 보고, 문장을 바꾸면 본다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'authoring-check-assist-'));
    const 찍은: string[] = [];
    const 원래 = console.log;
    console.log = (...a: unknown[]) => void 찍은.push(a.join(' '));
    try {
      const 깃 = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: 트리, encoding: 'utf8' });
      mkdirSync(join(트리, 'tests', 'x'), { recursive: true });
      const 파일 = join('tests', 'x', 'a.spec.ts');
      const 옛글 = 케이스글.replace('오입력 시 안내 문구가', '오입력 시 「안내」 문구가');
      writeFileSync(join(트리, 파일), 옛글);
      깃('init', '-q');
      깃('add', '.');
      깃('commit', '-qm', '기준');
      const 목록글 = 깃('ls-tree', '-r', '-z', 'HEAD', '--', 'tests');
      writeFileSync(join(트리, 'base.z'), 목록글);
      writeFileSync(join(트리, 기준글이름), JSON.stringify(기준글묶기(목록글, 'x', (입력) => ({ ok: true, 낸것: execFileSync('git', ['cat-file', '--batch'], { cwd: 트리, input: 입력, encoding: 'utf8' }), 이유: '' }))));
      rmSync(join(트리, '.git'), { recursive: true, force: true });
      const env = { AUTHORING_GATE3_DIR: 트리, AUTHORING_BASE_LIST: join(트리, 'base.z') };
      await 실행(['보조', 파일], 트리, env);
      expect(찍은[0]).toMatch(/케이스 모양 통과/);
      // 전제 칸의 짝 확인이 없는 옛 케이스는 경고만, 문장을 바꾼 케이스는 막는다
      expect(찍은[0]).toMatch(/전제 확인 짝 통과 · 전제 확인 짝\(앞 작성 케이스\) 경고 2줄/);
      찍은.length = 0;
      writeFileSync(join(트리, 파일), 옛글.replace("'로그인 화면'", "'로그인 화면 진입'"));
      await 실행(['보조', 파일], 트리, env);
      expect(찍은[0]).toMatch(/케이스 모양 어긋남/);
      expect(찍은[0]).toMatch(/전제 확인 짝 어긋남 2줄/);
    } finally {
      console.log = 원래;
      rmSync(트리, { recursive: true, force: true });
    }
  });

  it('문구 노출을 참/거짓으로 비교한 확인은 문장이 기준과 같으면 안 짚고, 이번에 쓴 문장이면 앱 · 게임 · 웹은 막고 API · 자료 폴더 없는 작성 · 테스트 수정 묶음은 경고한다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'authoring-check-text-'));
    const 찍은: string[] = [];
    const 원래 = console.log;
    console.log = (...a: unknown[]) => void 찍은.push(a.join(' '));
    try {
      const 깃 = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: 트리, encoding: 'utf8' });
      mkdirSync(join(트리, 'tests', 'x'), { recursive: true });
      const 파일 = join('tests', 'x', 'a.spec.ts');
      const 옛글 = 케이스글.replace("await verify('안내 문구가 노출된다', await page.title(), 'x');", `await verify('"잠김" 문구가 노출된다', await page.getByText('잠김').isVisible(), true);`);
      writeFileSync(join(트리, 파일), 옛글);
      깃('init', '-q');
      깃('add', '.');
      깃('commit', '-qm', '기준');
      const 목록글 = 깃('ls-tree', '-r', '-z', 'HEAD', '--', 'tests');
      writeFileSync(join(트리, 'base.z'), 목록글);
      writeFileSync(join(트리, 기준글이름), JSON.stringify(기준글묶기(목록글, 'x', (입력) => ({ ok: true, 낸것: execFileSync('git', ['cat-file', '--batch'], { cwd: 트리, input: 입력, encoding: 'utf8' }), 이유: '' }))));
      rmSync(join(트리, '.git'), { recursive: true, force: true });
      const env = { AUTHORING_GATE3_DIR: 트리, AUTHORING_BASE_LIST: join(트리, 'base.z') };
      await 실행(['보조', 파일], 트리, env);
      expect(찍은.join('\n')).not.toMatch(/문구 확인은 글자 비교/);
      찍은.length = 0;
      writeFileSync(join(트리, 파일), 옛글.replace('"잠김" 문구가', '"계정이 잠겼습니다" 문구가'));
      await 실행(['보조', 파일], 트리, env);
      expect(찍은.join('\n')).toMatch(/문구 확인은 글자 비교 경고 1줄[\s\S]*MKT-FN-105 ""계정이 잠겼습니다" 문구가 노출된다" — 문구 노출을 참\/거짓으로 비교한다/);
      찍은.length = 0;
      await 실행(['보조', 파일], 트리, { ...env, AUTHORING_APP_DIR: 트리 });
      expect(찍은.join('\n')).toMatch(/문구 확인은 글자 비교 어긋남 1줄/);
      찍은.length = 0;
      await 실행(['보조', 파일], 트리, { ...env, AUTHORING_WEB_DIR: 트리 });
      expect(찍은.join('\n')).toMatch(/문구 확인은 글자 비교 어긋남 1줄/);
      찍은.length = 0;
      await 실행(['보조', 파일], 트리, { ...env, AUTHORING_API_DIR: 트리 });
      expect(찍은.join('\n')).toMatch(/문구 확인은 글자 비교 경고 1줄/);
      찍은.length = 0;
      await 실행(['보조', 파일], 트리, { ...env, AUTHORING_GAME_DIR: 트리, AUTHORING_TEST_FIX: '1' });
      expect(찍은.join('\n')).toMatch(/문구 확인은 글자 비교 경고 1줄/);
      찍은.length = 0;
      // 확인 하나를 더한 옛 케이스는 원래 있던 문장을 경고로만 둔다
      writeFileSync(join(트리, 파일), 옛글.replace('true);', `true);\n  await verify('"다시 시도" 문구가 노출된다', await page.getByText('다시 시도').isVisible(), true);`));
      await 실행(['보조', 파일], 트리, { ...env, AUTHORING_GAME_DIR: 트리 });
      expect(찍은.join('\n')).toMatch(/문구 확인은 글자 비교 어긋남 1줄 · 문구 확인은 글자 비교 경고 1줄/);
    } finally {
      console.log = 원래;
      rmSync(트리, { recursive: true, force: true });
    }
  });
});

describe('실행 마지막 — 보류 등록 명령 (작성-케이스 "보류는 등록 명령 하나로 단다" 4)', () => {
  it('기준과 held 글이 같은 옛 보류는 막지 않고, 기준 글을 못 읽으면 앞 작성 보류와 못 가려 경고만 한다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'authoring-check-held-'));
    const 찍은: string[] = [];
    const 원래 = console.log;
    console.log = (...a: unknown[]) => void 찍은.push(a.join(' '));
    try {
      const 깃 = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: 트리, encoding: 'utf8' });
      mkdirSync(join(트리, 'tests', 'x'), { recursive: true });
      const 파일 = join('tests', 'x', 'a.spec.ts');
      const 옛글 = 케이스글.replace('  expected: null,\n', "  expected: null,\n  held: '보류 — 결제 대기 주문',\n");
      writeFileSync(join(트리, 파일), 옛글);
      깃('init', '-q');
      깃('add', '.');
      깃('commit', '-qm', '기준');
      const 목록글 = 깃('ls-tree', '-r', '-z', 'HEAD', '--', 'tests');
      writeFileSync(join(트리, 'base.z'), 목록글);
      const 기준글 = JSON.stringify(기준글묶기(목록글, 'x', (입력) => ({ ok: true, 낸것: execFileSync('git', ['cat-file', '--batch'], { cwd: 트리, input: 입력, encoding: 'utf8' }), 이유: '' })));
      rmSync(join(트리, '.git'), { recursive: true, force: true });
      writeFileSync(join(트리, 파일), 옛글.replace('신규 회원 생성', '신규 회원 가입'));
      const env = { AUTHORING_GATE3_DIR: 트리, AUTHORING_BASE_LIST: join(트리, 'base.z') };
      await 실행(['마지막', '없음', 'X', 'x'], 트리, env);
      expect(찍은.join('\n')).toMatch(/보류 등록 명령 경고 1줄/);
      찍은.length = 0;
      writeFileSync(join(트리, 기준글이름), 기준글);
      await 실행(['마지막', '없음', 'X', 'x'], 트리, env);
      expect(찍은.join('\n')).toMatch(/보류 등록 명령 통과/);
    } finally {
      console.log = 원래;
      rmSync(트리, { recursive: true, force: true });
    }
  });
});

describe('실행 계획 — 나누기 계획 검사 (작성 §3.6 "★ 멀티 디바이스" "검증" 1)', () => {
  it('이번에 쓴 프로시저 줄이 계획에 없으면 1, 적으면 0 을 돌려준다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'authoring-check-plan-'));
    const 찍은: string[] = [];
    const 원래 = console.log;
    console.log = (...a: unknown[]) => void 찍은.push(a.join(' '));
    try {
      mkdirSync(join(트리, 'tests', 'x'), { recursive: true });
      writeFileSync(join(트리, 'tests', 'x', 'X-TP-001.spec.ts'), "export const procedure = defineProcedure({ procId: 'X-TP-001', cases: [] });");
      // 기준 목록이 비어 있으니 폴더의 파일이 다 이번 작성이 쓴 것이다
      writeFileSync(join(트리, 'base.z'), '');
      const env = { AUTHORING_GATE3_DIR: 트리, AUTHORING_BASE_LIST: join(트리, 'base.z') };
      expect(await 실행(['계획', 'x'], 트리, env)).toBe(1);
      expect(찍은.join('\n')).toMatch(/device-plan\.json 이 없다. 이번에 쓰거나 수정한 X-TP-001 의 줄을 적는다/);
      writeFileSync(join(트리, 'tests', 'x', 'device-plan.json'), JSON.stringify({ data: [], units: [{ id: 'X-TP-001', reads: [], writes: [], seed: false }] }));
      expect(await 실행(['계획', 'x'], 트리, env)).toBe(0);
      // admin 으로 데이터를 변경하는 줄의 빈 writes 는 앱 작성(AUTHORING_APP_DIR)일 때만 막는다 (LEFT-F1-34)
      writeFileSync(join(트리, 'tests', 'x', 'X-TP-001.spec.ts'), "export const procedure = defineProcedure({ procId: 'X-TP-001', cases: [] });\nawait admin.post('/api/v1/admin/x');");
      expect(await 실행(['계획', 'x'], 트리, env)).toBe(0);
      expect(await 실행(['계획', 'x'], 트리, { ...env, AUTHORING_APP_DIR: 트리 })).toBe(1);
      expect(찍은.join('\n')).toMatch(/X-TP-001 는 관리 API\(admin\)로 데이터를 변경하는데 writes 가 비었다/);
    } finally {
      console.log = 원래;
      rmSync(트리, { recursive: true, force: true });
    }
  });

  it('가장 큰 묶음이 절반을 넘으면 막지 않고 묶음을 잇는 데이터를 경고로 찍는다 (AHI-F1-07)', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'authoring-check-plan-'));
    const 찍은: string[] = [];
    const 원래 = console.log;
    console.log = (...a: unknown[]) => void 찍은.push(a.join(' '));
    try {
      mkdirSync(join(트리, 'tests', 'x'), { recursive: true });
      for (const id of ['X-TP-001', 'X-TP-002']) writeFileSync(join(트리, 'tests', 'x', `${id}.spec.ts`), `export const procedure = defineProcedure({ procId: '${id}', cases: [] });`);
      writeFileSync(join(트리, 'base.z'), '');
      writeFileSync(join(트리, 'tests', 'x', 'device-plan.json'), JSON.stringify({ data: [{ name: '공지', note: '서버 공지' }], units: [
        { id: 'X-TP-001', reads: [], writes: ['공지'], seed: false },
        { id: 'X-TP-002', reads: ['공지'], writes: [], seed: false },
      ] }));
      expect(await 실행(['계획', 'x'], 트리, { AUTHORING_GATE3_DIR: 트리, AUTHORING_BASE_LIST: join(트리, 'base.z') })).toBe(0);
      const 글 = 찍은.join('\n');
      expect(글).toMatch(/나누기 계획 통과 · 나누기 묶음 경고 3줄/);
      expect(글).toMatch(/"공지" 다루는 줄 2 · 쓰는 줄 1 · 빼면 가장 큰 묶음 1줄 · 쓰는 줄이 모두 이번에 쓰거나 수정한 줄\(X-TP-001\)이다/);
    } finally {
      console.log = 원래;
      rmSync(트리, { recursive: true, force: true });
    }
  });
});

describe('관리준비빈writes — 관리 API 로 데이터를 변경하는 줄은 writes 가 있어야 한다 (LEFT-F1-34)', () => {
  const 계획 = { data: [{ name: '서버 공지', note: '공지' }], units: [
    { id: 'X-TP-001', reads: [], writes: [], seed: false },
    { id: 'X-TP-002', reads: [], writes: ['서버 공지'], seed: false },
    { id: 'X-TP-003', reads: [], writes: [], seed: false },
    { id: 'X-TP-004', reads: [], writes: [], seed: false },
  ] };
  const 프로시저 = (id: string, 몸: string) => `export const procedure = defineProcedure({ procId: '${id}', cases: [] });\n${몸}`;
  const 쓰는 = 쓰는도우미들([
    "async function 보내기(admin, 방법, 경로) { return admin.fetch(경로, { method: 방법 }); }\nexport const 공지걸기 = (admin, 글) => 보내기(admin, 'POST', '/test/notice');\nexport async function 접속자(admin) { return 보내기(admin, 'GET', '/test/state'); }",
  ]);

  it('쓰는 도우미에 admin 을 넘기거나 admin 쓰기 메서드를 부른 줄만 짚고, 읽기 · 테스트 이름 안 admin 은 안 짚는다', () => {
    expect([...쓰는]).toEqual(['공지걸기']);
    const 글들 = [
      프로시저('X-TP-001', "await 공지걸기(admin, '점검');"),
      프로시저('X-TP-002', "await admin.post('/api/v1/admin/announcements');"),
      프로시저('X-TP-003', "test.case('관리자(admin) 메뉴 보기', async ({ admin, driver }) => { await 접속자(admin); await admin.get('/test/state'); });"),
      프로시저('X-TP-004', "await admin.delete('/api/v1/admin/x');"),
    ];
    expect(관리준비빈writes(계획, 글들, 쓰는)).toEqual([
      'X-TP-001 는 관리 API(admin)로 데이터를 변경하는데 writes 가 비었다. 변경하는 데이터를 writes 에 적는다',
      expect.stringMatching(/^X-TP-004 /),
    ]);
    expect(관리준비빈writes(null, 글들, 쓰는)).toEqual([]);
  });
});
