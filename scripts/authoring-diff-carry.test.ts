// 기획서와 다름 이어받기 — 빌드 · 기획서 문장 · 케이스 조각이 그대로인 것만 넘기기 · 넘길 목록 규칙 · 화면 글 가림 · 사진 업로드
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 구간, 선언, 절차, 프로시저글 } from '../apps/admin/src/catalog/procedure-fixture.js';
import { WEB_SCREEN_FILE } from '../packages/kit/src/runtime/webEvidence.js';
import { 다름파일, 이어받은다름파일 } from './authoring-app-differs.js';
import {
  기획서해시,
  넘긴다름쓰기,
  넘긴다름읽기,
  넘길다름들,
  다름가림,
  다름넘기기,
  다름사진보내기,
  다름이어받기,
  다름쓰는작성,
  다름화면읽개,
  지금도맞는이어받은,
  케이스해시들,
  type 넘긴다름,
} from './authoring-diff-carry.js';
import { 케이스해시 } from './authoring-file-times.js';
import { 빨강줄적기 } from './authoring-proc-rerun.js';
import { 늦은빨강줄들 } from './authoring-spec-differs.js';

let 폴더 = '';
afterEach(() => {
  rmSync(폴더, { recursive: true, force: true });
  vi.restoreAllMocks();
});

const 번호들 = ['001', '002', '003', '004', '005'];
const 표 = [
  '## 요구사항',
  '',
  '| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |',
  '|---|---|---|---|---|---|---|---|---|',
  ...번호들.map((n) => `| ${n} | 정상 | N1 | 로그인 상태 | 저장 | 저장된다 | MDA-REQ-${n} | MDA-FN-${n} | 2026-12-14 |`),
].join('\n');
const 문장 = new Map(번호들.map((n) => [`MDA-REQ-${n}`, `요구사항 ${n} 문장`]));
const 케이스글 = (둘째 = '본문에 501자를 넣는다', 뒤 = ''): string =>
  프로시저글(번호들.map((n, i) => (i === 1 ? 구간(`c${n}`, 둘째) : 구간(`c${n}`, `${n} 단계`))).join('') + 뒤, {
    선언들: 번호들.map((n) => 선언(`c${n}`, `MDA-FN-${n}`)).join(''),
    cases: `[${번호들.map((n) => `c${n}`).join(', ')}]`,
    procId: 'MDA-TP-001',
  });

function 자리만들기() {
  폴더 = mkdtempSync(join(tmpdir(), 'diff-carry-'));
  const [바탕, 결과폴더, 트리] = [join(폴더, 'work'), join(폴더, 'gate3'), join(폴더, 'tree')];
  const 케이스폴더 = join(트리, 'tests', 'mda');
  for (const p of [바탕, 결과폴더, 케이스폴더, join(트리, 'docs', 'cases')]) mkdirSync(p, { recursive: true });
  writeFileSync(join(트리, 'docs', 'cases', 'MDA.md'), 표);
  writeFileSync(join(케이스폴더, 'MDA-TP-001.spec.ts'), 케이스글());
  return { 바탕, 결과폴더, 트리, 케이스폴더, 접두사: 'MDA', 빌드: '41', 문장 };
}

const 내용표 = (자리: ReturnType<typeof 자리만들기>, 표: Record<string, [string, number]>) => writeFileSync(join(자리.결과폴더, 'file-times.json'), JSON.stringify(표));

const 저장줄 = (자리: ReturnType<typeof 자리만들기>, tcId: string, 덧: Partial<넘긴다름> = {}): 넘긴다름 => ({
  tcId,
  statement: `검증 실패: ${tcId} 값`,
  build: 자리.빌드,
  prd: 기획서해시([`MDA-REQ-${tcId.slice(-3)}`], 문장)!,
  case: 케이스해시들(자리.케이스폴더).get(tcId)!,
  ...덧,
});

describe('기획서해시', () => {
  it('출처 칸의 요구사항 번호를 모아 정렬해 그 문장과 함께 해시한다. 번호가 없거나 지금 기획서에 없는 번호가 있으면 null', () => {
    const 둘 = 기획서해시(['MDA-REQ-002 · MDA-REQ-001'], 문장);
    expect(둘).toBe(기획서해시(['MDA-REQ-001', 'MDA-REQ-002 · MDA-REQ-001'], 문장));
    expect(둘).not.toBe(기획서해시(['MDA-REQ-001 · MDA-REQ-002'], new Map([...문장, ['MDA-REQ-002', '변경한 문장']])));
    expect(기획서해시(['화면 관찰'], 문장)).toBeNull();
    expect(기획서해시(['MDA-REQ-001 · MDA-REQ-009'], 문장)).toBeNull();
  });
});

