// AI 구조화 설계 검사 — 읽기 · 정리 · 값 단위 검사 · 최소 기준 · 기준 대조 · 얼린 파일 바이트
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 설계하기 } from './authoring-design.js';
import { 얼린글, 읽기, 정리 } from './authoring-design-ai.js';
import { 값단위검사, 설계검사 } from './authoring-design-ai-check.js';
import { 얼리기, 얼린파일경로, 얼린파일읽기, 얼린파일쓰기 } from './authoring-design-ai-io.js';
import type { 요구설계 } from './authoring-design-ai-types.js';

const 경계 = (번호: string, 값: string, 방향: '상한' | '하한', 수: string, 대상 = '길이') => ({ 번호, 축: '경계', 기법: '경계값 분석', 값, 한도대상: 대상, 한도방향: 방향, 한도수: 수 });
const 요구 = (번호: string, 항목: unknown[], 더: Record<string, unknown> = {}) => ({ 번호, 항목, 거절: [], ...더 });
const 읽어정리 = (r: unknown): 요구설계 => {
  const { 요구: 목록, 오류 } = 읽기({ 요구: [r] });
  expect(오류).toEqual([]);
  return 정리(목록[0] as 요구설계);
};
const 값들 = (r: 요구설계) => r.항목.map((h) => `${h.번호}:${h.값}`);
const 원장 = (번호: string, 문장: string) => ({ 번호, 지문: `fp-${번호}`, 문장, 설계: 설계하기(문장) });

describe('정리', () => {
  it('차례만 다른 두 입력이 같은 결과가 나온다', () => {
    const 가 = 요구('R-1', [
      { 번호: 'E1', 축: '예외', 기법: '동등 분할', 값: '빈 값', 어긴조건: ['필수 입력'] },
      { 번호: 'N1', 축: '정상', 값: '로그인된다' },
      경계('B1', '12자', '상한', '12자'),
      경계('B2', '4자', '하한', '4자'),
    ]);
    const 나 = 요구('R-1', [
      경계('B7', '4자', '하한', '4 자'),
      { 번호: 'N9', 축: '정상', 값: ' 로그인된다 ' },
      경계('B3', '13자', '상한', '12자'),
      { 번호: 'E5', 축: '예외', 기법: '동등 분할', 값: '빈 값', 어긴조건: ['필수 입력'] },
    ]);
    expect(JSON.stringify(읽어정리(가))).toBe(JSON.stringify(읽어정리(나)));
    expect(값들(읽어정리(가))).toEqual(['N1:로그인된다', 'B1:3자', 'B2:4자', 'B3:12자', 'B4:13자', 'E1:빈 값']);
  });

  it('하한 8자는 7 · 8, 상한 사거리 2 는 2 · 3 으로 코드가 맞춘다', () => {
    expect(값들(읽어정리(요구('R-1', [경계('B1', '아무 값', '하한', '8자', '비밀번호')])))).toEqual(['B1:7자', 'B2:8자']);
    expect(값들(읽어정리(요구('R-2', [경계('B1', '아무 값', '상한', '2', '사거리')])))).toEqual(['B1:2', 'B2:3']);
  });

  it('정리는 한 번 더 해도 그대로다', () => {
    const 한번 = 읽어정리(요구('R-1', [경계('B1', 'x', '하한', '50,000원', '금액'), { 번호: 'N1', 축: '정상', 값: 'a' }]));
    expect(정리(한번)).toEqual(한번);
    expect(값들(한번)).toEqual(['N1:a', 'B1:49,999원', 'B2:50,000원']);
  });
});

