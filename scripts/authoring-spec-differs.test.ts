// 완료 보고 result.specDiffers 만들기 — 기준 안 표시만 · 앱 · 게임 · 웹 기록(API 도 웹 기록) · 비밀번호 가림 · DONE 에만 싣는 손 · 진행 신호 목록과 사진 한 번 업로드
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 다름파일, 또Fail다름이름, 이어받은다름파일 } from './authoring-app-differs.js';
import type { 보고손 } from './authoring-io.js';
import { 빨강줄적기 } from './authoring-proc-rerun.js';
import { 진행다름모양검사 } from '../apps/admin/src/authoring/specDiffers.js';
import { 다름목록만들기, 다름싣는손, 진행다름목록, 진행다름바이트, 진행다름잇기 } from './authoring-spec-differs.js';

let 폴더 = '';
afterEach(() => rmSync(폴더, { recursive: true, force: true }));

const 표 = [
  '## 요구사항',
  '',
  '| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |',
  '|---|---|---|---|---|---|---|---|---|',
  '| 1 | 정상 | N1 | 로그인 상태 | 저장 | 닉네임이 저장된다 | MDA-REQ-001 | MDA-FN-001 | 2026-12-14 |',
  '| 2 | 정상 | N1 | 로그인 상태 | 저장 | 홈이 노출된다 | MDA-REQ-002 | MDA-FN-002 | 2026-12-14 |',
  '| 3 | 정상 | N1 | 로그인 상태 | 목록 | 목록이 노출된다 | MDA-REQ-003 · 보류 — 3번 Fail | MDA-FN-003 | 2026-12-14 |',
  '| 4 | 정상 | N1 | 로그인 상태 | 저장 | 저장된다 | MDA-REQ-004 | MDA-FN-004 | 2026-12-14 |',
  '| 5 | 정상 | N1 | 로그인 상태 | 저장 | 저장된다 | MDA-REQ-005 | MDA-FN-005 | 2026-12-14 |',
  '| 6 | 정상 | N1 | 로그인 상태 | 저장 | 저장된다 | MDA-REQ-006 | MDA-FN-006 | 2026-12-14 |',
].join('\n');
const 줄 = (tcId: string, 오류: string | null) => ({ 파일: 'mda/MDA-TP-001.spec.ts', tcId, 수정: 1, 오류, 실행: 1 });

function 자리만들기(): { 결과폴더: string; 트리: string } {
  폴더 = mkdtempSync(join(tmpdir(), 'spec-differs-'));
  const [결과폴더, 트리] = [join(폴더, 'gate3'), join(폴더, 'tree')];
  mkdirSync(결과폴더, { recursive: true });
  mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
  writeFileSync(join(트리, 'docs', 'cases', 'MDA.md'), 표);
  const 케이스들 = ['001', '002', '003', '004', '005', '006'].map((n) => `MDA-FN-${n}`);
  mkdirSync(dirname(join(트리, 'tests', 'mda', 'x')), { recursive: true });
  writeFileSync(join(트리, 'tests', 'mda', 'MDA-TP-001.spec.ts'), [
    "import { defineCase, defineProcedure, test } from '@platform/kit';",
    ...케이스들.map((t, i) => `const c${String(i)} = defineCase({ tcId: '${t}', name: '${t}', platforms: ['android'], precondition: [], params: null, expected: null });`),
    `export const procedure = defineProcedure({ procId: 'MDA-TP-001', name: '흐름', platforms: ['android'], precondition: [], cases: [${케이스들.map((_, i) => `c${String(i)}`).join(', ')}] });`,
    'test(procedure, async () => undefined);',
  ].join('\n'));
  return { 결과폴더, 트리 };
}

