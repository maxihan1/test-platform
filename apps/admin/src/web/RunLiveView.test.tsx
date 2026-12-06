// @vitest-environment jsdom
// 시험 실행과 정식 실행이 같이 쓰는 실행 중 화면의 줄 · 헤더 · 알약 · 단계 · 크게 보기 · 맨 위 띠 (2026-12-07 사용자 "시험실행과 정식실행 둘다 동일 UI")

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { type 장면, type 진행요약, type 진행줄, type 줄상태, 덩어리로, 실행정보띠, 실행중화면 } from './RunLiveView.js';
import type { 도는단계줄 } from './trialView.js';

afterEach(cleanup);

const 줄 = (tcId: string, 상태: 줄상태, 덧: Partial<진행줄> = {}): 진행줄 => ({
  키: tcId,
  tcId,
  이름: `${tcId} 이름`,
  procId: null,
  procName: null,
  상태,
  디바이스: 'PC',
  ...덧,
});
const 안 = (tcId: string, 상태: 줄상태, procId = 'P-1', 덧: Partial<진행줄> = {}): 진행줄 => 줄(tcId, 상태, { procId, procName: `${procId} 이름`, ...덧 });
const 요약 = (덧: Partial<진행요약> = {}): 진행요약 => ({ 전체: 3, pass: 0, fail: 0, na: 0, blocked: 0, ...덧 });
const 장면하나 = (키: string): 장면 => ({ 키, 그린다: (크게) => <div className="stub">{`장면 ${키}`}{크게}</div> });

function 그린다(줄들: 진행줄[], 덧: { 요약?: 진행요약; 단계?: Parameters<typeof 실행중화면>[0]['단계']; 장면들?: 장면[] } = {}) {
  return render(<실행중화면 요약={덧.요약 ?? 요약({ 전체: 줄들.length })} 줄들={줄들} 단계={덧.단계 ?? null} 장면들={덧.장면들 ?? []} />);
}

const 케이스줄들 = () => [...document.querySelectorAll('.lv-case')];

describe('케이스 줄', () => {
  it('제목이 말줄임 없이 다 보이고 번호는 그 아래 줄에 선다', () => {
    const 긴제목 = '결제 수단을 카드에서 계좌 이체로 바꾼 뒤 영수증이 이메일로 오는지까지 확인한다';
    그린다([줄('ZZV-001', 'run', { 이름: 긴제목 })]);

    const 칸 = document.querySelector('.lv-case-t')!;
    expect(칸.children[0]!.className).toBe('lv-name');
    expect(칸.children[0]!.textContent).toBe(긴제목);
    expect(칸.children[1]!.className).toBe('lv-sub');
    expect(칸.children[1]!.textContent).toBe('ZZV-001');
  });

  it('디바이스가 하나면 줄에 디바이스 글이 없고 둘이면 줄마다 적는다', () => {
    const { unmount } = 그린다([줄('ZZV-001', 'run'), 줄('ZZV-002', 'wait')]);
    expect(케이스줄들().map((li) => li.querySelector('.lv-sub')?.textContent)).toEqual(['ZZV-001', 'ZZV-002']);
    unmount();

    그린다([줄('ZZV-001', 'run'), 줄('ZZV-001', 'wait', { 키: 'ZZV-001·m', 디바이스: '모바일' })]);
    expect(케이스줄들().map((li) => li.querySelector('.lv-sub')?.textContent)).toEqual(['ZZV-001 · PC', 'ZZV-001 · 모바일']);
  });

  it('판정 알약은 숫자 없이 Pass · Fail · Not tested · Blocked 이고 도는 줄은 진행 중, 기다리는 줄은 대기다', () => {
    그린다([줄('A-1', 'pass'), 줄('A-2', 'fail'), 줄('A-3', 'na'), 줄('A-4', 'blocked'), 줄('A-5', 'run'), 줄('A-6', 'wait')]);

    expect(케이스줄들().map((li) => li.querySelector('.pill')?.textContent)).toEqual(['Pass', 'Fail', 'Not tested', 'Blocked', '진행 중', '대기']);
    expect(케이스줄들().map((li) => li.className)).toEqual(['lv-case', 'lv-case', 'lv-case', 'lv-case', 'lv-case cur', 'lv-case wait']);
  });
});

