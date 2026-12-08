// @vitest-environment jsdom
// 호환성 테스트 › 세트 · 디바이스 선택 상자 검사 (도메인/호환성 §8.17 ② · ②-1)

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { api, type CasePage } from './api.js';
import { compatApi, type CompatDevice, type CompatPreview, type CompatSetDetail } from './compatApi.js';
import { CompatSet } from './CompatSet.js';
import { 물음누름 } from './startConfirm.fixture.js';

const 폰 = (serial: string, marketName: string, model: string, 더: Partial<CompatDevice> = {}): CompatDevice => ({
  serial,
  marketName,
  model,
  manufacturer: 'Samsung',
  os: '14',
  resolution: '1080x2400',
  state: 'IDLE',
  ...더,
});

const 팜: CompatDevice[] = [
  폰('s1', 'Galaxy S24 Ultra', 'SM-S928N', { os: '15' }),
  폰('s2', 'Galaxy S21+', 'SM-G996N'),
  폰('s3', 'Galaxy S21+', 'SM-G996N'),
  폰('s4', 'Galaxy Z Fold5', 'SM-F946N', { formFactor: 'foldable', state: 'OCCUPIED' }),
  폰('s5', 'Galaxy A12', 'SM-A125N', { os: '12', state: 'MAINTENANCE' }),
];

const 셈: CompatPreview = {
  auto: [
    { tcId: 'MKA-UI-012', name: '상품 목록 → 상품 상세 이동', adds: 7 },
    { tcId: 'MKA-UI-031', name: '장바구니 담기', adds: 6 },
  ],
  coverage: { covered: 13, total: 16, fallback: false },
  uncovered: [{ key: 'app:Review/write', name: '리뷰 작성' }],
};

const 상세: CompatSetDetail = {
  ...셈,
  id: 3,
  name: '출시 전 점검',
  onePerModel: true,
  devices: [{ serial: 's1', model: 'SM-S928N', name: 'Galaxy S24 Ultra' }, { serial: 's4', model: 'SM-F946N', name: 'Galaxy Z Fold5' }],
  addedCases: ['MKA-FN-046'],
  lastRun: null,
  estimate: { runs: 6, testMinutes: 12, checkMinutes: 2 },
};

afterEach(() => {
  cleanup();
  window.location.hash = '';
  vi.restoreAllMocks();
});

function 차림() {
  vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: 팜 });
  vi.spyOn(compatApi, 'set').mockResolvedValue(상세);
  vi.spyOn(compatApi, 'sets').mockResolvedValue({ sets: [상세] });
  const 미리셈 = vi.spyOn(compatApi, 'preview').mockResolvedValue(셈);
  const 케이스 = (items: { tcId: string; name: string }[]) => ({ items, total: items.length, page: 1, pageSize: 50 }) as unknown as CasePage;
  vi.spyOn(api, 'cases').mockImplementation((q) =>
    Promise.resolve(q.q === 'MKA-FN-046' ? 케이스([{ tcId: 'MKA-FN-046', name: '바로 구매 · 쿠폰 적용' }]) : 케이스([{ tcId: 'MKA-UI-031', name: '장바구니 담기' }, { tcId: 'MKA-FN-050', name: '주문 취소' }])),
  );
  return { 미리셈 };
}

