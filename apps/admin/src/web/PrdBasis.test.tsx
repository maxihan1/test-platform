// @vitest-environment jsdom
// 게임 화면 출처 상자 — 화면 이름 · 종류 · 칩 · 창 주소 복사 (도메인/작성 §3.6 「상세 창」 출처 · 2026-11-30 시안 A안)
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { 게임화면수, 근거목록 } from './PrdBasis.js';
import { 근거칸바꾸기 } from './PrdItemForm.js';

const 가이드북 = 'game:MainMenu/MainMenu UI Canvas/GuideBook';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('게임 화면 출처 상자', () => {
  it('머리에 화면 이름, 몸에 「화면 문구」와 원문, 바닥에 창 주소 한 줄', () => {
    render(<근거목록 basis={[{ from: '화면', ref: 가이드북, place: '메인 메뉴 › 게임 가이드', quote: '상단 탭 7개 · Esc 로 닫기' }]} />);
    const 상자 = document.querySelector('.prd-gsrc-box') as HTMLElement;
    expect(상자.querySelector('.prd-gsrc-path')!.textContent).toBe('메인 메뉴›게임 가이드');
    expect(within(상자).getByText('화면 문구')).toBeTruthy();
    expect(within(상자).getByText('상단 탭 7개 · Esc 로 닫기')).toBeTruthy();
    expect(상자.querySelector('.prd-gsrc-foot code')!.textContent).toBe(가이드북);
    expect(screen.queryByText('실제 화면에서 본 것')).toBeNull();
  });

  it('원문 끝 「(N번 · 빌드 X)」는 「플레이 결과」와 칩 둘로 떼어 보인다', () => {
    render(<근거목록 basis={[{ from: '화면', ref: 'game:BossRoom3', place: '스테이지', quote: '게임 중 X 를 두 번 누르면 고기가 5 줄어든다 (11번 · 빌드 2.1.3)' }]} />);
    expect(screen.getByText('플레이 결과')).toBeTruthy();
    expect(screen.getByText('게임 중 X 를 두 번 누르면 고기가 5 줄어든다')).toBeTruthy();
    expect(screen.getByText('11회 확인')).toBeTruthy();
    expect(screen.getByText('빌드 2.1.3')).toBeTruthy();
  });

  it('화면 이름이 없는 옛 근거는 창 주소에서 장면과 마지막 이름만 머리에 보인다', () => {
    render(<근거목록 basis={[{ from: '화면', ref: 가이드북, quote: 'Tab01 ~ Tab07 · Esc 닫기' }]} />);
    expect(document.querySelector('.prd-gsrc-path')!.textContent).toBe('MainMenu›GuideBook');
  });

  it('같은 창의 근거는 상자 하나에 모으고, 웹 화면 · 문서 근거는 자료 상자 그대로다', () => {
    const basis = [
      { from: '화면', ref: 가이드북, place: '메인 메뉴 › 게임 가이드', quote: '탭 7개' },
      { from: '화면', ref: 가이드북, quote: 'Esc 로 닫기' },
      { from: '화면', ref: '/join', quote: '2자 이상' },
      { from: '기획서.docx', ref: 'REQ-1', quote: '원본 문장' },
    ];
    render(<근거목록 basis={basis} />);
    expect(document.querySelectorAll('.prd-gsrc-box')).toHaveLength(1);
    expect(document.querySelectorAll('.prd-gsrc-body')).toHaveLength(2);
    expect(document.querySelectorAll('.prd-src-box')).toHaveLength(2);
    expect(screen.getByText('실제 화면에서 본 것')).toBeTruthy();
    expect(게임화면수(basis)).toBe(1);
  });

  it('화면 이름이 비었거나 주소에 장면이 없으면 주소를 머리에 두고, 꼬리뿐인 원문은 떼지 않는다', () => {
    render(<근거목록 basis={[{ from: '화면', ref: 'game:', place: '›', quote: '(3번 · 빌드 59)' }]} />);
    expect(document.querySelector('.prd-gsrc-path')!.textContent).toBe('game:');
    expect(screen.getByText('화면 문구')).toBeTruthy();
    expect(screen.getByText('(3번 · 빌드 59)')).toBeTruthy();
  });

  it('상자 차례는 근거를 적은 차례 그대로다', () => {
    render(<근거목록 basis={[{ from: '기획서.docx', ref: 'REQ-1', quote: '원본' }, { from: '화면', ref: 가이드북, quote: '탭 7개' }]} />);
    const 상자들 = [...document.querySelectorAll('.prd-src > div')].map((x) => x.className);
    expect(상자들).toEqual(['prd-src-box', 'prd-gsrc-box']);
  });

  it('수정 폼에서 창 주소를 고치면 옛 화면 이름은 같이 빠진다', () => {
    const 근거 = { from: '화면', ref: 가이드북, place: '메인 메뉴 › 게임 가이드', quote: '탭 7개' };
    expect(근거칸바꾸기(근거, 'ref', 'game:Stage/HUD')).toEqual({ from: '화면', ref: 'game:Stage/HUD', quote: '탭 7개' });
    expect(근거칸바꾸기(근거, 'quote', '탭 여덟')).toEqual({ ...근거, quote: '탭 여덟' });
  });

  it('주소 복사는 창 주소를 클립보드에 넣고 알린다', async () => {
    const 쓰기 = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText: 쓰기 } });
    render(<근거목록 basis={[{ from: '화면', ref: 가이드북, quote: '탭 7개' }]} />);
    fireEvent.click(screen.getByRole('button', { name: '주소 복사' }));
    expect(await screen.findByText('주소를 복사했습니다')).toBeTruthy();
    expect(쓰기).toHaveBeenCalledWith(가이드북);
  });
});
