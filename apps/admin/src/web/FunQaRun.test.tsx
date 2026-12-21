// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { FunQa실행 } from './api.js';
import { AuthoringNew } from './AuthoringNew.js';
import { FunQaRun } from './FunQaRun.js';
import { 물음누름 } from './startConfirm.fixture.js';

const 만든본문: unknown[] = [];
const 중단한번호: number[] = [];
const 삭제한번호: number[] = [];
let 시작가능 = true;
let 실행들: FunQa실행[] = [];
const 선택지 = {
  maps: [
    { key: 'stage:Winter', name: '소심한 눈사람', level: '쉬움' },
    { key: 'stage:Forest', name: '조용한 숲', level: '쉬움' },
    { key: 'stage:Desert', name: '뜨거운 사막', level: '보통' },
  ],
  players: [1, 2, 3, 4],
};

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return {
    ...진짜,
    api: {
      getFunQa: () => Promise.resolve({ canStart: 시작가능, options: 선택지, request: null, report: null }),
      listFunQaRuns: () => Promise.resolve({ runs: 실행들 }),
      createAuthoringRequest: (_service: string, body: unknown) => {
        만든본문.push(body);
        return Promise.resolve({ id: 9 });
      },
      submitAuthoringRequest: () => Promise.resolve({ ok: true }),
      discardAuthoring: (_service: string, id: number) => {
        삭제한번호.push(id);
        실행들 = 실행들.filter((r) => r.id !== id);
        return Promise.resolve({ ok: true });
      },
      authoringRequest: (_service: string, id: number) =>
        Promise.resolve({ id, log: id === 5 ? [{ at: '2026-12-09T01:10:00.000Z', kind: 'SAID', text: '시뮬 설계 검사를 다시 실행합니다', until: null }] : [] }),
      stopAuthoring: (_service: string, id: number) => {
        중단한번호.push(id);
        return Promise.resolve({ status: 'STOPPED' as const });
      },
    },
  };
});

vi.mock('./guideApi.js', () => ({
  guideApi: {
    now: () => Promise.resolve({ version: 2, intro: 'Boss Room', policy: '', rules: '', files: [], savedAt: null, savedByName: null }),
  },
}));

const 줄 = (덮을: Partial<FunQa실행>): FunQa실행 => ({ id: 1, status: 'DONE', createdAt: '2026-12-09T01:00:00.000Z', finishedAt: null, buildNo: '59', maps: ['stage:Winter'], players: [1], replayOf: null, play: true, requestedByName: '테스터', stage: null, error: null, cleared1P: 1, playedByPlayers: [], canResume: false, canDiscard: false, ...덮을 });

beforeEach(() => {
  만든본문.length = 0;
  중단한번호.length = 0;
  삭제한번호.length = 0;
  시작가능 = true;
  실행들 = [];
});

afterEach(cleanup);

const 시작단추 = () => screen.getByRole('button', { name: '측정 시작' }) as HTMLButtonElement;
const 맵체크 = (이름: string) => screen.getByRole('checkbox', { name: new RegExp(이름) }) as HTMLInputElement;

