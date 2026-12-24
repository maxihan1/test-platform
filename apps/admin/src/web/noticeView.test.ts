import { describe, expect, it } from 'vitest';

import { 새소식, 안읽은수 } from './noticeUnread.js';
import { 끝난글, 끝난줄만들기, 도는줄만들기, 보일줄들, 상대시각, 서랍목록, 읽음열쇠, 줄최대, type 끝난줄, type 도는줄 } from './noticeView.js';
import { 끝난실행, 끝난작성, 끝난호환성, 도는E2E, 도는실행, 도는작성, 도는호환성, 전에 } from './notice.fixture.js';

const 지금 = Date.now();
const 없음 = new Set<string>();

describe('도는 줄', () => {
  it('실행은 몇 건 중 몇 건인지와 막대 폭, 남은 시간 글을 같이 낸다', () => {
    const 줄 = 도는줄만들기(도는실행(2113), 지금, 'ko');
    expect(줄.앞글).toBe('RUN 2113 실행 중 · 기능 테스트 전체 382건 · 대상 서버 qa · 12 / 40 완료 · Fail 2');
    expect(줄.막대).toEqual({ 통과: 10, 실패: 2, 미실행: 0, 남음: 28 });
    expect(줄.뒷글).toBe('남은 시간 계산 중');
    expect(줄.열기).toBe('#/runs/2113');
  });

  it('막대 색만으로 판정을 말하지 않는다 — 실패가 없으면 실패 글을 안 붙인다', () => {
    const 줄 = 도는줄만들기(도는실행(2114, { counts: { total: 40, pass: 12, fail: 0, na: 0, running: 28 } }), 지금, 'ko');
    expect(줄.앞글).toBe('RUN 2114 실행 중 · 기능 테스트 전체 382건 · 대상 서버 qa · 12 / 40 완료');
  });

  it('E2E 실행은 단계 수와 지난 시간만 낸다 — 도중 진척을 몰라 막대도 남은 시간도 없다', () => {
    const 줄 = 도는줄만들기(도는E2E(2115), 지금, 'ko');
    expect(줄.앞글).toBe('E2E RUN 2115 실행 중 · 장바구니 결제 · 5단계 · 3분 지남');
    expect(줄.막대).toBeNull();
    expect(줄.뒷글).toBeNull();
    expect(줄.열기).toBe('#/runs/2115');
    expect(줄.종류).toBe('run');
  });

  it('작성은 몇 단계인지 · 지난 시간을 낸다. 평소 시간을 모르면 남은 시간 글이 없다', () => {
    const 줄 = 도는줄만들기(도는작성(5), 지금, 'ko');
    expect(줄.앞글).toBe('#5 작성 요청이 진행 중입니다 · 3 / 6 단계 케이스 작성 · 12분 지남');
    expect(줄.뒷글).toBeNull();
    expect(줄.막대).toBeNull();
    expect(줄.열기).toBe('#/authoring/5');
  });

  it('평소 시간을 알면 남은 시간 글을 붙인다', () => {
    const 줄 = 도는줄만들기(도는작성(5, { expected: { ms: 20 * 60_000, samples: 6 } }), Date.now(), 'ko');
    expect(줄.뒷글).toMatch(/^약 8분 남음 · \d{2}:\d{2} 종료 예상 · 최근 6건 기준$/);
  });

  it('순서를 기다리는 작성은 단계도 시간도 없이 기다린다고만 적는다', () => {
    const 줄 = 도는줄만들기(도는작성(6, { status: 'PENDING', stage: null, startedAt: null }), 지금, 'ko');
    expect(줄.앞글).toBe('#6 작성 요청이 순서를 기다리고 있습니다');
  });

  it('모르는 단계 글이면 첫 단계로 본다', () => {
    expect(도는줄만들기(도는작성(7, { stage: null }), 지금, 'ko').앞글).toContain('1 / 6 단계 준비');
  });

  it('작성 단계를 안 밟는 반영의 단계 글은 몇 단계라고 하지 않고 그 글만 적는다', () => {
    const 앞글 = 도는줄만들기(도는작성(8, { stage: 'CI 기다리는 중' }), 지금, 'ko').앞글;
    expect(앞글).toContain('CI 기다리는 중');
    expect(앞글).not.toContain('/ 6 단계');
  });

  it('작성 단계를 안 밟는 요청(fiveSteps 가 false)은 「N / 전체 단계」를 붙이지 않는다 — 단계 글이 있으면 그 글만, 없으면 아무것도 안 붙인다', () => {
    const 글 = (stage: string | null) => 도는줄만들기(도는작성(9, { fiveSteps: false, stage }), 지금, 'ko').앞글;
    expect(글('케이스를 만드는 중')).toBe('#9 작성 요청이 진행 중입니다 · 케이스를 만드는 중 · 12분 지남');
    expect(글('CI 기다리는 중')).toBe('#9 작성 요청이 진행 중입니다 · CI 기다리는 중 · 12분 지남');
    expect(글(null)).toBe('#9 작성 요청이 진행 중입니다 · 12분 지남');
  });
});

