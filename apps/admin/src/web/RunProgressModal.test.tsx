// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { api, type ItemStatus, type RunItemSummary, type 항목진행 } from './api.js';
import type { RunDetail } from './runProgress.js';
import { RunProgressModal } from './RunProgressModal.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const 분 = (n: number) => `2026-09-21T00:${String(n).padStart(2, '0')}:00.000Z`;

function 항목(n: number, finishedAt: string | null, status: ItemStatus): RunItemSummary {
  return {
    historyId: n,
    tcId: `ZZR-${String(n).padStart(4, '0')}`,
    tcName: `케이스 ${n}`,
    platform: 'desktop',
    attempt: 1,
    params: {},
    paramSchema: {},
    status,
    durationMs: finishedAt === null ? null : 100,
    error: status === 'FAIL' ? { message: '기대값 200, 실제 500\n  at login.spec.ts:12' } : null,
    startedAt: 분(0),
    finishedAt,
  };
}

const 끝난열둘 = [...Array(12).keys()].map((i) => 항목(i + 1, 분(i + 1), i === 11 ? 'FAIL' : 'PASS'));
const 안끝난스물둘 = [...Array(22).keys()].map((i) => 항목(i + 13, null, 'PASS'));

function 실행(status: string, items: RunItemSummary[], counts: RunDetail['counts']): RunDetail {
  return {
    runId: 7,
    title: 'ZZR 진행 확인',
    triggeredBy: 'zzr',
    triggeredByName: '테스터',
    env: 'qa',
    baseUrl: 'https://zzr.example.test',
    serviceName: 'ZZR',
    status,
    startedAt: 분(0),
    finishedAt: status === 'RUNNING' ? null : 분(40),
    counts,
    items,
  };
}

const 도는중실행 = 실행('RUNNING', [...끝난열둘, ...안끝난스물둘], {
  total: 34,
  pass: 11,
  fail: 1,
  na: 0,
  running: 22,
});

const 끝난실행 = 실행(
  'FINISHED',
  [...끝난열둘, ...안끝난스물둘.map((it) => ({ ...it, finishedAt: 분(40) }))],
  { total: 34, pass: 33, fail: 1, na: 0, running: 0 },
);

// 한 케이스를 5회 돌려 3회 깨진 실행. 항목으로 세면 그 하나가 목록을 먹는다
const 반복실행 = 실행(
  'FINISHED',
  [
    ...[1, 2, 3, 4, 5].map((n) => ({
      ...항목(100, 분(n), n <= 3 ? ('FAIL' as ItemStatus) : ('PASS' as ItemStatus)),
      historyId: 100 + n,
      attempt: n,
    })),
    항목(200, 분(6), 'FAIL'),
    항목(201, 분(7), 'FAIL'),
  ],
  { total: 7, pass: 2, fail: 5, na: 0, running: 0 },
);

function 절차(historyId: number, seq: number, title: string, elapsedMs: number): 항목진행 {
  return { historyId, seq, title, elapsedMs, timeoutMs: 300000 };
}

const 본문 = () => document.querySelector('.modal-body')?.textContent ?? '';