describe('읽기 — 형식 오류', () => {
  it('예외 항목이 어긴 조건 둘이면 오류다', () => {
    const r = 요구('R-1', [{ 번호: 'E1', 축: '예외', 기법: '동등 분할', 값: '둘 다 비움', 어긴조건: ['아이디', '비밀번호'] }]);
    const 정리됨 = 읽어정리(r);
    expect(값단위검사([정리됨]).join()).toContain('어긴 조건은 하나여야 한다');
  });

  it('같은 항목이 다른 어긴 조건으로 두 번 나오면 합쳐져 오류다', () => {
    const 정리됨 = 읽어정리(요구('R-1', [
      { 번호: 'E1', 축: '예외', 기법: '동등 분할', 값: '빈 값', 어긴조건: ['가'] },
      { 번호: 'E2', 축: '예외', 기법: '동등 분할', 값: '빈 값', 어긴조건: ['나'] },
    ]));
    expect(정리됨.항목).toHaveLength(1);
    expect(값단위검사([정리됨])).toHaveLength(1);
  });

  it('0건만 있고 1건이 없으면 오류다', () => {
    const 영 = 읽어정리(요구('R-1', [{ 번호: 'B1', 축: '경계', 기법: '경계값 분석', 값: '0건' }]));
    expect(값단위검사([영]).join()).toContain('1건 항목도 있어야 한다');
    const 영일 = 읽어정리(요구('R-1', [{ 번호: 'B1', 축: '경계', 값: '0건' }, { 번호: 'B2', 축: '경계', 값: '1건' }]));
    expect(값단위검사([영일])).toEqual([]);
  });

  it('결정 테이블은 조건이 하나면 오류다', () => {
    const { 오류 } = 읽기({ 요구: [요구('R-1', [{ 번호: 'E1', 축: '예외', 기법: '결정 테이블', 값: '열 1' }], { 조건: ['로그인'] })] });
    expect(오류.join()).toContain('조건이 둘 이상일 때만');
    expect(읽기({ 요구: [요구('R-1', [{ 번호: 'E1', 축: '예외', 기법: '결정 테이블', 값: '열 1' }], { 조건: ['로그인', '재고'], 규칙: [{ 값: ['예', '없음'], 결과: '막힌다' }] })] }).오류).toEqual([]);
  });

  it('경계값 분석 항목은 한도 방향이 없으면 오류다(0건 · 1건만 면제)', () => {
    expect(읽기({ 요구: [요구('R-1', [{ 번호: 'B1', 축: '경계', 기법: '경계값 분석', 값: '8자' }])] }).오류.join()).toContain('한도 방향');
  });

  it('거절 이유는 머리로 시작해야 하고 값이 빈 거절은 오판 · 같은 한도만 쓴다', () => {
    const 거절 = (이유: string, 값 = 'x') => 읽기({ 요구: [요구('R-1', [], { 거절: [{ 축: '경계', 값, 이유 }] })] }).오류;
    expect(거절('그냥 뺀다')).not.toEqual([]);
    expect(거절('오판 —')).not.toEqual([]);
    expect(거절('환경 한계 — 시계 넘기기', '')).not.toEqual([]);
    expect(거절('오판 — 무작위 시점이다', '')).toEqual([]);
    expect(거절('데이터로 못 닿음 — 실제 범위 1~3')).toEqual([]);
  });

  it('영역은 UI · FN · GS · TP 를 못 쓴다', () => {
    expect(읽기({ 요구: [요구('R-1', [], { 영역: 'FN' })] }).오류).not.toEqual([]);
    expect(읽기({ 요구: [요구('R-1', [], { 영역: 'PLANT' })] }).오류).toEqual([]);
  });
});