describe('호환성 줄', () => {
  it('도는 호환성 실행은 점검 상태 · AI 점검 장 수를 적고 막대가 없다', () => {
    const 줄 = 도는줄만들기(도는호환성(31), Date.now(), 'ko');
    expect(줄.앞글).toBe('호환성 RUN 31 실행 중 · 주요 단말 12대 · 점검 상태 3 / 12 · AI 점검 40 / 61장 · 30분 지남');
    expect(줄.막대).toBeNull();
    // 호환성은 결과 화면이 따로다 — 케이스 실행 결과 주소로 가면 404 COMPAT_RUN 이다
    expect(줄.열기).toBe('#/compat/runs/31?service=' + 도는호환성(31).prefix);
  });

  it('끝난 호환성 실행은 통과 · 실패 대신 미판정 · 미점검 화면 수를 적는다', () => {
    expect(끝난글(끝난줄만들기(끝난호환성(31), 'ko'))).toBe('RUN 31 실행이 완료되었습니다 · 주요 단말 12대 · 호환성 · 대상 서버 qa · 미판정 4 · 미점검 화면 2');
    const 멈춤 = 끝난줄만들기(끝난호환성(32, { status: 'ABORTED', compat: { pending: 0, unchecked: 0 } }), 'ko');
    expect(끝난글(멈춤)).toBe('RUN 32 실행이 중단됐습니다 · 주요 단말 12대 · 호환성 · 대상 서버 qa');
    expect(멈춤.모양).toBe('halt');
    expect(멈춤.열기).toBe('#/compat/runs/32?service=' + 도는호환성(31).prefix);
  });
});

