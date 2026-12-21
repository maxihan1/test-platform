// 보류 등록 명령 검사 — 근거 판정 · 등록 기록과 빠른 검사의 미등록 보류 · 파일 시각 잇기 · 명령 한 번이 다섯 곳을 맞추는지
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { 구간, 절차, 프로시저글 } from '../apps/admin/src/catalog/procedure-fixture.js';
import { 내용기록, 내용때잇기 } from './authoring-file-times.js';
import { 보류글들 } from './authoring-held-apply.js';
import { 보류등록 } from './authoring-held-add.js';
import { type 판정재료, 근거거절, 등록적기, 미등록보류, 출처글, 표에쓰나, 할일거절, 할일붙인held } from './authoring-held-evidence.js';

const 재료 = (더: Partial<판정재료> = {}): 판정재료 => ({ 종류: '웹', 확인문장Fail: false, 다름표시: false, 이번기록: new Set(), 이어받은기록: new Set(), 키있음: false, ...더 });
const 기록 = '20261219000000000-웹로그인.json';

describe('근거거절 — 보류마다 받는 근거', () => {
  it('held 가 "보류 — " · "판정 불가 — " 로 시작하지 않거나 여러 줄이면 거절한다', () => {
    expect(근거거절('값이 없다', {}, 재료())).toHaveLength(1);
    expect(근거거절('보류 — 끊김\n둘째 줄', {}, 재료())).toHaveLength(1);
  });

  it('실행 명령이 정한 보류는 근거 없이 받는다', () => {
    for (const held of ['보류 — 실행 못 함(디바이스 없음)', '보류 — 서버 오류(5xx): GET /api', '보류 — 끊김: GET /api']) expect(근거거절(held, {}, 재료())).toEqual([]);
  });

  it('기획서와 다름으로 표시한 케이스는 거절한다', () => {
    expect(근거거절('보류 — 남은 Fail(Error: 검증 실패: 버튼)', { 찾아본: '기획서' }, 재료({ 다름표시: true })).join()).toContain('기획서와 다름');
  });

  it('결함으로 보이는 동작의 보류(판정 불가 — 버그로 보임)는 근거와 상관없이 거절하고 기획서와 다름 표시로 보낸다 (2026-12-20 사용자 · D8)', () => {
    const held = '판정 불가 — 버그로 보임: 다른 계정 Id 로 제출하면 그 계정 이메일이 변경된다';
    for (const 재 of [재료(), 재료({ 종류: '앱' }), 재료({ 확인문장Fail: true })]) {
      const 이유 = 근거거절(held, { 찾아본: '기획서 3.2', 확인: '맞음,아님,맞음,맞음' }, 재);
      expect(이유).toHaveLength(1);
      expect(이유[0]).toContain('"결함으로 보임: <본 동작>"');
      expect(이유[0]).toContain('기획서와 다름');
    }
    expect(근거거절('판정 불가 — 결함으로 보임: 다른 계정 Id 로 제출하면 그 계정 이메일이 변경된다', { 찾아본: '기획서 3.2' }, 재료())[0]).toContain('"결함으로 보임: <본 동작>"');
    expect(근거거절('판정 불가 — 자료 어긋남: 기획서 6초 · 메일 4초', { 찾아본: '기획서 3.2' }, 재료())).toEqual([]);
  });

  it('확인 문장 Fail 은 네 가지 확인 값이 넷이어야 하고 아님이 있어야 받는다', () => {
    const held = '보류 — 남은 Fail(Error: 검증 실패: 남은 글자 수)';
    const 웹 = 재료({ 확인문장Fail: true });
    expect(근거거절(held, { 찾아본: '기획서 3.2' }, 웹).join()).toContain('--확인');
    expect(근거거절(held, { 찾아본: '기획서 3.2', 확인: '맞음,맞음,모르겠음' }, 웹).join()).toContain('--확인');
    expect(근거거절(held, { 찾아본: '기획서 3.2', 확인: '맞음,맞음,모르겠음,맞음' }, 웹).join()).toContain('기획서와 다름');
    expect(근거거절(held, { 찾아본: '기획서 3.2', 확인: '맞음,아님,맞음,맞음' }, 웹)).toEqual([]);
  });

  it('앱 · 게임에서 표에 쓰는 보류는 확인 문장 Fail 이어도 해 본 기록을 댄다. 빠른 검사의 앱 · 게임 보류 검사가 그 기록을 본다', () => {
    const 확인 = '맞음,아님,맞음,맞음';
    for (const 종류 of ['앱', '게임'] as const) {
      const 재 = 재료({ 종류, 확인문장Fail: true, 이번기록: new Set([기록]) });
      expect(근거거절('보류 — 점수 계산 규칙', { 확인 }, 재).join()).toContain('--해본');
      expect(근거거절('보류 — 점수 계산 규칙', { 확인, 해본: `${기록} · 2번` }, 재)).toEqual([]);
    }
    expect(근거거절('보류 — 앱 서버에 못 닿음', { 확인 }, 재료({ 종류: '앱', 확인문장Fail: true }))).toEqual([]);
    expect(근거거절('보류 — 점수 계산 규칙', { 확인 }, 재료({ 확인문장Fail: true }))).toEqual([]);
  });

  it('남은 Fail · 판정 불가는 찾아본 것을 받는다. 웹 · API 남은 Fail 은 해 본 것이 세 번 실행이다', () => {
    expect(근거거절('보류 — 남은 Fail(Error: 시간 초과)', {}, 재료()).join()).toContain('--찾아본');
    expect(근거거절('보류 — 남은 Fail(Error: 시간 초과)', { 찾아본: '가이드 요령' }, 재료())).toEqual([]);
    expect(근거거절('판정 불가 — 자료 어긋남: 표와 문장', { 찾아본: '기획서 표 2' }, 재료())).toEqual([]);
  });

  it('앱 · 게임 남은 Fail 은 이번 해 본 기록 이름도 댄다', () => {
    const held = '보류 — 남은 Fail(Error: 시간 초과)';
    expect(근거거절(held, { 찾아본: '가이드' }, 재료({ 종류: '앱' })).join()).toContain('--해본');
    expect(근거거절(held, { 찾아본: '가이드', 해본: `${기록} · 3번` }, 재료({ 종류: '앱', 이번기록: new Set([기록]) }))).toEqual([]);
  });

  it('앱 다른 앱 로그인 · 테스트 계정 없음은 해 보고 단다 — 측정의 34건', () => {
    for (const held of ['보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 웹 로그인을 끝까지 해야 한다', '보류 — 테스트 계정 없음 — 관리자 2단계 인증']) {
      const 앱 = 재료({ 종류: '앱', 이번기록: new Set([기록]) });
      expect(근거거절(held, { 찾아본: '가이드' }, 앱).join()).toContain('--해본');
      expect(근거거절(held, { 찾아본: '가이드', 해본: '20261218000000000-옛기록.json' }, 앱).join()).toContain('이번 케이스 세션');
      expect(근거거절(held, { 찾아본: '가이드', 해본: `${기록} · 2번` }, 앱)).toEqual([]);
    }
  });

  it('앞 작성에서 이어받은 기록도 해 본 기록이다', () => {
    expect(근거거절('보류 — 다른 앱 로그인', { 찾아본: '가이드', 해본: 기록 }, 재료({ 종류: '앱', 이어받은기록: new Set([기록]) }))).toEqual([]);
  });

  it('해 볼 수 없는 보류만 해 본 것 없이 받는다. 어드민 키 없음은 키가 정말 없을 때만', () => {
    const 앱 = 재료({ 종류: '앱' });
    for (const held of ['보류 — 폰을 못 잡음', '보류 — 앱 서버에 못 닿음', '보류 — 다른 앱 결제 — 카드', '보류 — 어드민 키 없음 — 잠긴 계정']) {
      expect(근거거절(held, { 찾아본: '가이드' }, 앱)).toEqual([]);
    }
    expect(근거거절('보류 — 어드민 키 없음 — 잠긴 계정', { 찾아본: '가이드' }, 재료({ 종류: '앱', 키있음: true })).join()).toContain('--해본');
    expect(근거거절('보류 — 폰을 못 잡음', {}, 앱).join()).toContain('--찾아본');
  });

  it('게임은 게임 보류 목록이 해 볼 수 없는 보류다', () => {
    const 게임 = 재료({ 종류: '게임' });
    expect(근거거절('보류 — 창을 못 엶(상점)', { 찾아본: '지도' }, 게임)).toEqual([]);
    expect(근거거절('보류 — 점수 계산 규칙', { 찾아본: '지도', 해본: '다른 칸: 없음' }, 게임).join()).toContain('이번 케이스 세션');
    expect(근거거절('보류 — 점수 계산 규칙', { 찾아본: '지도', 해본: `${기록} · 다른 칸: 없음` }, 재료({ 종류: '게임', 이번기록: new Set([기록]) }))).toEqual([]);
  });

  it('웹 · API 의 그 밖 보류는 해 본 것을 글로 받는다', () => {
    expect(근거거절('보류 — 테스트 계정 없음', { 찾아본: '가이드' }, 재료()).join()).toContain('--해본');
    expect(근거거절('보류 — 테스트 계정 없음', { 찾아본: '가이드', 해본: '관리 화면에서 계정 만들기 3번 403' }, 재료())).toEqual([]);
  });
});

