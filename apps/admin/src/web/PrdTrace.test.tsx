// @vitest-environment jsdom
// 「PRD 관리」 요구 줄의 추적표 칸 · 편 줄 테스트 구획 · 추적표 엑셀 버튼을 본다
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { api, ApiError, type LastResult } from './api.js';
import { Prd } from './Prd.js';
import { 판 } from './prd.fixture.js';
import type { PrdNow } from './prdApi.js';
import type { 판정 } from './role.js';

const { 지금, 엑셀 } = vi.hoisted(() => ({
  지금: vi.fn((_s: string): Promise<PrdNow> => Promise.reject(new Error('판을 정하지 않았다'))),
  엑셀: vi.fn((_s: string): Promise<{ 파일: Blob; 머리: string | null }> => Promise.reject(new Error('엑셀을 정하지 않았다'))),
}));

vi.mock('./prdApi.js', () => ({ prdApi: { now: 지금, rtmExport: 엑셀, apis: () => Promise.resolve({ apis: [] }) } }));

const 보는사람: 판정 = () => false;

const 덮음 = (tcId: string, axis: string, techniques: string[] = [], platforms: ('desktop' | 'mobile')[] = ['desktop']) => ({
  tcId,
  axis,
  techniques,
  platforms,
});

const 결과 = (tcId: string, platform: 'desktop' | 'mobile', status: LastResult['status']): LastResult => ({
  tcId,
  platform,
  status,
  historyId: 1,
  runId: 1,
  durationMs: 100,
  finishedAt: '2026-10-11T01:00:00Z',
  recent: [status],
});

// 아이디(MKT-REQ-031)는 기능 둘 · UI 하나, 아이디 칸(MKT-REQ-032)은 아무도 안 덮는다
const 덮인판 = () =>
  판({
    cases: {
      'MKT-REQ-031': [
        덮음('MKT-FN-001', '정상', ['동등 분할']),
        덮음('MKT-FN-002', '경계', ['경계값 분석', '동등 분할'], ['desktop', 'mobile']),
        덮음('MKT-UI-001', 'UI'),
      ],
      'MKT-REQ-040': [덮음('MKT-FN-010', '예외')],
      'MKT-REQ-041': [덮음('MKT-FN-011', '정상')],
    },
  });