describe('설계검사', () => {
  const 한줄 = (번호: string, 값: string, 방향: '상한' | '하한' = '상한', 수 = '2', 대상 = '사거리') => ({ 번호, 축: '경계', 기법: '경계값 분석', 값, 한도대상: 대상, 한도방향: 방향, 한도수: 수 });

  it('같은 한도를 뒤 요구가 또 설계하면 뒤 요구 것이 오류다', () => {
    const r = 설계검사({ 요구: [요구('R-1', [한줄('B1', 'a')]), 요구('R-2', [한줄('B1', 'a')])] }, { 원장: [원장('R-1', '가'), 원장('R-2', '나')] });
    expect(r.형식오류).toHaveLength(1);
    expect(r.형식오류[0]).toContain('R-2 B1');
    expect(r.형식오류[0]).toContain('같은 한도 — R-1');
  });

  it('같은 한도를 거절로 뺀 뒤 요구는 통과한다', () => {
    const 뒤 = 요구('R-2', [], { 거절: [{ 축: '경계', 값: '2', 이유: '같은 한도 — R-1' }] });
    expect(설계검사({ 요구: [요구('R-1', [한줄('B1', 'a')]), 뒤] }, { 원장: [원장('R-1', '가'), 원장('R-2', '나')] }).형식오류).toEqual([]);
  });

  it('정규식이 예외를 잡았는데 AI 설계에 예외 항목도 거절도 없으면 설계 칸 빠짐이다', () => {
    const 글 = '아이디는 규칙에 맞지 않으면 오류를 보여 준다';
    expect(설계하기(글).예외.length).toBeGreaterThan(0);
    const 정상만 = 설계검사({ 요구: [요구('R-1', [{ 번호: 'N1', 축: '정상', 값: '로그인' }])] }, { 원장: [원장('R-1', 글)] });
    expect(정상만.빠짐).toEqual(['R-1 예외']);
    const 거절 = 요구('R-1', [], { 거절: [{ 축: '예외', 값: '', 이유: '오판 — 문장이 예외를 뜻하지 않는다' }] });
    expect(설계검사({ 요구: [거절] }, { 원장: [원장('R-1', 글)] }).빠짐).toEqual([]);
    const 항목 = 요구('R-1', [{ 번호: 'E1', 축: '예외', 기법: '동등 분할', 값: '형식 틀림', 어긴조건: ['형식'] }]);
    expect(설계검사({ 요구: [항목] }, { 원장: [원장('R-1', 글)] }).빠짐).toEqual([]);
  });

  it('제외 번호는 설계가 없어도 되고, 그 밖 요구에 설계가 없으면 오류다', () => {
    const 입력 = { 원장: [원장('R-1', '가'), 원장('R-2', '나')] };
    expect(설계검사({ 요구: [요구('R-1', [])] }, 입력).형식오류).toEqual(['R-2 — 설계가 없다']);
    expect(설계검사({ 요구: [요구('R-1', [])] }, { ...입력, 제외번호: new Set(['R-2']) }).형식오류).toEqual([]);
  });

  it('지문이 같은 요구의 설계를 바꾸면 오류이고 안 내면 기준 것을 물려받는다', () => {
    const 기준 = { 요구: [{ ...읽어정리(요구('R-1', [{ 번호: 'N1', 축: '정상', 값: '됨' }])), 지문: 'fp-R-1' }] };
    const 입력 = { 원장: [원장('R-1', '가')], 기준 };
    const 바꿈 = 설계검사({ 요구: [요구('R-1', [{ 번호: 'N1', 축: '정상', 값: '다름' }])] }, 입력);
    expect(바꿈.형식오류.join()).toContain('지문이 같은 요구의 설계는 바꾸지 않는다');
    const 같음 = 설계검사({ 요구: [요구('R-1', [{ 번호: 'N3', 축: '정상', 값: ' 됨' }])] }, 입력);
    expect(같음.형식오류).toEqual([]);
    const 물려 = 설계검사({ 요구: [] }, 입력);
    expect(물려.형식오류).toEqual([]);
    expect(물려.얼림.요구[0]?.항목[0]?.값).toBe('됨');
    const 지문바뀜 = 설계검사({ 요구: [요구('R-1', [{ 번호: 'N1', 축: '정상', 값: '새 설계' }])] }, { 원장: [{ ...원장('R-1', '가'), 지문: 'fp-new' }], 기준 });
    expect(지문바뀜.형식오류).toEqual([]);
    expect(지문바뀜.얼림.요구[0]?.지문).toBe('fp-new');
  });
});

describe('설계검사 — 영역 번호 애플리케이션은 요구마다 영역이 있어야 한다', () => {
  const 정상 = [{ 번호: 'N1', 축: '정상', 값: '된다' }];
  const 입력 = { 원장: [원장('R-1', '가')] };

  it('영역이 빈 요구는 형식 오류다', () => {
    const r = 설계검사({ 요구: [요구('R-1', 정상)] }, { ...입력, 영역번호: true });
    expect(r.형식오류).toEqual(['R-1 — 영역이 없다. 영역 번호 애플리케이션은 요구마다 영역 코드를 적는다(목록의 코드를 쓰고, 맞는 영역이 없을 때만 새 코드)']);
  });

  it('영역 번호가 아닌데 새로 설계한 요구에 영역이 있으면 형식 오류다 — 영역이 얼면 그 애플리케이션이 영역 번호로 넘어간다', () => {
    const r = 설계검사({ 요구: [요구('R-1', 정상, { 영역: 'PLANT' })] }, { ...입력, 영역번호: false });
    expect(r.형식오류).toEqual(['R-1 — 영역 번호 애플리케이션이 아니라 영역을 비운다']);
  });

  it('영역이 있거나 영역 번호가 아니면 통과한다', () => {
    expect(설계검사({ 요구: [요구('R-1', 정상, { 영역: 'PLANT' })] }, { ...입력, 영역번호: true }).형식오류).toEqual([]);
    expect(설계검사({ 요구: [요구('R-1', 정상)] }, 입력).형식오류).toEqual([]);
  });

  it('얼리기는 원장 사본의 영역 번호 · caseAreas 로 판단하고 영역이 빠지면 파일을 안 쓴다', () => {
    const 폴 = mkdtempSync(join(tmpdir(), 'design-ai-area-'));
    try {
      writeFileSync(join(폴, 'ai.json'), JSON.stringify({ 요구: [요구('R-1', 정상)] }));
      for (const 덧 of [{ caseAreas: [{ code: 'PLANT', name: '식물' }] }, { 칸재료: { 영역번호: true } }]) {
        writeFileSync(join(폴, '사본.json'), JSON.stringify({ 원장: { 항목: [원장('R-1', '가')] }, ...덧 }));
        const r = 얼리기([join(폴, '사본.json'), join(폴, 'ai.json'), 'DEMO'], 폴);
        expect(r.코드).toBe(1);
        expect(r.줄[0]).toContain('R-1 — 영역이 없다');
      }
      expect(얼린파일읽기(얼린파일경로('DEMO', 폴))).toBeNull();
    } finally {
      rmSync(폴, { recursive: true, force: true });
    }
  });
});