describe('할일거절 · 할일붙인held — 사람이 할 일을 사유 두 번째 문장으로', () => {
  const 할일 = '설정 › 애플리케이션에 두 번째 테스트 계정을 등록한다';

  it('준비가 필요한 보류는 --할일 을 받는다', () => {
    for (const held of ['보류 — 테스트 계정 없음', '보류 — 창을 못 엶(상점)', '보류 — 관리자 계정 미등록']) {
      expect(할일거절(held, undefined).join()).toContain('--할일');
      expect(할일거절(held, '  ').join()).toContain('--할일');
      expect(할일거절(held, 할일)).toEqual([]);
    }
    expect(할일거절('보류 — 테스트 계정 없음', '등록한다\n둘째 줄').join()).toContain('한 줄');
  });

  it('남은 Fail · 준비 불가 · 실행 명령이 정한 보류 · 판정 불가는 --할일 없이 받고, 주면 거절한다', () => {
    for (const held of ['보류 — 남은 Fail(Error: 시간 초과)', '보류 — 준비 불가(환경 한계): 서버 규칙 1개 이상', '보류 — 끊김: GET /api', '보류 — 실행 못 함(디바이스 없음)', '판정 불가 — 자료 어긋남: 표와 문장', '판정 불가 — 버그로 보임: 500']) {
      expect(할일거절(held, undefined)).toEqual([]);
      expect(할일거절(held, 할일).join()).toContain('--할일');
    }
  });

  it('사유 뒤에 할 일을 두 번째 문장으로 붙인다', () => {
    expect(할일붙인held('보류 — 두 번째 테스트 계정이 없다', 할일)).toBe(`보류 — 두 번째 테스트 계정이 없다. ${할일}`);
    expect(할일붙인held('보류 — 두 번째 테스트 계정이 없다.', ` ${할일}. `)).toBe(`보류 — 두 번째 테스트 계정이 없다. ${할일}`);
    expect(할일붙인held('보류 — 끊김: GET /api', undefined)).toBe('보류 — 끊김: GET /api');
  });
});

