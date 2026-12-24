// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { AuthoringProgress, AuthoringRow } from './api.js';
import { AuthoringStatusCard } from './AuthoringStatusCard.js';

const 지금 = Date.parse('2026-09-28T13:32:00Z');

function 줄(덮을것: Partial<AuthoringRow>): AuthoringRow {
  return {
    id: 5872,
    kind: 'AUTHOR',
    sourceId: null,
    status: 'RUNNING',
    stage: '케이스를 만드는 중',
    stageAt: '2026-09-28T13:32:00Z',
    requestedByName: '테스터',
    claimedBy: 'author',
    prUrl: null,
    error: null,
    createdAt: '2026-09-28T13:19:00Z',
    startedAt: '2026-09-28T13:20:00Z',
    finishedAt: null,
    progress: {
      childRunning: true,
      elapsedSec: 720,
      limitSec: 3600,
      caseFiles: 3,
      tokens: 1_234_567,
      screens: 9,
      lastAction: '· 화면 캡처',
      lastActionAt: '2026-09-28T13:31:40Z',
    },
    ...덮을것,
  };
}

afterEach(cleanup);

describe('작성 Status 카드', () => {
  it('작성 중이면 지금 단계 · 한도 막대 · 숫자 칸을 보인다 — 토큰 · 에이전트 기록 줄 · 「N단계 · %」는 없다 (⑫ 점검 12.8 · 12.9 · 12.16)', () => {
    render(<AuthoringStatusCard 요청={줄({})} 지금={지금} />);
    expect(screen.getByText('작성 중')).toBeTruthy();
    const 단계 = screen.getByRole('list', { name: '단계' });
    expect(within(단계).getByText('케이스 작성').closest('li')?.getAttribute('aria-current')).toBe('step');
    expect(screen.queryByText(/단계 진행 중/)).toBeNull();
    expect(screen.getByText(/12분 지남 \/ 한도 60분/)).toBeTruthy();
    expect(screen.getByText(/늦어도/)).toBeTruthy();
    expect(screen.getByText('3개')).toBeTruthy();
    expect(screen.getByText('9장')).toBeTruthy();
    expect(screen.queryByText('1.2M')).toBeNull();
    expect(screen.queryByText('화면 캡처')).toBeNull();
    expect(screen.getByText('케이스를 만드는 중')).toBeTruthy();
  });

  it('대기 중이면 에이전트를 기다린다고 말하고 시간 줄이 없다', () => {
    render(<AuthoringStatusCard 요청={줄({ status: 'PENDING', stage: null, startedAt: null, progress: null })} 지금={지금} />);
    expect(screen.getByText('대기 중')).toBeTruthy();
    expect(screen.getByText('작성 순서를 기다리는 중')).toBeTruthy();
    expect(screen.queryByRole('progressbar', { name: '시간' })).toBeNull();
  });

  it('같은 게임의 탐색을 기다리면 그 탐색 번호와 진행 화면 링크를 보인다 (도메인/탐색적테스트 §8.22 "작성 상세")', () => {
    render(<AuthoringStatusCard 요청={줄({ status: 'PENDING', stage: null, startedAt: null, progress: null, waitingExplore: 17021 })} 지금={지금} service="CAT" />);
    expect(screen.getByRole('link', { name: '#17021 탐색이 완료되면 시작합니다' }).getAttribute('href')).toBe('#/explore?service=CAT');
    expect(screen.queryByText('작성 순서를 기다리는 중')).toBeNull();
  });

  it('평소 걸린 시간을 알면 남은 시간 · 종료 예상 · 기준 건수를 지난 시간 뒤에 붙인다', () => {
    render(<AuthoringStatusCard 요청={줄({ progress: null, expected: { ms: 18 * 60_000, samples: 8 } })} 지금={지금} />);
    expect(screen.getByText(/^12분 지남 · 약 6분 남음 · \d{2}:\d{2} 종료 예상 · 최근 8건 기준$/)).toBeTruthy();
  });

  it('평소보다 오래 걸리면 얼마나 넘었는지를 적는다', () => {
    render(<AuthoringStatusCard 요청={줄({ progress: null, expected: { ms: 10 * 60_000, samples: 3 } })} 지금={지금} />);
    expect(screen.getByText('12분 지남 · 평소보다 2분 더 걸리고 있습니다')).toBeTruthy();
  });

  it('평소 시간을 모르면(null) 지금처럼 지난 시간과 시작 시각만 적는다', () => {
    render(<AuthoringStatusCard 요청={줄({ progress: null, expected: null })} 지금={지금} />);
    expect(screen.getByText(/12분 지남 · 시작/)).toBeTruthy();
    expect(screen.queryByText(/남음/)).toBeNull();
  });

  it('자식 전이면 한도 없이 지난 시간과 시작 시각만, 지금 하는 일은 단계 글이다', () => {
    render(<AuthoringStatusCard 요청={줄({ stage: '자료를 받는 중', progress: null })} 지금={지금} />);
    expect(screen.getByText(/12분 지남 · 시작/)).toBeTruthy();
    expect(screen.getByText('지금 하는 일')).toBeTruthy();
    expect(screen.getByText('자료 · PRD 를 읽는 중')).toBeTruthy();
  });

  it('작성이 끝나면 PR 까지 끝나고 반영 칸에서 기다린다 — 칩은 초록 완료가 아니라 반영 대기다 (⑫ 점검 12.1 · 11.2)', () => {
    render(
      <AuthoringStatusCard
        요청={줄({ status: 'DONE', stage: '끝', finishedAt: '2026-09-28T13:24:33Z', progress: { childRunning: false, elapsedSec: 200, limitSec: 3600, caseFiles: 4, tokens: 900_000 } })}
        지금={지금}
      />,
    );
    expect(screen.getByText('반영 대기').closest('.status-chip')?.className).not.toContain('done');
    const 단계 = screen.getByRole('list', { name: '단계' });
    expect(within(단계).getByText('저장 · PR 생성').closest('li')?.className).toBe('done');
    expect(within(단계).getByText('반영').closest('li')?.getAttribute('aria-current')).toBe('step');
    expect(screen.getByText(/4분 33초 걸림/)).toBeTruthy();
    expect(screen.getByText('4개')).toBeTruthy();
  });

  it('끝난 fun QA 는 최신 실행 줄에 params 가 없어도 반영 대기가 아니다 — 반영할 PR 이 없다 (도메인/게임 결정 42)', () => {
    render(
      <AuthoringStatusCard
        요청={줄({ status: 'DONE', stage: '끝', finishedAt: '2026-09-28T13:24:33Z', params: { funQa: true } })}
        최신={{ kind: 'AUTHOR', status: 'DONE' }}
        지금={지금}
      />,
    );
    expect(screen.queryByText('반영 대기')).toBeNull();
  });

  it('반영이 실패했으면 반영 칸에서 멈추고 칩이 반영 실패다 — 목록과 같은 말 (⑫ 점검 N2)', () => {
    render(<AuthoringStatusCard 요청={줄({ status: 'DONE', stage: '끝', progress: null })} 최신={{ kind: 'MERGE', status: 'FAILED' }} 지금={지금} />);
    expect(screen.getByText('반영 실패').closest('.status-chip')?.className).toContain('fail');
    expect(within(screen.getByRole('list', { name: '단계' })).getByText('반영').closest('li')?.className).toBe('fail');
  });

  it('반영까지 끝나면 케이스 등록까지 다 끝났고 칩이 반영 완료다', () => {
    render(<AuthoringStatusCard 요청={줄({ kind: 'MERGE', status: 'DONE', stage: null, progress: null, finishedAt: '2026-09-28T13:30:00Z' })} 지금={지금} />);
    expect(screen.getByText('반영 완료').closest('.status-chip')?.className).toContain('done');
    expect(within(screen.getByRole('list', { name: '단계' })).getByText('케이스 등록').closest('li')?.className).toBe('done');
  });

  it('중단이면 누가 왜 멈췄는지 카드 안에 적는다', () => {
    render(
      <AuthoringStatusCard
        요청={줄({ status: 'STOPPED', finishedAt: '2026-09-28T14:20:00Z', stoppedBy: 'system', stopReason: 'TIMEOUT' })}
        지금={지금}
      />,
    );
    expect(screen.getByText('중단')).toBeTruthy();
    expect(screen.getByText(/시스템 · 제한 시간 초과/)).toBeTruthy();
  });

  it('실패면 이유를 카드 안에 보인다 — 옮길 수 없는 글은 그대로', () => {
    render(<AuthoringStatusCard 요청={줄({ status: 'FAILED', stage: '자료를 받는 중', error: '자료를 못 받았다', finishedAt: '2026-09-28T13:21:00Z', progress: null })} 지금={지금} />);
    expect(screen.getByText('실패')).toBeTruthy();
    expect(screen.getByText('자료를 못 받았다')).toBeTruthy();
    expect(screen.queryByText('원문 보기')).toBeNull();
  });

  it('에이전트의 반말 실패 글은 사람 말로 옮기고 원문은 접어 둔다 (⑫ 점검 12.7)', () => {
    const 원문 = '대상 서버 「qa」 에 테스트 계정이 빠졌다 — 설정 › 애플리케이션에서 넣고 새 요청으로 넣어라';
    render(<AuthoringStatusCard 요청={줄({ status: 'FAILED', error: 원문, progress: null })} 지금={지금} />);
    expect(screen.getByText('대상 서버 「qa」에 테스트 계정이 없습니다. 관리자에게 테스트 계정을 넣어 달라고 요청하세요')).toBeTruthy();
    expect(screen.getByText('원문 보기')).toBeTruthy();
    expect(screen.getByText(원문).closest('details')).not.toBeNull();
  });

  it('도는 반영은 반영 칸이 지금 칸이고 지금 하는 일을 적는다', () => {
    render(<AuthoringStatusCard 요청={줄({ kind: 'MERGE', stage: 'CI 기다리는 중', progress: null })} 지금={지금} />);
    expect(within(screen.getByRole('list', { name: '단계' })).getByText('반영').closest('li')?.getAttribute('aria-current')).toBe('step');
    expect(screen.getByText('반영 중')).toBeTruthy();
    expect(screen.getByText('CI 기다리는 중')).toBeTruthy();
  });

  it('케이스 고치기는 단계 막대가 없다', () => {
    render(<AuthoringStatusCard 요청={줄({ kind: 'MERGE', stage: 'CI 기다리는 중', progress: null })} 뿌리종류="EDIT" 지금={지금} />);
    expect(screen.queryByRole('list', { name: '단계' })).toBeNull();
  });

  it('칸이 덜 찬 진척이어도 죽지 않는다', () => {
    render(<AuthoringStatusCard 요청={줄({ progress: { childRunning: false } as AuthoringRow['progress'] })} 지금={지금} />);
    expect(screen.getByText('작성 중')).toBeTruthy();
  });
});

