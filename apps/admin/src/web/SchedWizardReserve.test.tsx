// @vitest-environment jsdom
// 정기 실행 마법사의 디바이스 예약 칸 검사 — 4단계 완료 시각 · 디바이스 · 다른 예약 · 막는 사유, 5단계 요약 · 저장 본문 (도메인/정기실행 §8.20 4 · 5단계)

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { ApiError, type ServiceRow } from './api.js';
import { compatApi, type CompatDevice } from './compatApi.js';
import { schedApi, type 세트 } from './schedApi.js';
import type { 후보 } from './schedForm.js';
import { SchedWizard } from './SchedWizard.js';
import { 물음누름 } from './startConfirm.fixture.js';

const 앱: ServiceRow = {
  id: 7,
  prefix: 'MTA',
  name: 'Mastodon 앱',
  color: '#667788',
  projectId: 18,
  projectName: 'Mastodon',
  envs: [{ env: 'qa', baseUrl: 'https://qa.mta.test' }],
  hasSlackWebhook: false,
  kind: 'APP',
  permissions: { cases: 'write', runs: 'write', authoring: 'write' },
} as ServiceRow;

const 세트하나 = (덮: Partial<세트> = {}): 세트 => ({
  id: 4,
  name: '출시 전 점검',
  at: '10:00',
  tz: 'Asia/Seoul',
  days: [0, 1, 2, 3, 4, 5, 6],
  onceOn: null,
  isOn: true,
  isBase: false,
  report: null,
  items: [{ kind: 'FN', service: 'MTA', tcIds: null, label: '기능 전체' }],
  envs: [{ service: 'MTA', env: 'qa' }],
  skipped: [],
  missing: { cases: 0, tests: 0 },
  avgMinutes: 95,
  last: null,
  baseable: true,
  devices: null,
  reserveMinutes: null,
  reserve: { state: 'NONE', failed: [] },
  ...덮,
});

const 디바이스 = (serial: string, marketName: string): CompatDevice => ({ serial, model: `SM-${serial}`, manufacturer: 'samsung', os: '14', resolution: '1080x2400', state: 'IDLE', marketName });

const 후보값 = (덮: Partial<후보> = {}): 후보 => ({
  services: [{ prefix: 'MTA', name: 'Mastodon 앱', kind: 'APP', procedure: false, fn: 30, ui: 0, device: true }],
  scenarios: [],
  compatSets: [{ id: 5, name: 'MDA 주요 모델', service: 'MTA', devices: ['A32', 'P7'] }],
  ...덮,
});

const 호환성줄들: 세트['items'] = [
  { kind: 'FN', service: 'MTA', tcIds: null, label: '기능 전체' },
  { kind: 'COMPAT', service: 'MTA', tcIds: null, compatSetId: 5, label: 'MDA 주요 모델' },
];

const 창 = () => screen.getByRole('dialog');
const 다음 = () => fireEvent.click(within(창()).getByRole('button', { name: '다음' }));
const 열기 = (세트: 세트) => {
  render(<SchedWizard projectId={18} 세트={세트} 세트들={[세트]} 앱들={[앱]} onClose={() => undefined} on저장={() => undefined} />);
};
const 넷째단계로 = async () => {
  다음();
  await within(창()).findByText(/선택한 테스트/u);
  다음();
  다음();
};

