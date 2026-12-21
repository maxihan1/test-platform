// 기획서와 다름 표시 검사 — 표시 파일 읽기 · 이번 대상 케이스로 옮기기(프로시저 · 옛 형태 · 보류) · 안내 줄
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import type { 돌린판 } from './authoring-gate3.js';
import { 다름말, 다름읽기, 다름케이스들, 다름파일, 다름표시거르기, 또Fail다름이름, 또Fail읽기, 또Fail적기, 맞대기다름들, 맞대기다름이름, 맞대기다름적기, 이어받은다름파일 } from './authoring-app-differs.js';
import { 빨강줄적기 } from './authoring-proc-rerun.js';

let 폴더 = '';
afterEach(() => rmSync(폴더, { recursive: true, force: true }));

describe('다름읽기', () => {
  it('파일이 없으면 빈 목록이고, 줄마다 첫 단어만 tcId 로 읽는다 — 빈 줄 · 메모는 걸러 낸다', () => {
    폴더 = mkdtempSync(join(tmpdir(), 'app-differs-'));
    expect(다름읽기(폴더)).toEqual(new Set());
    writeFileSync(다름파일(폴더), 'MTA-FN-001 글자 수 한도가 다르다\n\n  MTA-FN-002  \nMTA-FN-001\n');
    expect(다름읽기(폴더)).toEqual(new Set(['MTA-FN-001', 'MTA-FN-002']));
  });

  it('앞 작성에서 이어받은 표시 파일도 합쳐 읽는다', () => {
    폴더 = mkdtempSync(join(tmpdir(), 'app-differs-'));
    writeFileSync(이어받은다름파일(폴더), 'MTA-FN-003 앞 작성(뿌리 16423번)에서 기획서와 다름: 검증 실패: 닉네임\n');
    writeFileSync(다름파일(폴더), 'MTA-FN-001\n');
    expect(다름읽기(폴더)).toEqual(new Set(['MTA-FN-001', 'MTA-FN-003']));
  });
});

describe('다름케이스들', () => {
  const 대상 = { 'm/MTA-TP-001.spec.ts': 10, 'm/MTA-FN-050.spec.ts': 10 };
  const 목록 = (f: string) => (f === 'm/MTA-TP-001.spec.ts' ? ['MTA-FN-001', 'MTA-FN-002'] : null);
  const 보류없음 = () => new Set<string>();
  const 빨간판 = (시작: number, 빨강: boolean): 돌린판 => ({ 기록: `gate3-app-${시작}.json`, 시작, 느림: false, 끝: false, 상태들: [빨강 ? 'unexpected' : 'expected'], 시간들: [1], 오류: null });
  const 판들 = new Map([['m/MTA-FN-050.spec.ts', [빨간판(1, true)]]]);

  it('프로시저는 든 케이스 번호로, 옛 형태 파일은 파일 이름으로 이번 대상에서 찾는다', () => {
    expect(다름케이스들(new Set(['MTA-FN-002', 'MTA-FN-050', 'MTA-FN-999']), 대상, 목록, 보류없음, 판들)).toEqual([
      { 파일: 'm/MTA-TP-001.spec.ts', tcId: 'MTA-FN-002', 오류: '기획서와 다름 표시' },
      { 파일: 'm/MTA-FN-050.spec.ts', tcId: null, 오류: '기획서와 다름 표시' },
    ]);
    expect(다름케이스들(new Set(), 대상, 목록, 보류없음, 판들)).toEqual([]);
  });

  it('이번 대상이 아닌 파일 · 보류로 돌린 케이스는 안 센다', () => {
    const 보류 = (f: string) => new Set(f === 'm/MTA-TP-001.spec.ts' ? ['MTA-FN-002'] : ['MTA-FN-050']);
    expect(다름케이스들(new Set(['MTA-FN-002', 'MTA-FN-050']), 대상, 목록, 보류, 판들)).toEqual([]);
    expect(다름케이스들(new Set(['MTA-FN-002']), {}, 목록, 보류없음, 판들)).toEqual([]);
  });
});

describe('다름케이스들 — 옛 형태 파일', () => {
  const 대상 = { 'm/MTA-FN-050.spec.ts': 10 };
  const 판 = (시작: number, 빨강: boolean): 돌린판 => ({ 기록: `gate3-app-${시작}.json`, 시작, 느림: false, 끝: false, 상태들: [빨강 ? 'unexpected' : 'expected'], 시간들: [1], 오류: null });
  const 부르기 = (판들: Map<string, 돌린판[]>) => 다름케이스들(new Set(['MTA-FN-050']), 대상, () => null, () => new Set<string>(), 판들);

  it('가장 늦은 기록이 빨갈 때만 멈춘 것으로 센다 — 안 돈 파일 · 초록으로 바뀐 파일은 한 번 더 돈다', () => {
    expect(부르기(new Map())).toEqual([]);
    expect(부르기(new Map([['m/MTA-FN-050.spec.ts', [판(1, true), 판(2, false)]]]))).toEqual([]);
    expect(부르기(new Map([['m/MTA-FN-050.spec.ts', [판(1, false), 판(2, true)]]]))).toEqual([{ 파일: 'm/MTA-FN-050.spec.ts', tcId: null, 오류: '기획서와 다름 표시' }]);
  });

  it('앞 작성에서 이어받은 표시는 이번 작성에 기록이 없어도 뺀다. 앞 작성이 이미 실행해 Fail 을 봤다', () => {
    const 이어받은 = new Set(['MTA-FN-050']);
    expect(다름케이스들(new Set(['MTA-FN-050']), 대상, () => null, () => new Set<string>(), new Map(), 이어받은)).toEqual([{ 파일: 'm/MTA-FN-050.spec.ts', tcId: null, 오류: '기획서와 다름 표시' }]);
  });
});