describe('끝난 줄', () => {
  it('실행은 집계를 그대로 적는다 — 통과 · 실패 · 미실행 · 그중 미확정', () => {
    const 줄 = 끝난줄만들기(끝난실행(2127, { total: 10, pass: 6, fail: 1, na: 3, unconfirmed: 2 }), 'ko');
    expect(끝난글(줄)).toBe('RUN 2127 실행이 완료되었습니다 · 기능 테스트 전체 382건 · 대상 서버 qa · Pass 6 · Fail 1 · Not tested 3 · 그중 미확정 2건');
    expect(줄.모양).toBe('fail');
    expect(줄.열기라벨).toBe('결과 보기');
  });

  it('Not tested 뒤에 Blocked 수를 괄호로 적고, 0 이거나 칸이 없으면 괄호가 없다', () => {
    expect(끝난글(끝난줄만들기(끝난실행(2125, { pass: 5, na: 3, blocked: 2 }), 'ko'))).toContain('Not tested 3 (Blocked 2)');
    expect(끝난글(끝난줄만들기(끝난실행(2125, { pass: 5, na: 3, blocked: 0 }), 'ko'))).toMatch(/Not tested 3$/);
    expect(끝난글(끝난줄만들기(끝난실행(2125, { pass: 5, na: 3 }), 'ko'))).toMatch(/Not tested 3$/);
  });

  it('실행 제목은 「무엇을」로 적는다 — 맨 앞 케이스 번호 대신 종류와 건수. 도는 줄도 같다', () => {
    const 외건 = { title: 'MTA-UI-168 외 19건' };
    expect(끝난줄만들기(끝난실행(2124, {}, { ...외건, testKind: 'UI' }), 'ko').머리).toBe('RUN 2124 실행이 완료되었습니다');
    expect(끝난글(끝난줄만들기(끝난실행(2124, {}, { ...외건, testKind: 'UI' }), 'ko'))).toContain('· UI 테스트 20건 · 대상 서버');
    expect(끝난글(끝난줄만들기(끝난실행(2124, {}, 외건), 'ko'))).toContain('· 기능 테스트 20건 · 대상 서버');
    expect(도는줄만들기(도는실행(2123, 외건), 지금, 'ko').앞글).toContain('· 기능 테스트 20건 ·');
  });

  it('실패가 없으면 통과만 적고 통과 모양이다', () => {
    const 줄 = 끝난줄만들기(끝난실행(2126, { pass: 5 }), 'ko');
    expect(끝난글(줄)).toBe('RUN 2126 실행이 완료되었습니다 · 기능 테스트 전체 382건 · 대상 서버 qa · Pass 5');
    expect(줄.모양).toBe('pass');
  });

  it('준비 실패 실행은 준비에 실패했다고 적고 판정 색을 쓰지 않는다', () => {
    const 줄 = 끝난줄만들기(끝난실행(2130, { pass: 0, na: 4 }, { status: 'PREP_FAILED' }), 'ko');
    expect(끝난글(줄).startsWith('RUN 2130 테스트 데이터 준비에 실패했습니다 · ')).toBe(true);
    expect(줄.모양).toBe('halt');
  });

  it('사람이 중단한 실행은 중단됐다고 적고 판정 색을 쓰지 않는다', () => {
    const 줄 = 끝난줄만들기(끝난실행(2121, {}, { status: 'ABORTED' }), 'ko');
    expect(줄.머리).toBe('RUN 2121 실행이 중단됐습니다');
    expect(줄.모양).toBe('halt');
  });

  it('작성 완료는 케이스 파일 수를 적고 PRD 확인 필요 수를 따로 둔다', () => {
    const 줄 = 끝난줄만들기(끝난작성(9, { caseFiles: 12, prdNeedsCheck: 3 }), 'ko');
    expect(끝난글(줄)).toBe('#9 작성 요청이 완료되었습니다 · 케이스 파일 12개');
    expect(줄.확인필요).toBe(3);
    expect(줄.열기라벨).toBe('작성 결과');
  });

  it('파일 수가 null 이면 그 말을 뺀다', () => {
    expect(끝난글(끝난줄만들기(끝난작성(9, { caseFiles: null }), 'ko'))).toBe('#9 작성 요청이 완료되었습니다');
  });

  it('fun QA 완료는 클리어 · 플레이를 적고 그 리포트 상세로 간다. 실패 · 중단은 [테스트 작성] 상세가 아니라 [측정]으로 간다(2026-12-09 사용자)', () => {
    const 줄 = 끝난줄만들기(끝난작성(16054, { title: 'fun QA', caseFiles: null, funQa: { cleared: 0, stages: 11, plays: 52, reportId: 16050 } }), 'ko');
    expect(끝난글(줄)).toBe('#16054 fun QA 완료 · 클리어 0/11 · 플레이 52회');
    expect(줄).toMatchObject({ 확인필요: 0, 열기: '#/funqa/16050?service=PAY' });
    expect(끝난줄만들기(끝난작성(16055, { title: 'fun QA', status: 'FAILED', error: '게임이 안 떠요' }), 'ko')).toMatchObject({
      머리: '#16055 fun QA 측정이 실패했습니다',
      집계: ['게임이 안 떠요'],
      열기: '#/funqa/run?service=PAY',
    });
    expect(도는줄만들기(도는작성(16057, { title: 'fun QA' }), Date.now(), 'ko').열기).toBe('#/funqa/run?service=PAY');
    expect(끝난줄만들기(끝난작성(16056, { title: 'fun QA', status: 'STOPPED' }), 'ko')).toMatchObject({ 머리: '#16056 fun QA 측정이 중단되었습니다', 열기: '#/funqa/run?service=PAY' });
  });

  it('탐색적 테스트는 진행 화면이나 그 탐색의 결과로 간다. 재현 수가 없는 이전 서버의 응답이면 수만 뺀다 (공통/5-화면공통 §8 "알림")', () => {
    const 탐색 = { title: '탐색적 테스트', caseFiles: null };
    const 결과 = '#/explore/runs/17021?service=PAY';
    const 완료 = 끝난줄만들기(끝난작성(17021, { ...탐색, explore: { reproduced: 3, notReproduced: 1 } }), 'ko');
    expect(끝난글(완료)).toBe('#17021 탐색적 테스트 완료 · 재현된 결함 의심 3건 · 재현 안 됨 1건');
    expect(완료).toMatchObject({ 모양: 'pass', 확인필요: 0, 열기: 결과, 열기라벨: '결과 보기' });
    expect(끝난글(끝난줄만들기(끝난작성(17021, 탐색), 'ko'))).toBe('#17021 탐색적 테스트 완료');
    expect(끝난줄만들기(끝난작성(17021, { ...탐색, status: 'FAILED', error: '빈 PC가 없습니다\n자세히' }), 'ko')).toMatchObject({ 모양: 'fail', 머리: '#17021 탐색적 테스트가 실패했습니다', 집계: ['빈 PC가 없습니다'], 열기: 결과 });
    expect(끝난줄만들기(끝난작성(17021, { ...탐색, status: 'STOPPED' }), 'ko')).toMatchObject({ 모양: 'halt', 머리: '#17021 탐색적 테스트가 중단되었습니다', 집계: [], 열기: 결과 });
    const 시작 = '2026-12-24T01:00:00.000Z';
    expect(도는줄만들기(도는작성(17021, { title: '탐색적 테스트', startedAt: 시작, fiveSteps: false, expected: null }), Date.parse(시작) + 23 * 60_000, 'ko')).toMatchObject({ 앞글: '#17021 탐색적 테스트 실행 중 · 23분 지남', 뒷글: null, 열기: '#/explore?service=PAY' });
    expect(도는줄만들기(도는작성(17021, { title: '탐색적 테스트', status: 'PENDING', startedAt: null }), 0, 'ko').앞글).toBe('#17021 탐색적 테스트가 순서를 기다리고 있습니다');
  });

  it('실패는 오류 첫 줄을, 멈춤은 멈췄다고만 적는다', () => {
    expect(끝난글(끝난줄만들기(끝난작성(10, { status: 'FAILED', error: '자료를 못 받았다\n자세히', prdNeedsCheck: 4 }), 'ko'))).toBe(
      '#10 작성 요청이 실패했습니다 · 자료를 못 받았다',
    );
    const 멈춤 = 끝난줄만들기(끝난작성(11, { status: 'STOPPED' }), 'ko');
    expect(끝난글(멈춤)).toBe('#11 작성 요청이 중단되었습니다');
    expect(멈춤.확인필요).toBe(0);
  });
});

