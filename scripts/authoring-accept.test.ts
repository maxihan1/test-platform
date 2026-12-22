// 작성 결과를 받아들이는 기준 · PR 머리 숫자 줄 · result.trials 싣기 검사
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { type 디바이스셈, 기록싣는손, 늘어난도우미줄, 돌려보기싣는손, 돌려보기못읽음줄, 받아들임거부사유, 세지않을보류, 숫자줄, 숫자줄만들기, 연차수, 오류삼킨수 } from './authoring-accept.js';
import type { 끝판정, 돌려보기결과 } from './authoring-trials.js';

const 시도 = (케이스: Record<string, 끝판정>, rounds = 2): 돌려보기결과 => ({
  rounds,
  cases: Object.fromEntries(
    Object.entries(케이스).map(([id, last]) => [
      id,
      { runs: 1, pass: last === 'pass' ? 1 : 0, fail: last === 'broken' || last === 'mismatch' ? 1 : 0, blocked: last === 'blocked' ? 1 : 0, skipped: last === 'skipped' ? 1 : 0, mismatch: last === 'mismatch' ? 1 : 0, last },
    ]),
  ),
});
const 여럿 = (수: number, last: 끝판정) => Object.fromEntries(Array.from({ length: 수 }, (_, i) => [`T-${last}-${i}`, last])) as Record<string, 끝판정>;

describe('받아들임거부사유', () => {
  it('돈 케이스가 0건인데 자식이 3번 돌려 보기 EXIT=0 이라 적었으면 거절한다', () => {
    const 말 = 받아들임거부사유(시도({}), '3번 돌려 보기: [돌려 보기] 마지막 · 돌릴 케이스가 없다 · EXIT=0\n');
    expect(말).toContain('돌려 보기에서 실제로 돈 케이스가 0건이다');
  });

  it('0건이어도 EXIT=0 이라 적지 않았으면 거절하지 않는다 — 끝 검사 경고가 맡는다', () => {
    expect(받아들임거부사유(시도({}), '3번 돌려 보기: 안 함')).toBeNull();
    expect(받아들임거부사유(시도({}), '3번 돌려 보기: Fail 3줄 · EXIT=1')).toBeNull();
    expect(받아들임거부사유(시도({}), '3번 돌려 보기: Fail 0줄 · EXIT=10')).toBeNull();
  });

  it('깨짐 + 막힘이 돈 케이스의 20% 를 넘으면 거절한다', () => {
    const 말 = 받아들임거부사유(시도({ ...여럿(7, 'pass'), ...여럿(2, 'broken'), ...여럿(1, 'blocked') }), '');
    expect(말).toContain('돈 케이스 10건 가운데 깨짐 2건 · 막힘 1건');
  });

  it('정확히 20% 는 걸리지 않는다', () => {
    expect(받아들임거부사유(시도({ ...여럿(8, 'pass'), ...여럿(2, 'broken') }), '')).toBeNull();
  });

  it('비율이 낮아도 깨짐 + 막힘이 10건 이상이면 거절한다', () => {
    const 말 = 받아들임거부사유(시도({ ...여럿(200, 'pass'), ...여럿(6, 'broken'), ...여럿(4, 'blocked') }), '');
    expect(말).toContain('깨짐 6건 · 막힘 4건');
    expect(받아들임거부사유(시도({ ...여럿(200, 'pass'), ...여럿(9, 'broken') }), '')).toBeNull();
  });

  it('기획서와 달라 일부러 빨간 값 다름은 아무리 많아도 세지 않는다', () => {
    expect(받아들임거부사유(시도({ ...여럿(5, 'pass'), ...여럿(40, 'mismatch') }), '3번 돌려 보기: EXIT=1')).toBeNull();
  });

  it('건너뜀(보류)은 돈 케이스에 안 든다', () => {
    expect(받아들임거부사유(시도({ ...여럿(9, 'pass'), ...여럿(1, 'broken'), ...여럿(30, 'skipped') }), '')).toBeNull();
  });

  it('마지막 실행 뒤에 보류를 단 케이스는 깨짐 · 막힘으로 세지 않는다 (MDA #16383)', () => {
    const 케이스 = { ...여럿(200, 'pass'), ...여럿(6, 'broken'), ...여럿(4, 'blocked') };
    const 보류 = new Set(['T-broken-0', 'T-broken-1', 'T-blocked-0']);
    expect(받아들임거부사유(시도(케이스), '')).toContain('깨짐 6건 · 막힘 4건');
    expect(받아들임거부사유(시도(케이스), '', undefined, 보류)).toBeNull();
  });
});

