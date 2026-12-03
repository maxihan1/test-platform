// main 합치기의 design.json · device-plan.json 몫 — 임시 git 저장소로 실제 합치기를 돌려 본다 (AFX D3 · R12)
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 얼린글 } from './authoring-design-ai.js';
import { 계획합치기, 도우미가이드합치기, 열쇠별합치기 } from './authoring-json-merge.js';
import { 합칠까, main합치기 } from './authoring-main-merge.js';
import { 계획틀림더하기 } from './authoring-phone-plan.js';
import type { 부품합치기 } from './authoring-po-merge.js';

// GIT_* 를 전부 뺀다 — pre-push 훅 안에서는 git 이 GIT_DIR 을 넣어 두어 이 저장소에 커밋한다 (HOOKS.md)
const 깨끗한환경 = Object.fromEntries(Object.entries(process.env).filter(([키]) => !키.startsWith('GIT_')));
const 자리들: string[] = [];

function 판(): { 트리: string; 깃: (인자: string[]) => { ok: boolean; 낸것: string; 까닭?: string } } {
  const 트리 = mkdtempSync(join(tmpdir(), 'main-merge-json-'));
  자리들.push(트리);
  const 깃 = (인자: string[]) => {
    const r = spawnSync('git', ['-c', 'user.name=검사', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...인자], {
      cwd: 트리,
      encoding: 'utf8',
      env: 깨끗한환경,
    });
    return { ok: r.status === 0, 낸것: r.stdout, 까닭: r.stderr };
  };
  깃(['init', '-q', '-b', 'main']);
  return { 트리, 깃 };
}

function 쓰기(트리: string, 경로: string, 글: string): void {
  mkdirSync(dirname(join(트리, 경로)), { recursive: true });
  writeFileSync(join(트리, 경로), 글);
}

const 케이스 = (tcId: string) => `import { defineCase } from '@platform/kit';\n\nexport const spec = defineCase({ tcId: '${tcId}', name: 'n' });\n`;
const 머리 = '| 요구 | 축 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |\n|------|----|------|------|------|------|------|----------|';
const 표 = ['# PAY — 결제', '', '## 요구사항', '', 머리, '| 1 | 정상 | 전제 | 조작 | 결과 | PAY-REQ-001 | PAY-FN-001 | 2026-10-01 |', ''].join('\n');
const 설계경로 = 'docs/cases/PAY.design.json';
const 계획경로 = 'tests/pay/device-plan.json';
const 요구 = (번호: string, 값 = '된다') => ({ 번호, 지문: `지문-${번호}`, 항목: [{ 번호: 'N1', 축: '정상' as const, 값 }], 거절: [] });
const 설계 = (...목록: ReturnType<typeof 요구>[]) => 얼린글({ 요구: 목록 });
const 계획 = (data: string[], units: { id: string; writes: string[] }[]) =>
  `${JSON.stringify({ data: data.map((name) => ({ name, note: name })), units: units.map((u) => ({ id: u.id, reads: [], writes: u.writes, seed: false })) }, null, 2)}\n`;

/** 바탕 → 요청 브랜치(req)와 main 을 갈라 놓는다. 끝에 req 를 꺼내 둔다 */
function 갈라놓기(요청: (트리: string) => void, main: (트리: string) => void, 바탕: (트리: string) => void = () => {}) {
  const { 트리, 깃 } = 판();
  쓰기(트리, 'tests/pay/PAY-FN-001.spec.ts', 케이스('PAY-FN-001'));
  쓰기(트리, 'docs/cases/PAY.md', 표);
  바탕(트리);
  깃(['add', '-A']);
  깃(['commit', '-q', '-m', '바탕']);
  깃(['checkout', '-q', '-b', 'req']);
  요청(트리);
  깃(['add', '-A']);
  깃(['commit', '-q', '-m', '요청']);
  깃(['checkout', '-q', 'main']);
  main(트리);
  깃(['add', '-A']);
  깃(['commit', '-q', '-m', 'main']);
  const mainSha = 깃(['rev-parse', 'HEAD']).낸것.trim();
  깃(['checkout', '-q', 'req']);
  return { 트리, 깃, mainSha };
}