describe('표에쓰나 · 출처글', () => {
  it('표를 쓰는 보류는 표를 쓸 때 정하는 보류와 앱 · 게임 남은 Fail 이다', () => {
    expect(표에쓰나('보류 — 다른 앱 로그인', '웹')).toBe(true);
    expect(표에쓰나('보류 — 남은 Fail(Error: x)', '앱')).toBe(true);
    expect(표에쓰나('보류 — 최종 확인 2번째 Fail(Error: x)', '게임')).toBe(true);
    expect(표에쓰나('보류 — 남은 Fail(Error: x)', '웹')).toBe(false);
    for (const held of ['보류 — 실행 못 함(x)', '보류 — 서버 오류(5xx): GET /', '보류 — 끊김: GET /', '판정 불가 — 자료 어긋남: x']) expect(표에쓰나(held, '앱')).toBe(false);
  });

  it('출처글은 근거를 괄호에 붙이고 여러 줄 근거를 한 줄로 줄인다', () => {
    expect(출처글('보류 — x', { 찾아본: '가이드\n요령', 해본: 기록 })).toBe(`보류 — x (찾아본 것: 가이드 요령 · 해 본 것: ${기록})`);
    expect(출처글('보류 — x', {})).toBe('보류 — x');
  });
});

let 바탕: string;
beforeEach(() => {
  바탕 = mkdtempSync(join(tmpdir(), 'held-add-'));
});
afterEach(() => rmSync(바탕, { recursive: true, force: true }));

