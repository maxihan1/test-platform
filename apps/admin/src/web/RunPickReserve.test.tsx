// @vitest-environment jsdom
// 디바이스 선택 창의 Device VISION 예약 표시 검사 (도메인/호환성 §8.17 ②-1 "디바이스 예약" · 실행 §3.2 "디바이스 선택" · DRS-F2-06)

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { api, type CaseRow, type ServiceRow } from './api.js';
import { compatApi, type CompatDevice } from './compatApi.js';
import { 디바이스단계 } from './AuthoringNewDevices.js';
import { CompatDevicePick } from './CompatDevicePick.js';
import { 예약막힘, 예약시각글 } from './compatView.js';
import { 디바이스창, type 디바이스선택 } from './RunPickDevices.js';
import { RunPickModal } from './RunPickModal.js';

const 분 = 60_000;
const 지금부터 = (from: number, to: number) => ({ from: new Date(Date.now() + from * 분).toISOString(), to: new Date(Date.now() + to * 분).toISOString() });

const 케이스: CaseRow = {
  tcId: 'ZMV-001',
  name: 'ZMV-001 케이스',
  platforms: ['android'],
  precondition: [],
  filePath: 'tests/ZMV-001.spec.ts',
  paramSchema: {},
  expectedSchema: {},
  isActive: true,
  scannedAt: '2026-12-01T00:00:00.000Z',
};

const 서비스: ServiceRow = {
  id: 1,
  prefix: 'ZMV',
  name: '앱',
  color: '#123456', projectId: 1, projectName: '데모',
  envs: [{ env: 'qa', baseUrl: 'https://qa.example.com' }],
  hasSlackWebhook: false,
  permissions: { cases: 'write', runs: 'write', authoring: 'write' },
};

const 폰 = (serial: string, model: string, marketName: string, reservation?: CompatDevice['reservation']): CompatDevice => ({
  serial, model, marketName, manufacturer: 'samsung', os: '14', resolution: '1080x2400', state: 'IDLE', ...(reservation !== undefined && { reservation }),
});
// 지금 예약 시간인 것 · 20분 뒤 시작(30분 안) · 3시간 뒤 시작
const 폰들 = [
  폰('R3CR10TCVCD', 'SM-G996N', 'Galaxy S21+ 5G', 지금부터(-10, 110)),
  폰('RF9R408GKRR', 'SM-A325N', 'Galaxy A32', 지금부터(180, 300)),
  폰('R5CT21ABCDE', 'SM-S921N', 'Galaxy S24', 지금부터(20, 80)),
];

const 내것 = 폰('R3CR10TCVCD', 'SM-G996N', 'Galaxy S21+ 5G', { ...지금부터(-10, 110), mine: true });

function 실행창(초기디바이스: string[] = []) {
  vi.spyOn(api, 'deviceRange').mockResolvedValue({ min: 1, max: 2, groups: 2, multiDevice: false });
  vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: 폰들 });
  const onRun = vi.fn();
  render(<RunPickModal 케이스들={[케이스]} service={서비스} onRun={onRun} onClose={vi.fn()} 초기디바이스={초기디바이스} />);
  return { onRun };
}

