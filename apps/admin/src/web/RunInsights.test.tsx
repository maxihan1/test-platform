// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';

import {
  api,
  type ItemStatus,
  type Platform,
  type RunInsights as 비교값,
  type RunItemSummary,
  type RunSummary,
  type 변화,
  type 실패덩어리,
} from './api.js';
import { 통과알림목록, 해결목록 } from './RunInsights.js';
import { RunResult } from './RunResult.js';
import { RunWatch } from './RunWatch.js';
import { 지켜본다 } from './runWatchStore.js';
import type { 판정 } from './role.js';

// 옛 등급 셋의 판정을 그대로 옮긴 것 — 운영은 전부, 실행까지는 머지·설정 빼고, 보기만은 받기뿐
const 실행까지: 판정 = (무엇) => 무엇 !== '작성머지' && 무엇 !== '설정';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sessionStorage.clear();
  지켜본다(null);
});

const RUN_ID = 5011;

const 실행: RunSummary = {
  runId: RUN_ID,
  title: '결제 회귀',
  triggeredBy: 'zzi',
  triggeredByName: '테스터',
  env: 'qa',
  baseUrl: 'https://zzi.example.test',
  serviceName: '결제',
  status: 'RUNNING',
  startedAt: '2026-09-21T00:59:00.000Z',
  finishedAt: null,
  counts: { total: 2, pass: 0, fail: 0, na: 0, running: 2 },
};

function 항목(
  historyId: number,
  tcId: string,
  tcName: string,
  status: ItemStatus,
  finishedAt: string | null = '2026-09-21T01:00:00.000Z',
): RunItemSummary {
  return {
    historyId,
    tcId,
    tcName,
    platform: 'desktop',
    attempt: 1,
    params: {},
    paramSchema: {},
    status,
    durationMs: finishedAt === null ? null : 1200,
    error: null,
    startedAt: '2026-09-21T00:59:00.000Z',
    finishedAt,
  };
}

function 견줌(tcId: string, tcName: string, 판정: 변화): 비교값['케이스들'][number] {
  return { tcId, tcName, platform: 'desktop' as Platform, 판정 };
}

function 덩어리(대표문장: string, historyIds: number[]): 실패덩어리 {
  return {
    대표문장,
    건수: historyIds.length,
    항목들: historyIds.map((historyId) => ({
      historyId,
      tcId: 'ZZI-0007',
      tcName: '장바구니 담기',
      platform: 'desktop' as Platform,
    })),
  };
}

function 비교(덮을것: Partial<비교값> = {}): 비교값 {
  return {
    previous: { runId: 5010, startedAt: '2026-09-20T01:00:00.000Z' },
    주소바뀜: false,
    빠진건수: 0,
    케이스들: [],
    실패덩어리들: [],
    ...덮을것,
  };
}

function 그리기(값: 비교값) {
  return render(<해결목록 insights={값} />);
}

describe('통과 · 알림 (도메인/실행 §8.3)', () => {
  const 알림 = {
    historyId: 77,
    tcId: 'BRM-FN-166',
    tcName: '보스 처치 알림',
    platform: 'android' as Platform,
    statement: '보스를 잡으면 알림이 뜬다',
    notice: '기획서 문장과 글자가 다름(기대 보스 처치! 획득 / 화면 보스 처치! 보스의 왕관 조각 획득)',
  };

  it('알림이 있으면 접힌 줄 하나로 세고 펼치면 문장 · 알림 · 항목 상세 주소가 있다', () => {
    render(<통과알림목록 runId={RUN_ID} insights={비교({ 통과알림들: [알림, { ...알림, historyId: 78 }] })} />);

    expect(screen.getByText('Pass · 알림 2건')).toBeDefined();
    expect(document.querySelector('details')?.open).toBe(false);
    expect(screen.getAllByText(알림.notice)).toHaveLength(2);
    expect(screen.getAllByText(알림.statement)).toHaveLength(2);
    expect(document.querySelector('a')?.getAttribute('href')).toBe(`#/runs/${String(RUN_ID)}/items/77`);
  });

  it('서버가 상한에서 잘랐으면 전체 수를 적고 잘렸다고 알린다', () => {
    render(<통과알림목록 runId={RUN_ID} insights={비교({ 통과알림들: [알림], 통과알림수: 250 })} />);

    expect(screen.getByText('Pass · 알림 250건')).toBeDefined();
    expect(screen.getByText('앞 1건만 보입니다 — 나머지는 항목 상세에서 확인하세요')).toBeDefined();
  });

  it('알림이 없거나 칸을 모르는 옛 응답이면 그리지 않는다', () => {
    const { container } = render(<통과알림목록 runId={RUN_ID} insights={비교()} />);
    expect(container.innerHTML).toBe('');
    cleanup();
    const 없음 = render(<통과알림목록 runId={RUN_ID} insights={null} />);
    expect(없음.container.innerHTML).toBe('');
  });
});