describe('얼린 파일', () => {
  const 폴더: string[] = [];
  afterEach(() => {
    for (const p of 폴더.splice(0)) rmSync(p, { recursive: true, force: true });
  });
  const 임시 = () => {
    const p = mkdtempSync(join(tmpdir(), 'design-ai-'));
    폴더.push(p);
    return p;
  };

  const 낸설계 = { 요구: [
    요구('R-10', [경계('B1', 'x', '하한', '8자', '비밀번호'), { 번호: 'N1', 축: '정상', 값: '가입된다' }], { 영역: 'PLANT' }),
    요구('R-2', [{ 번호: 'N1', 축: '정상', 값: '보인다' }], { 영역: 'PLANT' }),
  ] };
  const 사본 = { 원장: { 항목: [원장('R-2', '가'), 원장('R-10', '나')] }, 칸재료: { 영역번호: true } };

  it('얼리기 명령이 쓴 파일은 바이트까지 같고 요구 번호가 자연 차례다', () => {
    const 가 = 임시();
    const 나 = 임시();
    writeFileSync(join(가, '사본.json'), JSON.stringify(사본));
    writeFileSync(join(가, 'ai.json'), JSON.stringify(낸설계));
    writeFileSync(join(나, '사본.json'), JSON.stringify(사본));
    writeFileSync(join(나, 'ai.json'), JSON.stringify({ 요구: [...낸설계.요구].reverse() }));
    const 첫 = 얼리기([join(가, '사본.json'), join(가, 'ai.json'), 'DEMO'], join(가, 'out'));
    const 둘 = 얼리기([join(나, '사본.json'), join(나, 'ai.json'), 'DEMO'], join(나, 'out'));
    expect(첫).toEqual({ 코드: 0, 줄: ['설계 얼림: 요구 2 · 항목 4'] });
    expect(둘.코드).toBe(0);
    const 글 = readFileSync(얼린파일경로('DEMO', join(가, 'out')), 'utf8');
    expect(글).toBe(readFileSync(얼린파일경로('DEMO', join(나, 'out')), 'utf8'));
    expect(글.endsWith('}\n')).toBe(true);
    expect(글.match(/"번호": "R-\d+/g)).toEqual(['"번호": "R-2', '"번호": "R-10']);
    expect(글.indexOf('"지문"')).toBeLessThan(글.indexOf('"항목"'));
  });

  it('읽어서 다시 쓰면 같은 바이트다', () => {
    const 폴 = 임시();
    writeFileSync(join(폴, '사본.json'), JSON.stringify(사본));
    writeFileSync(join(폴, 'ai.json'), JSON.stringify(낸설계));
    얼리기([join(폴, '사본.json'), join(폴, 'ai.json'), 'DEMO'], 폴);
    const 경로 = 얼린파일경로('DEMO', 폴);
    const 글 = readFileSync(경로, 'utf8');
    const 읽음 = 얼린파일읽기(경로);
    expect(읽음).not.toBeNull();
    expect(얼린글(읽음 as NonNullable<typeof 읽음>)).toBe(글);
    얼린파일쓰기(경로, 읽음 as NonNullable<typeof 읽음>);
    expect(readFileSync(경로, 'utf8')).toBe(글);
  });

  it('오류가 있으면 종료 코드 1 이고 파일을 쓰지 않는다', () => {
    const 폴 = 임시();
    writeFileSync(join(폴, '사본.json'), JSON.stringify(사본));
    writeFileSync(join(폴, 'ai.json'), JSON.stringify({ 요구: [요구('R-2', [{ 번호: 'N1', 축: '정상', 값: '보인다' }])] }));
    const r = 얼리기([join(폴, '사본.json'), join(폴, 'ai.json'), 'DEMO'], 폴);
    expect(r.코드).toBe(1);
    expect(r.줄[0]).toContain('설계 형식 오류: R-2 — 영역이 없다');
    expect(얼린파일읽기(얼린파일경로('DEMO', 폴))).toBeNull();
  });

  it('설계를 안 낸 요구사항은 막지 않고 알려만 준다. 이번에 표에 줄을 쓰는 요구사항인지는 관문 0 이 본다 (AFX D4)', () => {
    const 폴 = 임시();
    writeFileSync(join(폴, '사본.json'), JSON.stringify(사본));
    writeFileSync(join(폴, 'ai.json'), JSON.stringify({ 요구: [낸설계.요구[1]] }));
    const r = 얼리기([join(폴, '사본.json'), join(폴, 'ai.json'), 'DEMO'], 폴);
    expect(r).toEqual({ 코드: 0, 줄: ['설계 얼림: 요구 1 · 항목 1', '설계를 안 낸 요구사항 1 — R-10. 이번에 표에 줄을 쓰는 요구사항이면 설계를 내어 다시 얼린다'] });
    expect(얼린파일읽기(얼린파일경로('DEMO', 폴))?.요구.map((x) => x.번호)).toEqual(['R-2']);
  });

  it('사본의 기준설계가 null(main 에 설계 없음)이면 같은 실행 안에서 자기가 얼린 설계에 항목을 더해 다시 얼린다 (AFX D2)', () => {
    const 폴 = 임시();
    writeFileSync(join(폴, '사본.json'), JSON.stringify({ ...사본, 기준설계: null }));
    writeFileSync(join(폴, 'ai.json'), JSON.stringify(낸설계));
    expect(얼리기([join(폴, '사본.json'), join(폴, 'ai.json'), 'DEMO'], 폴).코드).toBe(0);
    const 더함 = { 요구: [낸설계.요구[0], 요구('R-2', [{ 번호: 'N1', 축: '정상', 값: '보인다' }, { 번호: 'N2', 축: '정상', 값: '목록에 뜬다' }], { 영역: 'PLANT' })] };
    writeFileSync(join(폴, 'ai.json'), JSON.stringify(더함));
    expect(얼리기([join(폴, '사본.json'), join(폴, 'ai.json'), 'DEMO'], 폴)).toEqual({ 코드: 0, 줄: ['설계 얼림: 요구 2 · 항목 5'] });
  });

  it('다시 얼릴 때 이번에 안 낸 요구사항은 앞서 얼린 설계를 그대로 둔다. 지문이 바뀐 것만 뺀다 (AFX-F2-01 리뷰)', () => {
    const 폴 = 임시();
    writeFileSync(join(폴, '사본.json'), JSON.stringify({ ...사본, 기준설계: null }));
    writeFileSync(join(폴, 'ai.json'), JSON.stringify({ 요구: [낸설계.요구[1]] }));
    expect(얼리기([join(폴, '사본.json'), join(폴, 'ai.json'), 'DEMO'], 폴).코드).toBe(0);
    writeFileSync(join(폴, 'ai.json'), JSON.stringify({ 요구: [낸설계.요구[0]] }));
    expect(얼리기([join(폴, '사본.json'), join(폴, 'ai.json'), 'DEMO'], 폴)).toEqual({ 코드: 0, 줄: ['설계 얼림: 요구 2 · 항목 4'] });
    const 바뀐사본 = { ...사본, 기준설계: null, 원장: { 항목: [{ ...원장('R-2', '가'), 지문: '새 지문' }, 원장('R-10', '나')] } };
    writeFileSync(join(폴, '사본.json'), JSON.stringify(바뀐사본));
    expect(얼리기([join(폴, '사본.json'), join(폴, 'ai.json'), 'DEMO'], 폴).줄).toEqual(['설계 얼림: 요구 1 · 항목 3', '설계를 안 낸 요구사항 1 — R-2. 이번에 표에 줄을 쓰는 요구사항이면 설계를 내어 다시 얼린다']);
  });
});