const 안부름: 부품합치기 = async () => ({ 사유: '부르면 안 된다' });
const 판값 = { 표경로: 'docs/cases/PAY.md', 폴더: 'pay', 메시지: '[WS-작성] PAY 작성 요청 7번 케이스', 부품합치기: 안부름 };

afterEach(() => {
  for (const 자리 of 자리들.splice(0)) rmSync(자리, { recursive: true, force: true });
});

describe('열쇠별합치기', () => {
  const 열쇠 = (x: { k: string }) => x.k;
  it('한쪽만 바꾼 열쇠는 그쪽을, 둘 다 같게 바꿨으면 그대로, 한쪽이 지우고 다른 쪽이 안 바꿨으면 지운다', () => {
    const 바탕 = [{ k: 'a', v: 1 }, { k: 'b', v: 1 }, { k: 'c', v: 1 }];
    const main = [{ k: 'a', v: 2 }, { k: 'b', v: 1 }, { k: 'd', v: 1 }];
    const 요청 = [{ k: 'a', v: 1 }, { k: 'b', v: 3 }, { k: 'c', v: 1 }, { k: 'd', v: 1 }, { k: 'e', v: 1 }];
    expect(열쇠별합치기(바탕, main, 요청, 열쇠)).toEqual({ 목록: [{ k: 'a', v: 2 }, { k: 'b', v: 3 }, { k: 'd', v: 1 }, { k: 'e', v: 1 }] });
  });

  it('둘 다 다르게 바꾸거나 한쪽이 지우고 다른 쪽이 바꿨으면 충돌이다', () => {
    expect(열쇠별합치기([{ k: 'a', v: 1 }], [{ k: 'a', v: 2 }], [{ k: 'a', v: 3 }], 열쇠)).toEqual({ 충돌: ['a'] });
    expect(열쇠별합치기([{ k: 'a', v: 1 }], [], [{ k: 'a', v: 3 }], 열쇠)).toEqual({ 충돌: ['a'] });
    expect(열쇠별합치기([], [{ k: 'a', v: 2 }], [{ k: 'a', v: 3 }], 열쇠)).toEqual({ 충돌: ['a'] });
  });
});

describe('main 합치기 — design.json (AFX D3)', () => {
  it('main 이 이 서비스의 design.json 만 바꿔도 합친다', () => {
    expect(합칠까([설계경로], 'docs/cases/PAY.md', 'pay')).toBe(true);
  });

  it('두 요청이 각자 처음 얼린 설계(바탕에 파일 없음)를 요구사항 단위로 합친다', async () => {
    const { 트리, 깃, mainSha } = 갈라놓기(
      (t) => 쓰기(t, 설계경로, 설계(요구('PAY-REQ-002'))),
      (t) => 쓰기(t, 설계경로, 설계(요구('PAY-REQ-003'))),
    );
    expect(await main합치기({ 트리, 깃, mainSha, ...판값 })).toEqual({ 합침: true });
    expect(readFileSync(join(트리, 설계경로), 'utf8')).toBe(설계(요구('PAY-REQ-002'), 요구('PAY-REQ-003')));
    expect(깃(['status', '--porcelain']).낸것).toBe('');
  });

  it('바탕 설계에 각자 요구사항을 더하면 둘 다 남는다', async () => {
    const { 트리, 깃, mainSha } = 갈라놓기(
      (t) => 쓰기(t, 설계경로, 설계(요구('PAY-REQ-001'), 요구('PAY-REQ-002'))),
      (t) => 쓰기(t, 설계경로, 설계(요구('PAY-REQ-001'), 요구('PAY-REQ-003'))),
      (t) => 쓰기(t, 설계경로, 설계(요구('PAY-REQ-001'))),
    );
    expect(await main합치기({ 트리, 깃, mainSha, ...판값 })).toEqual({ 합침: true });
    expect(readFileSync(join(트리, 설계경로), 'utf8')).toBe(설계(요구('PAY-REQ-001'), 요구('PAY-REQ-002'), 요구('PAY-REQ-003')));
  });

  it('같은 요구사항을 둘이 다르게 얼렸으면 합치지 않고 그 번호를 사유에 싣는다 · 트리는 원래대로', async () => {
    const { 트리, 깃, mainSha } = 갈라놓기(
      (t) => 쓰기(t, 설계경로, 설계(요구('PAY-REQ-002', '요청 값'))),
      (t) => 쓰기(t, 설계경로, 설계(요구('PAY-REQ-002', 'main 값'))),
    );
    const 머리전 = 깃(['rev-parse', 'HEAD']).낸것;
    expect(await main합치기({ 트리, 깃, mainSha, ...판값 })).toEqual({ 사유: expect.stringContaining('PAY-REQ-002') });
    expect(깃(['rev-parse', 'HEAD']).낸것).toBe(머리전);
    expect(readFileSync(join(트리, 설계경로), 'utf8')).toBe(설계(요구('PAY-REQ-002', '요청 값')));
  });
});