beforeEach(() => {
  지금.mockReset();
  지금.mockResolvedValue(덮인판());
  엑셀.mockReset();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const 줄of = (reqId: string) => screen.getByRole('button', { name: new RegExp(reqId) });
const 서랍 = () => screen.getAllByRole('dialog')[0]!;
const 열기 = (reqId: string) => {
  fireEvent.click(줄of(reqId));
  return 서랍();
};

describe('PRD 관리 — 요구사항 추적표 칸', () => {
  it('줄마다 테스트 수 · 결과 꼬리표를 달고, 서랍에 기능 · UI 건수 고리와 마지막 결과를 보인다', async () => {
    const 부름 = vi.spyOn(api, 'lastByCase').mockResolvedValue({
      items: [
        결과('MKT-FN-001', 'desktop', 'PASS'),
        결과('MKT-FN-002', 'desktop', 'PASS'),
        결과('MKT-FN-002', 'mobile', 'FAIL'),
        결과('MKT-UI-001', 'desktop', 'PASS'),
        결과('MKT-FN-010', 'desktop', 'PASS'),
      ],
    });
    render(<Prd service="MKT" 할수={보는사람} 결과보나 케이스보나 />);
    const 아이디줄 = await screen.findByRole('button', { name: /MKT-REQ-031/ });
    // 기기 한쪽만 깨져도 그 케이스는 실패다 — 케이스 목록과 같은 규칙
    await vi.waitFor(() => expect(아이디줄.querySelector('.prd-res .verdict')?.className).toBe('verdict v-fail'));
    expect(부름).toHaveBeenCalledOnce();
    expect(아이디줄.querySelector('.prd-tests')?.textContent).toBe('기능 2 · UI 1');
    expect(아이디줄.querySelector('.prd-res')?.textContent).toBe('Fail');
    expect(줄of('MKT-REQ-032').querySelector('.prd-res')?.textContent).toBe('미작성');
    expect(줄of('MKT-REQ-032').querySelector('.prd-tests')?.textContent).toBe('테스트 없음');
    expect(줄of('MKT-REQ-040').querySelector('.prd-res .verdict')?.className).toBe('verdict v-pass');
    expect(줄of('MKT-REQ-041').querySelector('.prd-res .verdict')?.className).toBe('verdict v-na');

    const 아이디 = 열기('MKT-REQ-031');
    expect(within(아이디).getByRole('link', { name: '기능 2건' }).getAttribute('href')).toBe('#/cases/fn/req/MKT-REQ-031');
    expect(within(아이디).getByRole('link', { name: 'UI 1건' }).getAttribute('href')).toBe('#/cases/ui/req/MKT-REQ-031');
    expect(within(아이디).getByText('Fail 1 / 3').className).toBe('verdict v-fail');
    // 실패 숫자를 누르면 실패한 케이스만 거른 목록이 열린다 (점검 8.7)
    expect(within(아이디).getByText('Fail 1 / 3').getAttribute('href')).toBe('#/cases/fn/req/MKT-REQ-031?last=FAIL');
    expect(열기('MKT-REQ-032').querySelector('.prd-trace')?.textContent).toBe('미작성');
    expect(열기('MKT-REQ-040').querySelector('.prd-trace .verdict')?.textContent).toBe('Pass');
    expect(열기('MKT-REQ-041').querySelector('.prd-trace .verdict')?.className).toBe('verdict v-na');
  });

  it('못 읽은 케이스는 결과 숫자 옆에 못 읽음 건수로 따로 보이고, 케이스가 다 못 읽음이면 미커버다 · 못 읽음만으로 Not tested 면 Not tested 0 을 안 보인다', async () => {
    vi.spyOn(api, 'lastByCase').mockResolvedValue({
      items: [
        결과('MKT-FN-001', 'desktop', 'PASS'),
        결과('MKT-FN-002', 'desktop', 'PASS'),
        결과('MKT-FN-002', 'mobile', 'PASS'),
        { ...결과('MKT-UI-001', 'desktop', 'NA'), unread: true },
        { ...결과('MKT-FN-010', 'desktop', 'NA'), unread: true },
      ],
    });
    render(<Prd service="MKT" 할수={보는사람} 결과보나 케이스보나 />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });
    await vi.waitFor(() => expect(줄of('MKT-REQ-031').querySelector('.prd-res')?.textContent).toBe('못 읽음 1'));
    expect(줄of('MKT-REQ-040').querySelector('.prd-res')?.textContent).toBe('미커버(못 읽음)');
    const 서랍안 = 열기('MKT-REQ-031');
    const 추적안 = 서랍안.querySelector<HTMLElement>('.prd-trace')!;
    expect(within(추적안).getByText('못 읽음 1').className).toBe('verdict v-na');
    expect(within(추적안).queryByText(/Not tested/)).toBeNull();
    expect(within(열기('MKT-REQ-040')).getAllByText('미커버(못 읽음)').length).toBeGreaterThan(0);
  });

  it('실패가 UI 케이스에만 있으면 실패 숫자가 UI 목록으로 연다 (점검 8.7)', async () => {
    vi.spyOn(api, 'lastByCase').mockResolvedValue({
      items: [결과('MKT-FN-001', 'desktop', 'PASS'), 결과('MKT-FN-002', 'desktop', 'PASS'), 결과('MKT-UI-001', 'desktop', 'FAIL')],
    });
    render(<Prd service="MKT" 할수={보는사람} 결과보나 케이스보나 />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });
    const 아이디 = 열기('MKT-REQ-031');
    await vi.waitFor(() => expect(within(아이디).getByText('Fail 1 / 3').getAttribute('href')).toBe('#/cases/ui/req/MKT-REQ-031?last=FAIL'));
  });

  it('기능 · UI 양쪽에 실패가 있으면 UI 쪽 고리를 하나 더 단다', async () => {
    vi.spyOn(api, 'lastByCase').mockResolvedValue({
      items: [결과('MKT-FN-001', 'desktop', 'FAIL'), 결과('MKT-FN-002', 'desktop', 'PASS'), 결과('MKT-UI-001', 'desktop', 'FAIL')],
    });
    render(<Prd service="MKT" 할수={보는사람} 결과보나 케이스보나 />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });
    const 아이디 = 열기('MKT-REQ-031');
    await vi.waitFor(() => expect(within(아이디).getByText('Fail 2 / 3').getAttribute('href')).toBe('#/cases/fn/req/MKT-REQ-031?last=FAIL'));
    expect(within(아이디).getByText('UI Fail 1건 보기').getAttribute('href')).toBe('#/cases/ui/req/MKT-REQ-031?last=FAIL');
  });

  it('케이스 read 가 없으면 실패 숫자도 고리가 아니다', async () => {
    vi.spyOn(api, 'lastByCase').mockResolvedValue({ items: [결과('MKT-FN-001', 'desktop', 'FAIL')] });
    render(<Prd service="MKT" 할수={보는사람} 결과보나 />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });
    const 아이디 = 열기('MKT-REQ-031');
    await vi.waitFor(() => expect(within(아이디).getByText(/^Fail \d+ \/ 3$/).tagName).toBe('SPAN'));
  });

  it('상세 창 「세부 사항」의 테스트 줄에 종류 · 기법 숫자를 보인다', async () => {
    render(<Prd service="MKT" 할수={보는사람} />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });
    열기('MKT-REQ-031');
    const 구획 = screen.getByText('테스트', { selector: 'dt' }).nextElementSibling as HTMLElement;
    expect([...구획.querySelectorAll('.prd-kv span')].map((x) => x.textContent)).toEqual([
      '정상 1',
      '경계 1',
      '예외 0',
      'UI 1',
      '경계값 분석 1',
      '동등 분할 2',
    ]);
    expect(구획.closest('details')?.querySelector('summary')?.textContent).toBe('세부 사항');
  });

  it('게임 시나리오가 덮는 요구는 서랍 종류 숫자에 미션을 더한다 — 0 이면 안 그린다', async () => {
    지금.mockResolvedValue(판({ cases: { 'MKT-REQ-031': [덮음('MKT-FN-001', '정상'), 덮음('MKT-GS-001', '미션')] } }));
    render(<Prd service="MKT" 할수={보는사람} />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });
    열기('MKT-REQ-031');
    const 구획 = screen.getByText('테스트', { selector: 'dt' }).nextElementSibling as HTMLElement;
    expect([...구획.querySelectorAll('.prd-kv span')].map((x) => x.textContent).slice(0, 5)).toEqual(['정상 1', '경계 0', '예외 0', 'UI 0', '미션 1']);
  });

  it('실행 read 가 없으면 결과를 부르지 않고, 케이스 read 가 없으면 건수가 글자뿐이다', async () => {
    const 부름 = vi.spyOn(api, 'lastByCase');
    render(<Prd service="MKT" 할수={보는사람} />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });
    const 아이디 = 열기('MKT-REQ-031');
    expect(within(아이디).getByText('기능 2건').tagName).toBe('SPAN');
    expect(within(아이디).queryByRole('link')).toBeNull();
    expect(아이디.querySelector('.verdict')).toBeNull();
    expect(줄of('MKT-REQ-031').querySelector('.verdict')).toBeNull();
    expect(부름).not.toHaveBeenCalled();
  });

  it('마지막 결과를 못 읽으면 결과 칸을 비우고 그 까닭을 알린다', async () => {
    vi.spyOn(api, 'lastByCase').mockRejectedValue(new ApiError(500, 'INTERNAL', 'DB 연결이 끊겼습니다'));
    render(<Prd service="MKT" 할수={보는사람} 결과보나 케이스보나 />);
    expect(await screen.findByText(/^마지막 결과를 못 읽었습니다 — /)).toBeTruthy();
    expect(줄of('MKT-REQ-031').querySelector('.verdict')).toBeNull();
    expect(열기('MKT-REQ-031').querySelector('.verdict')).toBeNull();
  });

  it('성능 목표가 있는 요구는 개수와 최근 판정을, 목표가 없는 요구는 아무것도 안 단다', async () => {
    지금.mockResolvedValue(
      판({
        cases: 덮인판().cases,
        perf: {
          'MKT-REQ-031': { targets: 2, verdict: 'FAIL', runId: 12 },
          'MKT-REQ-040': { targets: 1, verdict: null, runId: null },
          'MKT-REQ-041': { targets: 1, verdict: 'PASS', runId: 9 },
        },
      }),
    );
    render(<Prd service="MKT" 할수={보는사람} />);
    await screen.findByRole('button', { name: /MKT-REQ-031/ });

    const 아이디 = 열기('MKT-REQ-031');
    const 실패 = within(아이디).getByText('Fail', { selector: '.prd-perf *' });
    expect(아이디.querySelector('.prd-perf')!.textContent).toContain('성능 목표 2개');
    expect(실패.tagName).toBe('A');
    expect(실패.getAttribute('href')).toBe('#/perf/runs/12');
    expect(실패.className).toContain('v-fail');

    const 미실행 = 열기('MKT-REQ-040').querySelector('.prd-perf .verdict')!;
    expect(미실행.textContent).toBe('Not tested');
    expect(미실행.tagName).toBe('SPAN');

    expect(열기('MKT-REQ-041').querySelector('.prd-perf a')!.className).toContain('v-pass');
    expect(열기('MKT-REQ-032').querySelector('.prd-perf')).toBeNull();
  });

  it('추적표 엑셀은 보기 권한으로 받고 서버가 준 이름으로 저장한다', async () => {
    엑셀.mockResolvedValue({ 파일: new Blob(['x']), 머리: 'attachment; filename="MKT-RTM-v12-2026-10-11.xlsx"' });
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:rtm'), revokeObjectURL: vi.fn() });
    const 누름 = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    render(<Prd service="MKT" 할수={보는사람} />);
    fireEvent.click(await screen.findByRole('button', { name: /^다운로드/ }));
    fireEvent.click(screen.getByRole('button', { name: '추적표 엑셀 다운로드' }));
    expect(엑셀).toHaveBeenCalledWith('MKT');
    await vi.waitFor(() => expect(누름).toHaveBeenCalledOnce());
    expect((누름.mock.contexts[0] as HTMLAnchorElement).download).toBe('MKT-RTM-v12-2026-10-11.xlsx');
  });
});