describe('다름말', () => {
  it('건수와 표시 파일을 한 줄로 알린다', () => {
    expect(다름말(2, '/w/gate3')).toBe('기획서와 다름 2건은 다시 실행하지 않는다. 그 프로시저의 최종 확인이 남았으면 한 번만 같이 실행하고 그 확인 문장 Fail 은 세지 않는다. 표시 파일: /w/gate3/spec-differs.txt (표시를 취소하려면 그 줄을 지운다)');
  });

  it('명령이 비교 표에서 적은 것이 있으면 그 수와 취소하는 법을 덧붙인다', () => {
    expect(다름말(3, '/w/gate3', 2)).toBe(
      '기획서와 다름 3건은 다시 실행하지 않는다. 그 프로시저의 최종 확인이 남았으면 한 번만 같이 실행하고 그 확인 문장 Fail 은 세지 않는다. 표시 파일: /w/gate3/spec-differs.txt (표시를 취소하려면 그 줄을 지운다). 그 가운데 2건은 기획서 비교 표(app-compare.json)에서 다름인 요구사항만 커버하는 케이스라 명령이 /w/gate3/spec-differs-compare.txt 에 적었다. spec-differs.txt 에 다시 적지 않는다. 취소하려면 비교 표의 갈래를 수정한다',
    );
  });

  it('수정한 뒤 또 Fail 해 명령이 적은 것이 있으면 그 수와 취소하지 못한다는 것을 덧붙인다', () => {
    expect(다름말(2, '/w/gate3', 0, 0, 1)).toBe(
      '기획서와 다름 2건은 다시 실행하지 않는다. 그 프로시저의 최종 확인이 남았으면 한 번만 같이 실행하고 그 확인 문장 Fail 은 세지 않는다. 표시 파일: /w/gate3/spec-differs.txt (표시를 취소하려면 그 줄을 지운다). 그 가운데 1건은 수정한 뒤 같은 확인 문장이 또 Fail 해 명령이 /w/gate3/spec-differs-refail.txt 에 적었다. 취소하지 못하고 작성이 완료되면 사용자가 [결함 판정]에서 정한다',
    );
  });

  it('앞 작성에서 이어받은 것이 있으면 그 수와 파일을 덧붙인다', () => {
    expect(다름말(2, '/w/gate3', 0, 1)).toBe(
      '기획서와 다름 2건은 다시 실행하지 않는다. 그 프로시저의 최종 확인이 남았으면 한 번만 같이 실행하고 그 확인 문장 Fail 은 세지 않는다. 표시 파일: /w/gate3/spec-differs.txt (표시를 취소하려면 그 줄을 지운다). 그 가운데 1건은 앞 작성이 정한 것을 빌드 · 기획서 문장 · 케이스 내용이 그대로라 이어받았다(/w/gate3/spec-differs-carried.txt). 취소하려면 그 파일의 줄을 삭제한다',
    );
  });
});

const 케이스표 = [
  '## 요구사항',
  '',
  '| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |',
  '|------|----|------|------|------|------|------|------|----------|',
  '| 1 | 정상 | N1 | 로그인 | 글 쓰기 | "이미지 1개에 대체 텍스트를" 문구가 노출된다 | MDA-REQ-001 | `MDA-FN-COMPOSE-071` | 2026-12-09 |',
  '| 2 | 정상 | N1 | 로그인 | 글 쓰기 | 글이 올라간다 | MDA-REQ-001 · MDA-REQ-002 | MDA-FN-COMPOSE-072 | 2026-12-09 |',
  '| 3 | 정상 | N1 | 로그인 | 탭 선택 | 홈이 노출된다 | MDA-REQ-003 | MDA-FN-TAB-001 | 2026-12-09 |',
  '| 4 | 정상 | N1 | 로그인 | 탭 선택 | 배지가 노출된다 | MDA-REQ-004 · 보류 — 알림을 못 만든다 | 제거함(MDA-FN-TAB-004) | 2026-12-09 |',
  '| 5 | 정상 | N1 | 로그인 | 탭 길게 선택 | 시트가 노출된다 | MDA-REQ-001 | MDA-FN-TAB-006 | 2026-12-09 |',
  '| 6 | 정상 | N1 | 로그인 | 탭 길게 선택 | 시트 제목이 노출된다 | MDA-REQ-003 | MDA-FN-TAB-006 | 2026-12-09 |',
].join('\n');
const 맞대기 = JSON.stringify({
  항목: [
    { 요구: 'MDA-REQ-001', 갈래: '다름' },
    { 요구: 'MDA-REQ-002', 갈래: '같음' },
    { 요구: 'MDA-REQ-003', 갈래: '기획서에만' },
    { 요구: 'MDA-REQ-004', 갈래: '다름' },
  ],
  앱에만: [],
});