describe('main 합치기 — device-plan.json (AFX R12)', () => {
  it('두 요청이 각자 더한 데이터 · 줄을 둘 다 살린다', async () => {
    const { 트리, 깃, mainSha } = 갈라놓기(
      (t) => 쓰기(t, 계획경로, 계획(['장바구니', '주문'], [{ id: 'PAY-FN-001', writes: ['장바구니'] }, { id: 'PAY-TP-002', writes: ['주문'] }])),
      (t) => 쓰기(t, 계획경로, 계획(['장바구니', '쿠폰'], [{ id: 'PAY-FN-001', writes: ['장바구니'] }, { id: 'PAY-TP-003', writes: ['쿠폰'] }])),
      (t) => 쓰기(t, 계획경로, 계획(['장바구니'], [{ id: 'PAY-FN-001', writes: ['장바구니'] }])),
    );
    expect(await main합치기({ 트리, 깃, mainSha, ...판값 })).toEqual({ 합침: true });
    expect(readFileSync(join(트리, 계획경로), 'utf8')).toBe(
      계획(['장바구니', '쿠폰', '주문'], [{ id: 'PAY-FN-001', writes: ['장바구니'] }, { id: 'PAY-TP-003', writes: ['쿠폰'] }, { id: 'PAY-TP-002', writes: ['주문'] }]),
    );
  });

  it('공통 조상의 계획이 모양 검사에 걸려도 양쪽이 고친 것을 합친다 (AFX-F2-01 리뷰)', async () => {
    const 바탕계획 = `${JSON.stringify({ data: [], units: [{ id: 'PAY-FN-001', reads: ['없는 데이터'], writes: [], seed: false }] }, null, 2)}\n`;
    const { 트리, 깃, mainSha } = 갈라놓기(
      (t) => 쓰기(t, 계획경로, 계획(['주문'], [{ id: 'PAY-FN-001', writes: ['주문'] }])),
      (t) => 쓰기(t, 계획경로, 계획(['주문'], [{ id: 'PAY-FN-001', writes: ['주문'] }, { id: 'PAY-TP-003', writes: [] }])),
      (t) => 쓰기(t, 계획경로, 바탕계획),
    );
    expect(await main합치기({ 트리, 깃, mainSha, ...판값 })).toEqual({ 합침: true });
    expect(readFileSync(join(트리, 계획경로), 'utf8')).toBe(계획(['주문'], [{ id: 'PAY-FN-001', writes: ['주문'] }, { id: 'PAY-TP-003', writes: [] }]));
  });

  it('공통 조상에 있는 파일을 git 이 못 읽으면 빈 바탕으로 치지 않고 합치지 않는다. 한쪽이 지운 줄이 되살아나지 않게 (AFX-F2-01 리뷰)', async () => {
    const { 트리, 깃, mainSha } = 갈라놓기(
      (t) => 쓰기(t, 설계경로, 설계(요구('PAY-REQ-001'), 요구('PAY-REQ-002'))),
      (t) => 쓰기(t, 설계경로, 설계(요구('PAY-REQ-002'))),
      (t) => 쓰기(t, 설계경로, 설계(요구('PAY-REQ-001'))),
    );
    const 바탕 = 깃(['merge-base', 'HEAD', mainSha]).낸것.trim();
    const 망가진깃 = (인자: string[]) => (인자[0] === 'show' && 인자[1] === `${바탕}:${설계경로}` ? { ok: false, 낸것: '', 까닭: '망가짐' } : 깃(인자));
    expect(await main합치기({ 트리, 깃: 망가진깃, mainSha, ...판값 })).toEqual({ 사유: expect.stringContaining(설계경로) });
  });

  it('두 요청이 작성 중 실행 확인에서 각자 더한 계획 틀림을 둘 다 살린다. 같은 줄의 writes 에 더했어도 (AFX 2-1)', async () => {
    const 글 = (x: unknown) => `${JSON.stringify(x, null, 2)}\n`;
    const 바탕계획 = { data: [{ name: '장바구니', note: '담은 상품' }], units: ['PAY-FN-001', 'PAY-TP-002', 'PAY-TP-003'].map((id) => ({ id, reads: [], writes: [], seed: false })) };
    const main계획 = 계획틀림더하기(바탕계획, ['PAY-TP-002', 'PAY-FN-001'], 'PAY-TP-002', '101');
    const 요청계획 = 계획틀림더하기(바탕계획, ['PAY-TP-003', 'PAY-FN-001'], 'PAY-TP-003', '102');
    const { 트리, 깃, mainSha } = 갈라놓기((t) => 쓰기(t, 계획경로, 글(요청계획)), (t) => 쓰기(t, 계획경로, 글(main계획)), (t) => 쓰기(t, 계획경로, 글(바탕계획)));
    expect(await main합치기({ 트리, 깃, mainSha, ...판값 })).toEqual({ 합침: true });
    const [가, 나] = ['같이 돌면 실패 #101-1', '같이 돌면 실패 #102-1'];
    const 합친 = JSON.parse(readFileSync(join(트리, 계획경로), 'utf8')) as { data: { name: string }[]; units: { id: string; writes: string[] }[] };
    expect(합친.data.map((d) => d.name)).toEqual(['장바구니', 가, 나]);
    expect(합친.units.map((u) => [u.id, u.writes])).toEqual([['PAY-FN-001', [가, 나]], ['PAY-TP-002', [가]], ['PAY-TP-003', [나]]]);
  });

  it('바탕에 있던 계획 틀림 이름을 한쪽이 data 와 같이 지웠으면, 다른 쪽이 같은 줄에 이름을 더했어도 되살리지 않는다', () => {
    const 글 = (data: string[], writes: string[]) => `${JSON.stringify({ data: data.map((name) => ({ name, note: name })), units: [{ id: 'PAY-FN-001', reads: [], writes, seed: false }] }, null, 2)}\n`;
    const [옛, 새] = ['같이 돌면 실패 1', '같이 돌면 실패 #102-1'];
    expect(계획합치기(글([옛], [옛]), 글([], []), 글([옛, 새], [옛, 새]))).toEqual({ 글: 글([새], [새]) });
    expect(계획합치기(글([옛], [옛]), 글([옛, 새], [옛, 새]), 글([], []))).toEqual({ 글: 글([새], [새]) });
  });

  it('같은 줄을 둘이 다르게 고쳤으면 합치지 않는다', async () => {
    const { 트리, 깃, mainSha } = 갈라놓기(
      (t) => 쓰기(t, 계획경로, 계획(['장바구니', '주문'], [{ id: 'PAY-FN-001', writes: ['주문'] }])),
      (t) => 쓰기(t, 계획경로, 계획(['장바구니', '쿠폰'], [{ id: 'PAY-FN-001', writes: ['쿠폰'] }])),
      (t) => 쓰기(t, 계획경로, 계획(['장바구니'], [{ id: 'PAY-FN-001', writes: ['장바구니'] }])),
    );
    expect(await main합치기({ 트리, 깃, mainSha, ...판값 })).toEqual({ 사유: expect.stringContaining('PAY-FN-001') });
  });
});