beforeEach(() => {
  // 2026-12-04(금) 09:00 서울
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-04T00:00:00Z'));
  vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: [디바이스('S21', 'Galaxy S21+'), 디바이스('A32', 'Galaxy A32')] });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('정기 실행 마법사 디바이스 예약', () => {
  it('완료 시각 · 디바이스를 정하고, 다른 예약이 맞물리면 다음을 막으며, 저장 본문에 디바이스와 길이를 싣는다', async () => {
    vi.spyOn(schedApi, 'candidates').mockResolvedValue(후보값());
    const 바쁨 = vi.spyOn(schedApi, 'deviceBusy').mockResolvedValue({ conflicts: [{ serial: 'A32', from: '2026-12-07T01:00:00Z', to: '2026-12-07T02:00:00Z', owner: 'kim' }] });
    const 고치기 = vi.spyOn(schedApi, 'update').mockResolvedValue({});
    열기(세트하나({ items: 호환성줄들 }));
    await 넷째단계로();

    // 평균 95분이라 처음 값은 2시간
    expect(((await within(창()).findByLabelText('완료 시각')) as HTMLSelectElement).value).toBe('120');
    expect(within(창()).getAllByText('실행 주기 · 디바이스').length).toBeGreaterThan(0);
    expect(await within(창()).findByText('디바이스를 하나 이상 선택해 주세요', { selector: '.wiz-new-why' })).toBeTruthy();
    expect(within(창()).getByText('호환성 테스트는 호환성 세트 "MDA 주요 모델"의 디바이스 2대를 그 세트 목록대로 같이 예약합니다')).toBeTruthy();

    fireEvent.change(within(창()).getByLabelText(/시각/u, { selector: 'input' }), { target: { value: '10:20' } });
    expect(within(창()).getByText('디바이스를 예약하는 세트는 시각을 정시나 30분으로 정합니다', { selector: '.wiz-new-why' })).toBeTruthy();
    fireEvent.change(within(창()).getByLabelText(/시각/u, { selector: 'input' }), { target: { value: '10:00' } });
    cleanup();

    바쁨.mockClear();
    열기(세트하나({ devices: ['S21'], reserveMinutes: 120, items: 호환성줄들 }));
    await 넷째단계로();
    expect(await within(창()).findByText('Galaxy A32 는 12월 7일(월) 10:00 ~ 11:00 에 다른 예약이 있어 사용할 수 없습니다. 다른 디바이스나 시각을 선택해 주세요')).toBeTruthy();
    expect(within(창()).getByText('다른 예약과 시간이 맞물리는 디바이스가 있습니다', { selector: '.wiz-new-why' })).toBeTruthy();
    expect(바쁨).toHaveBeenCalledWith({ projectId: 18, serials: ['S21', 'A32', 'P7'], at: '10:00', tz: 'Asia/Seoul', minutes: 120, days: [0, 1, 2, 3, 4, 5, 6], onceOn: null, setId: 4 });

    바쁨.mockResolvedValue({ conflicts: [] });
    fireEvent.change(within(창()).getByLabelText('완료 시각'), { target: { value: '90' } });
    await waitFor(() => expect(within(창()).queryByText(/다른 예약이 있어/u)).toBeNull());
    expect(within(창()).getByText('매일 10:00 ~ 11:30 에 선택한 디바이스 1대를 Device VISION 에 예약합니다. 예약한 시간에는 다른 사람이 사용할 수 없습니다')).toBeTruthy();
    다음();

    expect(within(창()).getByText('10:00 ~ 11:30 (1시간 30분) · Galaxy S21+')).toBeTruthy();
    expect(within(창()).getByText('MDA 주요 모델 2대')).toBeTruthy();
    fireEvent.click(within(창()).getByRole('button', { name: '저장' }));
    물음누름('저장');
    await waitFor(() => expect(고치기).toHaveBeenCalledWith(4, expect.objectContaining({ devices: ['S21'], reserveMinutes: 90 })));
  });

  it('PC 게임(Windows) 애플리케이션의 호환성 줄은 예약하지 않는다 — 그 줄만 담으면 칸이 없고, 섞이면 그 PC 를 빼고 예약한다', async () => {
    const PC앱 = { ...앱, id: 8, prefix: 'CGP', name: 'Cats Go! PC', kind: 'GAME', gamePlatform: 'windows' } as ServiceRow;
    const 후 = 후보값({
      services: [...후보값().services, { prefix: 'CGP', name: 'Cats Go! PC', kind: 'GAME', procedure: false, fn: 5, ui: 0, device: false }],
      compatSets: [{ id: 6, name: 'PC 해상도', service: 'CGP', devices: ['pc-pc1'] }],
    });
    vi.spyOn(schedApi, 'candidates').mockResolvedValue(후);
    const 바쁨 = vi.spyOn(schedApi, 'deviceBusy').mockResolvedValue({ conflicts: [] });
    const PC줄 = { kind: 'COMPAT' as const, service: 'CGP', tcIds: null, compatSetId: 6, label: 'PC 해상도' };
    const 그리기 = (세트: 세트) => render(<SchedWizard projectId={18} 세트={세트} 세트들={[세트]} 앱들={[앱, PC앱]} onClose={() => undefined} on저장={() => undefined} />);

    그리기(세트하나({ items: [PC줄], envs: [{ service: 'CGP', env: 'qa' }], reserve: null }));
    await 넷째단계로();
    expect(within(창()).queryByLabelText('완료 시각')).toBeNull();
    expect(compatApi.devices).not.toHaveBeenCalled();
    cleanup();

    그리기(세트하나({ devices: ['S21'], reserveMinutes: 60, items: [{ kind: 'FN', service: 'MTA', tcIds: null, label: '기능 전체' }, PC줄] }));
    await 넷째단계로();
    await waitFor(() => expect(바쁨).toHaveBeenCalled());
    expect(바쁨.mock.calls[0]![0].serials).toEqual(['S21']);
    expect(within(창()).queryByText(/호환성 세트 "PC 해상도"/u)).toBeNull();
  });

  it('Device VISION 에서 빠진 디바이스는 칸 · 요약 · 저장 본문에서 뺀다', async () => {
    vi.spyOn(schedApi, 'candidates').mockResolvedValue(후보값({ compatSets: [] }));
    vi.spyOn(schedApi, 'deviceBusy').mockResolvedValue({ conflicts: [] });
    const 고치기 = vi.spyOn(schedApi, 'update').mockResolvedValue({});
    열기(세트하나({ devices: ['S21', 'GONE'], reserveMinutes: 60 }));
    await 넷째단계로();
    expect(await within(창()).findByText('매일 10:00 ~ 11:00 에 선택한 디바이스 1대를 Device VISION 에 예약합니다. 예약한 시간에는 다른 사람이 사용할 수 없습니다')).toBeTruthy();
    다음();
    expect(within(창()).getByText('10:00 ~ 11:00 (1시간) · Galaxy S21+')).toBeTruthy();
    fireEvent.click(within(창()).getByRole('button', { name: '저장' }));
    물음누름('저장');
    await waitFor(() => expect(고치기).toHaveBeenCalledWith(4, expect.objectContaining({ devices: ['S21'] })));
  });

  it('저장이 DEVICE_RESERVED 로 거절되면 다른 예약을 다시 읽어 5단계에 그 문장을 적는다', async () => {
    vi.spyOn(schedApi, 'candidates').mockResolvedValue(후보값({ compatSets: [] }));
    const 바쁨 = vi.spyOn(schedApi, 'deviceBusy').mockResolvedValue({ conflicts: [] });
    vi.spyOn(schedApi, 'update').mockRejectedValue(new ApiError(400, 'INVALID_REQUEST', 'DEVICE_RESERVED'));
    열기(세트하나({ devices: ['S21'], reserveMinutes: 60, items: [{ kind: 'FN', service: 'MTA', tcIds: null, label: '기능 전체' }] }));
    await 넷째단계로();
    await waitFor(() => expect(바쁨).toHaveBeenCalled());
    다음();

    바쁨.mockResolvedValue({ conflicts: [{ serial: 'S21', from: '2026-12-05T01:00:00Z', to: '2026-12-05T01:30:00Z', owner: 'qahub-runner' }] });
    fireEvent.click(within(창()).getByRole('button', { name: '저장' }));
    물음누름('저장');
    expect(await within(창()).findByText('Galaxy S21+ 는 12월 5일(토) 10:00 ~ 10:30 에 다른 예약이 있어 사용할 수 없습니다. 다른 디바이스나 시각을 선택해 주세요')).toBeTruthy();
    expect(within(창()).getByRole('button', { name: '저장' })).toHaveProperty('disabled', true);
  });

  it('Device VISION 목록을 읽는 동안에는 4단계 다음을 막고 불러오는 중이라고 적는다', async () => {
    let 풀기: (v: { devices: CompatDevice[] }) => void = () => undefined;
    vi.spyOn(compatApi, 'devices').mockReturnValue(new Promise((r) => (풀기 = r)));
    vi.spyOn(schedApi, 'candidates').mockResolvedValue(후보값({ compatSets: [] }));
    vi.spyOn(schedApi, 'deviceBusy').mockResolvedValue({ conflicts: [] });
    열기(세트하나({ devices: ['S21'], reserveMinutes: 60 }));
    await 넷째단계로();
    expect(within(창()).getByText('디바이스 목록을 불러오는 중입니다', { selector: '.wiz-new-why' })).toBeTruthy();
    expect(within(창()).getByRole('button', { name: '다음' })).toHaveProperty('disabled', true);

    풀기({ devices: [디바이스('S21', 'Galaxy S21+')] });
    expect(await within(창()).findByLabelText('완료 시각')).toBeTruthy();
    await waitFor(() => expect(within(창()).getByRole('button', { name: '다음' })).toHaveProperty('disabled', false));
  });

  it('Device VISION 목록을 못 읽으면 칸 대신 한 줄만 적고 막지 않으며, 디바이스를 안 쓰는 세트에는 칸이 없다', async () => {
    vi.spyOn(compatApi, 'devices').mockRejectedValue(new ApiError(502, 'FARM_UNREACHABLE', ''));
    vi.spyOn(schedApi, 'candidates').mockResolvedValue(후보값({ compatSets: [] }));
    const 고치기 = vi.spyOn(schedApi, 'update').mockResolvedValue({});
    열기(세트하나());
    await 넷째단계로();
    expect(await within(창()).findByText('Device VISION 디바이스 목록을 불러오지 못했습니다')).toBeTruthy();
    expect(within(창()).queryByLabelText('완료 시각')).toBeNull();
    다음();
    fireEvent.click(within(창()).getByRole('button', { name: '저장' }));
    물음누름('저장');
    await waitFor(() => expect(고치기).toHaveBeenCalled());
    expect(고치기.mock.calls[0]![1]).not.toHaveProperty('devices');
    cleanup();

    // 이미 예약하던 세트는 목록을 못 읽어도 디바이스 · 길이를 그대로 실어 서버가 판단한다
    고치기.mockClear();
    열기(세트하나({ devices: ['S21'], reserveMinutes: 90 }));
    await 넷째단계로();
    await within(창()).findByText('Device VISION 디바이스 목록을 불러오지 못했습니다');
    다음();
    fireEvent.click(within(창()).getByRole('button', { name: '저장' }));
    물음누름('저장');
    await waitFor(() => expect(고치기).toHaveBeenCalledWith(4, expect.objectContaining({ devices: ['S21'], reserveMinutes: 90 })));
    cleanup();

    vi.spyOn(schedApi, 'candidates').mockResolvedValue(후보값({ services: [{ prefix: 'MTA', name: 'Mastodon 앱', kind: 'GAME', procedure: false, fn: 30, ui: 0, device: false }], compatSets: [] }));
    열기(세트하나({ reserve: null }));
    await 넷째단계로();
    expect(within(창()).getAllByText('실행 주기').length).toBeGreaterThan(0);
    expect(within(창()).queryByLabelText('완료 시각')).toBeNull();
  });
});