describe('새 호환성 세트', () => {
  it('디바이스를 고르고 이름을 적어 저장하면 고른 차례대로 보내고 그 세트 주소로 간다', async () => {
    차림();
    const 만들기 = vi.spyOn(compatApi, 'create').mockResolvedValue({ id: 9 });
    render(<CompatSet envs={[]} id="new" serviceId={7} service="MKA" kind="APP" 쓰나 />);
    await screen.findByText('새 호환성 세트');
    const 저장 = screen.getByRole('button', { name: '저장' }) as HTMLButtonElement;
    fireEvent.click(저장);
    expect(screen.getByText('디바이스를 하나 이상 선택해 주세요')).toBeTruthy();
    expect(screen.getByText('세트 이름을 입력해 주세요')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: '세트 이름' }));
    expect(만들기).not.toHaveBeenCalled();
    expect(screen.getByText('저장하면 예상 소요 시간을 계산합니다')).toBeTruthy();

    fireEvent.click(await screen.findByRole('button', { name: '디바이스 선택' }));
    const 상자 = within(screen.getByRole('dialog', { name: '디바이스 선택' }));
    expect(상자.getByText(/Device VISION 등록 Android 디바이스 5대/)).toBeTruthy();
    expect(compatApi.devices).toHaveBeenCalledWith('android');
    const 같은 = 상자.getAllByRole('checkbox', { name: 'Galaxy S21+ SM-G996N' });
    expect((같은[0] as HTMLInputElement).disabled).toBe(false);
    expect((같은[1] as HTMLInputElement).disabled).toBe(true);
    expect(상자.getByText('같은 모델')).toBeTruthy();
    expect((상자.getByRole('checkbox', { name: 'Galaxy A12 SM-A125N' }) as HTMLInputElement).disabled).toBe(true);
    expect(상자.getByText('점검 중')).toBeTruthy();

    fireEvent.click(상자.getByRole('checkbox', { name: 'Galaxy Z Fold5 SM-F946N' }));
    fireEvent.click(상자.getByRole('checkbox', { name: 'Galaxy S24 Ultra SM-S928N' }));
    expect(상자.getByText('2대 선택 · 점검 상태 2개')).toBeTruthy();
    fireEvent.click(상자.getByRole('button', { name: '선택 완료' }));

    expect(screen.getByText('디바이스 2대')).toBeTruthy();
    expect(screen.getByText('폴더블 1대는 꽂힌 상태 그대로 한 번 점검합니다')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: '세트 이름' }), { target: { value: ' 출시 전 점검 ' } });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    물음누름('취소');
    expect(만들기).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    물음누름('저장');
    await waitFor(() => expect(window.location.hash).toBe('#/compat/9?service=MKA'));
    expect(만들기).toHaveBeenCalledWith({ serviceId: 7, name: '출시 전 점검', onePerModel: true, devices: [{ serial: 's4' }, { serial: 's1' }], addedCases: [] });
  });

  it('같은 모델은 1대만을 끄면 같은 모델 두 대를 고를 수 있다', async () => {
    차림();
    render(<CompatSet envs={[]} id="new" serviceId={7} service="MKA" kind="APP" 쓰나 />);
    fireEvent.click(await screen.findByRole('button', { name: '디바이스 선택' }));
    const 상자 = within(screen.getByRole('dialog', { name: '디바이스 선택' }));
    fireEvent.click(상자.getByRole('checkbox', { name: '같은 모델은 1대만' }));
    for (const 칸 of 상자.getAllByRole('checkbox', { name: 'Galaxy S21+ SM-G996N' })) fireEvent.click(칸);
    fireEvent.click(상자.getByRole('button', { name: '선택 완료' }));
    expect(screen.getByText('디바이스 2대')).toBeTruthy();
  });
});

describe('PC 게임(Windows) 세트', () => {
  const PC = (serial: string, model: string, 더: Partial<CompatDevice> = {}): CompatDevice => ({ serial, model, platform: 'windows', formFactor: 'pc', manufacturer: 'Windows', os: '10.0.26100', resolution: '1920x1080', state: 'IDLE', ...더 });

  it('Windows 디바이스만 부르고, 선택 창은 PC 열을 보이고 같은 모델 토글이 없으며, 모델별 1대 없이 저장한다', async () => {
    차림();
    const 부름 = vi.spyOn(compatApi, 'devices').mockResolvedValue({ devices: [PC('pc-pc1', 'pc-pc1'), PC('pc-pc2', 'pc-pc2', { os: '10.0.22631', resolution: '2560x1440' })] });
    vi.spyOn(compatApi, 'preview').mockResolvedValue({ auto: [], coverage: { covered: 0, total: 0, fallback: true }, uncovered: [] });
    const 만들기 = vi.spyOn(compatApi, 'create').mockResolvedValue({ id: 9 });
    render(<CompatSet envs={[]} id="new" serviceId={8} service="CGP" kind="GAME" gamePlatform="windows" 쓰나 />);
    expect(await screen.findByText('Windows 디바이스에서 실행되는 케이스가 없습니다')).toBeTruthy();
    expect(부름).toHaveBeenCalledWith('windows');
    expect(screen.getByText('대상 플랫폼')).toBeTruthy();
    expect(screen.getByText('PC 게임은 Windows 디바이스로만 실행합니다')).toBeTruthy();
    expect(await screen.findByText(/Device VISION 에 등록된 Windows 디바이스 2대 중에서 선택합니다/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '디바이스 선택' }));
    const 상자 = within(screen.getByRole('dialog', { name: '디바이스 선택' }));
    expect(상자.getByText(/Device VISION 등록 Windows 디바이스 2대/)).toBeTruthy();
    expect(상자.getByRole('columnheader', { name: 'PC 이름' })).toBeTruthy();
    expect(상자.queryByRole('columnheader', { name: '제조사' })).toBeNull();
    expect(상자.queryByRole('checkbox', { name: '같은 모델은 1대만' })).toBeNull();
    expect(상자.getByRole('searchbox', { name: 'PC 이름 검색' })).toBeTruthy();
    fireEvent.click(상자.getByRole('button', { name: '2560x1440' }));
    expect(상자.queryByRole('checkbox', { name: 'pc-pc1' })).toBeNull();
    fireEvent.click(상자.getByRole('checkbox', { name: 'pc-pc2' }));
    fireEvent.click(상자.getByRole('button', { name: '선택 완료' }));

    expect(screen.getByText('Windows 10.0.22631')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: '세트 이름' }), { target: { value: 'PC 해상도' } });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    물음누름('저장');
    await waitFor(() => expect(만들기).toHaveBeenCalledWith({ serviceId: 8, name: 'PC 해상도', onePerModel: false, devices: [{ serial: 'pc-pc2' }], addedCases: [] }));
  });
});