describe('보일 줄 고르기', () => {
  it('도는 것이 먼저다 — 실행 다음 작성, 각각 새것 먼저. 그다음 끝난 것 새것 먼저', () => {
    const 답 = {
      running: [도는작성(3), 도는실행(5), 도는실행(9), 도는작성(8)],
      recent: [],
    };
    const { 줄들 } = 보일줄들({ ...답, running: 답.running.slice(0, 3) }, 없음, 지금, 'ko');
    expect(줄들.map((줄) => 줄.열쇠)).toEqual(['run:9', 'run:5', 'authoring:3']);

    const 섞임 = 보일줄들(
      { running: [도는실행(5)], recent: [끝난실행(1, {}, { finishedAt: 전에(30) }), 끝난작성(2, { finishedAt: 전에(10) })] },
      없음,
      지금,
      'ko',
    );
    expect(섞임.줄들.map((줄) => 줄.열쇠)).toEqual(['run:5', 'authoring:2', 'run:1']);
  });

  it('E2E 실행은 케이스 실행 다음, 작성 앞에 선다', () => {
    const { 줄들 } = 보일줄들({ running: [도는작성(3), 도는E2E(7), 도는실행(5)], recent: [] }, 없음, 지금, 'ko');
    expect(줄들.map((줄) => (줄 as 도는줄).앞글.split(' · ')[0])).toEqual(['RUN 5 실행 중', 'E2E RUN 7 실행 중', '#3 작성 요청이 진행 중입니다']);
  });

  it('이미 읽은 것과 끝난 지 2시간이 지난 것은 줄로 안 알린다', () => {
    const 답 = { running: [], recent: [끝난실행(1), 끝난실행(2), 끝난실행(3, {}, { finishedAt: 전에(121) })] };
    const { 줄들 } = 보일줄들(답, new Set(['run:1']), 지금, 'ko');
    expect(줄들.map((줄) => 줄.열쇠)).toEqual(['run:2']);
  });

  it(`${String(줄최대)}줄을 넘으면 마지막 자리를 「외 N건」에 내준다`, () => {
    const 셋 = 보일줄들({ running: [도는실행(1), 도는실행(2), 도는실행(3)], recent: [] }, 없음, 지금, 'ko');
    expect(셋.줄들).toHaveLength(3);
    expect(셋.넘친수).toBe(0);

    const 다섯 = 보일줄들({ running: [도는실행(1), 도는실행(2), 도는실행(3)], recent: [끝난실행(4), 끝난실행(5)] }, 없음, 지금, 'ko');
    expect(다섯.줄들).toHaveLength(2);
    expect(다섯.넘친수).toBe(3);
  });

  it('진행 창이 떠 있는 실행은 도는 줄도 끝난 줄도 뺀다 — 창이 이미 알린다 (점검표 D8 · §8.16 ⑤)', () => {
    const 답 = { running: [도는실행(5), 도는E2E(7)], recent: [끝난실행(5), 끝난실행(6)] };
    expect(보일줄들(답, 없음, 지금, 'ko', null, [5]).줄들.map((줄) => 줄.열쇠)).toEqual(['run:7', 'run:6']);
    expect(보일줄들(답, 없음, 지금, 'ko', null, [7]).줄들.map((줄) => 줄.열쇠)).not.toContain('run:7');
    // 케이스 진행 창과 E2E 창이 같이 떠 있으면 둘 다 뺀다
    expect(보일줄들(답, 없음, 지금, 'ko', null, [5, 7]).줄들.map((줄) => 줄.열쇠)).toEqual(['run:6']);
  });

  it('보고 있는 실행의 도는 줄만 뺀다 — 끝난 줄과 다른 실행 · 작성은 그대로다', () => {
    const 답 = { running: [도는실행(5), 도는E2E(7), 도는작성(5)], recent: [끝난실행(5)] };
    expect(보일줄들(답, 없음, 지금, 'ko', 5).줄들.map((줄) => 줄.열쇠)).toEqual(['run:7', 'authoring:5', 'run:5']);
    // E2E 결과 머리에는 진행 글이 없어 E2E 줄은 보고 있어도 남는다
    expect(보일줄들(답, 없음, 지금, 'ko', 7).줄들.map((줄) => 줄.열쇠)).toContain('run:7');
  });

  it('알릴 것이 없으면 줄이 없다', () => {
    expect(보일줄들({ running: [], recent: [] }, 없음, 지금, 'ko')).toEqual({ 줄들: [], 넘친수: 0 });
  });

  it('도는 줄과 끝난 줄을 도는중 표지로 가른다', () => {
    const { 줄들 } = 보일줄들({ running: [도는실행(1)], recent: [끝난실행(2)] }, 없음, 지금, 'ko');
    expect((줄들[0] as 도는줄).도는중).toBe(true);
    expect((줄들[1] as 끝난줄).도는중).toBe(false);
  });
});