describe('맞대기다름들 — 기획서 비교 표의 다름 요구사항을 출처 칸으로 케이스에 잇는다', () => {
  it('다름 요구사항만 커버하는 tcId 만 선택한다. 같음 · 기획서에만 요구사항도 커버하는 케이스 · 보류 줄 · 다른 접두사 표는 뺀다', () => {
    expect(맞대기다름들(맞대기, (접두사) => (접두사 === 'MDA' ? 케이스표 : null))).toEqual(new Map([['MDA-FN-COMPOSE-071', ['MDA-REQ-001']]]));
  });

  it('표가 없거나 깨졌거나 다름 항목이 없으면 빈 목록이다', () => {
    expect(맞대기다름들(null, () => 케이스표)).toEqual(new Map());
    expect(맞대기다름들('{깨짐', () => 케이스표)).toEqual(new Map());
    expect(맞대기다름들(JSON.stringify({ 항목: [{ 요구: 'MDA-REQ-001', 갈래: '같음' }] }), () => 케이스표)).toEqual(new Map());
    expect(맞대기다름들(맞대기, () => null)).toEqual(new Map());
  });
});

describe('맞대기다름적기 — 실행 명령이 표시 파일에 적는다', () => {
  const 준비 = () => {
    폴더 = mkdtempSync(join(tmpdir(), 'app-differs-compare-'));
    const [결과폴더, 트리, 자료] = ['gate3', 'tree', 'data'].map((d) => join(폴더, d)) as [string, string, string];
    for (const d of [결과폴더, join(트리, 'docs', 'cases'), 자료]) mkdirSync(d, { recursive: true });
    writeFileSync(join(트리, 'docs', 'cases', 'MDA.md'), 케이스표);
    writeFileSync(join(자료, 'app-compare.json'), 맞대기);
    return { 결과폴더, 트리, 자료 };
  };
  const 줄 = (tcId: string, 오류: string) => ({ 파일: 'mda/MDA-TP-001.spec.ts', tcId, 수정: 1, 오류, 실행: 1 });

  it('확인 문장으로 Fail 한 다름 케이스만 적고 신규로 적은 것을 돌려준다. 다름읽기가 AI 의 표시와 합쳐 읽는다', () => {
    const { 결과폴더, 트리, 자료 } = 준비();
    expect(맞대기다름적기(결과폴더, 트리, 자료)).toEqual([]);
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-COMPOSE-071', '검증 실패: 문구가 노출된다 (기대 "a" · 화면 "b")')]);
    writeFileSync(다름파일(결과폴더), 'MDA-FN-TAB-001\n');
    expect(맞대기다름적기(결과폴더, 트리, 자료)).toEqual(['MDA-FN-COMPOSE-071']);
    expect(readFileSync(join(결과폴더, 맞대기다름이름), 'utf8')).toBe('MDA-FN-COMPOSE-071 기획서 비교 표에서 다름: MDA-REQ-001\n');
    expect(다름읽기(결과폴더)).toEqual(new Set(['MDA-FN-TAB-001', 'MDA-FN-COMPOSE-071']));
    expect(맞대기다름적기(결과폴더, 트리, 자료)).toEqual([]);
  });

  it('시간 초과 · 참/거짓 · 화면 값을 못 읽은 확인 문장 Fail 은 안 적는다. 주소가 틀린 케이스를 가리지 않게', () => {
    const { 결과폴더, 트리, 자료 } = 준비();
    for (const 오류 of ['TimeoutError: element not found', '검증 실패: 문구가 노출된다 (기대 true · 화면 false)', '검증 실패: 문구가 노출된다 (기대 "a" · 화면 null)', '검증 실패: 문구가 노출된다']) {
      빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-COMPOSE-071', 오류)]);
      expect(맞대기다름적기(결과폴더, 트리, 자료)).toEqual([]);
    }
    expect(다름읽기(결과폴더)).toEqual(new Set());
  });

  it('가장 늦은 판정만 본다. 수정해 Pass 하면 옛 Fail 줄이 있어도 빠진다', () => {
    const { 결과폴더, 트리, 자료 } = 준비();
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-COMPOSE-071', '검증 실패: 문구가 노출된다 (기대 "a" · 화면 "b")')]);
    expect(맞대기다름적기(결과폴더, 트리, 자료)).toEqual(['MDA-FN-COMPOSE-071']);
    빨강줄적기(결과폴더, 'gate3-app', [{ ...줄('MDA-FN-COMPOSE-071', ''), 오류: null, 실행: 2 }]);
    expect(맞대기다름적기(결과폴더, 트리, 자료)).toEqual([]);
    expect(다름읽기(결과폴더)).toEqual(new Set());
  });

  it('표의 갈래를 수정하면 다음 부름에서 빠진다. 자료 폴더가 없으면(게임 · 웹) 파일을 안 건드린다', () => {
    const { 결과폴더, 트리, 자료 } = 준비();
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-COMPOSE-071', '검증 실패: 문구가 노출된다 (기대 3 · 화면 2)')]);
    맞대기다름적기(결과폴더, 트리, 자료);
    writeFileSync(join(자료, 'app-compare.json'), JSON.stringify({ 항목: [{ 요구: 'MDA-REQ-001', 갈래: '같음' }] }));
    expect(맞대기다름적기(결과폴더, 트리, undefined)).toEqual([]);
    expect(다름읽기(결과폴더)).toEqual(new Set(['MDA-FN-COMPOSE-071']));
    맞대기다름적기(결과폴더, 트리, 자료);
    expect(다름읽기(결과폴더)).toEqual(new Set());
  });
});