describe('미등록보류 — 빠른 검사가 명령 없이 단 held 를 막는다', () => {
  it('기준과 다른 held 는 같은 글로 등록돼 있어야 한다', () => {
    const 케이스 = [
      { tcId: 'XQ-FN-101', held: '보류 — 다른 앱 로그인' },
      { tcId: 'XQ-FN-102', held: '보류 — 옛 보류' },
      { tcId: 'XQ-FN-103' },
    ];
    expect(미등록보류(케이스, undefined, new Set(['XQ-FN-102']), 바탕)).toEqual([expect.stringContaining('XQ-FN-101')]);
    등록적기(바탕, { tcId: 'XQ-FN-101', held: '보류 — 다른 앱 로그인', 찾아본: '가이드' });
    expect(미등록보류(케이스, undefined, new Set(['XQ-FN-102']), 바탕)).toEqual([]);
    expect(미등록보류([{ tcId: 'XQ-FN-101', held: '보류 — 다른 글' }], undefined, new Set(), 바탕)).toHaveLength(1);
  });

  it('이번에 변경한 케이스만 보고, 결과 폴더가 없으면 안 본다', () => {
    const 케이스 = [{ tcId: 'XQ-FN-101', held: '보류 — x' }];
    expect(미등록보류(케이스, new Set(['XQ-FN-109']), new Set(), 바탕)).toEqual([]);
    expect(미등록보류(케이스, undefined, new Set(), undefined)).toEqual([]);
  });
});

describe('내용때잇기 — 명령이 변경한 글이 다시 실행을 부르지 않게', () => {
  const 전 = "const a = defineCase({\n  tcId: 'XQ-FN-101',\n});\n";
  const 후 = "const a = defineCase({\n  tcId: 'XQ-FN-101',\n  held: '보류 — x',\n  name: 'b',\n});\n";

  it('표의 내용이 변경 전 글과 같으면 변경한 글을 그때 시각으로 적는다', () => {
    내용기록(바탕, [{ 경로: 'xq/a.spec.ts', 글: 전, 때: 1000 }]);
    expect(내용때잇기(바탕, 'xq/a.spec.ts', 전, 후)).toBe(true);
    expect(내용기록(바탕, [{ 경로: 'xq/a.spec.ts', 글: 후, 때: 5000 }]).get('xq/a.spec.ts')?.때).toBe(1000);
  });

  it('표의 내용이 다르거나 줄이 없으면 그대로 둔다', () => {
    expect(내용때잇기(바탕, 'xq/a.spec.ts', 전, 후)).toBe(false);
    내용기록(바탕, [{ 경로: 'xq/a.spec.ts', 글: `${전}// 다른 내용\n`, 때: 1000 }]);
    expect(내용때잇기(바탕, 'xq/a.spec.ts', 전, 후)).toBe(false);
    expect(내용기록(바탕, [{ 경로: 'xq/a.spec.ts', 글: 후, 때: 5000 }]).get('xq/a.spec.ts')?.때).toBe(5000);
  });
});