describe('서랍', () => {
  const recent = [끝난실행(1, {}, { finishedAt: 전에(300) }), 끝난작성(2, { finishedAt: 전에(10) }), 끝난실행(3, {}, { finishedAt: 전에(60) })];

  it('안 읽은 수는 읽은 열쇠를 뺀 수다. 2시간이 지난 것도 센다', () => {
    expect(안읽은수(recent, 없음)).toBe(3);
    expect(안읽은수(recent, new Set(['run:1', 'authoring:2']))).toBe(1);
  });

  it('새것 먼저 나열하고 종류나 안 읽음으로 거른다', () => {
    expect(서랍목록(recent, 없음, 'all').map(읽음열쇠)).toEqual(['authoring:2', 'run:3', 'run:1']);
    expect(서랍목록(recent, 없음, 'run').map(읽음열쇠)).toEqual(['run:3', 'run:1']);
    expect(서랍목록(recent, 없음, 'authoring').map(읽음열쇠)).toEqual(['authoring:2']);
    expect(서랍목록(recent, new Set(['run:3']), 'unread').map(읽음열쇠)).toEqual(['authoring:2', 'run:1']);
  });
});

describe('토스트로 알릴 새 소식', () => {
  it('화면을 막 열었으면(앞 답 없음) 없다', () => {
    expect(새소식(null, [끝난실행(1)], new Set(), [])).toBeNull();
  });

  it('앞 답에 없던 안 읽은 것 가운데 가장 늦게 끝난 것 하나다', () => {
    const 새것들 = [끝난실행(2, {}, { finishedAt: 전에(5) }), 끝난작성(3, { finishedAt: 전에(1) })];
    expect(새소식([끝난실행(1)], [끝난실행(1), ...새것들], new Set(), [])).toEqual(새것들[1]);
  });

  it('이미 읽었거나 완료 창 · 결과 화면이 알리는 실행은 뺀다', () => {
    const 앞 = [끝난실행(1)];
    expect(새소식(앞, [...앞, 끝난실행(2)], new Set(['run:2']), [])).toBeNull();
    expect(새소식(앞, [...앞, 끝난실행(2)], new Set(), [null, 2])).toBeNull();
  });

  it('E2E 실행 창이 떠 있는 실행이 끝나도 토스트를 띄우지 않는다 — 창이 결과로 넘어가 알린다 (점검표 D8)', () => {
    const 앞 = [끝난실행(1)];
    expect(새소식(앞, [...앞, 끝난실행(11)], new Set(), [null, null, 11])).toBeNull();
  });
});