describe('다름표시거르기 — 실행 명령이 기준 밖 표시를 뺀다', () => {
  const 표 = [
    '## 요구사항',
    '',
    '| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |',
    '|---|---|---|---|---|---|---|---|---|',
    '| 1 | 정상 | N1 | 로그인 상태 | 저장 | "저장됨" 이 노출된다 | MDA-REQ-001 | MDA-FN-A-001 | 2026-12-09 |',
    '| 2 | 정상 | N1 | 로그인 상태 | 로그인 | 홈이 노출된다 | MDA-REQ-002 | MDA-FN-A-002 | 2026-12-09 |',
    '| 3 | 예외 | E1 | 로그인 상태 | 빈 값 저장 | "필수" 가 노출된다 | MDA-REQ-003 · 오류 추정 — 빈 값 | MDA-FN-A-003 | 2026-12-09 |',
    '| 4 | 정상 | N1 | 로그인 상태 | 목록 | 목록이 노출된다 | MDA-REQ-004 · 보류 — 3번 Fail | MDA-FN-A-004 | 2026-12-09 |',
    '| 5 | 정상 | N1 | 로그인 상태 | 저장 | 홈이 노출된다 | MDA-REQ-005 | MDA-FN-A-005 | 2026-12-09 |',
    '| 6 | 예외 | E1 | 로그인 상태 | 저장 | 오류 창이 노출된다 | MDA-REQ-006 · 모킹 — 저장 500 | MDA-FN-A-007 | 2026-12-09 |',
  ].join('\n');
  const 줄 = (tcId: string, 오류: string | null) => ({ 파일: 'mda/MDA-TP-001.spec.ts', tcId, 수정: 1, 오류, 실행: 1 });

  it('마지막 판정이 확인 문장 Fail 이 아니거나 오류 추정 · 보류 · 모킹 줄이면 표시 파일에서 빼고 이유를 돌려준다. 실행 기록이 없는 표시는 둔다', () => {
    폴더 = mkdtempSync(join(tmpdir(), 'app-differs-filter-'));
    const [결과폴더, 트리] = [join(폴더, 'gate3'), join(폴더, 'tree')];
    mkdirSync(결과폴더, { recursive: true });
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    writeFileSync(join(트리, 'docs', 'cases', 'MDA.md'), 표);
    const 값다름 = (문장: string) => `검증 실패: ${문장} (기대 "a" · 화면 "b")`;
    빨강줄적기(결과폴더, 'gate3-app', [
      줄('MDA-FN-A-001', 값다름('"저장됨" 이 노출된다')),
      줄('MDA-FN-A-002', 'TimeoutError: 30000ms exceeded'),
      줄('MDA-FN-A-003', 값다름('"필수" 가 노출된다')),
      줄('MDA-FN-A-004', 값다름('목록이 노출된다')),
      줄('MDA-FN-A-005', 값다름('홈이 노출된다')),
      줄('MDA-FN-A-005', null),
      줄('MDA-FN-A-007', 값다름('오류 창이 노출된다')),
    ]);
    writeFileSync(다름파일(결과폴더), ['MDA-FN-A-001 문구 띄어쓰기 다름', 'MDA-FN-A-002', 'MDA-FN-A-003', 'MDA-FN-A-004', 'MDA-FN-A-005', 'MDA-FN-A-006', 'MDA-FN-A-007'].join('\n') + '\n');
    expect(다름표시거르기(결과폴더, 트리, 'gate3-app')).toEqual([
      'MDA-FN-A-002 — 마지막 Fail 이 확인 문장 Fail 이 아니다(TimeoutError: 30000ms exceeded)',
      'MDA-FN-A-003 — 오류 추정 줄이다. 결과 요약 "오류 추정:" 줄에 싣는다',
      'MDA-FN-A-004 — 보류 줄이다',
      'MDA-FN-A-005 — 마지막 판정이 Pass 다',
      'MDA-FN-A-007 — 모킹 줄이다',
    ]);
    expect(readFileSync(다름파일(결과폴더), 'utf8')).toBe('MDA-FN-A-001 문구 띄어쓰기 다름\nMDA-FN-A-006\n');
    expect(다름표시거르기(결과폴더, 트리, 'gate3-app')).toEqual([]);
  });

  it('앞 작성에서 이어받은 표시도 같은 기준으로 뺀다. 최종 확인에서 Pass 하면 빠진다', () => {
    폴더 = mkdtempSync(join(tmpdir(), 'app-differs-filter-'));
    const [결과폴더, 트리] = [join(폴더, 'gate3'), join(폴더, 'tree')];
    mkdirSync(결과폴더, { recursive: true });
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    writeFileSync(join(트리, 'docs', 'cases', 'MDA.md'), 표);
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-A-005', null)]);
    writeFileSync(이어받은다름파일(결과폴더), 'MDA-FN-A-001 앞 작성\nMDA-FN-A-005 앞 작성\n');
    expect(다름표시거르기(결과폴더, 트리, 'gate3-app')).toEqual(['MDA-FN-A-005 — 마지막 판정이 Pass 다']);
    expect(readFileSync(이어받은다름파일(결과폴더), 'utf8')).toBe('MDA-FN-A-001 앞 작성\n');
  });
});