describe('다름이어받기', () => {
  it('빌드 · 기획서 문장 · 그 케이스 조각이 모두 그대로인 것만 이어받은 표시 파일에 적는다. 같은 프로시저의 다른 케이스를 수정한 것은 상관없다', () => {
    const 자리 = 자리만들기();
    넘긴다름쓰기(자리.바탕, 'MDA', [
      저장줄(자리, 'MDA-FN-001', { statement: '검증 실패: 닉네임 (기대 20 · 화면 21)', screen: '닉네임 · 저장' }),
      저장줄(자리, 'MDA-FN-002'),
      저장줄(자리, 'MDA-FN-003', { build: '40' }),
      저장줄(자리, 'MDA-FN-004', { prd: 'x' }),
    ]);
    writeFileSync(join(자리.케이스폴더, 'MDA-TP-001.spec.ts'), 케이스글('본문에 502자를 넣는다'));
    const { 넘김, 안넘김 } = 다름이어받기(자리, 5000);
    expect([...넘김.이어받은.keys()]).toEqual(['MDA-FN-001']);
    expect(넘김.시작).toBe(5000);
    expect(안넘김).toBe(3);
    expect(readFileSync(이어받은다름파일(자리.결과폴더), 'utf8')).toBe('MDA-FN-001 앞 작성이 정한 기획서와 다름 · 검증 실패: 닉네임 (기대 20 · 화면 21)\n');
  });

  it('구간을 못 가르는 프로시저 파일의 케이스는 이어받지 않는다. 케이스 글을 비교할 수 없다', () => {
    const 자리 = 자리만들기();
    넘긴다름쓰기(자리.바탕, 'MDA', [저장줄(자리, 'MDA-FN-001')]);
    writeFileSync(join(자리.케이스폴더, 'MDA-TP-001.spec.ts'), 케이스글(undefined, 절차('마지막 케이스 뒤 단계')));
    expect(다름이어받기(자리).넘김.이어받은.size).toBe(0);
  });

  it('이어받을 것이 없으면 앞 시도가 남긴 이어받은 표시 파일을 삭제한다', () => {
    const 자리 = 자리만들기();
    writeFileSync(이어받은다름파일(자리.결과폴더), 'MDA-FN-001 앞 시도\n');
    넘긴다름쓰기(자리.바탕, 'MDA', [저장줄(자리, 'MDA-FN-001', { build: '40' })]);
    expect(다름이어받기(자리).안넘김).toBe(1);
    expect(existsSync(이어받은다름파일(자리.결과폴더))).toBe(false);
  });
});

