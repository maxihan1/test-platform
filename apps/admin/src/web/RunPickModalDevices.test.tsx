// @vitest-environment jsdom
// 실행 창의 디바이스 선택 검사 (도메인/실행 §3.2 "멀티 디바이스 실행" · §8.2) — Device VISION 디바이스를 이름으로 선택해 요청에 serial 로 싣는다

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

import { api, type CaseRow, type JsonSchema, type ServiceRow, type 대수범위 } from './api.js';
import { compatApi, type CompatDevice } from './compatApi.js';
import { RunPickModal } from './RunPickModal.js';
import { 사람, 시작누름 } from './runPick.fixture.js';
import { RunWindow } from './RunWindow.js';

const 빈스키마: JsonSchema = {};

const 케이스 = (tcId: string, 더: Partial<CaseRow> = {}): CaseRow => ({
  tcId,
  name: `${tcId} 케이스`,
  platforms: ['android'],
  precondition: [],
  filePath: `tests/${tcId}.spec.ts`,
  paramSchema: 빈스키마,
  expectedSchema: 빈스키마,
  isActive: true,
  scannedAt: '2026-12-01T00:00:00.000Z',
  ...더,
});

const 서비스: ServiceRow = {
  id: 1,
  prefix: 'ZMV',
  name: '앱',
  color: '#123456', projectId: 1, projectName: '데모',
  envs: [{ env: 'qa', baseUrl: 'https://qa.example.com' }],
  hasSlackWebhook: false,
  permissions: { cases: 'write', runs: 'write', authoring: 'write' },
};

const 폰 = (serial: string, model: string, marketName: string): CompatDevice => ({ serial, model, marketName, manufacturer: 'samsung', os: '15', resolution: '1080x2400', state: 'IDLE' });
const 폰들 = [폰('R3CR10TCVCD', 'SM-G996N', 'Galaxy S21+ 5G'), 폰('RF9R408GKRR', 'SM-A325N', 'Galaxy A32')];

function 그리기(케이스들: CaseRow[], 범위: 대수범위, 초기디바이스?: string[]) {
  vi.spyOn(api, 'deviceRange').mockResolvedValue(범위);
  vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: 폰들 });
  const onRun = vi.fn();
  render(<RunPickModal 케이스들={케이스들} service={서비스} onRun={onRun} onClose={vi.fn()} 초기디바이스={초기디바이스} />);
  return { onRun };
}

async function 두대선택() {
  fireEvent.click(await screen.findByRole('button', { name: '디바이스 선택' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Galaxy S21+ 5G SM-G996N' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Galaxy A32 SM-A325N' }));
  fireEvent.click(screen.getByRole('button', { name: '선택 완료' }));
}