const 표 = `# XQ

## 요구사항

| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |
|------|----|------|------|------|------|------|------|----------|
| 1 | 정상 |  | 로그인 | 연다 | 보인다 | XQ-REQ-001 | XQ-FN-101 | 2026-12-19 |
| 2 | 정상 |  | 로그인 | 넣는다 | 막힌다 | XQ-REQ-002 | XQ-FN-102 | 2026-12-19 |

## 테스트 프로시저

| 프로시저 | 흐름 | 케이스 |
|---|---|---|
| XQ-TP-001 | 글쓰기 | XQ-FN-101 → XQ-FN-102 |
`;

const 계정칸 = "    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),";
const 케이스글 = 프로시저글(절차('홈') + 구간('본문없음', '비운다') + 구간('글자수초과', '넣는다'), {
  가져오기: "import { z } from 'zod';",
  선언들: [
    `const 본문없음 = defineCase({\n  tcId: 'XQ-FN-101',\n  name: '본문없음',\n  platforms: ['android'],\n  precondition: [],\n  params: z.object({\n${계정칸}\n  }),\n  expected: null,\n});\n`,
    `const 글자수초과 = defineCase({\n  tcId: 'XQ-FN-102',\n  name: '글자수초과',\n  platforms: ['android'],\n  precondition: [],\n  params: z.object({}),\n  expected: null,\n});\n`,
  ].join(''),
  cases: '[본문없음, 글자수초과]',
});

function 트리만들기(글 = 케이스글): { 트리: string; 결과: string; 케이스: string; 목록: string } {
  const 트리 = join(바탕, '트리');
  const 결과 = join(바탕, '결과');
  mkdirSync(join(트리, 'tests', 'xq'), { recursive: true });
  mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
  mkdirSync(결과);
  const 케이스 = join(트리, 'tests', 'xq', 'XQ-TP-001.spec.ts');
  const 목록 = join(트리, 'docs', 'cases', 'XQ.md');
  writeFileSync(케이스, 글);
  writeFileSync(목록, 표);
  utimesSync(케이스, 1, 1);
  내용기록(결과, [{ 경로: 'xq/XQ-TP-001.spec.ts', 글, 때: 1000 }]);
  return { 트리, 결과, 케이스, 목록 };
}