describe('받아들임거부사유 — 디바이스 작성은 디바이스에서 실행한 케이스가 있어야 한다 (계획 3번 · BRMO #1332)', () => {
  const 셈 = (실행: number, 안돈: string[] = [], 실행못함: string[] = [], 더: Partial<디바이스셈> = {}): 디바이스셈 => ({ 종류: '게임', 실행, 안돈, 실행못함, 실행못함이유: [], 보류안돈: 0, ...더 });

  it('이번 디바이스 케이스를 한 건도 실행하지 못했으면 돌려 보기 기록 · 결과 요약과 상관없이 거절한다', () => {
    const 말 = 받아들임거부사유(시도({}), '3번 돌려 보기: 안 돌림(디바이스 할당 못 함)', undefined, undefined, 셈(0, ['g/G-FN-001.spec.ts', 'g/G-TP-001.spec.ts G-FN-002']));
    expect(말).toMatch(/^디바이스에서 실행한 게임 케이스가 0건이다\./);
    expect(말).toContain('게임 케이스 2건');
    expect(말).toContain('npm run -s authoring:run -- 게임 <폴더>');
  });

  it('실행 못 함 held 만 달아서는 0건 거절을 피하지 못한다. 3차 뒤 held 를 세지 않을 때도 같다', () => {
    const 말 = 받아들임거부사유(시도({ 'G-FN-001': 'skipped' }), '', undefined, new Set(['G-FN-001']), 셈(0, [], ['g/G-FN-001.spec.ts']));
    expect(말).toMatch(/^디바이스에서 실행한 게임 케이스가 0건이다\./);
  });

  it('실행 못 함 말고 다른 held 를 단 채 안 돈 케이스만 있어도 0건 거절을 피하지 못한다. 일부를 실행했으면 그 held 는 받는다', () => {
    const 말 = 받아들임거부사유(시도({}), '', undefined, undefined, 셈(0, [], [], { 보류안돈: 2 }));
    expect(말).toMatch(/^디바이스에서 실행한 게임 케이스가 0건이다\./);
    expect(말).toContain('게임 케이스 2건');
    expect(말).toContain('다른 held 2건');
    expect(받아들임거부사유(시도({ 'G-FN-001': 'pass' }), '', undefined, undefined, 셈(1, [], [], { 보류안돈: 1 }))).toBeNull();
  });

  it('0건 거절 글에 실행 못 함 이유를 싣는다. 디바이스가 비어도 같은 이유면 원인을 먼저 수정하게 한다', () => {
    const 말 = 받아들임거부사유(시도({}), '', undefined, undefined, 셈(0, [], ['g/G-FN-001.spec.ts', 'g/G-FN-002.spec.ts'], { 실행못함이유: ['테스트 데이터 준비 실패'] }));
    expect(말).toContain('실행 못 함 held 2건 포함');
    expect(말).toContain('실행 못 함 이유: 테스트 데이터 준비 실패.');
    expect(말).toContain('디바이스가 비어도 같은 이유면');
  });

  it('일부만 실행했으면 held 없이 안 돈 케이스를 거절하고, 실행 못 함 held 를 달면 받는다', () => {
    const 말 = 받아들임거부사유(시도({ 'G-FN-001': 'pass' }), '', undefined, undefined, 셈(1, ['g/G-FN-002.spec.ts']));
    expect(말).toMatch(/^held 없이 디바이스에서 실행하지 못한 게임 케이스가 1건 남았다\./);
    expect(말).toContain('보류 — 실행 못 함(<이유>)');
    expect(말).toContain('g/G-FN-002.spec.ts');
    expect(받아들임거부사유(시도({ 'G-FN-001': 'pass' }), '', undefined, undefined, 셈(1, [], ['g/G-FN-002.spec.ts']))).toBeNull();
  });

  it('디바이스 셈이 없으면(웹 · API · Device VISION 이 없는 작성 · 디바이스 기록을 못 읽음) 지금 기준 그대로다', () => {
    expect(받아들임거부사유(시도({}), '3번 돌려 보기: 안 돌림(디바이스 팜 없음)')).toBeNull();
    expect(받아들임거부사유(시도({}), '3번 돌려 보기: 안 돌림(디바이스 팜 없음)', undefined, undefined, null)).toBeNull();
  });

  it('이번 작성이 쓰거나 수정한 디바이스 케이스가 없으면 거절하지 않는다', () => {
    expect(받아들임거부사유(시도({}), '', undefined, undefined, 셈(0))).toBeNull();
  });

  it('돌려 보기 기록을 못 읽어도(시도 null) 디바이스 기준은 본다', () => {
    expect(받아들임거부사유(null, '', undefined, undefined, 셈(0, ['g/G-FN-001.spec.ts']))).toMatch(/^디바이스에서 실행한 게임 케이스가 0건이다\./);
    expect(받아들임거부사유(null, '', undefined, undefined, 셈(1))).toBeNull();
    expect(받아들임거부사유(null, '')).toBeNull();
  });
});