describe('상대 시각', () => {
  const 기준 = new Date('2026-10-11T15:00:00+09:00').getTime();
  const 이전 = (분: number) => new Date(기준 - 분 * 60_000).toISOString();

  it('1분 안은 방금, 1시간 안은 분 전, 오늘은 시간 전', () => {
    expect(상대시각(이전(0), 기준, 'ko')).toBe('방금');
    expect(상대시각(이전(5), 기준, 'ko')).toBe('5분 전');
    expect(상대시각(이전(125), 기준, 'ko')).toBe('2시간 전');
  });

  it('어제는 어제, 그 앞은 날짜다', () => {
    expect(상대시각(이전(16 * 60), 기준, 'ko')).toBe('어제');
    expect(상대시각(이전(3 * 24 * 60), 기준, 'ko')).toBe('10월 8일');
  });

  it('날짜 경계는 한국 자정이다 — UTC 날짜로는 같은 날이어도 한국에서는 어제다', () => {
    const 새벽 = new Date('2026-11-24T02:00:00+09:00').getTime();
    expect(상대시각('2026-11-23T14:30:00.000Z', 새벽, 'ko')).toBe('어제');
    expect(상대시각('2026-11-23T15:10:00.000Z', 새벽, 'ko')).toBe('1시간 전');
  });

  it('영어도 같은 형태다', () => {
    expect(상대시각(이전(5), 기준, 'en')).toBe('5m ago');
    expect(상대시각(이전(16 * 60), 기준, 'en')).toBe('Yesterday');
  });
});