describe('RunPickModal 디바이스 선택', () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(cleanup);

  it('선택하지 않으면 비어 있는 디바이스로 실행한다고 알리고 요청에 devices 를 싣지 않는다', async () => {
    const { onRun } = 그리기([케이스('ZMV-001'), 케이스('ZMV-002')], { min: 1, max: 2, groups: 2, multiDevice: false });

    expect(await screen.findByText('선택하지 않으면 비어 있는 디바이스 1대로 실행합니다 · 최대 2대까지 나눌 수 있습니다')).toBeTruthy();
    expect(api.deviceRange).toHaveBeenCalledWith('qa', ['ZMV-001', 'ZMV-002']);
    fireEvent.click(screen.getByRole('button', { name: '실행' }));
    expect(screen.getByText('Android 앱 2 · 비어 있는 디바이스')).toBeTruthy();
    시작누름();

    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onRun.mock.calls[0]?.[0]).not.toHaveProperty('devices');
  });

  it('[디바이스 선택] 창에서 두 대를 선택하면 이름이 줄에 보이고 시작 확인 창과 요청에 그 디바이스가 실린다', async () => {
    const { onRun } = 그리기([케이스('ZMV-001'), 케이스('ZMV-002')], { min: 1, max: 2, groups: 2, multiDevice: false });
    await 두대선택();

    expect(screen.getByText('Galaxy S21+ 5G')).toBeTruthy();
    expect(screen.getByText('SM-A325N · Android 15')).toBeTruthy();
    expect(screen.getByText('선택한 2대에 케이스를 나눠 동시에 실행합니다')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '실행' }));
    expect(screen.getByText('Android 앱 2 · Galaxy S21+ 5G, Galaxy A32')).toBeTruthy();
    시작누름();

    expect(onRun.mock.calls[0]?.[0]).toMatchObject({ devices: ['R3CR10TCVCD', 'RF9R408GKRR'] });
  });

  it('나눌 수 있는 묶음보다 많이 선택하면 묶음 수만큼만 쓴다고 알린다', async () => {
    그리기([케이스('ZMV-001')], { min: 1, max: 1, groups: 1, multiDevice: false });
    await 두대선택();

    expect(screen.getByText('서로 겹치지 않게 나눌 수 있는 케이스가 없어 선택한 디바이스 가운데 1대에서 차례로 실행합니다')).toBeTruthy();
  });

  it('멀티 디바이스 케이스가 있는데 1대만 선택하면 케이스 줄에 표시가 붙고 [실행]을 눌러도 걸지 않는다', async () => {
    const { onRun } = 그리기([케이스('ZMV-003', { devices: 2 })], { min: 2, max: 2, groups: 1, multiDevice: true }, ['R3CR10TCVCD']);
    const 막힘 = '멀티 디바이스 케이스가 있어 디바이스를 2대 이상 선택해야 합니다';

    expect(screen.getByText('멀티 디바이스')).toBeTruthy();
    expect(await screen.findByText(막힘)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '실행' }));

    expect(screen.queryByRole('button', { name: '실행 시작' })).toBeNull();
    expect(screen.getAllByText(막힘).length).toBe(2);
    expect(onRun).not.toHaveBeenCalled();
  });

  it('나눌 수 있는 최대보다 많이 선택하면 쓸 대수와 케이스 묶음 수를 따로 알린다 — 멀티 디바이스 케이스 때문에 2대를 써도 묶음은 1개다', async () => {
    vi.spyOn(api, 'deviceRange').mockResolvedValue({ min: 2, max: 2, groups: 1, multiDevice: true });
    vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: [...폰들, 폰('R5CT21ABCDE', 'SM-S921N', 'Galaxy S24')] });
    render(<RunPickModal 케이스들={[케이스('ZMV-003', { devices: 2 })]} service={서비스} onRun={vi.fn()} onClose={vi.fn()} 초기디바이스={['R3CR10TCVCD', 'RF9R408GKRR', 'R5CT21ABCDE']} />);

    expect(await screen.findByText('선택한 3대 가운데 2대에 나눠 실행합니다 · 나눌 수 있는 케이스 묶음이 1개입니다')).toBeTruthy();
  });

  it('20대보다 많이 선택하면 안내가 빨간 글자가 되고 [실행]을 눌러도 걸지 않는다 — 서버가 받는 상한이다', async () => {
    const 스물하나 = Array.from({ length: 21 }, (_, i) => 폰(`R3CR${String(i).padStart(7, '0')}`, 'SM-G996N', `폰 ${String(i)}`));
    vi.spyOn(api, 'deviceRange').mockResolvedValue({ min: 1, max: 20, groups: 30, multiDevice: false });
    vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: 스물하나 });
    const onRun = vi.fn();
    render(<RunPickModal 케이스들={[케이스('ZMV-001')]} service={서비스} onRun={onRun} onClose={vi.fn()} 초기디바이스={스물하나.map((d) => d.serial)} />);

    expect(await screen.findByText('디바이스는 20대까지 선택할 수 있습니다')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '실행' }));

    expect(screen.queryByRole('button', { name: '실행 시작' })).toBeNull();
    expect(onRun).not.toHaveBeenCalled();
  });

  it('다시 실행 창은 원래 실행에서 선택한 디바이스를 미리 선택하고 Device VISION 에서 빠진 디바이스는 뺀다', async () => {
    const { onRun } = 그리기([케이스('ZMV-001'), 케이스('ZMV-002')], { min: 1, max: 2, groups: 2, multiDevice: false }, ['RF9R408GKRR', 'GONE0000']);

    await waitFor(() => expect(screen.getByText('Galaxy A32')).toBeTruthy());
    expect(screen.getByText('선택한 디바이스 1대에서 차례로 실행합니다')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '실행' }));
    시작누름();

    expect(onRun.mock.calls[0]?.[0]).toMatchObject({ devices: ['RF9R408GKRR'] });
  });

  it('Device VISION 목록을 못 읽으면 미리 선택한 디바이스를 보내지 않는다 — 이름으로 안 보이는 디바이스로 실행하지 않는다', async () => {
    vi.spyOn(api, 'deviceRange').mockResolvedValue({ min: 1, max: 2, groups: 2, multiDevice: false });
    vi.spyOn(compatApi, 'devices').mockRejectedValue(new Error('연결 안 됨'));
    const onRun = vi.fn();
    render(<RunPickModal 케이스들={[케이스('ZMV-001')]} service={서비스} onRun={onRun} onClose={vi.fn()} 초기디바이스={['RF9R408GKRR']} />);

    expect(await screen.findByText('Device VISION 디바이스 목록을 불러오지 못했습니다')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '실행' }));
    expect(screen.getByText('Android 앱 1 · 비어 있는 디바이스')).toBeTruthy();
    시작누름();

    expect(onRun.mock.calls[0]?.[0]).not.toHaveProperty('devices');
  });

  it('[Fail N건 다시 실행] 창은 원래 실행에서 선택한 디바이스를 미리 선택해 연다', async () => {
    vi.spyOn(api, 'deviceRange').mockResolvedValue({ min: 1, max: 2, groups: 2, multiDevice: false });
    vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: 폰들 });
    vi.spyOn(api, 'caseOf').mockResolvedValue(케이스('ZRS-001'));
    vi.spyOn(api, 'me').mockResolvedValue({ user: 사람 });
    vi.spyOn(api, 'paramSets').mockResolvedValue({ items: [] });
    const 원래 = { runId: 20914, title: '기능 전체', env: 'qa', status: 'FINISHED', startedAt: '2026-12-01T01:00:00.000Z', items: [], evidence: [], deviceSerials: ['RF9R408GKRR'] };
    vi.spyOn(api, 'run').mockResolvedValue(원래 as unknown as Awaited<ReturnType<typeof api.run>>);
    render(<RunWindow tcIds={['ZRS-001']} rerunOf={20914} onClose={vi.fn()} />);

    expect(await screen.findByText('Galaxy A32')).toBeTruthy();
    expect(screen.queryByText('Galaxy S21+ 5G')).toBeNull();
  });
});