describe('세지않을보류', () => {
  it('3차까지 연 작성만 held tcId 를 기준에서 뺀다', () => {
    expect(세지않을보류(['A', 'B'], 3)).toEqual(new Set(['A', 'B']));
  });

  it('3차 전에는 held 를 달아도 빼지 않는다 — held 만 달면 Fail 을 기준 밖으로 뺄 수 있다', () => {
    expect(세지않을보류(['A', 'B'], 2)).toBeUndefined();
    expect(세지않을보류(['A'], 0)).toBeUndefined();
  });
});

describe('연차수', () => {
  it('게임 · 앱 · 웹 차수 기록 가운데 가장 많이 연 차수를 센다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'accept-'));
    expect(연차수(폴더)).toBe(0);
    const 줄 = (번: number) => JSON.stringify({ 번, 시작: 번, 대상: {} });
    writeFileSync(join(폴더, 'gate3-app-차수.jsonl'), [줄(1), 줄(2), 줄(3)].join('\n'));
    writeFileSync(join(폴더, 'gate3-web-차수.jsonl'), 줄(1));
    expect(연차수(폴더)).toBe(3);
  });
});

describe('받아들임거부사유 — 지금 트리에 있는 케이스만 센다', () => {
  it('이어하기로 남은 옛 기록의 지운 · 번호를 바꾼 tcId 는 기준에서 뺀다', () => {
    const 옛 = 여럿(30, 'broken');
    const 기록 = 시도({ ...여럿(8, 'pass'), ...옛 });
    expect(받아들임거부사유(기록, '')).toContain('깨짐');
    expect(받아들임거부사유(기록, '', new Set(Object.keys(여럿(8, 'pass'))))).toBeNull();
  });
  it('지금 트리에 남은 케이스가 하나도 안 돈 기록이면 돈 케이스 0건으로 본다', () => {
    const 말 = 받아들임거부사유(시도(여럿(3, 'pass')), '3번 돌려 보기: Fail 0줄 · EXIT=0\n', new Set(['T-new-1']));
    expect(말).toContain('0건');
  });
});