describe('RunProgressModal (SPEC §8.9)', () => {
  it('실패한 케이스 목록이 회차를 접는다 — 한 케이스가 목록을 먹지 않는다', () => {
    render(<RunProgressModal data={반복실행} 진행목록={[]} onClose={() => {}} />);

    expect(screen.queryAllByText(/케이스 100/)).toHaveLength(1);
    expect(screen.queryByText(/케이스 200/)).not.toBeNull();
    expect(screen.queryByText(/케이스 201/)).not.toBeNull();
    expect(screen.queryByText(/외 .*건/)).toBeNull();
  });

  it('완료 창의 실패 케이스를 누르면 깨진 회차의 항목 상세로 가고 상자를 닫는다 (점검 5.3)', () => {
    const onClose = vi.fn();
    render(<RunProgressModal data={반복실행} 진행목록={[]} onClose={onClose} />);

    const 고리 = screen.getByRole('link', { name: /케이스 100/ });
    expect(고리.getAttribute('href')).toBe('#/runs/7/items/101');
    fireEvent.click(고리);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('항목이 하나도 없어도 요약은 0 / 0 이고 줄이 없다', () => {
    const 빈실행 = 실행('RUNNING', [], { total: 0, pass: 0, fail: 0, na: 0, running: 0 });
    const { container } = render(<RunProgressModal data={빈실행} 진행목록={[]} onClose={() => {}} />);

    expect(container.querySelector('.lv-sum')?.textContent).toContain('0 / 0 완료');
    expect(container.querySelectorAll('.lv-case')).toHaveLength(0);
  });

  it('도는 중이면 지금 진행 중인 항목의 이름이 보인다', () => {
    render(<RunProgressModal data={도는중실행} 진행목록={[]} onClose={() => {}} />);

    expect(screen.queryByText(/케이스 13/)).not.toBeNull();
  });

  it('끝난 항목은 줄 끝에 판정 알약 하나이고 영어 예외를 적지 않는다 (점검표 D7)', () => {
    const 상세 = vi.spyOn(api, 'item');
    const 실패만 = 실행('RUNNING', [항목(301, 분(1), 'FAIL'), 항목(302, null, 'PASS')], { total: 2, pass: 0, fail: 1, na: 0, running: 1 });
    render(<RunProgressModal data={실패만} 진행목록={[]} onClose={() => {}} />);

    const 목록 = document.querySelector('.lv-list')!;
    expect(목록.querySelector('.pill.fail')?.textContent).toBe('Fail');
    expect(목록.querySelector('.pill.run, .pill.wait')?.textContent).toBe('진행 중');
    expect(본문()).not.toContain('기대값 200, 실제 500');
    // 2초마다 다시 그리는 창이 끝난 항목마다 상세를 묻지 않는다
    expect(상세).not.toHaveBeenCalled();
  });

  it('줄이 많아도 "외 N건"으로 자르지 않고 케이스를 모두 보인다', () => {
    const 많음 = 실행(
      'RUNNING',
      Array.from({ length: 70 }, (_, i) => 항목(400 + i, i < 35 ? 분(1) : null, 'PASS')),
      { total: 70, pass: 35, fail: 0, na: 0, running: 35 },
    );
    render(<RunProgressModal data={많음} 진행목록={[]} onClose={() => {}} />);

    expect(document.querySelectorAll('.lv-case').length).toBe(70);
    expect(본문()).not.toMatch(/외 \d+건/);
  });

  it('도는 중이면 끝난 수와 전체 수를 함께 적는다', () => {
    render(<RunProgressModal data={도는중실행} 진행목록={[]} onClose={() => {}} />);

    expect(screen.queryByText('12 / 34 완료')).not.toBeNull();
  });

  it('도는 중이면 완료 수 아래에 남은 시간 글을 적는다 — 서버가 아직 못 쟀으면 계산 중이다', () => {
    const { unmount } = render(<RunProgressModal data={도는중실행} 진행목록={[]} onClose={() => {}} />);
    expect(screen.queryByText('남은 시간 계산 중')).not.toBeNull();
    unmount();
    render(<RunProgressModal data={도는중실행} 진행목록={[]} 남은ms={30_000} onClose={() => {}} />);
    expect(screen.queryByText('1분 미만 남음')).not.toBeNull();
  });

  it('지금 도는 것을 유일한 것으로 단정하지 않는다', () => {
    render(<RunProgressModal data={도는중실행} 진행목록={[]} onClose={() => {}} />);

    expect(document.querySelectorAll('.lv-case.cur')).toHaveLength(1);
    // 상자 제목은 실행 하나를 말한다. 항목을 "실행 중: X" 로 단정하는 줄은 없다
    expect(본문()).not.toMatch(/실행 중:/);
  });

  it('도는 중 바닥은 시작 · 경과와 닫아도 계속 돈다는 한 줄과 [닫기]다. 중단할 수 있는 사람에게만 왼쪽에 [중단]', () => {
    const on멈추기 = vi.fn();
    render(<RunProgressModal data={도는중실행} 진행목록={[]} onClose={() => {}} on멈추기={on멈추기} />);

    const 바닥 = document.querySelector('.modal-foot')!;
    expect(바닥.textContent).toContain('닫아도 실행은 계속되고 완료되면 알림이 옵니다');
    expect(바닥.textContent).toMatch(/시작 \d{2}:\d{2} · 경과 /);
    const 버튼들 = [...바닥.querySelectorAll('button')].map((b) => b.textContent);
    expect(버튼들).toEqual(['중단', '닫기']);
    fireEvent.click(screen.getByRole('button', { name: '중단' }));
    expect(on멈추기).toHaveBeenCalledTimes(1);
  });

  it('도는 중에도 끝난 뒤에도 같은 1180×744 틀이다 — 머리 단계 표시만 바뀐다 (점검표 D1 · D8)', () => {
    const { unmount } = render(<RunProgressModal data={도는중실행} 진행목록={[]} onClose={() => {}} />);
    expect(document.querySelector('.modal.frame')).not.toBeNull();
    expect(document.querySelector('.frame-steps [aria-current="step"]')?.textContent).toBe('실행 중');
    unmount();
    render(<RunProgressModal data={끝난실행} 진행목록={[]} onClose={() => {}} />);
    expect(document.querySelector('.modal.frame')).not.toBeNull();
    expect(document.querySelector('.frame-steps [aria-current="step"]')?.textContent).toBe('결과');
  });

  it('바깥을 눌러도 닫히지 않는다 — 한 틀의 닫는 길은 × · Esc · 바닥 단추다 (§8.16 「틀」)', () => {
    const onClose = vi.fn();
    render(<RunProgressModal data={도는중실행} 진행목록={[]} onClose={onClose} />);
    const 덮개 = document.querySelector('.modal-back')!;
    fireEvent.mouseDown(덮개, { target: 덮개 });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('도는 중에는 닫는 버튼 하나만 두고 못 누르는 버튼을 놓지 않는다', () => {
    const onClose = vi.fn();
    render(<RunProgressModal data={도는중실행} 진행목록={[]} onClose={onClose} />);

    const 버튼들 = [...document.querySelectorAll('.modal-foot button')];
    expect(버튼들.length).toBe(1);
    expect(버튼들.every((b) => !b.hasAttribute('disabled'))).toBe(true);

    fireEvent.click(버튼들[0]!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('끝나면 같은 컴포넌트가 완료 내용을 그리고 실패한 케이스 이름이 보인다', () => {
    render(<RunProgressModal data={끝난실행} 진행목록={[]} onClose={() => {}} />);

    expect(screen.queryByText('ZZR 진행 확인 실행이 완료되었습니다')).not.toBeNull();
    expect(document.body.textContent).not.toContain('RUN 7');
    expect(screen.queryByText(/케이스 12/)).not.toBeNull();
    expect(screen.queryByText(/ZZR 진행 확인 · 대상 서버 qa · 총 40분/)).not.toBeNull();
  });

  it('완료 창은 항목 목록을 실패 먼저 서른 줄까지 그리고 나머지는 「외 N건」이다', () => {
    const 많음 = [...Array(35).keys()].map((i) => 항목(i + 1, 분(i + 1), i === 34 ? 'FAIL' : 'PASS'));
    render(<RunProgressModal data={실행('FINISHED', 많음, { total: 35, pass: 34, fail: 1, na: 0, running: 0 })} 진행목록={[]} onClose={() => {}} />);

    const 줄들 = [...document.querySelectorAll('.done-items > li')];
    expect(줄들).toHaveLength(30);
    expect(줄들[0]?.textContent).toContain('케이스 35');
    expect(줄들[0]?.querySelector('.verdict')?.textContent).toBe('Fail');
    expect(screen.queryByText('외 5건')).not.toBeNull();
  });

  it('실패 줄에는 실행 응답 항목의 실패 이유 한 줄이 붙고 카드 통로는 부르지 않는다', () => {
    const 카드 = vi.spyOn(api, 'failures');
    const 이유 = { type: 'notFound' as const, reason: '구매하기 단추를 찾지 못했습니다' };
    render(
      <RunProgressModal
        data={{ ...끝난실행, items: 끝난실행.items.map((it) => (it.historyId === 12 ? { ...it, failure: 이유 } : it)) }}
        진행목록={[]}
        onClose={() => {}}
      />,
    );

    expect(screen.getByText('구매하기 단추를 찾지 못했습니다')).toBeTruthy();
    expect(카드).not.toHaveBeenCalled();
  });

  it('앞 케이스에 막힌 줄은 판정 글자가 Blocked 이다', () => {
    const 막힘 = { ...항목(13, 분(13), 'NA'), blockedBy: 'ZZR-0012' };
    render(<RunProgressModal data={실행('FINISHED', [항목(12, 분(12), 'FAIL'), 막힘], { total: 2, pass: 0, fail: 1, na: 1, running: 0 })} 진행목록={[]} onClose={() => {}} />);

    const 줄 = [...document.querySelectorAll('.done-items > li')].find((li) => li.textContent?.includes('케이스 13'));
    expect(줄?.textContent).toContain('Blocked');
  });

  it('완료 창의 Not tested 칩은 그 안의 Blocked 수를 괄호로 달고 0 이면 안 단다 (RUN 21232)', () => {
    const 칩 = (blocked: number) => {
      render(<RunProgressModal data={실행('FINISHED', [항목(12, 분(12), 'FAIL')], { total: 14, pass: 0, fail: 1, na: 13, blocked, running: 0 })} 진행목록={[]} onClose={() => {}} />);
      const 글 = document.querySelector('.rl-pills')?.lastElementChild?.textContent;
      cleanup();
      return 글;
    };
    expect(칩(12)).toBe('Not tested 13 (Blocked 12)');
    expect(칩(0)).toBe('Not tested 13');
  });

  it('사람이 멈춘 실행은 끝났다고 적지 않는다', () => {
    render(<RunProgressModal data={{ ...끝난실행, status: 'ABORTED' }} 진행목록={[]} onClose={() => {}} />);

    expect(screen.queryByText('ZZR 진행 확인 실행이 중단됐습니다')).not.toBeNull();
  });

  it('판정을 색만으로 전달하지 않는다 — 숫자 칸마다 글자가 있다', () => {
    for (const data of [도는중실행, 끝난실행]) {
      const { unmount } = render(<RunProgressModal data={data} 진행목록={[]} onClose={() => {}} />);

      const 알약들 = [...document.querySelectorAll('.rl-pills .pill')];
      expect(알약들.length).toBe(3);
      for (const 알약 of 알약들) expect(알약.querySelector('b')?.textContent ?? '').not.toBe('');
      expect(알약들.map((알약) => 알약.firstChild?.textContent?.trim())).toEqual(['Pass', 'Fail', 'Not tested']);

      unmount();
    }
  });

  it('러너가 답한 절차의 순번과 제목이 글자로 보인다', () => {
    render(
      <RunProgressModal data={도는중실행} 진행목록={[절차(13, 4, '장바구니에 담는다', 12000)]} onClose={() => {}} />,
    );

    expect(document.querySelector('.lv-steps-h')?.textContent).toContain('4단계');
    expect(document.querySelector('.trial-now-steps li.now')?.textContent).toContain('장바구니에 담는다');
  });

  it('머문 시간과 제한 시간을 함께 적고 밀리초 숫자를 그대로 내지 않는다', () => {
    render(
      <RunProgressModal data={도는중실행} 진행목록={[절차(13, 4, '장바구니에 담는다', 12000)]} onClose={() => {}} />,
    );

    expect(본문()).toContain('12초 / 제한 5분');
    expect(본문()).not.toContain('12000');
    expect(본문()).not.toContain('300000');
  });

  it('러너가 아무것도 안 알렸으면 안 끝난 첫째를 진행 중으로 세우고 장면 칸에 "브라우저를 여는 중"을 적는다', () => {
    render(<RunProgressModal data={도는중실행} 진행목록={[]} onClose={() => {}} />);

    expect(document.querySelector('.lv-scene')?.textContent).toContain('브라우저를 여는 중');
    expect(document.querySelector('.lv-case.cur')?.textContent).toContain('케이스 13');
    expect(screen.queryByText(/케이스 13/)).not.toBeNull();
    expect(본문()).not.toContain('undefined');
  });

  it('도는 것이 둘이면 둘 다 진행 중 줄과 장면이고 단계 목록은 앞 케이스의 것이다', () => {
    render(
      <RunProgressModal
        data={도는중실행}
        진행목록={[절차(13, 1, '로그인한다', 3000), 절차(14, 2, '검색한다', 61000)]}
        onClose={() => {}}
      />,
    );

    expect(document.querySelectorAll('.lv-scene').length).toBe(2);
    expect([...document.querySelectorAll('.lv-case.cur')].map((li) => li.querySelector('.lv-name')?.textContent)).toEqual(['케이스 13', '케이스 14']);
    expect(document.querySelector('.trial-now-steps li.now')?.textContent).toContain('로그인한다');
    expect(본문()).not.toContain('검색한다');
  });

  it('도는 중 요약은 Pass · Fail · Not tested 알약 셋이고 수는 서버 집계 그대로다', () => {
    render(<RunProgressModal data={도는중실행} 진행목록={[]} onClose={() => {}} />);

    const 알약들 = [...document.querySelectorAll('.lv-sum .rl-pills .pill')];
    expect(알약들.map((알약) => 알약.textContent)).toEqual(['Pass 11', 'Fail 1', 'Not tested 0']);
    expect(알약들.map((알약) => 알약.className)).toEqual(['pill pass', 'pill fail', 'pill zero']);
  });

  it('미확정이 있어도 알약은 셋 그대로이고 "그중 미확정 N건" 한 줄만 붙는다', () => {
    const 섞임 = { ...도는중실행, counts: { ...도는중실행.counts, pass: 11, unconfirmed: 2 } };
    render(<RunProgressModal data={섞임} 진행목록={[]} onClose={() => {}} />);

    expect(document.querySelectorAll('.lv-sum .rl-pills .pill')).toHaveLength(3);
    expect(document.querySelector('.lv-sum')?.textContent).toContain('그중 미확정 2건');
  });

  it('끝난 실행의 완료 내용에도 「그중 미확정 N건」이 보인다', () => {
    const 섞임 = { ...끝난실행, counts: { ...끝난실행.counts, pass: 31, unconfirmed: 2 } };
    render(<RunProgressModal data={섞임} 진행목록={[]} onClose={() => {}} />);

    expect(본문()).toContain('그중 미확정 2건');
  });

  it('한 건 실행의 제목은 옛 형태 케이스면 케이스 번호, 프로시저면 프로시저 번호 · 이름이다', () => {
    const 한건 = { ...끝난실행, origin: 'SINGLE' as const };
    const { unmount } = render(<RunProgressModal data={{ ...한건, items: [항목(1, 분(1), 'PASS')] }} 진행목록={[]} onClose={() => {}} />);
    expect(document.querySelector('.modal-title, .modal h2, h2')?.textContent).toContain('ZZR-0001 실행이 완료되었습니다');
    unmount();

    const 프로시저 = { ...항목(1, 분(1), 'PASS'), procId: 'ZZR-TP-1', procName: '글쓰기' };
    render(<RunProgressModal data={{ ...한건, items: [프로시저, 항목(2, 분(2), 'PASS')] }} 진행목록={[]} onClose={() => {}} />);
    expect(document.querySelector('.modal-title, .modal h2, h2')?.textContent).toContain('ZZR-TP-1 · 글쓰기 실행이 완료되었습니다');
  });
});

describe('진행 창 왼쪽 목록은 프로시저 헤더 아래 케이스 줄이다 (2026-12-07 시안)', () => {
  const 안 = (n: number, procId: string, execSeq: number, finishedAt: string | null, status: ItemStatus = 'PASS'): RunItemSummary => ({
    ...항목(n, finishedAt, status),
    procId,
    procName: `${procId} 이름`,
    execId: Number(procId.slice(-1)) * 10,
    execSeq,
  });
  const 프로시저실행 = 실행(
    'RUNNING',
    [안(1, 'ZZR-TP-1', 1, 분(1)), 안(2, 'ZZR-TP-1', 2, 분(1), 'FAIL'), 안(3, 'ZZR-TP-2', 1, null), 안(4, 'ZZR-TP-2', 2, null), 안(5, 'ZZR-TP-3', 1, null)],
    { total: 5, pass: 1, fail: 1, na: 0, running: 3 },
  );
  const 그리기 = () => render(<RunProgressModal data={프로시저실행} 진행목록={[절차(4, 2, '보스에게 폭탄을 던진다', 1000)]} onClose={() => {}} />);
  const 머리 = (procId: string) => [...document.querySelectorAll<HTMLButtonElement>('.lv-proc')].find((b) => b.textContent?.includes(procId))!;
  const 줄들 = (procId: string) => [...머리(procId).closest('section')!.querySelectorAll('.lv-case')];

  it('프로시저마다 헤더 한 줄에 이름 · 번호 · 건수 · 판정 수를 적고 구획 이름은 없다', () => {
    그리기();
    expect([...document.querySelectorAll('.lv-proc')].map((b) => b.textContent)).toEqual([
      '▾ZZR-TP-1 이름ZZR-TP-1 · 케이스 2건 · Pass 1 · Fail 1',
      '▾ZZR-TP-2 이름ZZR-TP-2 · 케이스 2건 · Not tested 1',
      '▾ZZR-TP-3 이름ZZR-TP-3 · 케이스 1건',
    ]);
    expect(document.querySelector('.ih')).toBeNull();
  });

  it('도는 프로시저는 케이스가 차례 번호와 함께 서고, 지나간 케이스는 Not tested · 도는 케이스는 진행 중이다', () => {
    그리기();
    expect(머리('ZZR-TP-2').getAttribute('aria-expanded')).toBe('true');
    expect(줄들('ZZR-TP-2').map((li) => li.querySelector('.mono')?.textContent)).toEqual(['ZZR-0003', 'ZZR-0004']);
    expect(줄들('ZZR-TP-2').map((li) => li.querySelector('.lv-seq')?.textContent)).toEqual(['1', '2']);
    expect(줄들('ZZR-TP-2')[0]!.querySelector('.pill')?.textContent).toBe('Not tested');
    expect(줄들('ZZR-TP-2')[1]!.querySelector('.pill.run')?.textContent).toBe('진행 중');
  });

  it('헤더를 누르면 케이스 줄이 접히고 다시 누르면 펼쳐진다', () => {
    그리기();
    const 끝난 = 머리('ZZR-TP-1');
    expect(끝난.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('ZZR-0002').closest('li')?.querySelector('.pill.fail')?.textContent).toBe('Fail');
    fireEvent.click(끝난);
    expect(끝난.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('ZZR-0002')).toBeNull();
    fireEvent.click(끝난);
    expect(screen.getByText('ZZR-0002')).toBeTruthy();
  });
});