describe('[Fun QA] › [측정] (도메인/게임-플레이 "fun QA 작성" "화면")', () => {
  it('기본은 맵 전부 · 인원 첫 값 · 실제 플레이까지 켜짐이고, 맵이나 인원이 0개면 [측정 시작]이 꺼진다', async () => {
    render(<FunQaRun service="CAT" 윈도우 />);
    await screen.findByText('3곳 선택 · 3곳 중');
    expect(맵체크('소심한 눈사람').checked).toBe(true);
    expect((screen.getByRole('checkbox', { name: '1P' }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('checkbox', { name: '2P' }) as HTMLInputElement).checked).toBe(false);
    expect((screen.getByRole('checkbox', { name: /실제 플레이까지/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText('맵 3곳 × 인원 1개 · 예상 소요 시간 약 1시간 14분')).toBeTruthy();
    expect(시작단추().disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '전체 해제' }));
    expect(시작단추().disabled).toBe(true);
  });

  it('예상 소요 시간은 실제 플레이까지를 켠 Windows PC 게임에만 몬테카를로 · 규칙 확인 · 실제 플레이 시간을 더하고, 안내 문구도 그에 맞게 변경한다(LEFT-F1-78)', async () => {
    render(<FunQaRun service="CAT" 윈도우 />);
    await screen.findByText('맵 3곳 × 인원 1개 · 예상 소요 시간 약 1시간 14분');
    expect(screen.getByText(/엔진 싱크 95% 미만인 맵은 시뮬레이션하지 않아/)).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox', { name: /실제 플레이까지/ }));
    expect(screen.getByText('맵 3곳 × 인원 1개 · 예상 소요 시간 약 41분')).toBeTruthy();
    expect(screen.queryByText(/엔진 싱크 95% 미만인 맵은 시뮬레이션하지 않아/)).toBeNull();
    expect(screen.getByText('예상 시간은 CAT 측정의 엔진 설계 · 시뮬레이션 소요 시간으로 계산한 값입니다')).toBeTruthy();
    cleanup();
    render(<FunQaRun service="CAT" 윈도우={false} />);
    expect(await screen.findByText('맵 3곳 × 인원 1개 · 예상 소요 시간 약 41분')).toBeTruthy();
    expect(screen.queryByText(/엔진 싱크 95% 미만인 맵은 시뮬레이션하지 않아/)).toBeNull();
    expect((screen.getByRole('checkbox', { name: /실제 플레이까지/ }) as HTMLInputElement).checked).toBe(true);
  });

  it('난이도 칩은 그 난이도 맵이 다 켜져 있으면 끄고 아니면 켠다', async () => {
    render(<FunQaRun service="CAT" 윈도우 />);
    const 쉬움 = await screen.findByRole('button', { name: '쉬움' });
    fireEvent.click(쉬움);
    expect(맵체크('소심한 눈사람').checked).toBe(false);
    expect(맵체크('뜨거운 사막').checked).toBe(true);
    fireEvent.click(쉬움);
    expect(맵체크('조용한 숲').checked).toBe(true);
  });

  it('[측정 시작]을 누르고 확인하면 고른 맵 · 인원으로 측정을 건다. 실제 플레이까지를 끄면 play false 를 싣는다', async () => {
    render(<FunQaRun service="CAT" 윈도우 />);
    fireEvent.click(await screen.findByRole('button', { name: '쉬움' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '2P' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /실제 플레이까지/ }));
    fireEvent.click(시작단추());
    expect(screen.getByText('맵 1곳 · 1P · 2P 시뮬레이션을 시작합니다. 실제 플레이는 하지 않습니다')).toBeTruthy();
    물음누름('측정 시작');
    await waitFor(() => expect(만든본문).toHaveLength(1));
    expect(만든본문[0]).toEqual({ kind: 'AUTHOR', params: { funQa: true, maps: ['stage:Desert'], players: [1, 2], play: false } });
  });

  it('진행 중인 측정이 있으면 단계를 보이고 [측정 시작]을 끈다. 실제 플레이만 하는 측정은 두 단계다', async () => {
    실행들 = [줄({ id: 7, status: 'RUNNING', replayOf: 3, stage: 'fun QA 실제 플레이' }), 줄({ id: 3 })];
    render(<FunQaRun service="CAT" 윈도우 />);
    const 진행 = within(await screen.findByRole('region', { name: '진행 중' }));
    expect(진행.getByText('진행 중 · 측정 #7')).toBeTruthy();
    expect(진행.getAllByRole('listitem').map((x) => x.textContent)).toEqual(['1 실제 플레이', '2 리포트']);
    expect(진행.getByRole('listitem', { current: 'step' }).textContent).toBe('1 실제 플레이');
    await screen.findByText('3곳 선택 · 3곳 중');
    expect(시작단추().disabled).toBe(true);
    const 기록 = within(screen.getByRole('region', { name: '측정 기록' }));
    expect(기록.getByText('실제 플레이만 · 리포트 #3 · 맵 1곳')).toBeTruthy();
    expect(기록.getByRole('link', { name: '리포트' }).getAttribute('href')).toBe('#/funqa/3');
  });

  it('실제 플레이를 켠 측정은 엔진 설계 뒤에 규칙 확인 단계가 있다', async () => {
    실행들 = [줄({ id: 7, status: 'RUNNING', play: true, stage: 'fun QA 규칙 확인' }), 줄({ id: 3 })];
    render(<FunQaRun service="CAT" 윈도우 />);
    const 진행 = within(await screen.findByRole('region', { name: '진행 중' }));
    expect(진행.getAllByRole('listitem').map((x) => x.textContent)).toEqual(['1 엔진 설계', '2 규칙 확인', '3 시뮬레이션', '4 실제 플레이', '5 리포트']);
    expect(진행.getByRole('listitem', { current: 'step' }).textContent).toBe('2 규칙 확인');
  });

  it('Windows PC 게임이 아니면 실제 플레이를 켠 측정도 규칙 확인 · 실제 플레이 단계가 없다', async () => {
    실행들 = [줄({ id: 7, status: 'RUNNING', play: true, stage: 'fun QA 시뮬레이션' }), 줄({ id: 3 })];
    render(<FunQaRun service="CAT" 윈도우={false} />);
    const 진행 = within(await screen.findByRole('region', { name: '진행 중' }));
    expect(진행.getAllByRole('listitem').map((x) => x.textContent)).toEqual(['1 엔진 설계', '2 시뮬레이션', '3 리포트']);
    expect(진행.getByRole('listitem', { current: 'step' }).textContent).toBe('2 시뮬레이션');
  });

  it('[테스트 작성]으로 가는 링크가 없고, 진행 중인 측정은 확인 창 뒤 [측정 중단]으로 중단한다 (2026-12-09 사용자)', async () => {
    실행들 = [줄({ id: 7, status: 'RUNNING', stage: 'fun QA 시뮬레이션' }), 줄({ id: 3 })];
    render(<FunQaRun service="CAT" 윈도우 />);
    const 진행 = within(await screen.findByRole('region', { name: '진행 중' }));
    expect(document.querySelector('a[href^="#/authoring"]')).toBeNull();
    fireEvent.click(진행.getByRole('button', { name: '측정 중단' }));
    expect(screen.getByText('측정 #7 을 중단합니다. 완료된 맵 결과는 7일 동안 남아 [이어서 측정]으로 남은 맵만 실행할 수 있습니다')).toBeTruthy();
    물음누름('측정 중단');
    await waitFor(() => expect(중단한번호).toEqual([7]));
  });

  it('실패한 측정은 [측정 기록] 줄에 이유를 보인다', async () => {
    실행들 = [줄({ id: 5, status: 'FAILED', error: 'fun QA 시뮬 설계 검사를 두 번 통과하지 못했다' }), 줄({ id: 3 })];
    render(<FunQaRun service="CAT" 윈도우 />);
    const 기록 = within(await screen.findByRole('region', { name: '측정 기록' }));
    expect(기록.getByText('fun QA 시뮬 설계 검사를 두 번 통과하지 못했다')).toBeTruthy();
    expect(기록.getByText('#5')).toBeTruthy();
  });

  it('이어서 측정할 수 있는 줄에만 [이어서 측정]이 있고, 확인 창 뒤 그 측정을 이어받는 요청을 보낸다(#16824)', async () => {
    실행들 = [줄({ id: 5, status: 'FAILED', error: '시뮬레이션을 못 끝냈다', canResume: true }), 줄({ id: 4, status: 'FAILED' }), 줄({ id: 3 })];
    render(<FunQaRun service="CAT" 윈도우 />);
    const 기록 = within(await screen.findByRole('region', { name: '측정 기록' }));
    expect(기록.getAllByRole('button', { name: '이어서 측정' })).toHaveLength(1);
    fireEvent.click(기록.getByRole('button', { name: '이어서 측정' }));
    expect(screen.getByText('측정 #5 의 엔진 설계 · 규칙 확인 · 완료된 맵 결과를 다시 쓰고 남은 단계만 실행합니다. 작업 폴더가 남아 있지 않으면 처음부터 실행합니다')).toBeTruthy();
    물음누름('이어서 측정');
    await waitFor(() => expect(만든본문).toEqual([{ kind: 'RERUN', sourceId: 5, resume: true }]));
  });

  it('FAILED · STOPPED 줄에는 [로그]가 있고, 누르면 그 줄 아래에 AI 작업 기록을 펼친다. [테스트 작성]으로 보내지 않는다(LEFT-F1-81)', async () => {
    실행들 = [줄({ id: 5, status: 'FAILED' }), 줄({ id: 4, status: 'STOPPED' }), 줄({ id: 3 })];
    render(<FunQaRun service="CAT" 윈도우 />);
    const 기록 = within(await screen.findByRole('region', { name: '측정 기록' }));
    expect(기록.getAllByRole('button', { name: '로그' })).toHaveLength(2);
    const 로그 = 기록.getAllByRole('button', { name: '로그' })[0]!;
    fireEvent.click(로그);
    expect(await 기록.findByText('시뮬 설계 검사를 다시 실행합니다')).toBeTruthy();
    expect(로그.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(기록.getAllByRole('button', { name: '로그' })[1]!);
    expect(await 기록.findByText('아직 AI 작업 기록이 없습니다')).toBeTruthy();
    expect(기록.queryByText('시뮬 설계 검사를 다시 실행합니다')).toBeNull();
    expect(document.querySelector('a[href^="#/authoring"]')).toBeNull();
  });

  it('삭제할 수 있는 줄(canDiscard)에만 [삭제]가 있고, 확인 창 뒤 삭제해 목록에서 뺀다(LEFT-F1-81)', async () => {
    실행들 = [줄({ id: 5, status: 'FAILED', canDiscard: true }), 줄({ id: 4, status: 'FAILED' }), 줄({ id: 3 })];
    render(<FunQaRun service="CAT" 윈도우 />);
    const 기록 = within(await screen.findByRole('region', { name: '측정 기록' }));
    expect(기록.getAllByRole('button', { name: '삭제' })).toHaveLength(1);
    fireEvent.click(기록.getByRole('button', { name: '삭제' }));
    expect(screen.getByText('#5 측정을 [측정 기록]에서 삭제합니다. 삭제한 측정은 복원하거나 이어서 측정할 수 없습니다')).toBeTruthy();
    물음누름('삭제');
    await waitFor(() => expect(삭제한번호).toEqual([5]));
    await waitFor(() => expect(기록.queryByText('#5')).toBeNull());
  });

  it('끝난 게임 기능 작성이 없으면 시작 칸 대신 안내만 보인다', async () => {
    시작가능 = false;
    render(<FunQaRun service="CAT" 윈도우 />);
    expect(await screen.findByText('게임 기능 작성이 완료되어야 fun QA 를 작성할 수 있습니다')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '측정 시작' })).toBeNull();
  });
});

describe('새 작성 — 게임은 작성 종류 칸이 없다 (2026-12-09 사용자)', () => {
  it('게임 새 작성의 방법 단계에 fun QA 가 없다', async () => {
    render(<AuthoringNew service="CAT" 앱종류="GAME" on넣었다={() => {}} />);
    fireEvent.click(await screen.findByRole('button', { name: '다음' }));
    expect(await screen.findByText('작성 방식 선택')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'fun QA' })).toBeNull();
    expect(screen.queryByText('작성 종류')).toBeNull();
  });
});
