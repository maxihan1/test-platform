// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Explore, 다시읽기 } from './Explore.js';
import { 가짜서버, 목록, 목표, 상세, 실행목표, 의심, 줄 } from './explore.fixture.js';
import { PC화면통로 } from './PcScreen.js';

let 서버: ReturnType<typeof 가짜서버>;
const 원래간격 = { ...다시읽기 };

beforeEach(() => {
  서버 = 가짜서버();
  sessionStorage.clear();
  다시읽기.AI일ms = 15;
  다시읽기.탐색ms = 15;
  서버.목록 = 목록({ goals: [목표(1)], runs: [줄(17021, { status: 'RUNNING' })] });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Object.assign(다시읽기, 원래간격);
});

const 그린다 = (쓰나 = true) => render(<Explore service="CAT" 쓰나={쓰나} />);
const 목표들 = () => within(screen.getByRole('list', { name: '탐색 목표' })).getAllByRole('listitem');

describe('[탐색] 진행 화면 (도메인/탐색적테스트 §8.22 "진행 화면")', () => {
  it('목표마다 상태를 적고 지금 하는 목표에 표시한다. 진행 중에는 목표를 선택하는 판이 없다', async () => {
    const 재현됨 = { state: 'REPRODUCED' as const, seen: [], why: null, image: false, video: null };
    서버.상세 = 상세(17021, {
      goals: [실행목표(1, { status: 'DONE', endReason: 'AI' }), 실행목표(2, { status: 'DONE', endReason: 'ERROR' }), 실행목표(3, { status: 'EXPLORING' }), 실행목표(4)],
      findings: [의심(1, 1, { repro: 재현됨 }), 의심(2, 3), 의심(3, 3)],
    });
    그린다();
    expect(await screen.findByText('진행 중 · 탐색 #17021')).toBeTruthy();
    expect(목표들().map((li) => li.querySelector('small')?.textContent)).toEqual(['완료 · 결함 의심 1건 재현 확인', '실패', '탐색 중 · 결함 의심 2건', '대기']);
    expect(목표들().map((li) => li.getAttribute('aria-current'))).toEqual([null, null, 'step', null]);
    expect(screen.getByText(/테스터 · 빌드 2\.1\.3 · 목표 4개 중 2개 완료$/)).toBeTruthy();
    const 지금 = within(screen.getByRole('region', { name: '지금 확인하는 결함 의심' }));
    expect(지금.getByText('의심 3')).toBeTruthy();
    expect(지금.getByText(/같은 조건에서 3회 중 2회 나타났습니다\. 이 목표가 완료되면/)).toBeTruthy();
    expect(screen.queryByRole('region', { name: '신규 탐색' })).toBeNull();
    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  it('재현 확인 중이면 아직 확인하지 않은 결함 의심을 보인다', async () => {
    서버.상세 = 상세(17021, {
      goals: [실행목표(1, { status: 'CHECKING', endReason: 'AI' })],
      findings: [의심(1, 1, { repro: { state: 'NOT_REPRODUCED', seen: [], why: null, image: false, video: null } }), 의심(2, 1), 의심(3, 1)],
    });
    그린다();
    expect(await screen.findByText('재현 확인 중 · 결함 의심 3건')).toBeTruthy();
    expect(screen.getByText('의심 2')).toBeTruthy();
    expect(screen.getByText(/다른 AI가 절차만 보고 재현을 확인하는 중입니다/)).toBeTruthy();
  });

  it('PC 를 할당한 동안만 실시간 화면을 열고, 다시 읽어 상태를 따라간다', async () => {
    vi.stubGlobal('VideoDecoder', class {});
    const 받기 = vi.spyOn(PC화면통로, '받기').mockReturnValue(new Promise(() => {}));
    서버.상세 = 상세(17021, { log: [{ at: '2026-12-24T01:31:08.000Z', kind: 'SAID', text: '같은 조건으로 다시 확인하는 중', until: null }] });
    그린다();
    expect(await screen.findByText('PC를 기다리는 중입니다')).toBeTruthy();
    expect(screen.getByText('같은 조건으로 다시 확인하는 중')).toBeTruthy();
    expect(받기).not.toHaveBeenCalled();
    서버.상세 = 상세(17021, { screen: true });
    expect(await screen.findByText('게임을 여는 중')).toBeTruthy();
    expect(받기.mock.calls[0]?.[0]).toBe('/api/explore/runs/17021/pc-screen');
    서버.상세 = 상세(17021, { stalled: true });
    expect(await screen.findByText('응답 없음 · 탐색 #17021')).toBeTruthy();
    expect(screen.getByText('PC를 기다리는 중입니다')).toBeTruthy();
  });

  it('대기 중이면 목표 목록과 순서를 기다린다는 글만 보이고 중단할 수 있다', async () => {
    서버.목록 = 목록({ runs: [줄(17021, { status: 'PENDING', startedAt: null })] });
    서버.상세 = 상세(17021, { status: 'PENDING', startedAt: null, buildNo: null });
    그린다();
    expect(await screen.findByText('대기 중 · 탐색 #17021')).toBeTruthy();
    expect(screen.getByText('순서를 기다리는 중입니다. 같은 게임의 테스트 작성이나 앞선 측정 · 탐색이 완료되면 시작합니다')).toBeTruthy();
    expect(목표들()).toHaveLength(1);
    expect(screen.queryByText('PC를 기다리는 중입니다')).toBeNull();
    expect(screen.getByRole('button', { name: '탐색 중단' })).toBeTruthy();
  });

  it('[탐색 중단]은 한 번 확인하고, 에이전트가 닫을 때까지 중단하는 중이다가 닫히면 목표 목록으로 돌아간다', async () => {
    서버.상세 = 상세(17021);
    그린다();
    fireEvent.click(await screen.findByRole('button', { name: '탐색 중단' }));
    const 창 = within(screen.getByRole('dialog'));
    expect(창.getByText('완료된 목표의 결과는 남고, 남은 목표는 목록에 그대로 있습니다')).toBeTruthy();
    expect(서버.변경들()).toEqual([]);
    fireEvent.click(창.getByRole('button', { name: '탐색 중단' }));
    await waitFor(() => expect(서버.변경들()).toEqual([{ method: 'POST', path: '/api/explore/runs/17021/stop', body: {} }]));
    const 읽은 = 서버.읽은번;
    await waitFor(() => expect(서버.읽은번).toBeGreaterThan(읽은 + 3));
    expect(screen.getByRole<HTMLButtonElement>('button', { name: '중단하는 중' }).disabled).toBe(true);
    서버.목록 = 목록({ goals: [목표(1)], runs: [줄(17021, { status: 'STOPPED' })] });
    expect(await screen.findByRole('region', { name: '신규 탐색' })).toBeTruthy();
  });

  it('중단이 거절되면 이유를 보인다', async () => {
    서버.상세 = 상세(17021);
    서버.거절['POST /api/explore/runs/17021/stop'] = { status: 409, body: { error: 'NOT_RUNNING' } };
    그린다();
    fireEvent.click(await screen.findByRole('button', { name: '탐색 중단' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '탐색 중단' }));
    expect((await screen.findByRole('alert')).textContent).toBe('이미 종료된 탐색입니다');
  });

  it('실행 read 만 있으면 진행은 보이고 [탐색 중단]은 없다', async () => {
    서버.상세 = 상세(17021);
    그린다(false);
    expect(await screen.findByText('진행 중 · 탐색 #17021')).toBeTruthy();
    expect(screen.queryAllByRole('button')).toEqual([]);
  });
});