describe('돌려보기못읽음줄', () => {
  it('이유를 붙여 한 줄로 알린다', () => {
    expect(돌려보기못읽음줄('EACCES')).toBe('⚠️ 돌려 보기 기록을 못 읽어 받아들이는 기준을 안 봤다 — EACCES');
  });
});

describe('숫자줄', () => {
  it('늘어난 도우미 줄은 케이스(.spec.ts)가 아닌 파일의 순증가만 센다', () => {
    const 낸것 = ['40\t0\ttests/mkt/MKT-FN-001.spec.ts', '30\t5\ttests/mkt/helpers/login.helper.ts', '12\t2\ttests/mkt/pages/cart.page.ts', '-\t-\ttests/mkt/assets/a.png', '1\t9\ttests/mkt/pages/old.page.ts', ''].join('\n');
    expect(늘어난도우미줄(낸것)).toBe(25 + 10 - 8);
    expect(늘어난도우미줄('0\t7\ttests/mkt/a.ts')).toBe(-7);
    expect(늘어난도우미줄('')).toBe(0);
  });

  it('오류 삼키기는 빈 catch 와 .catch(() => {}) 를 센다', () => {
    const 글 = ['try { a(); } catch {}', 'try { a(); } catch (e) { }', 'await p.catch(() => {});', 'await p.catch(() => undefined);', 'await p.catch((e) => console.log(e));', 'try { a(); } catch (e) { throw e; }'].join('\n');
    expect(오류삼킨수([글])).toBe(4);
    expect(오류삼킨수([])).toBe(0);
  });

  it('한 줄로 쓰고 못 센 칸은 알 수 없음이다', () => {
    expect(숫자줄(27, 1, 3)).toBe('숫자: 늘어난 도우미 줄 27 · 오류 삼키기 1 · 돌려 보기 바퀴 3');
    expect(숫자줄(null, 0, null)).toBe('숫자: 늘어난 도우미 줄 알 수 없음 · 오류 삼키기 0 · 돌려 보기 바퀴 알 수 없음');
  });

  it('숫자줄만들기는 git numstat · 바뀐 tests 파일 글 · 바퀴로 만든다', () => {
    const 받은: string[][] = [];
    const 줄 = 숫자줄만들기({
      깃: (인자) => (받은.push(인자), { ok: true, 낸것: '10\t0\ttests/mkt/helpers/a.ts\n5\t0\ttests/mkt/MKT-FN-001.spec.ts' }),
      기준: 'abc123',
      폴더: 'mkt',
      바뀐: ['tests/mkt/helpers/a.ts', 'tests/mkt/MKT-FN-001.spec.ts', 'docs/cases/mkt.md'],
      읽기: (f) => (f.endsWith('a.ts') ? 'try {} catch {}' : 'x.catch(() => {})'),
      시도: 시도({ A: 'pass' }, 4),
    });
    expect(줄).toBe('숫자: 늘어난 도우미 줄 10 · 오류 삼키기 2 · 돌려 보기 바퀴 4');
    expect(받은[0]).toContain('abc123...HEAD');
    expect(받은[0]).toContain('tests/mkt');
    expect(숫자줄만들기({ 깃: () => ({ ok: false, 낸것: '' }), 기준: 'a', 폴더: 'm', 바뀐: [], 읽기: () => '', 시도: null })).toBe('숫자: 늘어난 도우미 줄 알 수 없음 · 오류 삼키기 0 · 돌려 보기 바퀴 알 수 없음');
  });
});