describe('저장한 호환성 세트', () => {
  it('미커버 화면은 12개까지 보이고 나머지는 더 보기로 편다', async () => {
    차림();
    const 많은 = Array.from({ length: 14 }, (_, i) => ({ key: `app:S${String(i)}`, name: `화면 ${String(i + 1)}` }));
    vi.spyOn(compatApi, 'set').mockResolvedValue({ ...상세, uncovered: 많은 });
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    expect(await screen.findByText('화면 12')).toBeTruthy();
    expect(screen.queryByText('화면 13')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '외 2개 더 보기' }));
    expect(screen.getByText('화면 14')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '접기' }));
    expect(screen.queryByText('화면 13')).toBeNull();
  });

  it('서버가 확인됨 수를 주면 커버를 확인됨 · 추정 · 미커버로 나누고 추정이 있으면 미점검 안내를 단다', async () => {
    차림();
    const 나눈셈 = { ...셈, coverage: { covered: 13, captured: 9, total: 16, fallback: false } };
    vi.spyOn(compatApi, 'set').mockResolvedValue({ ...상세, ...나눈셈 });
    vi.spyOn(compatApi, 'preview').mockResolvedValue(나눈셈);
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    expect(await screen.findByText('확인됨 9')).toBeTruthy();
    expect(screen.getByText('추정 4')).toBeTruthy();
    expect(screen.getByText('미커버 3')).toBeTruthy();
    expect(screen.getByText('추정은 최근 실행에서 찍히지 않은 화면입니다. 이번 실행에서도 찍히지 않으면 미점검으로 보입니다')).toBeTruthy();
  });

  it('직접 추가를 빼면 미리 집계가 준 확인됨 · 추정으로 막대를 다시 그린다', async () => {
    차림();
    vi.spyOn(compatApi, 'set').mockResolvedValue({ ...상세, coverage: { covered: 13, captured: 9, total: 16, fallback: false } });
    const 미리셈 = vi.spyOn(compatApi, 'preview').mockImplementation((_, added) =>
      Promise.resolve({ ...셈, coverage: added.length === 0 ? { covered: 11, captured: 5, total: 16, fallback: false } : { covered: 13, captured: 9, total: 16, fallback: false } }),
    );
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    expect(await screen.findByText('확인됨 9')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'MKA-FN-046 제외' }));
    await waitFor(() => expect(미리셈).toHaveBeenLastCalledWith(7, []));
    expect(await screen.findByText('확인됨 5')).toBeTruthy();
    expect(screen.getByText('추정 6')).toBeTruthy();
    expect(screen.getByText('미커버 5')).toBeTruthy();
  });

  it('추정이 0 이면 안내를 달지 않고, 확인됨 수가 없는 옛 서버면 나누지 않는다', async () => {
    차림();
    const 다찍힌 = { ...셈, coverage: { covered: 13, captured: 13, total: 16, fallback: false } };
    vi.spyOn(compatApi, 'set').mockResolvedValue({ ...상세, ...다찍힌 });
    vi.spyOn(compatApi, 'preview').mockResolvedValue(다찍힌);
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    expect(await screen.findByText('확인됨 13')).toBeTruthy();
    expect(screen.queryByText(/추정은 최근 실행에서/)).toBeNull();
    cleanup();

    차림();
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    await screen.findByText('추가 커버 화면 7');
    expect(screen.queryByText(/확인됨/)).toBeNull();
    expect(screen.queryByText(/추정/)).toBeNull();
  });

  it('자동 선택 · 직접 추가 · 미커버 화면 · 예상 소요 시간을 보인다', async () => {
    차림();
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    await screen.findByText('추가 커버 화면 7');
    expect(screen.getByText('케이스 3')).toBeTruthy();
    expect(await screen.findByText('바로 구매 · 쿠폰 적용')).toBeTruthy();
    expect(screen.getByText('리뷰 작성')).toBeTruthy();
    expect(screen.getByText('전체 화면 16개 중 13개 커버')).toBeTruthy();
    expect(screen.getByText('케이스 3 × 점검 상태 2 = 6회 실행')).toBeTruthy();
    expect(screen.getByText('테스트 약 12분 · AI 점검 완료까지 약 2분 추가')).toBeTruthy();
  });

  it('테스트 프로시저를 고른 줄은 프로시저 번호 · 이름과 케이스 수를 보이고 그 안의 직접 추가는 따로 세지 않는다', async () => {
    차림();
    const 프로시저 = { tcId: 'MKA-FN-101', name: '홈 열기', adds: 5, procId: 'MKA-TP-022', procName: '글쓰기', tcIds: ['MKA-FN-101', 'MKA-FN-046', 'MKA-FN-103'] };
    vi.spyOn(compatApi, 'set').mockResolvedValue({ ...상세, auto: [프로시저, 셈.auto[1]!] });
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    expect(await screen.findByText('케이스 3건 · 추가 커버 화면 5')).toBeTruthy();
    expect(screen.getByText('MKA-TP-022')).toBeTruthy();
    expect(screen.getByText('글쓰기')).toBeTruthy();
    expect(screen.getByText('케이스 4')).toBeTruthy();
    expect(screen.queryByText('바로 구매 · 쿠폰 적용')).toBeNull();
  });

  it('직접 추가를 빼거나 더하면 다시 세고, 저장 전에는 예상 시간을 비운다', async () => {
    const { 미리셈 } = 차림();
    const 고치기 = vi.spyOn(compatApi, 'update').mockResolvedValue({ id: 3 });
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    fireEvent.click(await screen.findByRole('button', { name: 'MKA-FN-046 제외' }));
    await waitFor(() => expect(미리셈).toHaveBeenLastCalledWith(7, []));
    expect(screen.getByText('저장하면 예상 소요 시간을 계산합니다')).toBeTruthy();
    expect((screen.getByRole('button', { name: '실행' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('저장한 뒤 실행합니다')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '케이스 추가' }));
    const 창 = within(screen.getByRole('dialog', { name: '케이스 추가' }));
    expect(await 창.findByText('주문 취소')).toBeTruthy();
    expect(창.queryByText('장바구니 담기')).toBeNull();
    fireEvent.click(창.getByRole('checkbox'));
    fireEvent.click(창.getByRole('button', { name: '1건 추가' }));
    await waitFor(() => expect(미리셈).toHaveBeenLastCalledWith(7, ['MKA-FN-050']));

    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    물음누름('저장');
    await waitFor(() => expect(고치기).toHaveBeenCalled());
    expect(고치기.mock.calls[0]![1]).toMatchObject({ addedCases: ['MKA-FN-050'], devices: [{ serial: 's1' }, { serial: 's4' }] });
  });

  it('케이스 추가 창은 멀티 디바이스 케이스와 그 케이스가 든 프로시저의 케이스를 보이지 않는다 — 호환성은 디바이스 한 대로 실행한다', async () => {
    차림();
    vi.spyOn(api, 'cases').mockResolvedValue({
      items: [
        { tcId: 'MKA-FN-050', name: '주문 취소' },
        { tcId: 'MKA-FN-060', name: '둘이서 채팅', devices: 2 },
        { tcId: 'MKA-FN-061', name: '방 만들기', procId: 'MKA-TP-001' },
        { tcId: 'MKA-FN-062', name: '방 같이 쓰기', procId: 'MKA-TP-001', devices: 2 },
      ],
      total: 4,
      page: 1,
      pageSize: 50,
    } as unknown as CasePage);
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    fireEvent.click(await screen.findByRole('button', { name: '케이스 추가' }));
    const 창 = within(screen.getByRole('dialog', { name: '케이스 추가' }));

    expect(await 창.findByText('주문 취소')).toBeTruthy();
    expect(창.queryByText('둘이서 채팅')).toBeNull();
    expect(창.queryByText('방 만들기')).toBeNull();
    expect(창.queryByText('방 같이 쓰기')).toBeNull();
  });

  it('지워진 직접 추가는 건너뜀으로 보이고 미리 셈에 안 보낸다', async () => {
    const { 미리셈 } = 차림();
    vi.spyOn(compatApi, 'set').mockResolvedValue({ ...상세, addedCases: ['MKA-FN-046', 'MKA-FN-099'] });
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    expect(await screen.findByText('케이스가 없어 실행 때 건너뜀')).toBeTruthy();
    expect(screen.getByText('케이스 3')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'MKA-FN-046 제외' }));
    await waitFor(() => expect(미리셈).toHaveBeenLastCalledWith(7, []));
  });

  it('등록에서 빠진 디바이스도 선택 상자에서 뺄 수 있다', async () => {
    차림();
    vi.spyOn(compatApi, 'set').mockResolvedValue({ ...상세, devices: [...상세.devices, { serial: 'gone', model: 'SM-G991N', name: 'Galaxy S21' }] });
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    expect(await screen.findByText('등록 해제 1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '디바이스 선택' }));
    const 상자 = within(screen.getByRole('dialog', { name: '디바이스 선택' }));
    fireEvent.click(상자.getByRole('checkbox', { name: 'Galaxy S21 SM-G991N' }));
    fireEvent.click(상자.getByRole('button', { name: '선택 완료' }));
    expect(screen.getByText('디바이스 2대')).toBeTruthy();
    expect(screen.queryByText('등록 해제 1')).toBeNull();
  });

  it('다른 애플리케이션의 세트는 고치지 않는다', async () => {
    차림();
    vi.spyOn(compatApi, 'sets').mockResolvedValue({ sets: [] });
    render(<CompatSet envs={[]} id={3} serviceId={8} service="MKW" kind="SCREEN" 쓰나 />);
    expect(await screen.findByText('이 세트는 지금 선택한 애플리케이션의 세트가 아닙니다')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '저장' })).toBeNull();
  });

  it('실행 read 는 보기만 한다', async () => {
    차림();
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나={false} />);
    await screen.findByText('추가 커버 화면 7');
    expect(screen.queryByRole('button', { name: '저장' })).toBeNull();
    expect(screen.queryByRole('button', { name: '디바이스 선택' })).toBeNull();
    expect(screen.queryByRole('button', { name: '케이스 추가' })).toBeNull();
    expect((screen.getByRole('textbox', { name: '세트 이름' }) as HTMLInputElement).disabled).toBe(true);
  });

  it('웹에 폰에서 도는 케이스가 없으면 그 까닭을 보인다', async () => {
    차림();
    vi.spyOn(compatApi, 'preview').mockResolvedValue({ auto: [], coverage: { covered: 0, total: 0, fallback: true }, uncovered: [] });
    render(<CompatSet envs={[]} id="new" serviceId={7} service="MKW" kind="SCREEN" 쓰나 />);
    expect(await screen.findByText('실제 디바이스에서 실행되는 모바일 웹 케이스가 없습니다')).toBeTruthy();
    expect(screen.getByText('전체 화면 목록이 없어 케이스가 아는 화면으로 집계합니다')).toBeTruthy();
  });

  it('최근 실행이 있으면 세트 목록으로 옆에 그 결과로 가는 링크를 둔다', async () => {
    차림();
    vi.spyOn(compatApi, 'set').mockResolvedValue({ ...상세, lastRun: { runId: 21265, startedAt: '2026-12-08T04:59:23Z', state: 'FINISHED', confirmed: 0, pending: 4, unchecked: 18 } });
    render(<CompatSet envs={[]} id={3} serviceId={7} service="MKA" kind="APP" 쓰나 />);
    const 링크 = await screen.findByRole('link', { name: /^최근 실행 .* · 미판정 4 · 미점검 18$/ });
    expect(링크.getAttribute('href')).toBe('#/compat/runs/21265?service=MKA');
  });
});