describe('디바이스 선택 창의 예약 표시', () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(cleanup);

  it('실행 창은 지금 예약 시간이거나 30분 안에 시작하는 디바이스를 잠그고, 뒤 예약은 상태 칸에 보이기만 한다', async () => {
    실행창();
    fireEvent.click(await screen.findByRole('button', { name: '디바이스 선택' }));

    expect((screen.getByRole('checkbox', { name: 'Galaxy S21+ 5G SM-G996N' }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('checkbox', { name: 'Galaxy S24 SM-S921N' }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('checkbox', { name: 'Galaxy A32 SM-A325N' }) as HTMLInputElement).disabled).toBe(false);
    expect(screen.getAllByText(/^디바이스 예약 /)).toHaveLength(3);
  });

  it('[사용 가능만] 을 켜면 실행 창에서는 지금 예약된 디바이스도 빠지지만 이미 선택한 것은 남아 뺄 수 있다', async () => {
    실행창(['R5CT21ABCDE']);
    fireEvent.click(await screen.findByRole('button', { name: '디바이스 선택' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '사용 가능만' }));

    expect(screen.queryByRole('checkbox', { name: 'Galaxy S21+ 5G SM-G996N' })).toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Galaxy A32 SM-A325N' })).toBeTruthy();
    const 고른것 = screen.getByRole('checkbox', { name: 'Galaxy S24 SM-S921N' }) as HTMLInputElement;
    expect(고른것.checked && !고른것.disabled).toBe(true);
  });

  it('미리 선택한 디바이스에 지금 예약이 있으면 빨간 문장이 서고 [실행]을 눌러도 걸지 않는다', async () => {
    const { onRun } = 실행창(['R3CR10TCVCD', 'RF9R408GKRR']);

    expect(await screen.findByText(/^Galaxy S21\+ 5G 는 .+ 에 다른 예약이 있어 사용할 수 없습니다. 다른 디바이스를 선택해 주세요$/)).toBeTruthy();
    expect(screen.queryByText(/^Galaxy A32 는 /)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '실행' }));

    expect(screen.queryByRole('button', { name: '실행 시작' })).toBeNull();
    expect(onRun).not.toHaveBeenCalled();
    expect(screen.getAllByText('다른 예약과 시간이 맞물리는 디바이스가 있습니다').length).toBeGreaterThan(0);
  });

  it('실행 창은 내가 Device VISION 에서 한 예약(mine)을 잠그지 않고 "내 디바이스 예약" 으로 보인다 · [사용 가능만] 에도 남는다', async () => {
    vi.spyOn(api, 'deviceRange').mockResolvedValue({ min: 1, max: 2, groups: 2, multiDevice: false });
    vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: [내것] });
    render(<RunPickModal 케이스들={[케이스]} service={서비스} onRun={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: '디바이스 선택' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '사용 가능만' }));

    expect((screen.getByRole('checkbox', { name: 'Galaxy S21+ 5G SM-G996N' }) as HTMLInputElement).disabled).toBe(false);
    expect(screen.getByText(/^내 디바이스 예약 /)).toBeTruthy();
  });

  it('다시 실행 창이 미리 선택한 디바이스가 내 예약이면 빨간 문장이 없다', async () => {
    vi.spyOn(api, 'deviceRange').mockResolvedValue({ min: 1, max: 2, groups: 2, multiDevice: false });
    vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: [내것] });
    render(<RunPickModal 케이스들={[케이스]} service={서비스} onRun={vi.fn()} onClose={vi.fn()} 초기디바이스={['R3CR10TCVCD']} />);
    await screen.findByRole('button', { name: '디바이스 선택' });

    expect(screen.queryByText(/다른 예약이 있어 사용할 수 없습니다/)).toBeNull();
    expect(screen.queryByText('다른 예약과 시간이 맞물리는 디바이스가 있습니다')).toBeNull();
  });

  it('신규 작성은 qahub-runner 로 할당해서 내 예약(mine)도 잠그고 "디바이스 예약" 으로 보인다', async () => {
    vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: [내것] });
    render(<디바이스단계 고른={[]} on고름={vi.fn()} disabled={false} />);
    fireEvent.click(await screen.findByRole('button', { name: '디바이스 선택' }));

    expect((screen.getByRole('checkbox', { name: 'Galaxy S21+ 5G SM-G996N' }) as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByText(/^디바이스 예약 /)).toBeTruthy();
  });

  it('신규 작성의 선택 창도 지금 예약된 디바이스를 잠근다', async () => {
    vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: 폰들 });
    render(<디바이스단계 고른={[]} on고름={vi.fn()} disabled={false} />);
    fireEvent.click(await screen.findByRole('button', { name: '디바이스 선택' }));

    expect((screen.getByRole('checkbox', { name: 'Galaxy S21+ 5G SM-G996N' }) as HTMLInputElement).disabled).toBe(true);
  });

  it('정기 실행 마법사처럼 지금={false} 로 연 선택 창은 지금 예약된 디바이스도 고를 수 있다', () => {
    const 선택: 디바이스선택 = { 보임: true, 범위: null, env: '', 목록: 폰들, 목록오류: false, 고른: [], 바꾸기: vi.fn(), 막힘: null };
    render(<디바이스창 선택={선택} 안내="" 지금={false} />);
    fireEvent.click(screen.getByRole('button', { name: '디바이스 선택' }));

    expect((screen.getByRole('checkbox', { name: 'Galaxy S21+ 5G SM-G996N' }) as HTMLInputElement).disabled).toBe(false);
  });

  it('호환성 세트의 선택 창은 지금 예약된 디바이스도 고를 수 있다 — 나중에 실행할 목록이다', () => {
    render(<CompatDevicePick 목록={폰들} 처음고른={[]} 빠진={[]} 처음모델별={false} 닫기={vi.fn()} 완료={vi.fn()} />);

    expect((screen.getByRole('checkbox', { name: 'Galaxy S21+ 5G SM-G996N' }) as HTMLInputElement).disabled).toBe(false);
    expect(screen.getAllByText(/^디바이스 예약 /)).toHaveLength(3);
  });
});

describe('예약 판단 · 시각 글', () => {
  const 기준 = new Date(2026, 11, 4, 18, 40).getTime();
  const 구간 = (시작: Date, 끝: Date) => ({ from: 시작.toISOString(), to: 끝.toISOString() });

  it('30분 안에 시작하거나 이미 시작한 예약만 막는다 · 끝난 예약은 막지 않는다', () => {
    expect(예약막힘({ reservation: 구간(new Date(기준 + 29 * 분), new Date(기준 + 90 * 분)) }, 기준)).toBe(true);
    expect(예약막힘({ reservation: 구간(new Date(기준 + 30 * 분), new Date(기준 + 90 * 분)) }, 기준)).toBe(false);
    expect(예약막힘({ reservation: 구간(new Date(기준 - 90 * 분), new Date(기준)) }, 기준)).toBe(false);
    expect(예약막힘({}, 기준)).toBe(false);
  });

  it('내 예약(mine)은 내 예약을 허용한 창에서만 막지 않는다', () => {
    const 내것 = { reservation: { ...구간(new Date(기준 - 10 * 분), new Date(기준 + 90 * 분)), mine: true as const } };
    expect(예약막힘(내것, 기준, true)).toBe(false);
    expect(예약막힘(내것, 기준)).toBe(true);
  });

  it('오늘 예약은 시각만, 다른 날이면 앞에 날짜를 붙인다', () => {
    const 날글 = (날: string) => `[${날}]`;
    expect(예약시각글(구간(new Date(2026, 11, 4, 18, 30), new Date(2026, 11, 4, 20, 30)), 날글, new Date(기준))).toBe('18:30 ~ 20:30');
    expect(예약시각글(구간(new Date(2026, 11, 5, 9, 0), new Date(2026, 11, 5, 10, 30)), 날글, new Date(기준))).toBe('[2026-12-05] 09:00 ~ 10:30');
    expect(예약시각글(구간(new Date(2026, 11, 4, 23, 0), new Date(2026, 11, 5, 1, 0)), 날글, new Date(기준))).toBe('23:00 ~ [2026-12-05] 01:00');
  });
});