// 16129 → 16131 운영 기록 순간(2026-11-30 20:12 KST)의 값
const 분 = 60;
const 모니터진척: AuthoringProgress = {
  childRunning: true,
  elapsedSec: 6720,
  limitSec: 0,
  caseFiles: 57,
  tokens: 9_000_000,
  sessions: [84 * 분, 28 * 분],
  steps: [
    { name: '게임 배우기', sec: 12 * 분 },
    { name: '자료 읽기', sec: 2 * 분 },
    { name: '창 훑기', sec: 7 * 분 },
    { name: '표준 기획서로 옮기기', sec: 1 * 분 },
    { name: '게임 지도 만들기', sec: 18 },
    { name: '탐색 플레이', sec: 10 * 분 },
    { name: '요구별 케이스 목록 쓰기', sec: 870 },
    { name: '빠진 요구 미리 검사', sec: 12 },
    { name: '케이스 쓰기', sec: 8 * 분 },
    { name: '빠른 검사', sec: 4 * 분 },
    { name: '폰에서 돌려 보기', sec: 26 * 분 },
  ],
  contextPct: 27,
  lastSaid: '스틱이 돼요. 도우미를 스틱으로 바꿀게요.',
  lastSaidAt: '2026-09-28T11:11:00Z',
  requirements: { target: 22, done: 22, total: 215, covered: 208, excluded: 7 },
  run: { round: 1, pass: 46, fail: 11, total: 57 },
};