describe('main 합치기 — 도우미 가이드 (PRP-F0-01)', () => {
  const 가이드경로 = 'docs/cases/PAY.helpers.md';
  const 항목 = (이름: string, 완료 = '장바구니가 빈다') => `## ${이름}\n- 언제: 준비\n- 어디서: 로그인 뒤 아무 화면\n- 완료: ${완료}\n`;
  const 가이드 = (...항목들: string[]) => ['# PAY 도우미 가이드', '', ...항목들].join('\n');

  it('main 이 이 애플리케이션의 도우미 가이드만 바꿔도 합친다', () => {
    expect(합칠까([가이드경로], 'docs/cases/PAY.md', 'pay')).toBe(true);
  });

  it('두 요청이 같은 가이드에 각자 더한 도우미를 둘 다 남긴다', async () => {
    const { 트리, 깃, mainSha } = 갈라놓기(
      (t) => 쓰기(t, 가이드경로, 가이드(항목('로그인'), 항목('장바구니비우기'))),
      (t) => 쓰기(t, 가이드경로, 가이드(항목('로그인'), 항목('주문지우기'))),
      (t) => 쓰기(t, 가이드경로, 가이드(항목('로그인'))),
    );
    expect(await main합치기({ 트리, 깃, mainSha, ...판값 })).toEqual({ 합침: true });
    expect(readFileSync(join(트리, 가이드경로), 'utf8')).toBe(가이드(항목('로그인'), 항목('주문지우기'), 항목('장바구니비우기')));
    expect(깃(['status', '--porcelain']).낸것).toBe('');
  });

  it('같은 도우미 항목을 둘이 다르게 고쳤으면 합치지 않고 그 이름을 사유에 싣는다', async () => {
    const { 트리, 깃, mainSha } = 갈라놓기(
      (t) => 쓰기(t, 가이드경로, 가이드(항목('로그인', '요청 완료'))),
      (t) => 쓰기(t, 가이드경로, 가이드(항목('로그인', 'main 완료'))),
      (t) => 쓰기(t, 가이드경로, 가이드(항목('로그인'))),
    );
    expect(await main합치기({ 트리, 깃, mainSha, ...판값 })).toEqual({ 사유: expect.stringContaining('로그인') });
    expect(readFileSync(join(트리, 가이드경로), 'utf8')).toBe(가이드(항목('로그인', '요청 완료')));
  });

  it('각자 처음 만든 가이드의 제목이 달라도 충돌로 보지 않고 main 제목을 맨 앞에 둔다', () => {
    expect(도우미가이드합치기(null, `# 메인 제목\n\n${항목('a')}`, `# 요청 제목\n\n${항목('b')}`)).toEqual({ 글: `# 메인 제목\n\n${항목('a')}\n${항목('b')}` });
    expect(도우미가이드합치기(null, 항목('a'), `# 요청 제목\n\n${항목('b')}`)).toEqual({ 글: `# 요청 제목\n\n${항목('a')}\n${항목('b')}` });
  });

  it('한쪽이 같은 도우미 항목을 두 번 적었으면 앞 항목을 말없이 버리지 않고 실패한다', () => {
    expect(도우미가이드합치기(가이드(항목('a')), 가이드(항목('a'), 항목('b')), 가이드(항목('c', 'X'), 항목('c', 'Y')))).toEqual({ 사유: expect.stringContaining('c') });
  });

  it('한쪽이 지운 항목을 다른 쪽이 고쳤으면 실패한다', () => {
    expect(도우미가이드합치기(가이드(항목('a')), 가이드(), 가이드(항목('a', '고친 완료')))).toEqual({ 사유: expect.stringContaining('a') });
  });
});