describe('넘길다름들', () => {
  it('이번에 다시 확인한 표시는 지금 값으로, 이어받고 실행하지 않은 것은 그대로 넘긴다. Pass 로 변경된 것 · 기록 없는 표시 · 시작 전 기록만 있는 표시는 넘기지 않는다', () => {
    const 자리 = 자리만들기();
    const 앞 = 저장줄(자리, 'MDA-FN-002', { screen: '앞 화면' });
    const 넘김 = { ...자리, 시작: 100, 이어받은: new Map([['MDA-FN-002', 앞]]) };
    writeFileSync(다름파일(자리.결과폴더), ['MDA-FN-001', 'MDA-FN-003', 'MDA-FN-004', 'MDA-FN-005'].join('\n') + '\n');
    writeFileSync(이어받은다름파일(자리.결과폴더), 'MDA-FN-002 앞 작성\n');
    const 줄 = (tcId: string, 오류: string | null, 실행: number) => ({ 파일: 'mda/MDA-TP-001.spec.ts', tcId, 수정: 1, 오류, 실행 });
    빨강줄적기(자리.결과폴더, 'gate3-app', [
      줄('MDA-FN-001', '검증 실패: 닉네임 pw-9988\n자세히', 150),
      줄('MDA-FN-003', null, 150),
      줄('MDA-FN-005', '검증 실패: 앞 시도', 50),
    ]);
    내용표(자리, { 'mda/MDA-TP-001.spec.ts': [케이스해시(케이스글()), 120] });
    expect(넘길다름들(넘김, ['pw-9988'], [])).toEqual([
      { tcId: 'MDA-FN-001', statement: '검증 실패: 닉네임 ********', build: '41', prd: 기획서해시(['MDA-REQ-001'], 문장), case: 케이스해시들(자리.케이스폴더).get('MDA-FN-001') },
      앞,
    ]);
  });

  it('Fail 뒤에 그 케이스 파일을 수정했으면 넘기지 않는다. 수정하고 실행을 다시 안 불렀거나 다른 케이스만 실행했으면 그 Fail 은 지금 케이스 것이 아니다', () => {
    const 자리 = 자리만들기();
    const 넘김 = { ...자리, 시작: 100, 이어받은: new Map<string, 넘긴다름>() };
    writeFileSync(다름파일(자리.결과폴더), 'MDA-FN-001\n');
    빨강줄적기(자리.결과폴더, 'gate3-app', [{ 파일: 'mda/MDA-TP-001.spec.ts', tcId: 'MDA-FN-001', 수정: 1, 오류: '검증 실패: 닉네임', 실행: 150 }]);
    내용표(자리, { 'mda/MDA-TP-001.spec.ts': [케이스해시(케이스글()), 120] });
    expect(넘길다름들(넘김, [], []).map((x) => x.tcId)).toEqual(['MDA-FN-001']);
    내용표(자리, { 'mda/MDA-TP-001.spec.ts': [케이스해시(케이스글()), 160] });
    expect(넘길다름들(넘김, [], [])).toEqual([]);
    내용표(자리, { 'mda/MDA-TP-001.spec.ts': [케이스해시(케이스글()), 120] });
    writeFileSync(join(자리.케이스폴더, 'MDA-TP-001.spec.ts'), 케이스글('본문에 502자를 넣는다'));
    expect(넘길다름들(넘김, [], [])).toEqual([]);
  });

  it('판정 줄의 파일 이름이 tests 밖을 가리키면 그 파일을 읽지 않고 넘기지 않는다', () => {
    const 자리 = 자리만들기();
    const 밖 = '../../outside.spec.ts';
    writeFileSync(join(폴더, 'outside.spec.ts'), 케이스글());
    writeFileSync(다름파일(자리.결과폴더), 'MDA-FN-001\n');
    빨강줄적기(자리.결과폴더, 'gate3-app', [{ 파일: 밖, tcId: 'MDA-FN-001', 수정: 1, 오류: '검증 실패: 닉네임', 실행: 150 }]);
    내용표(자리, { [밖]: [케이스해시(케이스글()), 120] });
    expect(넘길다름들({ ...자리, 시작: 100, 이어받은: new Map() }, [], [])).toEqual([]);
  });

  it('이어받고 다시 실행하지 않은 것도 이번 작성이 그 케이스를 수정 · 삭제했거나 출처 요구사항 줄을 삭제했으면 넘기지 않는다', () => {
    const 자리 = 자리만들기();
    const 이어받은 = new Map(['MDA-FN-002', 'MDA-FN-003', 'MDA-FN-004'].map((t) => [t, 저장줄(자리, t)] as const));
    writeFileSync(이어받은다름파일(자리.결과폴더), 'MDA-FN-002 앞\nMDA-FN-003 앞\nMDA-FN-004 앞\n');
    writeFileSync(join(자리.케이스폴더, 'MDA-TP-001.spec.ts'), 케이스글('본문에 502자를 넣는다'));
    writeFileSync(join(자리.트리, 'docs', 'cases', 'MDA.md'), 표.split('\n').filter((l) => !l.includes('MDA-FN-003')).join('\n'));
    const 넘김 = { ...자리, 시작: 100, 이어받은 };
    expect([...지금도맞는이어받은(넘김).keys()]).toEqual(['MDA-FN-004']);
    expect(넘길다름들(넘김, [], [])).toEqual([이어받은.get('MDA-FN-004')]);
  });

  it('출처 요구사항이 모두 화면에서 배우기만 한 확인 필요 항목인 표시는 넘기지 않고 이어받은 것도 싣지 않는다. 자료 폴더의 기획서로 본다', () => {
    const 자리 = 자리만들기();
    const 자료 = join(폴더, 'data');
    mkdirSync(자료, { recursive: true });
    writeFileSync(join(자료, 'prd-current.json'), JSON.stringify({ items: ['001', '002'].map((n) => ({ reqId: `MDA-REQ-${n}`, basis: [{ from: '화면', quote: '저장' }], status: 'NEEDS_CHECK' })) }));
    const 이어받은 = new Map([['MDA-FN-002', 저장줄(자리, 'MDA-FN-002')]]);
    writeFileSync(다름파일(자리.결과폴더), 'MDA-FN-001\n');
    writeFileSync(이어받은다름파일(자리.결과폴더), 'MDA-FN-002 앞\n');
    빨강줄적기(자리.결과폴더, 'gate3-app', [{ 파일: 'mda/MDA-TP-001.spec.ts', tcId: 'MDA-FN-001', 수정: 1, 오류: '검증 실패: 닉네임', 실행: 150 }]);
    내용표(자리, { 'mda/MDA-TP-001.spec.ts': [케이스해시(케이스글()), 120] });
    const 넘김 = { ...자리, 시작: 100, 이어받은 };
    expect(넘길다름들(넘김, [], []).map((x) => x.tcId)).toEqual(['MDA-FN-001', 'MDA-FN-002']);
    expect([...지금도맞는이어받은({ ...넘김, 자료 }).keys()]).toEqual([]);
    expect(넘길다름들({ ...넘김, 자료 }, [], [])).toEqual([]);
  });
});