describe('작성 모니터링 (시안 A안)', () => {
  const 모니터줄 = 줄({
    startedAt: '2026-09-28T06:28:00Z',
    progress: 모니터진척,
    log: [
      { at: '2026-09-28T11:11:00Z', kind: 'SAID', text: '1P 심기 케이스가 쓰는 목록(`모서리자리`)이 있어요.', until: null },
      { at: '2026-09-28T11:04:00Z', kind: 'WAIT', text: 'PC 할당 시간 만료로 반납 후 다시 할당', until: null },
      { at: '2026-09-28T11:01:00Z', kind: 'RESULT', text: '1회차 실행 완료 · Pass 46 · Fail 11', until: null },
      { at: '2026-09-28T07:27:00Z', kind: 'SILENT', text: '24분간 AI 출력 없음 · 실행 명령 진행 중', until: '2026-09-28T07:51:00Z' },
    ],
  });

  it('소요 시간 · 세부 단계 · 지금 하는 일 · 숫자 네 칸 · AI 작업 기록을 보인다', () => {
    // 세션 합(112분)이 시작부터 진척 저장까지와 같다 — 첫 세션 전 시간이 없다
    const 저장 = '2026-09-28T08:20:00Z';
    const { container } = render(<AuthoringStatusCard 요청={{ ...모니터줄, stageAt: 저장 }} 지금={Date.parse(저장)} />);
    const 시간줄 = container.querySelector('.mon-time')?.textContent;
    expect(시간줄).toContain('소요 시간');
    expect(시간줄).toContain('1시간 52분 (세션 1 84분 · 세션 2 28분) · 시작 15:28');
    expect(시간줄).toContain('11 / 14 단계');

    const 단계 = container.querySelector('.mon-steps');
    expect(단계?.querySelectorAll('li.done')).toHaveLength(10);
    expect(within(단계 as HTMLElement).getByText('디바이스 실행 확인').closest('li')?.className).toBe('now');
    expect(단계?.querySelector('li.now .tm')?.textContent).toBe('26분째');
    expect(단계?.textContent).toContain('세션 1 에서 25분 실행 후 중단되어, 세션 2 에서 이어서 진행하는 중입니다');
    expect(단계?.textContent).toContain('결과 요약 작성');

    expect(container.querySelector('.mon-big')?.textContent).toBe('디바이스에서 케이스를 실행하고, 실패한 11건을 수정하는 중입니다');
    expect(container.querySelector('.mon-last')?.textContent).toBe('20:11스틱이 돼요. 도우미를 스틱으로 바꿀게요.');

    const 숫자 = container.querySelector('.mon-facts')?.textContent ?? '';
    expect(숫자).toContain('22 / 22건');
    expect(숫자).toContain('이번 작성 대상 모두 케이스 작성 완료');
    expect(숫자).toContain('전체 215건 중 208건 커버 · 제외 7건');
    expect(숫자).toContain('1회차 완료');
    expect(숫자).toContain('Pass 46 · Fail 11 / 57건');
    expect(숫자).toContain('실패 원인 분석 중');
    expect(숫자).toContain('27%');
    expect(숫자).toContain('60% 에 도달하면 새 세션으로 교체합니다');
    expect(container.querySelector('.mon-ctx')?.getAttribute('aria-valuenow')).toBe('27');
    expect(숫자).toContain('없음');
    expect(숫자).toContain('최근 대기 20:04');
    expect(숫자).toContain('PC 할당 시간 만료로 반납 후 다시 할당');

    const 기록 = container.querySelectorAll('.mon-log li');
    expect(기록).toHaveLength(4);
    expect(기록[0]?.querySelector('code')?.textContent).toBe('모서리자리');
    expect(기록[0]?.querySelector('.mon-tag')).toBeNull();
    expect(기록[1]?.querySelector('.mon-tag')?.textContent).toBe('대기');
    expect(기록[2]?.querySelector('.mon-tag')?.textContent).toBe('결과');
    expect(기록[3]?.querySelector('time')?.textContent).toBe('16:27~16:51');
    expect(기록[3]?.querySelector('.mon-tag')?.textContent).toBe('응답 없음');
  });

  it('소요 시간은 시작부터이고 첫 세션 전 시간(작업 폴더 · 자료 받기)을 따로 보인다 — 알림 줄의 지난 시간과 맞는다 (AFX-F5-01)', () => {
    const 저장 = '2026-09-28T08:26:00Z';
    const 시간줄 = (진척: AuthoringProgress) =>
      render(<AuthoringStatusCard 요청={{ ...모니터줄, stageAt: 저장, progress: 진척 }} 지금={Date.parse(저장) + 20_000} />).container.querySelector('.mon-time')?.textContent;
    expect(시간줄(모니터진척)).toContain('1시간 58분 (세션 시작 전 6분 · 세션 1 84분 · 세션 2 28분) · 시작 15:28');
    expect(시간줄({ ...모니터진척, sessions: [112 * 분] })).toContain('1시간 58분 (세션 시작 전 6분 · 세션 1 112분) · 시작 15:28');
    // 자식이 끝난 뒤 단계 글만 올리면 저장 시각만 늘고 세션은 그대로다 — 그 차이를 첫 세션 전으로 세지 않는다
    expect(시간줄({ ...모니터진척, childRunning: false })).toContain('1시간 58분 (세션 1 84분 · 세션 2 28분) · 시작 15:28');
    // 세션이 50개면 에이전트가 앞 세션을 잘랐을 수 있다
    expect(시간줄({ ...모니터진척, sessions: Array<number>(50).fill(60) })).not.toContain('세션 시작 전');
  });

  it('앱 · 게임은 디바이스 표지 전에도 남은 단계에 디바이스 실행 확인이 서고 전체 실행 확인은 없다 (AFX-F5-01)', () => {
    const 앞 = ['요구별 케이스 목록 쓰기', '빠진 요구 미리 검사', '케이스 쓰기', '빠른 검사', '케이스 리뷰'].map((name) => ({ name, sec: 60 }));
    const { container } = render(<AuthoringStatusCard 요청={{ ...모니터줄, progress: { ...모니터진척, steps: 앞 } }} 지금={지금} 앱종류="GAME" />);
    const 단계 = container.querySelector('.mon-steps')?.textContent ?? '';
    expect(단계).toContain('디바이스 실행 확인');
    expect(단계).not.toContain('전체 실행 확인');
  });

  it('fun QA 작성은 시뮬레이션 뒤에 리포트만 남고 케이스 작성 단계가 없다 (LEFT-F1-10)', () => {
    const 놀이 = [{ name: '(첫 표지 전)', sec: 30 }, { name: 'fun QA 시뮬레이션', sec: 40 * 분 }];
    const { container } = render(
      <AuthoringStatusCard 요청={{ ...모니터줄, params: { funQa: true }, progress: { ...모니터진척, run: undefined, steps: 놀이 } }} 지금={지금} 앱종류="GAME" />,
    );
    const 단계 = container.querySelector('.mon-steps')?.textContent ?? '';
    expect(단계).toContain('fun QA 리포트 작성');
    expect(단계).not.toContain('케이스 목록 작성');
  });

  it('탐색한 화면 · 작성한 케이스 파일 · 옛 시간 막대는 새 카드에 없다', () => {
    render(<AuthoringStatusCard 요청={모니터줄} 지금={지금} />);
    expect(screen.queryByText('탐색한 화면')).toBeNull();
    expect(screen.queryByText('작성한 케이스 파일')).toBeNull();
    expect(screen.queryByRole('progressbar', { name: '시간' })).toBeNull();
    expect(screen.queryByText('PRD 요구사항')).toBeNull();
  });

  it('자식이 끝났으면 지금 하는 일은 마지막 표지가 아니라 에이전트 단계 글이다 — 올리는 동안 옛 단계가 보이지 않게', () => {
    const { container } = render(<AuthoringStatusCard 요청={{ ...모니터줄, stage: '올리는 중', progress: { ...모니터진척, childRunning: false } }} 지금={지금} />);
    expect(container.querySelector('.mon-big')?.textContent).toBe('저장하고 PR 을 만드는 중');
  });

  it('값이 없는 칸은 — 와 이유를 적고 대기 중이면 무엇 · 언제부터를 적는다', () => {
    const { container } = render(
      <AuthoringStatusCard
        요청={줄({ progress: { childRunning: true, elapsedSec: 60, limitSec: 0, caseFiles: 0, tokens: 0, sessions: [60], steps: [{ name: '창 훑기', sec: 60 }], waiting: { what: 'PC 할당', since: '2026-09-28T11:04:00Z' } } })}
        지금={지금}
      />,
    );
    const 숫자 = container.querySelector('.mon-facts')?.textContent ?? '';
    expect(숫자).toContain('요구사항 목록이 없는 작성');
    expect(숫자).toContain('아직 실행 전');
    expect(숫자).toContain('아직 측정 전');
    expect(숫자).toContain('PC 할당');
    expect(숫자).toContain('20:04부터');
    expect(container.querySelector('.mon-time')?.textContent).toContain('1 / 11 단계');
    expect(container.querySelector('.mon-log')).toBeNull();
  });

  it('새 칸이 없는 옛 진척은 지금 카드 그대로다 — 탐색한 화면과 작성한 케이스 파일이 보인다', () => {
    const { container } = render(<AuthoringStatusCard 요청={줄({})} 지금={지금} />);
    expect(container.querySelector('.mon')).toBeNull();
    expect(screen.getByText('탐색한 화면')).toBeTruthy();
    expect(screen.getByText('작성한 케이스 파일')).toBeTruthy();
  });

  it('끝난 요청은 새 칸이 있어도 지금 카드 그대로다 — 요구사항 집계 줄이 보인다', () => {
    const { container } = render(
      <AuthoringStatusCard
        요청={줄({ status: 'DONE', stage: '끝', finishedAt: '2026-09-28T13:24:33Z', progress: 모니터진척 })}
        커버리지={{ total: 215, cased: 208, held: 0, excluded: { 비대상: 7 }, later: [], missing: [], casedFn: 100, casedUi: 108 }}
        지금={지금}
      />,
    );
    expect(container.querySelector('.mon')).toBeNull();
    expect(screen.getByText('PRD 요구사항')).toBeTruthy();
  });
});