describe('다름표시거르기 — 네 가지 확인 전에 명령이 먼저 빼는 것', () => {
  const 행 = (n: number, 출처: string) => `| ${n} | 정상 | N1 | 로비 | 조작 | 결과 ${n} 이 노출된다 | ${출처} | BRMO-FN-00${n} | 2026-12-19 |`;
  const 게임표 = [
    '## 요구사항',
    '',
    '| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |',
    '|---|---|---|---|---|---|---|---|---|',
    행(1, 'BRMO-REQ-001'),
    행(2, 'BRMO-REQ-002'),
    행(3, 'BRMO-REQ-003'),
    행(4, 'BRMO-REQ-004'),
    행(5, 'BRMO-REQ-005'),
    행(6, 'BRMO-REQ-005 · BRMO-REQ-006'),
    행(7, 'BRMO-REQ-007'),
    행(8, 'BRMO-NEW-001'),
    행(9, 'BRMO-REQ-009'),
  ].join('\n');
  const 근거 = (from: string) => ({ from, quote: '설명 글' });
  const 항목 = (reqId: string, froms: string[], status: 'CONFIRMED' | 'NEEDS_CHECK') => ({ reqId, text: '설명이 노출된다', basis: froms.map(근거), status });
  const 게임줄 = (tcId: string, 오류: string | null, 이유?: string) => ({ 파일: 'brmo/BRMO-TP-001.spec.ts', tcId, 수정: 1, 오류, 실행: 1, ...(이유 === undefined ? {} : { 이유 }) });

  function 자리(): { 결과폴더: string; 트리: string; 자료: string } {
    폴더 = mkdtempSync(join(tmpdir(), 'app-differs-four-'));
    const [결과폴더, 트리, 자료] = [join(폴더, 'gate3'), join(폴더, 'tree'), join(폴더, 'data')];
    mkdirSync(결과폴더, { recursive: true });
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    mkdirSync(join(자료, 'out'), { recursive: true });
    writeFileSync(join(트리, 'docs', 'cases', 'BRMO.md'), 게임표);
    writeFileSync(join(자료, 'prd-current.json'), JSON.stringify({ items: [항목('BRMO-REQ-005', ['화면'], 'NEEDS_CHECK'), 항목('BRMO-REQ-006', ['기획서.docx'], 'CONFIRMED'), 항목('BRMO-REQ-007', ['화면'], 'CONFIRMED'), 항목('BRMO-REQ-009', ['화면'], 'NEEDS_CHECK')] }));
    writeFileSync(join(자료, 'out', 'prd.json'), JSON.stringify({ items: [항목('BRMO-NEW-001', ['화면'], 'CONFIRMED'), 항목('BRMO-REQ-009', ['화면', '기획서.docx'], 'NEEDS_CHECK')] }));
    return { 결과폴더, 트리, 자료 };
  }

  it('게임 미션의 확인 문장 Fail 은 앞에 Error: 가 붙어도 기준 안이다', () => {
    const { 결과폴더, 트리, 자료 } = 자리();
    빨강줄적기(결과폴더, 'gate3-game', [게임줄('BRMO-FN-001', 'Error: 검증 실패: 결과 1 이 노출된다 (기대 "완료" · 화면 "진행 중")', '값이 다름')]);
    writeFileSync(다름파일(결과폴더), 'BRMO-FN-001\n');
    expect(다름표시거르기(결과폴더, 트리, 'gate3-game', 자료)).toEqual([]);
    expect(readFileSync(다름파일(결과폴더), 'utf8')).toBe('BRMO-FN-001\n');
  });

  it('게임은 화면 값을 못 읽은 Fail(준비 명령 글 · 참/거짓 · "-" · null)이면 표시를 뺀다', () => {
    const { 결과폴더, 트리, 자료 } = 자리();
    빨강줄적기(결과폴더, 'gate3-game', [
      게임줄('BRMO-FN-002', '검증 실패: 결과 2 이 노출된다 (기대 "문이 열렸습니다!" · 화면 "[GM] tp switch 도착")', '준비 명령 글을 읽음'),
      게임줄('BRMO-FN-003', '검증 실패: 결과 3 이 노출된다 (기대 true · 화면 false)', '참/거짓만 남음'),
      게임줄('BRMO-FN-004', '검증 실패: 결과 4 이 노출된다 (기대 "100" · 화면 "-")', '값이 아직 안 뜸'),
      게임줄('BRMO-FN-001', '검증 실패: 결과 1 이 노출된다 (기대 "완료" · 화면 null)', '값을 못 읽음'),
    ]);
    writeFileSync(다름파일(결과폴더), ['BRMO-FN-001', 'BRMO-FN-002', 'BRMO-FN-003', 'BRMO-FN-004'].join('\n') + '\n');
    const 못읽음 = (이유: string) => `화면 값을 읽지 못한 Fail 이다(${이유}). 기획서 값과 비교할 수 없어 읽는 자리 · 시점 · 준비를 수정한다`;
    expect(다름표시거르기(결과폴더, 트리, 'gate3-game', 자료)).toEqual([
      `BRMO-FN-001 — ${못읽음('값을 못 읽음')}`,
      `BRMO-FN-002 — ${못읽음('준비 명령 글을 읽음')}`,
      `BRMO-FN-003 — ${못읽음('참/거짓만 남음')}`,
      `BRMO-FN-004 — ${못읽음('값이 아직 안 뜸')}`,
    ]);
  });

  it('앱은 값을 못 읽은 Fail 만 뺀다. 참/거짓은 네 가지 확인에 맡긴다', () => {
    폴더 = mkdtempSync(join(tmpdir(), 'app-differs-four-'));
    const [결과폴더, 트리] = [join(폴더, 'gate3'), join(폴더, 'tree')];
    mkdirSync(결과폴더, { recursive: true });
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    writeFileSync(join(트리, 'docs', 'cases', 'BRMO.md'), 게임표);
    빨강줄적기(결과폴더, 'gate3-app', [
      게임줄('BRMO-FN-001', '검증 실패: 결과 1 이 노출된다 (기대 true · 화면 false)', '참/거짓만 남음'),
      게임줄('BRMO-FN-002', '검증 실패: 결과 2 이 노출된다 (기대 "저장됨" · 화면 null)', '값을 못 읽음'),
    ]);
    writeFileSync(다름파일(결과폴더), 'BRMO-FN-001\nBRMO-FN-002\n');
    expect(다름표시거르기(결과폴더, 트리, 'gate3-app')).toEqual(['BRMO-FN-002 — 화면 값을 읽지 못한 Fail 이다(값을 못 읽음). 기획서 값과 비교할 수 없어 읽는 자리 · 시점 · 준비를 수정한다']);
  });

  it('출처 요구사항이 모두 화면에서 배우기만 한 확인 필요 항목이면 실행 전이어도 뺀다. 기획서 근거가 하나라도 있거나 사람이 확정했으면 둔다', () => {
    const { 결과폴더, 트리, 자료 } = 자리();
    writeFileSync(다름파일(결과폴더), ['BRMO-FN-005', 'BRMO-FN-006', 'BRMO-FN-007', 'BRMO-FN-008', 'BRMO-FN-009'].join('\n') + '\n');
    const 배운값 = '출처 요구사항이 모두 화면에서 배우기만 한 확인 필요 항목이다. 비교할 기획서 문장이 없어 기획서 원문에 그 결과가 있으면 그 문장대로 기대 결과를 다시 쓴다. 결함으로 보이는 동작을 확인하는 케이스면 그 항목의 확인 필요 이유를 "결함으로 보임: <본 동작>" 으로 시작한다';
    expect(다름표시거르기(결과폴더, 트리, 'gate3-game', 자료)).toEqual([`BRMO-FN-005 — ${배운값}`, `BRMO-FN-008 — ${배운값}`]);
    expect(readFileSync(다름파일(결과폴더), 'utf8')).toBe('BRMO-FN-006\nBRMO-FN-007\nBRMO-FN-009\n');
  });

  it('확인 필요 이유가 "결함으로 보임:" 으로 시작하는 항목은 화면에서 배우기만 했어도 빼지 않는다 (2026-12-20 사용자 · D8)', () => {
    const { 결과폴더, 트리, 자료 } = 자리();
    writeFileSync(join(자료, 'out', 'prd.json'), JSON.stringify({ items: [
      { ...항목('BRMO-REQ-005', ['화면'], 'NEEDS_CHECK'), checkReason: '결함으로 보임: 세계수 체력이 0 아래로 내려간다' },
      { ...항목('BRMO-NEW-001', ['화면'], 'NEEDS_CHECK'), checkReason: '기획서가 체력 아래 끝을 적지 않았다. 결함으로 보임: 이라는 말은 앞에 없다' },
    ] }));
    writeFileSync(다름파일(결과폴더), 'BRMO-FN-005\nBRMO-FN-008\n');
    const 뺀 = 다름표시거르기(결과폴더, 트리, 'gate3-game', 자료);
    expect(뺀).toHaveLength(1);
    expect(뺀[0]).toMatch(/^BRMO-FN-008 — 출처 요구사항이 모두 화면에서 배우기만 한 확인 필요 항목이다/);
    expect(뺀[0]).toContain('"결함으로 보임: <본 동작>"');
    expect(readFileSync(다름파일(결과폴더), 'utf8')).toBe('BRMO-FN-005\n');
  });

  it('앞 글자 앞뒤 띄어쓰기 · 전각 콜론도 결함으로 보임으로 본다', () => {
    for (const checkReason of [' 결함으로 보임: 체력이 0 아래로 내려간다', '결함으로 보임 : 체력이 0 아래로 내려간다', '결함으로 보임：체력이 0 아래로 내려간다']) {
      const { 결과폴더, 트리, 자료 } = 자리();
      writeFileSync(join(자료, 'out', 'prd.json'), JSON.stringify({ items: [{ ...항목('BRMO-REQ-005', ['화면'], 'NEEDS_CHECK'), checkReason }] }));
      writeFileSync(다름파일(결과폴더), 'BRMO-FN-005\n');
      expect(다름표시거르기(결과폴더, 트리, 'gate3-game', 자료)).toEqual([]);
    }
  });

  it('서버의 지금 버전(prd-current.json)에 실린 "결함으로 보임:" 이유도 같다', () => {
    const { 결과폴더, 트리, 자료 } = 자리();
    writeFileSync(join(자료, 'prd-current.json'), JSON.stringify({ items: [{ ...항목('BRMO-REQ-005', ['화면'], 'NEEDS_CHECK'), checkReason: '결함으로 보임: 세계수 체력이 0 아래로 내려간다' }] }));
    writeFileSync(다름파일(결과폴더), 'BRMO-FN-005\n');
    expect(다름표시거르기(결과폴더, 트리, 'gate3-game', 자료)).toEqual([]);
  });
});

