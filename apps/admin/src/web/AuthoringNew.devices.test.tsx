// @vitest-environment jsdom
// 새 작성의 디바이스 단계 — Android 앱 · 모바일 게임만 서고, 고른 serial 을 params.devices 로 보낸다 (도메인/작성 §3.6 "★ 멀티 디바이스" · DESIGN.md 새 요청 폼 자리)
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthoringNew } from './AuthoringNew.js';
import type { CompatDevice } from './compatApi.js';
import { 물음누름 } from './startConfirm.fixture.js';

const 만든본문: unknown[] = [];
const 폰 = (serial: string, model: string, marketName: string, os = '15'): CompatDevice => ({ serial, model, manufacturer: 'samsung', os, resolution: '1080x2400', state: 'IDLE', marketName });
const 운영두대 = [폰('R3CR10TCVCD', 'SM-G996N', 'Galaxy S21+ 5G'), 폰('RF9R408GKRR', 'SM-A325N', 'Galaxy A32', '13')];
let 팜목록: CompatDevice[] = 운영두대;

vi.mock('./api.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./api.js')>('./api.js');
  return {
    ...진짜,
    api: {
      createAuthoringRequest: (_service: string, body: unknown) => {
        만든본문.push(body);
        return Promise.resolve({ id: 7 });
      },
      uploadAuthoringAsset: () => Promise.resolve({ id: 1 }),
      submitAuthoringRequest: () => Promise.resolve({ ok: true }),
      discardAuthoring: () => Promise.resolve({}),
      getFunQa: () => Promise.resolve({ canStart: false, options: { maps: [], players: [1] } }),
    },
  };
});

vi.mock('./compatApi.js', async () => {
  const 진짜 = await vi.importActual<typeof import('./compatApi.js')>('./compatApi.js');
  return { ...진짜, compatApi: { devices: () => Promise.resolve({ devices: 팜목록 }) } };
});

vi.mock('./guideApi.js', () => ({
  guideApi: {
    now: () => Promise.resolve({ version: 5, intro: 'Mastodon 공식 Android 앱', policy: '', rules: '', files: [], savedAt: null, savedByName: null }),
  },
}));

beforeEach(() => {
  만든본문.length = 0;
  팜목록 = 운영두대;
});

afterEach(() => {
  cleanup();
});

const 다음버튼 = () => screen.getByRole('button', { name: '다음' }) as HTMLButtonElement;
const 단계띠글 = () => screen.getByRole('list', { name: '단계' }).textContent ?? '';

/** 가이드 → PRD 기준 → 자료(파일 하나) 를 지나 다음 단계에 선다 */
async function 자료다음까지() {
  await screen.findByText('Mastodon 공식 Android 앱');
  fireEvent.click(다음버튼());
  fireEvent.click(screen.getByRole('button', { name: 'PRD 기준' }));
  fireEvent.click(다음버튼());
  fireEvent.change(screen.getByLabelText('PRD'), { target: { files: [new File(['x'], 'Mastodon-Android앱-기획서.docx')] } });
  fireEvent.click(다음버튼());
}

async function 시작한다() {
  fireEvent.click(screen.getByRole('button', { name: '테스트 작성 시작' }));
  물음누름('작성 시작');
  await waitFor(() => expect(만든본문).toHaveLength(1));
}