describe('프로시저 헤더', () => {
  it('이름 · 번호 · 건수와 0 이 아닌 판정 수를 적고 케이스는 프로시저 안 차례 번호로 선다', () => {
    그린다([안('A-1', 'pass'), 안('A-2', 'fail'), 안('A-3', 'na'), 안('A-4', 'blocked'), 안('A-5', 'run'), 줄('B-1', 'wait')]);

    const 머리 = document.querySelector('.lv-proc')!;
    expect(머리.querySelector('.lv-proc-name')?.textContent).toBe('P-1 이름');
    expect(머리.querySelector('.lv-sub')?.textContent).toBe('P-1 · 5건 · Pass 1 · Fail 1 · Not tested 2');
    expect(케이스줄들().map((li) => li.querySelector('.lv-seq')?.textContent)).toEqual(['1', '2', '3', '4', '5', '']);
  });

  it('같은 프로시저의 줄은 처음 나온 자리에 모은다', () => {
    const 덩어리들 = 덩어리로([안('A-1', 'pass', 'P-1'), 줄('X-1', 'wait'), 안('B-1', 'wait', 'P-2'), 안('A-2', 'wait', 'P-1')]);

    expect(덩어리들.map((d) => [d.procId, d.줄들.map((l) => l.tcId)])).toEqual([
      ['P-1', ['A-1', 'A-2']],
      [null, ['X-1']],
      ['P-2', ['B-1']],
    ]);
  });

  it('줄이 많으면 지금 도는 프로시저만 펼치고, 누르면 접고 펼친다', () => {
    const 줄들 = [...Array.from({ length: 41 }, (_, i) => 안(`A-${String(i)}`, 'pass', 'P-1')), 안('B-1', 'run', 'P-2')];
    그린다(줄들);
    const [첫, 둘째] = [...document.querySelectorAll<HTMLButtonElement>('.lv-proc')];
    expect([첫!.getAttribute('aria-expanded'), 둘째!.getAttribute('aria-expanded')]).toEqual(['false', 'true']);
    expect(케이스줄들()).toHaveLength(1);

    fireEvent.click(첫!);
    expect(첫!.getAttribute('aria-expanded')).toBe('true');
    expect(케이스줄들()).toHaveLength(42);
    fireEvent.click(둘째!);
    expect(케이스줄들()).toHaveLength(41);
  });
});

describe('요약', () => {
  it('완료 수와 Pass · Fail · Not tested 알약을 적고 Blocked 가 있으면 Not tested 뒤에 괄호로 단다', () => {
    그린다([줄('A-1', 'pass')], { 요약: 요약({ 전체: 10, pass: 5, fail: 2, na: 1, blocked: 1, 남은글: '약 3분 남음' }) });

    const 합 = document.querySelector('.lv-sum')!;
    expect(합.querySelector('.rl-row')?.textContent).toBe('8 / 10 완료약 3분 남음');
    expect([...합.querySelectorAll('.pill')].map((p) => p.textContent)).toEqual(['Pass 5', 'Fail 2', 'Not tested 1 (Blocked 1)']);
  });

  it('남은 시간이 없으면 칸을 만들지 않고 미확정 글이 있을 때만 한 줄을 붙인다', () => {
    const { unmount } = 그린다([줄('A-1', 'run')]);
    expect(document.querySelector('.lv-sum .hint')).toBeNull();
    unmount();

    그린다([줄('A-1', 'run')], { 요약: 요약({ 미확정글: '그중 미확정 2건' }) });
    expect(document.querySelector('.lv-sum .hint')?.textContent).toBe('그중 미확정 2건');
  });
});

