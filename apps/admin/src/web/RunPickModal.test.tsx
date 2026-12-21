// @vitest-environment jsdom
// 여러 건 실행 확인 모달 검사 (SPEC §8.10).
//
// 가장 비싼 축은 ⑤ 「몇 건 생기는가」다. 케이스마다 디바이스 선언이 달라
// 곱셈으로 세면 있지도 않은 조합을 센다 — 둘짜리 하나와 하나짜리 하나는 2도 4도 아닌 3건이다.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { api, type CaseRow, type JsonSchema, type Platform, type ServiceRow } from './api.js';
import { RunPickModal } from './RunPickModal.js';
import { 시작누름 } from './runPick.fixture.js';

// globals 가 꺼져 있어 testing-library 가 스스로 cleanup 을 걸지 못한다. 직접 건다
afterEach(() => {
  cleanup();
});

const 빈스키마: JsonSchema = {};
const 아이디스키마: JsonSchema = {
  type: 'object',
  properties: { userId: { type: 'string', description: '아이디', default: 'zpm-기본' } },
  required: ['userId'],
};

function 케이스(tcId: string, platforms: Platform[], paramSchema: JsonSchema): CaseRow {
  return {
    tcId,
    name: `${tcId} 케이스`,
    platforms,
    precondition: [],
    filePath: `tests/${tcId}.spec.ts`,
    paramSchema,
    expectedSchema: 빈스키마,
    isActive: true,
    scannedAt: '2026-09-21T00:00:00.000Z',
  };
}

const 값없는케이스 = 케이스('ZPM-001', ['desktop', 'mobile'], 빈스키마);
const 값있는케이스 = 케이스('ZPM-002', ['desktop'], 아이디스키마);

const 서비스: ServiceRow = {
  id: 1,
  prefix: 'ZPM',
  name: '결제',
  color: '#123456', projectId: 1, projectName: '데모마켓',
  envs: [{ env: 'qa', baseUrl: 'https://qa.example.com' }],
  hasSlackWebhook: true,
  permissions: { cases: 'write', runs: 'write', authoring: 'write' },
};

function 그리기(케이스들: CaseRow[] = [값없는케이스, 값있는케이스], 사유?: string) {
  const onRun = vi.fn();
  const onClose = vi.fn();
  render(<RunPickModal 케이스들={케이스들} service={서비스} 사유={사유} onRun={onRun} onClose={onClose} />);
  return { onRun, onClose };
}

const 실행버튼 = () => screen.getByRole('button', { name: '실행' });
const 줄 = () => screen.getByRole('status');