describe('돌려보기싣는손', () => {
  const 만들기 = (값: 돌려보기결과 | null) => {
    const 받은: Record<string, unknown>[] = [];
    const 손 = 돌려보기싣는손({ 단계: async () => undefined, 끝내기: async (몸) => void 받은.push(몸) }, () => 값);
    return { 손, 받은 };
  };

  it('DONE 끝내기의 result 에 trials 를 더한다 — 있던 result 칸은 그대로다', async () => {
    const 값 = 시도({ A: 'pass' }, 2);
    const { 손, 받은 } = 만들기(값);
    await 손.끝내기({ status: 'DONE', prUrl: 'p', result: { diffs: [] } });
    await 손.끝내기({ status: 'DONE', prUrl: 'p' });
    expect(받은).toEqual([
      { status: 'DONE', prUrl: 'p', result: { diffs: [], trials: 값 } },
      { status: 'DONE', prUrl: 'p', result: { trials: 값 } },
    ]);
  });

  it('업로드 거절 · 중단에도 싣고, FAILED 이거나 못 읽었으면(null) 몸을 그대로 넘긴다', async () => {
    const 값 = 시도({ A: 'pass' });
    const a = 만들기(값);
    await a.손.끝내기({ status: 'STOPPED', stopReason: 'REJECTED', error: '거절 이유' });
    await a.손.끝내기({ status: 'STOPPED', stopReason: 'LIMIT' });
    await a.손.끝내기({ status: 'FAILED', error: '자식을 못 띄웠다' });
    const b = 만들기(null);
    await b.손.끝내기({ status: 'DONE', prUrl: 'p' });
    await b.손.끝내기({ status: 'STOPPED', stopReason: 'USER' });
    const 빈 = 시도({}, 0);
    const c = 만들기(빈);
    await c.손.끝내기({ status: 'STOPPED', stopReason: 'TIMEOUT' });
    await c.손.끝내기({ status: 'DONE', prUrl: 'p' });
    expect(a.받은).toEqual([
      { status: 'STOPPED', stopReason: 'REJECTED', error: '거절 이유', result: { trials: 값 } },
      { status: 'STOPPED', stopReason: 'LIMIT', result: { trials: 값 } },
      { status: 'FAILED', error: '자식을 못 띄웠다' },
    ]);
    expect(b.받은).toEqual([{ status: 'DONE', prUrl: 'p' }, { status: 'STOPPED', stopReason: 'USER' }]);
    expect(c.받은).toEqual([{ status: 'STOPPED', stopReason: 'TIMEOUT' }, { status: 'DONE', prUrl: 'p', result: { trials: 빈 } }]);
  });
});

describe('기록싣는손', () => {
  it('결과 폴더의 실행 기록을 업로드 거절에 싣고, 기록이 없는 폴더면 싣지 않는다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'accept-tree-'));
    const 있음 = mkdtempSync(join(tmpdir(), 'accept-trials-'));
    const 없음 = mkdtempSync(join(tmpdir(), 'accept-none-'));
    const 시험 = { projectName: 'desktop', status: 'expected', results: [{ duration: 5, attachments: [] }] };
    writeFileSync(join(있음, 'gate3-final-1.json'), JSON.stringify({ config: { workers: 1 }, stats: { startTime: '2026-12-19T09:00:00.000Z' }, suites: [{ file: 'mkt/MKT-FN-001.spec.ts', specs: [{ tests: [시험] }] }] }));
    const 받은: Record<string, unknown>[] = [];
    const 원손 = { 단계: async () => undefined, 끝내기: async (몸: Record<string, unknown>) => void 받은.push(몸) };
    await 기록싣는손(원손, { 임시: 있음, 트리 }).끝내기({ status: 'STOPPED', stopReason: 'REJECTED', error: '거절 이유' });
    await 기록싣는손(원손, { 임시: 없음, 트리 }).끝내기({ status: 'STOPPED', stopReason: 'USER' });
    expect(받은[0]).toMatchObject({ status: 'STOPPED', stopReason: 'REJECTED', error: '거절 이유', result: { trials: { rounds: 1, cases: { 'MKT-FN-001': { last: 'pass' } } } } });
    expect(받은[1]).toEqual({ status: 'STOPPED', stopReason: 'USER' });
  });
});