describe('다름쓰는작성', () => {
  it('앱 · 게임 작성만 쓰고 fun QA · 웹 · API 는 쓰지 않는다', () => {
    const 경우: [string | undefined, boolean][] = [['APP', false], ['GAME', false], ['GAME', true], ['WEB', false], ['API', false], [undefined, false]];
    expect(경우.map(([종류, 펀QA]) => 다름쓰는작성(종류, 펀QA))).toEqual([true, true, false, false, false, false]);
  });
});

describe('다름넘기기', () => {
  it('끝날 때 넘길 목록을 저장한다. finally 에서 부르므로 가릴 값 계산이 실패해도 던지지 않고 저장본을 그대로 둔다', () => {
    const 자리 = 자리만들기();
    const 앞 = 저장줄(자리, 'MDA-FN-002');
    넘긴다름쓰기(자리.바탕, 'MDA', [앞]);
    writeFileSync(이어받은다름파일(자리.결과폴더), 'MDA-FN-002 앞 작성\n');
    const 넘김 = { ...자리, 시작: 100, 이어받은: new Map([['MDA-FN-002', 앞]]) };
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      다름넘기기(넘김, () => {
        throw new Error('계정 파일을 못 읽었다');
      }),
    ).not.toThrow();
    expect(넘긴다름읽기(자리.바탕, 'MDA')).toEqual([앞]);
    rmSync(이어받은다름파일(자리.결과폴더));
    다름넘기기(넘김, () => ({ 비밀: [], 가림: [] }));
    expect(넘긴다름읽기(자리.바탕, 'MDA')).toEqual([]);
  });
});

describe('넘긴다름쓰기 · 넘긴다름읽기', () => {
  it('접두사마다 한 파일로 쓰고 읽는다. 형식이 틀린 줄은 빼고 읽고, 경로 글자가 든 접두사는 거절한다', () => {
    const 자리 = 자리만들기();
    const 맞는 = 저장줄(자리, 'MDA-FN-001');
    넘긴다름쓰기(자리.바탕, 'MDA', [맞는]);
    expect(넘긴다름읽기(자리.바탕, 'MDA')).toEqual([맞는]);
    writeFileSync(join(자리.바탕, 'spec-differs', 'MDA.json'), JSON.stringify([맞는, { ...맞는, tcId: 'MDA-FN-002', build: 3 }, { ...맞는, tcId: 'MDA-FN-003', statement: '' }]));
    expect(넘긴다름읽기(자리.바탕, 'MDA')).toEqual([맞는]);
    expect(() => 넘긴다름쓰기(자리.바탕, '../MDA', [맞는])).toThrow(/파일 이름으로 못 쓴다/);
    expect(넘긴다름읽기(자리.바탕, '../MDA')).toEqual([]);
    expect(넘긴다름읽기(자리.바탕, 'MDO')).toEqual([]);
  });
});

describe('다름가림', () => {
  it('비밀번호에 시험 계정 이름을 더한다. 4자보다 짧은 이름은 화면의 다른 글까지 가리게 되어 뺀다', () => {
    expect(다름가림({ target: { loginId: 'tester01' }, accounts: [{ loginId: 'ab' }, { loginId: null }, { loginId: 'second' }] }, ['pw-9988'])).toEqual(['pw-9988', 'tester01', 'second']);
  });
});