describe('새 작성 — 작성에 쓸 디바이스', () => {
  it('Android 앱은 자료 뒤에 디바이스 단계가 서고, 두 대를 고르면 확인 요약에 이름이 보이고 serial 을 params.devices 로 보낸다', async () => {
    render(<AuthoringNew service="MTA" 앱종류="APP" on넣었다={() => {}} />);
    await 자료다음까지();
    expect(단계띠글()).toContain('디바이스');
    expect(screen.getByText('선택하지 않으면 비어 있는 디바이스 한 대로 작성합니다')).toBeTruthy();

    fireEvent.click(await screen.findByRole('button', { name: '디바이스 선택' }));
    // 같은 모델 두 대를 막지 않아 호환성의 그 체크가 없다. 합계도 점검 상태 없이 대수만 센다
    expect(screen.queryByRole('checkbox', { name: '같은 모델은 1대만' })).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Galaxy S21+ 5G SM-G996N' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Galaxy A32 SM-A325N' }));
    expect(screen.getByText('2대 선택')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '선택 완료' }));

    expect(screen.getByText('2대에 케이스를 나눠 실행하고, 마지막 회차는 디바이스를 변경해 실행합니다')).toBeTruthy();
    expect(screen.getByText('주').closest('li')?.textContent).toContain('Galaxy S21+ 5G');
    fireEvent.click(다음버튼());
    expect(screen.getByText('Galaxy S21+ 5G · Galaxy A32')).toBeTruthy();
    await 시작한다();
    expect(만든본문[0]).toMatchObject({ kind: 'AUTHOR', params: { devices: ['R3CR10TCVCD', 'RF9R408GKRR'] } });
  });

  it('고르지 않고 넘어가면 params 를 싣지 않고 확인 요약에 빈 디바이스 한 대라고 적는다', async () => {
    render(<AuthoringNew service="MTA" 앱종류="APP" on넣었다={() => {}} />);
    await 자료다음까지();
    fireEvent.click(다음버튼());
    expect(screen.getByText('선택 안 함 · 비어 있는 디바이스 한 대')).toBeTruthy();
    await 시작한다();
    expect(만든본문[0]).not.toHaveProperty('params');
  });

  it('한 대만 고르면 나눠 실행하지 않는다는 한 줄이, 같은 모델 둘이면 화면 차이 안내가 뜬다', async () => {
    팜목록 = [폰('A1', 'SM-A325N', 'Galaxy A32'), 폰('A2', 'SM-A325N', 'Galaxy A32')];
    render(<AuthoringNew service="ARG" 앱종류="GAME" on넣었다={() => {}} />);
    await 자료다음까지();
    fireEvent.click(await screen.findByRole('button', { name: '디바이스 선택' }));
    fireEvent.click(screen.getAllByRole('checkbox', { name: 'Galaxy A32 SM-A325N' })[0]!);
    fireEvent.click(screen.getByRole('button', { name: '선택 완료' }));
    expect(screen.getByText('한 대만 선택하면 나눠 실행하지 않고, 마지막 회차도 같은 디바이스에서 실행합니다')).toBeTruthy();
    expect(screen.queryByText('같은 모델이면 화면 차이를 확인할 수 없습니다')).toBeNull();
    expect(screen.queryByText('주')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '디바이스 선택' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '보이는 디바이스 모두 선택' }));
    fireEvent.click(screen.getByRole('button', { name: '선택 완료' }));
    expect(screen.getByText('같은 모델이면 화면 차이를 확인할 수 없습니다')).toBeTruthy();
  });

  it('20대를 넘게 고르면 다음을 막고 까닭을 적는다 — 서버 상한과 같다', async () => {
    팜목록 = Array.from({ length: 21 }, (_, i) => 폰(`S${String(i)}`, `M-${String(i)}`, `기종 ${String(i)}`));
    render(<AuthoringNew service="MTA" 앱종류="APP" on넣었다={() => {}} />);
    await 자료다음까지();
    fireEvent.click(await screen.findByRole('button', { name: '디바이스 선택' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '보이는 디바이스 모두 선택' }));
    fireEvent.click(screen.getByRole('button', { name: '선택 완료' }));
    expect(다음버튼().disabled).toBe(true);
    expect(screen.getByText('디바이스는 20대까지 선택할 수 있습니다')).toBeTruthy();
  });

  it('웹 · PC 게임에는 디바이스 단계가 없다', async () => {
    render(<AuthoringNew service="MTW" on넣었다={() => {}} />);
    await 자료다음까지();
    expect(단계띠글()).not.toContain('디바이스');
    cleanup();

    render(<AuthoringNew service="BRP" 앱종류="GAME" pc={{ 패드: [], 빌드: 'a41c9e2' }} on넣었다={() => {}} />);
    await 자료다음까지();
    expect(단계띠글()).not.toContain('디바이스');
  });
});