describe('또Fail적기 — 수정한 뒤 같은 확인 문장이 또 Fail 하면 명령이 적는다', () => {
  const 표 = [
    '## 요구사항',
    '',
    '| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |',
    '|---|---|---|---|---|---|---|---|---|',
    '| 1 | 예외 | E1 | 로그인 상태 | 빈 값 저장 | "필수" 가 노출된다 | MDA-REQ-003 · 오류 추정 — 빈 값 | MDA-FN-E | 2026-12-19 |',
    '| 2 | 정상 | N1 | 로그인 상태 | 저장 | 목록이 노출된다 | MDA-REQ-009 | MDA-FN-J | 2026-12-19 |',
  ].join('\n');
  const 줄 = (tcId: string, 수정: number, 오류: string | null, 덧: object = {}) => ({ 파일: 'mda/MDA-TP-001.spec.ts', tcId, 수정, 오류, 실행: 수정, ...덧 });
  const 값다름 = (화면: string) => `검증 실패: "저장됨" 이 노출된다 (기대 "저장됨" · 화면 "${화면}")`;
  const 케이스파일 = (트리: string, 파일: string, tcIds: readonly string[]) => {
    mkdirSync(dirname(join(트리, 'tests', 파일)), { recursive: true });
    writeFileSync(join(트리, 'tests', 파일), [
      "import { defineCase, defineProcedure, test } from '@platform/kit';",
      ...tcIds.map((t, i) => `const c${String(i)} = defineCase({ tcId: '${t}', name: '${t}', platforms: ['android'], precondition: [], params: null, expected: null });`),
      `export const procedure = defineProcedure({ procId: 'MDA-TP-001', name: '흐름', platforms: ['android'], precondition: [], cases: [${tcIds.map((_, i) => `c${String(i)}`).join(', ')}] });`,
      'test(procedure, async () => undefined);',
    ].join('\n'));
  };
  const 자리 = (케이스들: readonly string[]) => {
    폴더 = mkdtempSync(join(tmpdir(), 'app-differs-refail-'));
    const [결과폴더, 트리] = [join(폴더, 'gate3'), join(폴더, 'tree')];
    mkdirSync(결과폴더, { recursive: true });
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    writeFileSync(join(트리, 'docs', 'cases', 'MDA.md'), 표);
    케이스파일(트리, 'mda/MDA-TP-001.spec.ts', 케이스들);
    return { 결과폴더, 트리 };
  };

  it('가장 늦은 확인 문장 Fail 앞, 마지막 Pass 뒤에 수정 시각이 다른 실행에서 같은 확인 문장으로 Fail 했으면 적는다. 기준 밖은 적지 않고 실행할 때마다 판정 줄로 다시 쓴다', () => {
    폴더 = mkdtempSync(join(tmpdir(), 'app-differs-refail-'));
    const [결과폴더, 트리, 자료] = [join(폴더, 'gate3'), join(폴더, 'tree'), join(폴더, 'data')];
    mkdirSync(결과폴더, { recursive: true });
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    mkdirSync(자료, { recursive: true });
    writeFileSync(join(트리, 'docs', 'cases', 'MDA.md'), 표);
    케이스파일(트리, 'mda/MDA-TP-001.spec.ts', ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].map((x) => `MDA-FN-${x}`));
    writeFileSync(join(자료, 'prd-current.json'), JSON.stringify({ items: [{ reqId: 'MDA-REQ-009', basis: [{ from: '화면', quote: '목록' }], status: 'NEEDS_CHECK' }] }));
    빨강줄적기(결과폴더, 'gate3-app', [
      줄('MDA-FN-A', 1, 값다름('저장')), 줄('MDA-FN-A', 2, 값다름('저장 중')),
      줄('MDA-FN-B', 1, 값다름('저장')), 줄('MDA-FN-B', 1, 값다름('저장'), { 다시: true }),
      줄('MDA-FN-C', 1, 값다름('저장')), 줄('MDA-FN-C', 2, null), 줄('MDA-FN-C', 3, 값다름('저장')),
      줄('MDA-FN-D', 1, 값다름('저장')), 줄('MDA-FN-D', 2, '검증 실패: 홈이 노출된다'),
      줄('MDA-FN-E', 1, '검증 실패: "필수" 가 노출된다'), 줄('MDA-FN-E', 2, '검증 실패: "필수" 가 노출된다'),
      줄('MDA-FN-F', 1, 'Test timeout of 120000ms exceeded.'), 줄('MDA-FN-F', 2, 'Test timeout of 120000ms exceeded.'),
      줄('MDA-FN-G', 1, '검증 실패: 일반 회원', { 준비: '일반 회원' }), 줄('MDA-FN-G', 2, '검증 실패: 일반 회원', { 준비: '일반 회원' }),
      줄('MDA-FN-H', 1, 값다름(''), { 이유: '값을 못 읽음' }), 줄('MDA-FN-H', 2, 값다름(''), { 이유: '값을 못 읽음' }),
      줄('MDA-FN-I', 1, 'Error: 검증 실패: 미션이 완료된다'), 줄('MDA-FN-I', 2, 'Error: 검증 실패: 미션이 완료된다'),
      줄('MDA-FN-J', 1, '검증 실패: 목록이 노출된다'), 줄('MDA-FN-J', 2, '검증 실패: 목록이 노출된다'),
    ]);
    expect(또Fail적기(결과폴더, 트리, 'gate3-app', 자료)).toEqual(['MDA-FN-A', 'MDA-FN-I']);
    expect(readFileSync(join(결과폴더, 또Fail다름이름), 'utf8')).toBe('MDA-FN-A 수정한 뒤 같은 확인 문장이 또 Fail: 검증 실패: "저장됨" 이 노출된다\nMDA-FN-I 수정한 뒤 같은 확인 문장이 또 Fail: Error: 검증 실패: 미션이 완료된다\n');
    expect(다름읽기(결과폴더)).toEqual(new Set(['MDA-FN-A', 'MDA-FN-I']));
    expect(또Fail적기(결과폴더, 트리, 'gate3-app', 자료)).toEqual([]);
    빨강줄적기(결과폴더, 'gate3-app', [줄('MDA-FN-A', 3, null)]);
    expect(또Fail적기(결과폴더, 트리, 'gate3-app', 자료)).toEqual([]);
    expect(다름읽기(결과폴더)).toEqual(new Set(['MDA-FN-I']));
  });

  it('AI 가 삭제하거나 번호를 변경한 케이스는 옛 Fail 줄이 남아도 적지 않는다. 파일이 없거나 tests 밖을 가리켜도 없는 케이스로 본다', () => {
    const { 결과폴더, 트리 } = 자리(['MDA-FN-A']);
    케이스파일(트리, '../escape.spec.ts', ['MDA-FN-M']);
    const 두번 = (tcId: string, 파일 = 'mda/MDA-TP-001.spec.ts') => [줄(tcId, 1, 값다름('저장'), { 파일 }), 줄(tcId, 2, 값다름('저장 중'), { 파일 })];
    빨강줄적기(결과폴더, 'gate3-app', [...두번('MDA-FN-A'), ...두번('MDA-FN-K'), ...두번('MDA-FN-L', 'mda/MDA-TP-009.spec.ts'), ...두번('MDA-FN-M', '../escape.spec.ts')]);
    expect(또Fail적기(결과폴더, 트리, 'gate3-app', undefined)).toEqual(['MDA-FN-A']);
  });

  it('이미 기획서와 다름으로 표시한 케이스(AI · 비교 표 · 이어받은 표시)는 같은 문장으로 또 Fail 해도 적지 않는다. 한 번 적은 케이스는 그 뒤 표시를 더해도 남는다', () => {
    const 케이스들 = ['MDA-FN-A', 'MDA-FN-B', 'MDA-FN-C', 'MDA-FN-D'];
    const { 결과폴더, 트리 } = 자리(케이스들);
    빨강줄적기(결과폴더, 'gate3-app', 케이스들.flatMap((t) => [줄(t, 1, 값다름('저장')), 줄(t, 2, 값다름('저장 중'))]));
    writeFileSync(다름파일(결과폴더), 'MDA-FN-A\n');
    writeFileSync(join(결과폴더, 맞대기다름이름), 'MDA-FN-B\n');
    writeFileSync(이어받은다름파일(결과폴더), 'MDA-FN-C\n');
    expect(또Fail적기(결과폴더, 트리, 'gate3-app', undefined)).toEqual(['MDA-FN-D']);
    writeFileSync(다름파일(결과폴더), 'MDA-FN-A\nMDA-FN-D\n');
    expect(또Fail적기(결과폴더, 트리, 'gate3-app', undefined)).toEqual([]);
    expect(또Fail읽기(결과폴더)).toEqual(new Set(['MDA-FN-D']));
  });
});