describe('같은 사유로 실패는 해결 목록에 없다 (2026-10-19 ⑫)', () => {
  it('실패덩어리들이 와도 그리지 않는다 — 실패 카드 위 「실패 유형」 칩 줄로 갔다', () => {
    render(<해결목록 insights={{ previous: null, 주소바뀜: false, 빠진건수: 0, 케이스들: [], 실패덩어리들: [덩어리('결제 완료 안내가 보인다', [1, 2])] }} />);
    expect(screen.queryByText('같은 사유로 실패')).toBeNull();
    expect(screen.queryByText('결제 완료 안내가 보인다')).toBeNull();
  });
});

describe('해결 (SPEC §8.3 요약 띠 직전 대비 안)', () => {
  it('직전 실행에서 깨졌다가 이번에 통과한 케이스만 이름으로 적는다', () => {
    그리기(
      비교({
        케이스들: [
          견줌('ZZI-0001', '결제 취소 흐름', '새로깨짐'),
          견줌('ZZI-0002', '쿠폰 적용', '계속깨짐'),
          견줌('ZZI-0003', '주소 검색', '고쳐짐'),
          견줌('ZZI-0004', '로그인', '그대로'),
        ],
      }),
    );

    expect(screen.getByText('해결 1')).toBeDefined();
    expect(document.querySelector('details')?.open).toBe(false);
    expect(screen.getByText(/주소 검색/).textContent).toContain('PC');
    expect(screen.queryByText(/결제 취소 흐름/)).toBeNull();
    expect(screen.queryByText(/쿠폰 적용/)).toBeNull();
    expect(screen.queryByText(/로그인/)).toBeNull();
  });

  it('접힌 줄의 수는 케이스 수다 — 두 디바이스가 고쳐진 케이스 하나는 「해결 1」', () => {
    그리기(비교({ 케이스들: [견줌('ZZI-0003', '주소 검색', '고쳐짐'), { ...견줌('ZZI-0003', '주소 검색', '고쳐짐'), platform: 'mobile' }] }));

    expect(screen.getByText('해결 1')).toBeDefined();
    expect(screen.getAllByText(/주소 검색/)).toHaveLength(2);
  });

  it('고쳐진 것이 없으면 접힌 줄도 없다', () => {
    그리기(비교({ 케이스들: [견줌('ZZI-0004', '로그인', '그대로')] }));

    expect(document.querySelector('details')).toBeNull();
  });
});

describe('도는 중인 실행 (SPEC §8.3 · §8.9)', () => {
  const 도는중응답 = {
    ...실행,
    items: [항목(21, 'ZZI-0009', '결제 승인', 'NA', null)],
    evidence: [],
  };

  it('아직 도는 중이면 견주기 조회를 아예 부르지 않는다', async () => {
    const 부름 = vi.spyOn(api, 'insights').mockResolvedValue(비교());
    vi.spyOn(api, 'run').mockResolvedValue(도는중응답);
    render(<RunResult runId={RUN_ID} 판정하기={() => 실행까지} />);

    await screen.findByText(/0 \/ 2 완료/);
    expect(부름).not.toHaveBeenCalled();
  });

  it('머리에 몇 건 끝났고 얼마 남았나를 적고 진행 상자는 누를 때만 뜬다', async () => {
    vi.spyOn(api, 'insights').mockResolvedValue(비교());
    vi.spyOn(api, 'run').mockResolvedValue(도는중응답);
    vi.spyOn(api, 'progress').mockResolvedValue({ items: [], remainingMs: 8 * 60_000 });
    // 진행 상자는 바깥 틀(RunWatch)이 든다 — 결과 화면과 같이 그린다
    render(
      <>
        <RunResult runId={RUN_ID} 판정하기={() => 실행까지} />
        <RunWatch 판정하기={() => 실행까지} />
      </>,
    );

    const 진행 = await screen.findByRole('button', { name: /0 \/ 2 완료 · 약 8분 남음/ });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(진행);
    const 창 = await screen.findByRole('dialog');
    // 진행 창 ⑤ — 도는 항목은 왼쪽 목록의 진행 중 줄에 번호 · 이름으로 선다
    expect(within(창).getAllByText('ZZI-0009').length).toBeGreaterThan(0);
    expect(창.querySelector('.lv-case.cur')?.textContent).toContain('ZZI-0009');
    expect(창.querySelector('.lv-case.cur')?.textContent).toContain('결제 승인');
  });
});