describe('보류등록 — 명령 한 번이 다섯 곳을 맞춘다', () => {
  it('첫 케이스에 보류를 달면 held · 맨 뒤 · 계정 칸 · 표 두 곳 · 파일 시각 · 등록 기록이 같이 맞는다', () => {
    const t = 트리만들기();
    const 인자 = ['XQ-FN-101', '보류 — 다른 앱 로그인 — 웹 승인', '--찾아본', '가이드 로그인 절', '--해본', '웹 승인 3번 대기 화면'];
    expect(보류등록(인자, { AUTHORING_GATE3_DIR: t.결과 }, t.트리).줄들.join('\n')).toContain('--할일');
    expect(readFileSync(t.케이스, 'utf8')).toBe(케이스글);
    const r = 보류등록([...인자, '--할일', '웹 승인을 끝낸 테스트 계정을 등록한다'], { AUTHORING_GATE3_DIR: t.결과 }, t.트리);
    expect(r.코드).toBe(0);
    const 케이스 = readFileSync(t.케이스, 'utf8');
    expect(보류글들(케이스)).toEqual(new Map([['XQ-FN-101', '보류 — 다른 앱 로그인 — 웹 승인. 웹 승인을 끝낸 테스트 계정을 등록한다']]));
    expect(케이스).toContain('cases: [글자수초과, 본문없음]');
    expect(케이스.slice(케이스.indexOf("tcId: 'XQ-FN-102'"))).toContain(계정칸.trim());
    const 목록 = readFileSync(t.목록, 'utf8');
    expect(목록).toContain('| XQ-REQ-001 · 보류 — 다른 앱 로그인 — 웹 승인. 웹 승인을 끝낸 테스트 계정을 등록한다 (찾아본 것: 가이드 로그인 절 · 해 본 것: 웹 승인 3번 대기 화면) | XQ-FN-101 |');
    expect(목록).toContain('| XQ-TP-001 | 글쓰기 | XQ-FN-102 → XQ-FN-101 |');
    expect(내용기록(t.결과, [{ 경로: 'xq/XQ-TP-001.spec.ts', 글: 케이스, 때: 9000 }]).get('xq/XQ-TP-001.spec.ts')?.때).toBe(1000);
    expect(readFileSync(join(t.결과, 'held-added.jsonl'), 'utf8')).toContain('"tcId":"XQ-FN-101"');
    expect(미등록보류([{ tcId: 'XQ-FN-101', held: '보류 — 다른 앱 로그인 — 웹 승인. 웹 승인을 끝낸 테스트 계정을 등록한다' }], undefined, new Set(), t.결과)).toEqual([]);
  });

  it('첫 케이스 params 를 글자로 못 읽으면 계정 칸 복사만 건너뛰고 알린다. 파일 시각은 잇지 않는다', () => {
    const 공용 = 케이스글.replace(`params: z.object({\n${계정칸}\n  }),`, 'params: 공용칸,').replace('const 본문없음 = ', `const 공용칸 = z.object({\n${계정칸}\n});\nconst 본문없음 = `);
    const t = 트리만들기(공용);
    const r = 보류등록(['XQ-FN-101', '보류 — 끊김: GET /api'], { AUTHORING_GATE3_DIR: t.결과 }, t.트리);
    expect(r.코드).toBe(0);
    expect(r.줄들.join('\n')).toContain('계정 칸을 XQ-FN-102 에 복사하지 못했다');
    const 케이스 = readFileSync(t.케이스, 'utf8');
    expect(보류글들(케이스)).toEqual(new Map([['XQ-FN-101', '보류 — 끊김: GET /api']]));
    expect(케이스).toContain('cases: [글자수초과, 본문없음]');
    expect(내용기록(t.결과, [{ 경로: 'xq/XQ-TP-001.spec.ts', 글: 케이스, 때: 9000 }]).get('xq/XQ-TP-001.spec.ts')?.때).toBe(9000);
  });

  it('근거가 모자라면 아무 파일도 변경하지 않고 코드 1 이다', () => {
    const t = 트리만들기();
    const r = 보류등록(['XQ-FN-101', '보류 — 다른 앱 로그인'], { AUTHORING_GATE3_DIR: t.결과 }, t.트리);
    expect(r.코드).toBe(1);
    expect(r.줄들.join('\n')).toContain('--찾아본');
    expect(readFileSync(t.케이스, 'utf8')).toBe(케이스글);
    expect(readFileSync(t.목록, 'utf8')).toBe(표);
  });

  it('확인 문장 Fail 기록이 있으면 네 가지 확인을 받는다', () => {
    const t = 트리만들기();
    writeFileSync(join(t.결과, 'gate3-web-빨강.jsonl'), `${JSON.stringify({ 파일: 'tests/xq/XQ-TP-001.spec.ts', tcId: 'XQ-FN-102', 수정: 1, 오류: 'Error: 검증 실패: 남은 글자 수' })}\n`);
    const 인자 = ['XQ-FN-102', '보류 — 남은 Fail(Error: 검증 실패: 남은 글자 수)', '--찾아본', '기획서 3.2'];
    expect(보류등록(인자, { AUTHORING_GATE3_DIR: t.결과 }, t.트리).줄들.join('\n')).toContain('--확인');
    expect(보류등록([...인자, '--확인', '맞음,아님,맞음,맞음'], { AUTHORING_GATE3_DIR: t.결과 }, t.트리).코드).toBe(0);
    expect(readFileSync(t.목록, 'utf8')).toBe(표);
  });

  it('번호가 없거나 모르는 인자면 코드 1 이다', () => {
    const t = 트리만들기();
    expect(보류등록(['XQ-FN-999', '보류 — 끊김: GET /'], {}, t.트리).코드).toBe(1);
    expect(보류등록(['XQ-FN-101', '보류 — 끊김: GET /', '--무엇', 'x'], {}, t.트리).코드).toBe(1);
  });
});