function 화면자리(화면: string, 밖 = false, 게임 = false) {
  const 자리 = 자리만들기();
  const 회차 = 밖 ? join(폴더, 'outside') : join(자리.트리, 'artifacts', 'one');
  const 머리 = 게임 ? 'gate3-game' : 'gate3-app';
  mkdirSync(회차, { recursive: true });
  const 사진 = join(회차, '2.png');
  writeFileSync(사진, 'png 몸');
  writeFileSync(join(회차, 게임 ? 'game-tree.txt' : 'app-screen.xml'), 화면);
  const 단계 = { status: 'FAIL', screenshotPath: 사진, assertions: [{ statement: '닉네임이 20자다', status: 'FAIL', expected: 20, actual: 21 }] };
  const 첨부 = { name: 'platform-step', body: Buffer.from(JSON.stringify(단계)).toString('base64') };
  const 결과 = { file: 'mda/MDA-FN-001.spec.ts', specs: [{ tests: [{ projectName: 'android', status: 'unexpected', results: [{ duration: 1500, error: { message: '검증 실패: 닉네임' }, attachments: [첨부] }] }] }] };
  writeFileSync(join(자리.결과폴더, `${머리}-1.json`), JSON.stringify({ config: {}, stats: { startTime: new Date(1000).toISOString() }, suites: [결과] }));
  빨강줄적기(자리.결과폴더, 머리, [{ 파일: 'mda/MDA-FN-001.spec.ts', tcId: null, 수정: 1, 오류: '검증 실패: 닉네임', 실행: 2000 }]);
  return { ...자리, 사진, 늦은: 늦은빨강줄들(자리.결과폴더).get('MDA-FN-001')! };
}