describe('단계 목록', () => {
  const 단계줄 = (seq: number, title: string, 상태: 도는단계줄['상태'], ms?: number): 도는단계줄 => (ms === undefined ? { seq, title, 상태 } : { seq, title, 상태, ms });
  const 줄들 = [단계줄(1, '홈을 연다', 'done', 1200), 단계줄(2, '담는다', 'now', 3000), 단계줄(3, '결제한다', 'wait')];

  it('단계 제목을 다 보이고 지금 단계만 표시하며 머리에 몇째인지 적는다', () => {
    그린다([줄('A-1', 'run')], { 단계: { 줄들, 끝남: false, 시간: '3초 / 제한 30초' } });

    const 목록 = [...document.querySelectorAll('.trial-now-steps li')];
    expect(목록.map((li) => li.querySelector('span:nth-child(2)')?.textContent)).toEqual(['홈을 연다', '담는다', '결제한다']);
    expect(목록.map((li) => li.className)).toEqual(['done', 'now', 'wait']);
    expect(목록.map((li) => li.getAttribute('aria-current'))).toEqual([null, 'step', null]);
    expect(목록.map((li) => li.querySelector('.t')?.textContent)).toEqual(['1초', '4초째', '']);
    expect(document.querySelector('.lv-steps-h')?.textContent).toBe('단계 2 / 3' + '3초 / 제한 30초');
  });

  it('끝난 뒤 결과를 받기 전 마지막 단계는 지금이 아니라 완료로 둔다', () => {
    그린다([줄('A-1', 'run')], { 단계: { 줄들, 끝남: true } });

    expect(document.querySelector('.trial-now-steps li.now')).toBeNull();
    expect(document.querySelector('.trial-now-steps [aria-current]')).toBeNull();
  });

  it('지금 케이스를 모르면 머리는 "단계"만이고 첫 단계를 기다린다고 적는다', () => {
    그린다([줄('A-1', 'run')]);

    expect(document.querySelector('.lv-steps-h')?.textContent).toBe('단계');
    expect(document.querySelector('.trial-now-none')?.textContent).toBe('첫 단계를 기다리는 중');
  });
});

describe('크게 보기', () => {
  it('누르면 그 장면만 남고 왼쪽 목록이 사라지며 다시 누르면 돌아온다', () => {
    그린다([줄('A-1', 'run')], { 장면들: [장면하나('a'), 장면하나('b')] });
    expect(screen.getAllByText(/^장면 /)).toHaveLength(2);
    expect(document.querySelector('.lv-left')).not.toBeNull();
    expect(document.querySelector('.lv-right.two')).not.toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: '크게 보기' })[1]!);
    expect(screen.getAllByText(/^장면 /).map((e) => e.textContent)).toEqual(['장면 b작게 보기']);
    expect(document.querySelector('.lv.big')).not.toBeNull();
    expect(document.querySelector('.lv-left')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '작게 보기' }));
    expect(screen.getAllByText(/^장면 /)).toHaveLength(2);
    expect(document.querySelector('.lv-left')).not.toBeNull();
  });

  it('크게 보던 장면이 사라지면 저절로 돌아온다', () => {
    const { rerender } = 그린다([줄('A-1', 'run')], { 장면들: [장면하나('a'), 장면하나('b')] });
    fireEvent.click(screen.getAllByRole('button', { name: '크게 보기' })[0]!);
    expect(document.querySelector('.lv-left')).toBeNull();

    rerender(<실행중화면 요약={요약()} 줄들={[줄('A-1', 'run')]} 단계={null} 장면들={[장면하나('b')]} />);

    expect(document.querySelector('.lv-left')).not.toBeNull();
  });
});

describe('맨 위 띠', () => {
  it('정식 실행은 주황 띠, 시험 실행은 회색 띠이고 빈 정보는 건너뛴다', () => {
    const { unmount } = render(<실행정보띠 정식 정보={['데모마켓', '대상 서버 qa', '', '케이스 3건']} />);
    expect(document.querySelector('.start-band.lv-band')?.textContent).toBe('정식 실행 데모마켓 · 대상 서버 qa · 케이스 3건');
    unmount();

    render(<실행정보띠 정식={false} 정보={['데모마켓']} />);
    expect(document.querySelector('.trial-band.lv-band')?.textContent).toBe('시험 실행 데모마켓');
    expect(document.querySelector('.start-band')).toBeNull();
  });

  it('늦춤이면 띠 오른쪽에 한 번만 적는다', () => {
    render(<실행정보띠 정식={false} 정보={['데모마켓']} 늦춤 />);

    expect(document.querySelector('.lv-band .r')?.textContent).toBe('동작마다 1초씩 천천히 실행');
  });
});