describe('RunPickModal', () => {
  it('고른 케이스가 줄로 다 보인다', () => {
    그리기();
    expect(screen.getByText('ZPM-001')).toBeTruthy();
    expect(screen.getByText('ZPM-002')).toBeTruthy();
    expect(screen.getByText('ZPM-001 케이스')).toBeTruthy();
    expect(screen.getByText('ZPM-002 케이스')).toBeTruthy();
  });

  it('입력칸이 처음부터 보인다. 눌러서 펴지 않는다', () => {
    // 2026-09-21 — 「값 고치기」 접개를 없앴다. 값이 한 뎁스 안에 있으면
    // 무엇을 돌리는지 보려고 케이스마다 한 번씩 눌러야 한다
    그리기();
    expect(screen.getByLabelText('아이디')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /값 고치기/ })).toBeNull();
  });

  it('입력칸이 없는 케이스는 입력값 열에 그 사실을 글로 적는다', () => {
    그리기();
    expect(document.querySelector('.prow .iv')?.textContent).toBe('없음');
  });

  it('기본값이 무엇인지 칸마다 보인다', () => {
    // 기본값을 안 보여주면 「이 값이 원래 값인가」를 코드를 열어야 안다
    그리기();
    expect(document.querySelector('.deflt')?.textContent).toContain('기본값');
  });

  it('대상 서버가 둘 이상인데 안 고르면 실행이 안 걸리고 사유가 화면 줄로 뜬다', () => {
    const onRun = vi.fn();
    const envs = [...서비스.envs, { env: 'stage', baseUrl: 'https://stage.example.com' }];
    render(<RunPickModal 케이스들={[값없는케이스, 값있는케이스]} service={{ ...서비스, envs }} onRun={onRun} onClose={vi.fn()} />);

    fireEvent.click(실행버튼());
    시작누름();

    expect(onRun).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('대상 서버를 선택하세요');
    expect(document.activeElement).toBe(screen.getByLabelText('대상 서버'));
    expect(줄().textContent).toBe('');
    fireEvent.change(screen.getByLabelText('대상 서버'), { target: { value: 'stage' } });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('값을 고치고 실행하면 그 값이 onRun 의 items 에 실린다', () => {
    // 고친 값을 통째로 버려도 「안 불렸다」만 보는 단언은 Pass 다. 무엇을 받았는지까지 본다
    const { onRun } = 그리기();

    fireEvent.change(screen.getByLabelText('대상 서버'), { target: { value: 'qa' } });
    fireEvent.change(screen.getByLabelText('아이디'), { target: { value: 'zpm-tester' } });
    fireEvent.click(실행버튼());
    시작누름();

    expect(onRun).toHaveBeenCalledWith(
      expect.objectContaining({
        env: 'qa',
        items: [
          { tcId: 'ZPM-001', platforms: ['desktop', 'mobile'], params: {}, expected: {} },
          { tcId: 'ZPM-002', platforms: ['desktop'], params: { userId: 'zpm-tester' }, expected: {} },
        ],
      }),
    );
  });

  it('목록에서 한 칸만 고쳐 왔어도 안 고친 칸은 코드 기본값으로 실린다', () => {
    // 2026-09-29 — 고친 칸 조각에 toValues 를 걸어 안 고친 기대값이 "" · false 로 나갔다
    const 기대스키마: JsonSchema = {
      type: 'object',
      properties: {
        homePath: { type: 'string', description: '첫 화면 주소', default: '/' },
        flag: { type: 'boolean', description: '배너 보임', default: true },
      },
    };
    const 로그인스키마: JsonSchema = {
      type: 'object',
      properties: { loginId: { type: 'string', description: '로그인 아이디' } },
      required: ['loginId'],
    };
    const 대상 = { ...케이스('MKT-001', ['desktop'], 로그인스키마), expectedSchema: 기대스키마 };
    const onRun = vi.fn();
    render(
      <RunPickModal
        케이스들={[대상]}
        service={서비스}
        초기글자={{ 'MKT-001': { params: { loginId: 'u' }, expected: {} } }}
        onRun={onRun}
        onClose={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('대상 서버'), { target: { value: 'qa' } });
    fireEvent.click(실행버튼());
    시작누름();

    expect(onRun.mock.calls[0]?.[0].items).toEqual([
      { tcId: 'MKT-001', platforms: ['desktop'], params: { loginId: 'u' }, expected: { homePath: '/', flag: true } },
    ]);
  });

  it('저장값이 있는 케이스는 칸이 저장값으로 채워져 열린다', () => {
    const 저장된 = {
      ...값있는케이스,
      savedInput: { params: { userId: 'zpm-저장' }, expected: {}, savedSecrets: { params: [], expected: [] }, savedBy: 'qa', savedAt: '2026-09-29T00:00:00.000Z' },
    };
    그리기([저장된]);

    expect((screen.getByLabelText('아이디') as HTMLInputElement).value).toBe('zpm-저장');
    // 칸 안내(저장값 · 코드 기본값)와 한 건 창의 「저장값 · 누가 · 언제」가 둘 다 선다
    expect(screen.getByText(/코드 기본값 zpm-기본/)).toBeTruthy();
    // 「저장한 값」 목록과 칸 아래 출처 줄 두 자리다
    expect(screen.getAllByText(/저장값 · qa ·/)).toHaveLength(2);
  });

  it('실행 항목 수는 디바이스 수가 다른 케이스들에서도 합이다', () => {
    // 둘짜리 하나 + 하나짜리 하나 = 3건 × 1667 = 5001건. 곱셈이면 6668 이나 3334 가 나온다
    그리기();
    fireEvent.change(screen.getByLabelText('반복'), { target: { value: '1667' } });
    expect(줄().textContent).toBe('한 번에 5000건까지 만들 수 있습니다 (지금 5001건)');
  });

  it('상한 안이면 바닥 줄에 건수를 적지 않는다', () => {
    그리기([값있는케이스, 케이스('ZPM-003', ['desktop'], 빈스키마)]);
    fireEvent.change(screen.getByLabelText('반복'), { target: { value: '3' } });
    expect(줄().textContent).toBe('');
  });

  it('반복 칸은 1 이상 정수를 받는 숫자 칸이다', () => {
    그리기();
    const 칸 = screen.getByLabelText('반복') as HTMLInputElement;
    expect(칸.type).toBe('number');
    expect(칸.min).toBe('1');
  });

  it('소수를 적어도 화면 건수와 보내는 반복이 같은 정수다', () => {
    const { onRun } = 그리기([값있는케이스]);
    fireEvent.change(screen.getByLabelText('대상 서버'), { target: { value: 'qa' } });
    fireEvent.change(screen.getByLabelText('반복'), { target: { value: '2.7' } });
    fireEvent.click(실행버튼());
    시작누름();
    expect(onRun.mock.calls[0]?.[0].repeat).toBe(2);
  });

  it('상한을 넘으면 실행이 막히고 이유가 화면 줄로 뜬다', () => {
    그리기();

    fireEvent.change(screen.getByLabelText('반복'), { target: { value: '2000' } });

    expect(실행버튼().hasAttribute('disabled')).toBe(true);
    expect(줄().textContent).toContain('5000건까지');
    // 말풍선이 아니라 화면 줄이어야 한다 (DESIGN.md 접근성 기준)
    expect(실행버튼().hasAttribute('title')).toBe(false);
  });

  it('거절당한 사유가 오면 건수 안내를 밀어내고 그 줄에 뜬다', () => {
    그리기(undefined, '그 케이스를 찾지 못했습니다 — 카탈로그에 없는 케이스다: ZPM-002');

    expect(줄().textContent).toBe('그 케이스를 찾지 못했습니다 — 카탈로그에 없는 케이스다: ZPM-002');
    expect(줄().getAttribute('style')).toContain('--fail');
  });

  it('사유가 있어도 버튼을 죽인 이유가 먼저다', () => {
    // 옛 사유가 덮으면 버튼이 왜 안 눌리는지 읽을 자리가 사라진다 (DESIGN.md 접근성 기준)
    그리기(undefined, '그 케이스를 찾지 못했습니다');

    fireEvent.change(screen.getByLabelText('반복'), { target: { value: '2000' } });

    expect(실행버튼().hasAttribute('disabled')).toBe(true);
    expect(줄().textContent).toContain('5000건까지');
  });
  it('뒷막을 눌러도 안 닫히고 취소는 닫는다 — 고친 값을 잃지 않게', () => {
    const { onClose } = 그리기();

    fireEvent.mouseDown(document.querySelector('.modal-back')!);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '취소' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('한 틀 창으로 열고 머리 단계 표시는 준비다', () => {
    그리기();

    expect(screen.getByRole('dialog').classList.contains('frame')).toBe(true);
    expect(screen.getByRole('list', { name: '단계' }).querySelector('[aria-current="step"]')?.textContent).toBe('준비');
  });
});

// 여러 건 「테스트 실행」 — 기록 없이 서버 러너로 한 건씩 차례로 (2026-09-30 · 2026-11-03 TMO 에 열 주소 칸을 뺐다)
describe('RunPickModal 테스트 실행', () => {
  const 테스트버튼 = () => screen.getByRole('button', { name: '시험 실행' });
  const 서버고르기 = () => fireEvent.change(screen.getByLabelText('대상 서버'), { target: { value: 'qa' } });

  function 서버모킹() {
    const 시작 = vi.spyOn(api, 'startTrial').mockImplementation((tcId) => Promise.resolve({ trialId: `t-${tcId}` }));
    vi.spyOn(api, 'getTrial').mockResolvedValue({ status: 'DONE', result: { status: 'PASS', durationMs: 2100, steps: [] } });
    return 시작;
  }

  it('버튼 글자는 「실행」이 아니라 별도이고 실행 버튼은 그대로다', () => {
    그리기();
    expect(테스트버튼()).toBeTruthy();
    expect(실행버튼()).toBeTruthy();
  });

  it('대상 서버를 고르고 누르면 그 이름으로 고른 케이스를 차례로 돌리고 줄마다 결과가 붙는다', async () => {
    const 시작 = 서버모킹();
    그리기();

    서버고르기();
    fireEvent.change(screen.getByLabelText('아이디'), { target: { value: 'zpm-tester' } });
    fireEvent.click(테스트버튼());
    시작누름('시험 실행 시작');

    await waitFor(() => expect(document.querySelectorAll('.trial-res .v-pass')).toHaveLength(3), { timeout: 5000 });
    expect(시작.mock.calls.map(([id, body]) => `${id} ${body.platform}`)).toEqual(['ZPM-001 desktop', 'ZPM-001 mobile', 'ZPM-002 desktop']);
    expect(시작).toHaveBeenCalledWith('ZPM-002', expect.objectContaining({ platform: 'desktop', env: 'qa', params: { userId: 'zpm-tester' } }));
  });

  it('대상 서버가 둘 이상인데 안 고르고 누르면 안 돌리고 사유를 보인다', () => {
    const 시작 = 서버모킹();
    // 앞 검사가 고른 대상 서버가 브라우저에 남아 이 창을 미리 고르지 않게 한다
    localStorage.clear();
    const envs = [...서비스.envs, { env: 'stage', baseUrl: 'https://stage.example.com' }];
    render(<RunPickModal 케이스들={[값없는케이스, 값있는케이스]} service={{ ...서비스, envs }} onRun={vi.fn()} onClose={vi.fn()} />);

    fireEvent.click(테스트버튼());
    시작누름('시험 실행 시작');

    expect(시작).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe('시험 실행할 대상 서버를 선택하세요.');
    expect(document.activeElement).toBe(screen.getByLabelText('대상 서버'));
  });

  it('열 주소 칸이 없다 — 서버가 대상 서버로 주소를 찾는다', () => {
    그리기();
    expect(screen.queryByLabelText('열 주소')).toBeNull();
    expect(screen.queryByText('고급 · 테스트 실행 설정')).toBeNull();
  });

  it('도는 동안 단추 줄은 「중단」 하나고 값 칸 · 대상 서버 칸이 없다', async () => {
    vi.spyOn(api, 'startTrial').mockResolvedValue({ trialId: 't' });
    vi.spyOn(api, 'getTrial').mockResolvedValue({ status: 'RUNNING' });
    그리기([값없는케이스]);

    서버고르기();
    fireEvent.click(테스트버튼());
    시작누름('시험 실행 시작');

    expect(await screen.findByRole('button', { name: '중단' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '시험 실행' })).toBeNull();
    expect(screen.queryByRole('button', { name: '실행' })).toBeNull();
    expect(screen.queryByLabelText('대상 서버')).toBeNull();
    // 위 띠는 실행 번호나 기록 안내 대신 무엇을 어디서 실행하는지 적는다
    expect(document.querySelector('.trial-band.lv-band')?.textContent).toContain('대상 서버');
    expect(document.querySelector('.trial-band.lv-band')?.textContent).not.toContain('실행 기록에 남지 않습니다');
  });

  it('누르면 시작 확인 창이 기록이 남는지와 무엇이 도는지를 적고, 취소하면 돌리지 않는다', () => {
    const 시작 = 서버모킹();
    const onRun = vi.fn();
    render(<RunPickModal 케이스들={[값없는케이스, 값있는케이스]} service={서비스} onRun={onRun} onClose={vi.fn()} />);
    서버고르기();

    fireEvent.click(테스트버튼());
    const 시험창 = within(screen.getByRole('dialog', { name: '시험 실행을 시작할까요?' }));
    expect(시험창.getByText('실행 기록 · 리포트에 남지 않습니다')).toBeTruthy();
    expect(시험창.getByText('2건 · 한 건씩 차례로')).toBeTruthy();
    expect(시험창.getByText('PC 2 · 모바일 1 (가상 디바이스)')).toBeTruthy();
    fireEvent.click(시험창.getByRole('button', { name: '취소' }));
    expect(시작).not.toHaveBeenCalled();

    fireEvent.click(실행버튼());
    const 정식창 = within(screen.getByRole('dialog', { name: '정식 실행을 시작할까요?' }));
    expect(정식창.getByText('완료되면 실행 기록에 새 RUN 으로 남고 리포트가 만들어집니다')).toBeTruthy();
    expect(정식창.getByText('PC 2 · 모바일 1 (가상 디바이스)')).toBeTruthy();
    expect(onRun).not.toHaveBeenCalled();
    fireEvent.click(정식창.getByRole('button', { name: '실행 시작' }));
    expect(onRun).toHaveBeenCalledTimes(1);
  });
});
