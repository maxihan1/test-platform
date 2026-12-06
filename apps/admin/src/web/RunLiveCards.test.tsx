// @vitest-environment jsdom
// 정식 실행 진행 창의 장면 칸 · 단계 목록 · 맨 위 띠 (도메인/실행 §3.2 시험 실행 지금 단계 · 중단 · 정식 실행 화면 · 시안 A ⑤)

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { 그림이뜬다, 틀비율 } from './liveFit.fixture.js';
import { 실행, 절차, 항목 } from './RunLiveCards.fixture.js';
import { RunProgressModal } from './RunProgressModal.js';
import { PC화면통로 } from './PcScreen.js';
import { 장면통로 } from './TrialLive.js';

beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:1') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function 흘리기() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

const 장면들 = () => [...document.querySelectorAll('.lv-scene')];
const 단계줄들 = () => [...document.querySelectorAll('.trial-now-steps li')];
const 단계제목들 = () => 단계줄들().map((li) => li.querySelector('span:nth-child(2)')?.textContent);
const 단계머리 = () => document.querySelector('.lv-steps-h')?.textContent ?? '';
const 정식띠 = () => document.querySelector('.start-band.lv-band')?.textContent ?? '';

describe('정식 실행 진행 창 — 장면 · 단계 (시안 A ⑤)', () => {
  it('맨 위 띠는 실행 번호 대신 애플리케이션 · 대상 서버 · 디바이스 · 케이스 수를 적는다', () => {
    render(<RunProgressModal data={실행([항목(1, 'desktop'), 항목(2, 'mobile')])} 진행목록={[]} onClose={() => {}} />);

    expect(정식띠()).toBe('정식 실행 ZZL · 대상 서버 stage · PC / 모바일 · 케이스 2건');
    expect(document.body.textContent).not.toContain('RUN 128');
    expect(document.body.textContent).not.toContain('완료되면 실행 기록에 남고');
  });

  it('장면을 찍는 PC 항목은 그 항목의 장면 통로를 받아 그리고 지금 단계와 경과 · 제한을 적는다', async () => {
    const 받기 = vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'frame', 그림: new Blob(['jpeg']) });
    render(<RunProgressModal data={실행([항목(15, 'desktop')])} 진행목록={[절차(15, { live: true })]} onClose={() => {}} />);
    await 흘리기();

    expect(받기).toHaveBeenCalledWith('/api/runs/128/items/15/live');
    expect(screen.getByRole('img').getAttribute('src')).toBe('blob:1');
    expect(장면들()[0]!.querySelector('.live-sub')?.textContent).toBe('서버 브라우저');
    expect(단계제목들()).toEqual(['수량을 3으로 바꾼다']);
    expect(단계줄들()[0]!.getAttribute('aria-current')).toBe('step');
    // 항목 경과가 없는 옛 응답은 단계 경과로 물러선다
    expect(document.querySelector('.lv-steps-h .hint')?.textContent).toBe('12초 / 제한 30초');
  });

  it('제한이 없는 게임 시나리오 항목은 경과만 적는다', async () => {
    vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'empty' });
    render(<RunProgressModal data={실행([항목(15, 'desktop')])} 진행목록={[절차(15, { live: true, timeoutMs: 0 })]} onClose={() => {}} />);
    await 흘리기();

    expect(document.querySelector('.lv-steps-h .hint')?.textContent).toBe('12초');
  });

  it('단계 제목을 알면 처음부터 다 보이고 지금 단계만 표시한다 (점검표 B13 · B11)', () => {
    vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'empty' });
    const 제목들 = ['홈을 연다', '장바구니를 연다', '수량을 3으로 바꾼다', '주문한다', '확인한다'];
    render(
      <RunProgressModal
        data={실행([항목(15, 'desktop')])}
        진행목록={[절차(15, { live: true, seq: 3, elapsedMs: 1000, itemElapsedMs: 41000, stepTitles: 제목들 })]}
        onClose={() => {}}
      />,
    );

    expect(단계제목들()).toEqual(제목들);
    expect(단계줄들().map((li) => li.getAttribute('aria-current'))).toEqual([null, null, 'step', null, null]);
    expect(단계머리()).toContain('단계 3 / 5');
    expect(document.querySelector('.lv-steps-h .hint')?.textContent).toBe('41초 / 제한 30초');
  });

  it('저장한 단계 제목이 지금 단계와 다르면 남은 단계를 지어내지 않는다', () => {
    vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'empty' });
    render(
      <RunProgressModal
        data={실행([항목(15, 'desktop')])}
        진행목록={[절차(15, { live: true, seq: 6, stepTitles: ['하나', '둘'] })]}
        onClose={() => {}}
      />,
    );

    expect(단계제목들()).toEqual(['수량을 3으로 바꾼다']);
  });

  it('러너가 첫 단계를 알리기 전에는 단계 칸이 비어 첫 단계를 기다린다고 적는다', () => {
    render(<RunProgressModal data={실행([항목(15, 'desktop')])} 진행목록={[]} onClose={() => {}} />);

    expect(단계줄들()).toHaveLength(0);
    expect(document.querySelector('.trial-now-none')?.textContent).toBe('첫 단계를 기다리는 중');
    expect(document.body.textContent).not.toContain('undefined');
  });

  it('실제 폰을 잡으면 머리에 그 폰 이름과 Device VISION 링크가 선다. 팜이 이름을 안 주면 이름만 없다', () => {
    render(
      <RunProgressModal
        data={실행([항목(1, 'android'), 항목(2, 'android')])}
        진행목록={[
          절차(1, { live: false, vision: { url: 'https://vision.example.test/#phone=a1', name: 'SM-S911N' } }),
          절차(2, { live: false, vision: { url: 'https://vision.example.test/#phone=a2' } }),
        ]}
        onClose={() => {}}
      />,
    );

    const [이름, 이름없음] = 장면들();
    expect(이름!.querySelector('.live-phone')?.textContent).toBe('SM-S911N');
    expect(이름없음!.querySelector('.live-phone')).toBeNull();
    expect(이름없음!.querySelector('.live-sub')?.textContent).toBe('Device VISION 디바이스');
    expect(screen.getAllByRole('link', { name: 'Device VISION 에서 보기 ↗' })).toHaveLength(2);
  });

  it('실제 기기 모바일은 "실제 디바이스 Chrome"과 Device VISION 링크, 가상 기기는 "가상 디바이스 · iPhone 14"다', () => {
    vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'empty' });
    render(
      <RunProgressModal
        data={실행([항목(1, 'mobile'), 항목(2, 'mobile')])}
        진행목록={[절차(1, { live: true, vision: { url: 'https://vision.example.test/#phone=s1' } }), 절차(2, { live: true })]}
        onClose={() => {}}
      />,
    );

    const [실제, 가상] = 장면들();
    expect(실제!.querySelector('.live-sub')?.textContent).toBe('실제 디바이스 Chrome');
    expect(screen.getByRole('link', { name: 'Device VISION 에서 보기 ↗' }).getAttribute('href')).toBe('https://vision.example.test/#phone=s1');
    expect(가상!.querySelector('.live-sub')?.textContent).toBe('가상 디바이스 · iPhone 14');
    expect(가상!.querySelector('.live-vision')).toBeNull();
  });

  it('앱 · 게임 항목도 폰 장면을 디바이스 테두리 칸에 그리고 Device VISION 링크는 그대로 둔다', async () => {
    const 받기 = vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'frame', 그림: new Blob(['png'], { type: 'image/png' }) });
    render(
      <RunProgressModal
        data={실행([항목(3, 'android')])}
        진행목록={[절차(3, { live: true, vision: { url: 'https://vision.example.test/#phone=a3' } })]}
        onClose={() => {}}
      />,
    );
    await 흘리기();

    expect(받기).toHaveBeenCalledWith('/api/runs/128/items/3/live');
    expect(document.querySelector('.live-shot.lc-phone img')?.getAttribute('src')).toBe('blob:1');
    expect(screen.getByRole('link', { name: 'Device VISION 에서 보기 ↗' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '크게 보기' })).toBeTruthy();
  });

  it('디바이스 틀은 받은 그림의 비율을 따른다. 가로 전용 게임이면 가로 틀이다 (§8.16 틀)', async () => {
    vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'frame', 그림: new Blob(['png'], { type: 'image/png' }) });
    render(<RunProgressModal data={실행([항목(3, 'android')])} 진행목록={[절차(3, { live: true })]} onClose={() => {}} />);
    await 흘리기();
    const 틀 = () => document.querySelector('.lv-scene .live-fit > .live-shot.lc-phone');
    expect(틀비율(틀())).toBeNull();

    그림이뜬다(screen.getByRole('img', { name: '디바이스의 지금 화면' }), 2400, 1080);

    expect(틀비율(틀())).toBeCloseTo(2400 / 1080);
  });

  it('PC 게임 항목은 PC 를 잡기 전에는 기다림 글, 잡은 뒤에는 "게임을 여는 중"과 PC 화면 영상이다 (도메인/게임 §3.10 윈도우 PC)', async () => {
    const 받기 = vi.spyOn(장면통로, '받기');
    const 영상받기 = vi.spyOn(PC화면통로, '받기').mockReturnValue(new Promise(() => {}));
    vi.stubGlobal('VideoDecoder', class {});
    const { rerender } = render(
      <RunProgressModal data={실행([항목(4, 'windows-ps5')])} 진행목록={[{ historyId: 4, timeoutMs: 300000, live: true }]} onClose={() => {}} />,
    );
    expect(장면들()[0]!.querySelector('.live-wait')?.textContent).toBe('사용 가능한 Windows PC 를 기다리는 중');
    rerender(
      <RunProgressModal
        data={실행([항목(4, 'windows-ps5')])}
        진행목록={[{ historyId: 4, timeoutMs: 300000, live: true, vision: { url: 'https://vision.example.test/#pc=pc1', name: 'pc-pc1' } }]}
        onClose={() => {}}
      />,
    );
    await 흘리기();

    expect(장면들()[0]!.textContent).toContain('게임을 여는 중');
    // 장면 사진은 안 묻고, 잡은 PC 의 화면 영상 통로를 받아 canvas 에 그린다 (2026-11-23)
    expect(받기).not.toHaveBeenCalled();
    expect(영상받기).toHaveBeenCalledWith('/api/runs/128/items/4/pc-screen', expect.any(AbortSignal));
    expect(document.querySelector('.live-shot canvas')).toBeTruthy();
    expect(document.querySelector('.live-shot img')).toBeNull();
    expect(장면들()[0]!.querySelector('.live-phone')?.textContent).toBe('pc-pc1');
    expect(장면들()[0]!.querySelector('.live-sub')?.textContent).toBe('Device VISION 디바이스');
    vi.unstubAllGlobals();
  });

  it('장면 열쇠가 없는 항목(옛 실행 · admin 이 다시 뜸)은 장면 통로를 묻지 않고 VISION 링크만 둔다', () => {
    const 받기 = vi.spyOn(장면통로, '받기');
    render(
      <RunProgressModal
        data={실행([항목(1, 'android')])}
        진행목록={[절차(1, { live: false, vision: { url: 'https://vision.example.test/#phone=a1' } })]}
        onClose={() => {}}
      />,
    );

    expect(장면들()).toHaveLength(1);
    expect(장면들()[0]!.querySelector('img')).toBeNull();
    expect(screen.getByRole('link', { name: 'Device VISION 에서 보기 ↗' })).toBeTruthy();
    expect(받기).not.toHaveBeenCalled();
  });

  it('러너가 첫 단계를 알리기 전 항목도 장면 칸이 서고 단계 줄은 비운다 (점검표 B2)', async () => {
    const 받기 = vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'empty' });
    render(
      <RunProgressModal
        data={실행([항목(1, 'desktop'), 항목(2, 'mobile')])}
        진행목록={[
          { historyId: 1, timeoutMs: 30000, live: true, itemElapsedMs: 3000 },
          { historyId: 2, timeoutMs: 30000, live: false, vision: { url: 'https://vision.example.test/#phone=s2' } },
        ]}
        onClose={() => {}}
      />,
    );
    await 흘리기();

    expect(받기).toHaveBeenCalledWith('/api/runs/128/items/1/live');
    expect(장면들()).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Device VISION 에서 보기 ↗' })).toBeTruthy();
    expect(document.body.textContent).not.toContain('undefined');
    expect(단계줄들()).toHaveLength(0);
  });

  it('장면은 둘까지다. 셋째로 도는 항목은 케이스 목록에서만 진행 중이다', () => {
    vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'empty' });
    render(
      <RunProgressModal
        data={실행([항목(1, 'desktop'), 항목(2, 'desktop'), 항목(3, 'desktop')])}
        진행목록={[절차(1, { live: true }), 절차(2, { live: true }), 절차(3, { live: true })]}
        onClose={() => {}}
      />,
    );

    expect(장면들()).toHaveLength(2);
    const 진행중 = [...document.querySelectorAll('.lv-case.cur')];
    expect(진행중.map((li) => li.querySelector('.mono')?.textContent)).toEqual(['ZZL-001', 'ZZL-002', 'ZZL-003']);
  });

  it('끝난 실행은 띠도 장면도 없다', () => {
    const 끝 = 실행([{ ...항목(1, 'desktop'), finishedAt: '2026-11-05T00:01:00.000Z' }], {
      status: 'FINISHED',
      finishedAt: '2026-11-05T00:01:00.000Z',
      counts: { total: 1, pass: 1, fail: 0, na: 0, running: 0 },
    });
    render(<RunProgressModal data={끝} 진행목록={[]} onClose={() => {}} />);

    expect(document.querySelector('.start-band')).toBeNull();
    expect(장면들()).toHaveLength(0);
  });
});

describe('크게 보기', () => {
  it('누르면 장면 하나만 남고 왼쪽 목록이 사라지며, 다시 누르면 돌아온다', () => {
    vi.spyOn(장면통로, '받기').mockResolvedValue({ 종류: 'empty' });
    render(
      <RunProgressModal
        data={실행([항목(1, 'desktop'), 항목(2, 'mobile')])}
        진행목록={[절차(1, { live: true }), 절차(2, { live: true })]}
        onClose={() => {}}
      />,
    );
    expect(document.querySelector('.lv-left')).not.toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: '크게 보기' })[1]!);
    expect(장면들()).toHaveLength(1);
    expect(document.querySelector('.lv.big')).not.toBeNull();
    expect(document.querySelector('.lv-left')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '작게 보기' }));
    expect(장면들()).toHaveLength(2);
    expect(document.querySelector('.lv-left')).not.toBeNull();
  });
});