describe('다름화면읽개', () => {
  it('앱 기록의 Fail 사진 옆 화면 글을 중복 없이 잇고 비밀번호 · 시험 계정 이름을 가린다', () => {
    const { 결과폴더, 트리, 늦은 } = 화면자리('<a text="tester01 님"/><a text="pw-9988"/><a text="tester01 님"/><a text="저장"/>');
    expect(다름화면읽개(결과폴더, 트리, ['pw-9988', 'tester01'])(늦은)).toEqual({ 사진: join('one', '2.png'), screen: '******** 님 · ******** · 저장' });
  });

  it('웹 기록은 PC · 휴대폰 기록을 모아 Fail 사진 옆 접근성 트리의 글을 읽는다. 사진이 없는 API Fail 은 싣지 않는다', () => {
    const 자리 = 자리만들기();
    const 회차 = join(자리.트리, 'artifacts', 'web');
    mkdirSync(회차, { recursive: true });
    const 사진 = join(회차, '3.png');
    writeFileSync(사진, 'png 몸');
    writeFileSync(join(회차, WEB_SCREEN_FILE), ['- heading "저장 완료" [level=1]', '- textbox "비밀번호": pw-9988'].join('\n'));
    const 단계 = { status: 'FAIL', screenshotPath: 사진, assertions: [{ statement: '저장 알림이 보인다', status: 'FAIL', expected: '저장됨', actual: '실패' }] };
    const 첨부 = { name: 'platform-step', body: Buffer.from(JSON.stringify(단계)).toString('base64') };
    const 시험 = (기기: string, 덧: object) => ({ projectName: 기기, status: 'unexpected', results: [{ duration: 1500, error: { message: 'Error: 검증 실패: 저장 알림이 보인다' }, ...덧 }] });
    const 묶음 = [
      { file: 'mdw/MDW-FN-001.spec.ts', specs: [{ tests: [{ projectName: 'desktop', status: 'expected', results: [{ duration: 900 }] }, 시험('mobile', { attachments: [첨부] })] }] },
      { file: 'mdi/MDI-FN-001.spec.ts', specs: [{ tests: [시험('desktop', {})] }] },
    ];
    writeFileSync(join(자리.결과폴더, 'gate3-final-1.json'), JSON.stringify({ config: {}, stats: { startTime: new Date(1000).toISOString() }, suites: 묶음 }));
    빨강줄적기(자리.결과폴더, 'gate3-web', [
      { 파일: 'mdw/MDW-FN-001.spec.ts', tcId: null, 수정: 1, 오류: 'Error: 검증 실패: 저장 알림이 보인다', 실행: 2000 },
      { 파일: 'mdi/MDI-FN-001.spec.ts', tcId: null, 수정: 1, 오류: 'Error: 검증 실패: 저장 알림이 보인다', 실행: 2000 },
    ]);
    const 늦은 = 늦은빨강줄들(자리.결과폴더);
    const 화면 = 다름화면읽개(자리.결과폴더, 자리.트리, ['pw-9988']);
    expect(화면(늦은.get('MDW-FN-001')!)).toEqual({ 사진: join('web', '3.png'), screen: '저장 완료 · 비밀번호 · ********' });
    expect(화면(늦은.get('MDI-FN-001')!)).toEqual({});
  });

  it('게임 기록은 Fail 사진 옆 오브젝트 목록의 글을 읽는다', () => {
    const { 결과폴더, 트리, 늦은 } = 화면자리(['장면 Lobby', '/Canvas/Name "tester01"', '/Canvas/Shop/Buy "구매"'].join('\n'), false, true);
    expect(다름화면읽개(결과폴더, 트리, ['tester01'])(늦은)).toEqual({ 사진: join('one', '2.png'), screen: '******** · 구매' });
  });

  it('화면 글은 서버 상한 1,000자로 자르고, 글이 없으면 사진만 준다', () => {
    const { 결과폴더, 트리, 늦은 } = 화면자리(`<a text="${'가'.repeat(1200)}"/>`);
    expect(다름화면읽개(결과폴더, 트리, [])(늦은).screen).toHaveLength(1000);
    writeFileSync(join(트리, 'artifacts', 'one', 'app-screen.xml'), '<a text=" "/>');
    expect(다름화면읽개(결과폴더, 트리, [])(늦은)).toEqual({ 사진: join('one', '2.png') });
  });

  it('자식이 쓴 기록의 사진 경로가 작업 트리 artifacts 밖이면 읽지 않고, 화면 파일이 링크면 따라가지 않는다', () => {
    const 밖 = 화면자리('<a text="밖의 글"/>', true);
    expect(다름화면읽개(밖.결과폴더, 밖.트리, [])(밖.늦은)).toEqual({});
    rmSync(폴더, { recursive: true, force: true });
    const 안 = 화면자리('<a text="링크 글"/>');
    const 화면파일 = join(안.트리, 'artifacts', 'one', 'app-screen.xml');
    writeFileSync(join(폴더, 'secret.xml'), '<a text="비밀"/>');
    rmSync(화면파일);
    symlinkSync(join(폴더, 'secret.xml'), 화면파일);
    expect(다름화면읽개(안.결과폴더, 안.트리, [])(안.늦은)).toEqual({ 사진: join('one', '2.png') });
  });
});

describe('다름사진보내기', () => {
  it('실을 케이스 가운데 이번 기록이 있는 것의 Fail 사진을 그 요청에 diff-<tcId>.png 로 업로드하고 못 보낸 것을 알려 준다', async () => {
    const { 결과폴더, 트리 } = 화면자리('<a text="저장"/>');
    const 보냄 = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, { status: 201 }));
    const 서버 = { 주소기지: 'http://admin:3000', 토큰: 't0k', 번호: 7 };
    const 화면 = 다름화면읽개(결과폴더, 트리, []);
    expect(await 다름사진보내기(서버, 결과폴더, 트리, [{ tcId: 'MDA-FN-001', statement: 's' }, { tcId: 'MDA-FN-002', statement: 's' }], 화면)).toEqual([]);
    expect(보냄).toHaveBeenCalledTimes(1);
    const [주소, 설정] = 보냄.mock.calls[0]!;
    expect(주소).toBe('http://admin:3000/api/authoring/requests/7/screenshots?name=diff-MDA-FN-001.png');
    expect(설정).toMatchObject({ method: 'POST', headers: { authorization: 'Bearer t0k', 'content-type': 'application/octet-stream' } });
    expect(Buffer.from(설정!.body as Uint8Array).toString()).toBe('png 몸');
    보냄.mockResolvedValueOnce(new Response(null, { status: 409 }));
    expect(await 다름사진보내기(서버, 결과폴더, 트리, [{ tcId: 'MDA-FN-001', statement: 's' }], 화면)).toEqual(['diff-MDA-FN-001.png: 409']);
  });
});