describe('다름목록만들기', () => {
  it('가장 늦은 판정이 확인 문장 Fail 이고 출처가 기획서 항목인 표시만 그 첫 줄과 함께 싣는다. 앱 · 게임 · 웹 기록을 다 보고 비밀번호는 가린다', () => {
    const { 결과폴더, 트리 } = 자리만들기();
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-001', '검증 실패: 닉네임 20자 (기대 20 · 화면 pw-9988)\n    at x.spec.ts:3'), 줄('MDA-FN-002', 'TimeoutError: 30000ms exceeded'), 줄('MDA-FN-003', '검증 실패: 목록')]);
    빨강줄적기(결과폴더, 'gate3-web', [줄('MDA-FN-004', 'Error: 검증 실패: 웹 저장'), 줄('MDA-FN-005', '검증 실패: 앞 Fail'), 줄('MDA-FN-005', null)]);
    writeFileSync(다름파일(결과폴더), ['MDA-FN-001 글자 수가 다르다', 'MDA-FN-002', 'MDA-FN-003', 'MDA-FN-004', 'MDA-FN-005', 'MDA-FN-006'].join('\n') + '\n');
    expect(다름목록만들기(결과폴더, 트리, ['pw-9988'])).toEqual([
      { tcId: 'MDA-FN-001', statement: '검증 실패: 닉네임 20자 (기대 20 · 화면 ********)' },
      { tcId: 'MDA-FN-004', statement: 'Error: 검증 실패: 웹 저장' },
    ]);
  });

  it('웹 · API 기록은 tcId 없이 파일 이름이 케이스 번호다. 그 이름으로 표시와 잇는다', () => {
    const { 결과폴더, 트리 } = 자리만들기();
    writeFileSync(join(트리, 'docs', 'cases', 'MDW.md'), [...표.split('\n').slice(0, 4), '| 1 | 정상 | N1 | 로그인 상태 | 저장 | 저장 알림이 보인다 | MDW-REQ-001 | MDW-FN-001 | 2026-12-20 |'].join('\n'));
    mkdirSync(join(트리, 'tests', 'mdw'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mdw', 'MDW-FN-001.spec.ts'), "import { defineCase, test } from '@platform/kit';\nexport const spec = defineCase({ tcId: 'MDW-FN-001', name: '저장', precondition: [], params: null, expected: null });\ntest(spec, async () => undefined);\n");
    빨강줄적기(결과폴더, 'gate3-web', [{ 파일: 'mdw/MDW-FN-001.spec.ts', tcId: null, 수정: 1, 오류: 'Error: 검증 실패: 저장 알림이 보인다', 실행: 1 }]);
    writeFileSync(다름파일(결과폴더), 'MDW-FN-001\n');
    expect(다름목록만들기(결과폴더, 트리, [])).toEqual([{ tcId: 'MDW-FN-001', statement: 'Error: 검증 실패: 저장 알림이 보인다' }]);
  });

  it('표시 파일이 없으면 빈 목록이다', () => {
    const { 결과폴더, 트리 } = 자리만들기();
    expect(다름목록만들기(결과폴더, 트리, [])).toEqual([]);
  });

  it('앞 작성에서 이어받은 표시는 이번에 실행하지 않았어도 그 작성이 남긴 문장 · 화면 글로 싣는다. 다시 실행했으면 이번 기록으로, 표시를 삭제했으면 싣지 않는다', () => {
    const { 결과폴더, 트리 } = 자리만들기();
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-004', '검증 실패: 최종 확인에서 다시 실행했다')]);
    writeFileSync(이어받은다름파일(결과폴더), ['MDA-FN-001', 'MDA-FN-004'].join('\n') + '\n');
    const 이어받은 = new Map([
      ['MDA-FN-001', { statement: '검증 실패: 닉네임 (기대 20 · 화면 pw-9988)', screen: '닉네임 · 저장' }],
      ['MDA-FN-004', { statement: '검증 실패: 앞 작성 문장' }],
      ['MDA-FN-005', { statement: '검증 실패: 표시를 삭제한 것' }],
    ]);
    expect(다름목록만들기(결과폴더, 트리, ['pw-9988'], { 이어받은 })).toEqual([
      { tcId: 'MDA-FN-001', statement: '검증 실패: 닉네임 (기대 20 · 화면 ********)', screen: '닉네임 · 저장' },
      { tcId: 'MDA-FN-004', statement: '검증 실패: 최종 확인에서 다시 실행했다' },
    ]);
  });

  it('Fail 순간 화면 글은 받은 함수로 읽어 앞에서부터 상한 건수까지만 싣는다', () => {
    const { 결과폴더, 트리 } = 자리만들기();
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-001', '검증 실패: 닉네임'), 줄('MDA-FN-004', '검증 실패: 저장'), 줄('MDA-FN-005', '검증 실패: 저장')]);
    writeFileSync(다름파일(결과폴더), ['MDA-FN-001', 'MDA-FN-004', 'MDA-FN-005'].join('\n') + '\n');
    const 화면 = vi.fn((x: { tcId: string | null }) => (x.tcId === 'MDA-FN-004' ? undefined : `${x.tcId ?? ''} 화면`));
    expect(다름목록만들기(결과폴더, 트리, [], { 화면, 화면건수: 2 })).toEqual([
      { tcId: 'MDA-FN-001', statement: '검증 실패: 닉네임', screen: 'MDA-FN-001 화면' },
      { tcId: 'MDA-FN-004', statement: '검증 실패: 저장' },
      { tcId: 'MDA-FN-005', statement: '검증 실패: 저장' },
    ]);
    expect(화면).toHaveBeenCalledTimes(2);
  });

  it('네 가지 확인 전에 명령이 먼저 빼는 것(화면 값을 못 읽은 Fail · 배운 값만 근거)은 싣지 않는다. 게임 미션의 Error: 앞말은 기준 안이다', () => {
    const { 결과폴더, 트리 } = 자리만들기();
    const 자료 = join(폴더, 'data');
    mkdirSync(자료, { recursive: true });
    writeFileSync(join(자료, 'prd-current.json'), JSON.stringify({ items: [{ reqId: 'MDA-REQ-006', text: '저장된다', basis: [{ from: '화면', quote: '저장됨' }], status: 'NEEDS_CHECK' }] }));
    빨강줄적기(결과폴더, 'gate3-game', [
      { ...줄('MDA-FN-001', 'Error: 검증 실패: 미션이 완료된다 (기대 "완료" · 화면 "진행 중")'), 이유: '값이 다름' },
      { ...줄('MDA-FN-002', '검증 실패: 문이 열린다 (기대 "열림" · 화면 "[GM] tp")'), 이유: '준비 명령 글을 읽음' },
      줄('MDA-FN-006', '검증 실패: 저장된다 (기대 "저장됨" · 화면 "저장")'),
    ]);
    writeFileSync(다름파일(결과폴더), 'MDA-FN-001\nMDA-FN-002\nMDA-FN-006\n');
    expect(다름목록만들기(결과폴더, 트리, [], { 자료 })).toEqual([{ tcId: 'MDA-FN-001', statement: 'Error: 검증 실패: 미션이 완료된다 (기대 "완료" · 화면 "진행 중")' }]);
  });

  it('케이스를 삭제했거나 번호를 변경했으면 표시와 옛 Fail 줄이 남아도 싣지 않는다', () => {
    const { 결과폴더, 트리 } = 자리만들기();
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-001', '검증 실패: 닉네임'), 줄('MDA-FN-007', '검증 실패: 프로시저에서 삭제한 케이스'), { ...줄('MDA-FN-008', '검증 실패: 파일째 삭제한 케이스'), 파일: 'mda/MDA-TP-002.spec.ts' }]);
    writeFileSync(다름파일(결과폴더), 'MDA-FN-001\n');
    writeFileSync(join(결과폴더, 또Fail다름이름), 'MDA-FN-007 수정한 뒤 같은 확인 문장이 또 Fail: 검증 실패: 프로시저에서 삭제한 케이스\nMDA-FN-008 수정한 뒤 같은 확인 문장이 또 Fail: 검증 실패: 파일째 삭제한 케이스\n');
    expect(다름목록만들기(결과폴더, 트리, [])).toEqual([{ tcId: 'MDA-FN-001', statement: '검증 실패: 닉네임' }]);
  });
});

describe('다름싣는손', () => {
  const 손만들기 = () => {
    const 끝내기 = vi.fn(async (_몸: Record<string, unknown>) => {});
    return { 손: { 끝내기 } as unknown as 보고손, 끝내기 };
  };

  it('DONE 끝내기에만 result.specDiffers 를 더하고, 목록이 비면 몸을 그대로 보낸다', async () => {
    const { 결과폴더, 트리 } = 자리만들기();
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-001', '검증 실패: 닉네임')]);
    writeFileSync(다름파일(결과폴더), 'MDA-FN-001\n');
    const { 손, 끝내기 } = 손만들기();
    const 실은 = 다름싣는손(손, () => ({ 결과폴더, 트리, 비밀: [] }));
    await 실은.끝내기({ status: 'DONE', result: { held: [] } });
    await 실은.끝내기({ status: 'FAILED', error: '가' });
    expect(끝내기.mock.calls.map((c) => c[0])).toEqual([
      { status: 'DONE', result: { held: [], specDiffers: [{ tcId: 'MDA-FN-001', statement: '검증 실패: 닉네임' }] } },
      { status: 'FAILED', error: '가' },
    ]);

    rmSync(다름파일(결과폴더));
    await 실은.끝내기({ status: 'DONE' });
    expect(끝내기.mock.calls.at(-1)![0]).toEqual({ status: 'DONE' });
  });
});

describe('진행다름잇기', () => {
  it('지금까지의 표시를 완료 보고와 같은 기준으로 싣고 커버하는 요구사항 번호를 붙인다. 화면 글은 싣지 않고 실을 것이 없으면 칸을 싣지 않는다', () => {
    const { 결과폴더, 트리 } = 자리만들기();
    const 진행 = 진행다름잇기(() => ({ 결과폴더, 트리, 비밀: ['pw-9988'], 선택: { 화면: () => '화면 글' } }));
    expect(진행.재기()).toBeUndefined();
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-001', '검증 실패: 닉네임 20자 (기대 20 · 화면 pw-9988)'), 줄('MDA-FN-002', 'TimeoutError: 30000ms exceeded')]);
    writeFileSync(다름파일(결과폴더), 'MDA-FN-001\nMDA-FN-002\n');
    expect(진행.재기()).toEqual([{ tcId: 'MDA-FN-001', statement: '검증 실패: 닉네임 20자 (기대 20 · 화면 ********)', reqs: ['MDA-REQ-001'] }]);
  });

  it('목록에 처음 든 케이스만 사진을 한 번 업로드하고 차례로 보낸다. 기다리기는 업로드가 모두 완료될 때까지 기다리고 업로드 오류로 던지지 않는다', async () => {
    const { 결과폴더, 트리 } = 자리만들기();
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-001', '검증 실패: 닉네임'), 줄('MDA-FN-004', '검증 실패: 저장')]);
    writeFileSync(다름파일(결과폴더), 'MDA-FN-001\n');
    const 끝들: ((오류?: Error) => void)[] = [];
    const 보내기 = vi.fn((_목록: readonly { tcId: string }[]) => new Promise<string[]>((풀림, 거절) => void 끝들.push((오류) => (오류 === undefined ? 풀림([]) : 거절(오류)))));
    const 알림 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const 진행 = 진행다름잇기(() => ({ 결과폴더, 트리, 비밀: [] }), 보내기);
    진행.재기();
    진행.재기();
    writeFileSync(다름파일(결과폴더), 'MDA-FN-001\nMDA-FN-004\n');
    진행.재기();
    let 완료 = false;
    const 기다림 = 진행.기다리기().then(() => void (완료 = true));
    const 한숨 = () => new Promise((r) => setTimeout(r, 0));
    await 한숨();
    expect(보내기.mock.calls.map((c) => c[0].map((d) => d.tcId))).toEqual([['MDA-FN-001']]);
    끝들[0]!();
    await 한숨();
    expect(보내기.mock.calls.map((c) => c[0].map((d) => d.tcId))).toEqual([['MDA-FN-001'], ['MDA-FN-004']]);
    expect(완료).toBe(false);
    끝들[1]!(new Error('연결이 끊겼다'));
    await 기다림;
    expect(완료).toBe(true);
    expect(알림).toHaveBeenCalledTimes(1);
    알림.mockRestore();
  });

  it('목록을 만들다 오류가 나면 칸을 싣지 않고 던지지 않는다. 같은 오류는 한 번만 알린다', () => {
    const 알림 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const 진행 = 진행다름잇기(() => {
      throw new Error('표시 파일을 못 읽었다');
    });
    expect(진행.재기()).toBeUndefined();
    expect(진행.재기()).toBeUndefined();
    expect(알림).toHaveBeenCalledTimes(1);
    알림.mockRestore();
  });
});

describe('진행다름목록', () => {
  it('신호 본문 상한을 넘지 않게 앞에서부터 바이트 상한까지만 싣고 서버 모양 검사를 통과한다', () => {
    const { 트리 } = 자리만들기();
    const 목록 = Array.from({ length: 500 }, (_, i) => ({ tcId: `MDA-FN-${String(i + 1).padStart(3, '0')}`, statement: '가'.repeat(1000) }));
    const 실은 = 진행다름목록(목록, 트리);
    expect(실은.length).toBeGreaterThan(0);
    expect(실은.length).toBeLessThan(500);
    expect(Buffer.byteLength(JSON.stringify(실은))).toBeLessThanOrEqual(진행다름바이트);
    expect(진행다름모양검사(실은)).not.toBeNull();
    expect(실은[0]).toEqual({ tcId: 'MDA-FN-001', statement: '가'.repeat(1000), reqs: ['MDA-REQ-001'] });
  });
});
