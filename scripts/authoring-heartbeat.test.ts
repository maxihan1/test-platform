// 한 건 처리 전체의 30초 신호 검사 — 마지막 단계 글 · 자식 동안만 진척 · stop · 409 · 거절 (도메인/작성 §7 「중단 · 폐기 · 진척」)
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { 보고손 } from './authoring-io.js';
import { 멈춤 } from './authoring-io.js';
import type { 돌린결과 } from './authoring-spawn.js';
import { 박동손 } from './authoring-heartbeat.js';
import type { 기록줄 } from './authoring-monitor.js';
import type { 진척 } from './authoring-progress.js';

const 쉬자 = (ms: number) => new Promise((r) => setTimeout(r, ms));
const 진척값: 진척 = { childRunning: true, elapsedSec: 1, limitSec: 1, caseFiles: 0, tokens: 0 };
const 끝난결과: 돌린결과 = { 코드: null, 낸것: '', 오류: '', 시간초과: false, 멈춤으로죽음: true };
const 멈출때까지 = (신호: AbortSignal) =>
  new Promise<돌린결과>((resolve) => 신호.addEventListener('abort', () => resolve(끝난결과)));

function 가짜손(답: (n: number) => { status: number; 몸: unknown } | Error, 늦게 = 0) {
  const 보낸것: [string, 진척 | undefined][] = [];
  const 끝낸것: unknown[] = [];
  const 손: 보고손 = {
    단계: async (글, 진척) => {
      보낸것.push([글, 진척]);
      if (늦게 > 0) await 쉬자(늦게);
      const r = 답(보낸것.length);
      if (r instanceof Error) throw r;
      return r;
    },
    끝내기: async (몸) => {
      끝낸것.push(몸);
    },
  };
  return { 손, 보낸것, 끝낸것 };
}
const 괜찮음 = () => ({ status: 200, 몸: { ok: true, stop: false } });

describe('박동손 — 집은 뒤부터 끝내기 전까지 신호를 보낸다', () => {
  afterEach(() => {
    멈춤.이유 = null;
    vi.restoreAllMocks();
  });

  it('단계 글이 생기기 전에는 안 보내고, 생기면 마지막 글을 진척 없이 되풀이한다', async () => {
    const { 손, 보낸것 } = 가짜손(괜찮음);
    const 박동 = 박동손(손, 10);
    await 쉬자(35);
    expect(보낸것).toHaveLength(0);
    await 박동.손.단계('작업방을 만드는 중');
    await 쉬자(35);
    await 박동.손.끝내기({ status: 'FAILED' });
    expect(보낸것.length).toBeGreaterThanOrEqual(2);
    expect(보낸것.every(([글, 진]) => 글 === '작업방을 만드는 중' && 진 === undefined)).toBe(true);
  });

  it('끝내기는 떠 있는 틱을 기다린 뒤 보내고, 그 뒤로는 안 보낸다', async () => {
    const 순서: string[] = [];
    const { 손, 보낸것 } = 가짜손(괜찮음, 30);
    const 원래 = 손.단계;
    손.단계 = async (글, 진) => {
      const r = await 원래(글, 진);
      순서.push('틱끝');
      return r;
    };
    손.끝내기 = async () => {
      순서.push('끝내기');
    };
    const 박동 = 박동손(손, 10);
    await 박동.손.단계('자료를 받는 중');
    순서.length = 0;
    await 쉬자(15);
    await 박동.손.끝내기({ status: 'DONE' });
    expect(순서.at(-1)).toBe('끝내기');
    expect(순서).toContain('틱끝');
    const 끝날때 = 보낸것.length;
    await 쉬자(40);
    expect(보낸것.length).toBe(끝날때);
  });

  it('자식을 띄운 직후 진척을 실은 신호를 곧바로 한 번 · 끝나면 다시 진척 없이', async () => {
    const { 손, 보낸것 } = 가짜손(괜찮음);
    const 박동 = 박동손(손, 60_000);
    await 박동.손.단계('케이스를 만드는 중');
    await 박동.자식동안(
      () => 진척값,
      async () => {
        await 쉬자(20);
        return { ...끝난결과, 코드: 0, 멈춤으로죽음: false };
      },
    );
    await 박동.멈추기();
    expect(보낸것[1]).toEqual(['케이스를 만드는 중', 진척값]);
  });

  it('틱 응답이 stop 이면 자식을 멈춘다', async () => {
    const { 손, 보낸것 } = 가짜손((n) => ({ status: 200, 몸: { ok: true, stop: n >= 3 } }));
    const 박동 = 박동손(손, 10);
    await 박동.손.단계('케이스를 만드는 중');
    const 결과 = await 박동.자식동안(() => 진척값, 멈출때까지);
    await 박동.멈추기();
    expect(결과.멈춤으로죽음).toBe(true);
    expect(보낸것.slice(1).every(([, 진]) => 진 !== undefined)).toBe(true);
  });

  it('자식 전 단계 응답이 stop 이면 멈추라했다 가 참이다', async () => {
    const { 손 } = 가짜손(() => ({ status: 200, 몸: { ok: true, stop: true } }));
    const 박동 = 박동손(손, 60_000);
    expect(박동.멈추라했다()).toBe(false);
    await 박동.손.단계('케이스를 만드는 중');
    expect(박동.멈추라했다()).toBe(true);
    await 박동.멈추기();
  });

  it('409(끝난 행)면 자식을 멈추고 로그 · 그 밖 non-200 은 로그만', async () => {
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { 손 } = 가짜손((n) => (n === 2 ? { status: 500, 몸: null } : n >= 3 ? { status: 409, 몸: null } : 괜찮음()));
    const 박동 = 박동손(손, 10);
    await 박동.손.단계('케이스를 만드는 중');
    const 결과 = await 박동.자식동안(() => 진척값, 멈출때까지);
    await 박동.멈추기();
    expect(결과.멈춤으로죽음).toBe(true);
    const 글들 = 오류.mock.calls.map((c) => String(c[0]));
    expect(글들.some((g) => g.includes('500'))).toBe(true);
    expect(글들.some((g) => g.includes('409'))).toBe(true);
    // 자식이 없는 사이에 보는 쪽(게임 학습이 비켜 준 PC 를 기다릴 때)도 새 자식을 안 띄운다
    expect(박동.멈추라했다()).toBe(true);
  });

  it('거절이면 멈춤.이유 를 채우고 자식을 멈춘다 · 다른 오류는 로그만', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { 손 } = 가짜손((n) =>
      n === 2 ? new Error('fetch failed') : n >= 3 ? new Error('(401) 서버가 거절했다.') : 괜찮음(),
    );
    const 박동 = 박동손(손, 10);
    await 박동.손.단계('케이스를 만드는 중');
    const 결과 = await 박동.자식동안(() => 진척값, 멈출때까지);
    await 박동.멈추기();
    expect(결과.멈춤으로죽음).toBe(true);
    expect(멈춤.이유).toContain('서버가 거절했다');
  });

  it('애플리케이션만 빠진 거절이면 이 건의 자식만 멈추고 에이전트는 중단하지 않는다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { 손, 끝낸것 } = 가짜손((n) => (n >= 2 ? new Error('(403) 서버가 거절했다.') : 괜찮음()));
    const 박동 = 박동손({ ...손, 거절처리: async () => '줄' }, 10);
    await 박동.손.단계('케이스를 만드는 중');
    const 결과 = await 박동.자식동안(() => 진척값, 멈출때까지);
    await 박동.멈추기();
    expect(결과.멈춤으로죽음).toBe(true);
    expect(박동.멈추라했다()).toBe(true);
    expect(박동.줄닫힘()).toBe(true);
    // 그사이 다시 활성이 되면 서버는 중단 요청 없는 USER 를 거절한다(BAD_STOP)
    await 박동.손.끝내기({ status: 'STOPPED', stopReason: 'USER' });
    expect(끝낸것).toEqual([{ status: 'STOPPED', stopReason: 'AGENT_RESTART' }]);
    expect(멈춤.이유).toBeNull();
  });

  it('거절됐는데 이유를 못 정했으면 자식을 두고 다음 신호에 다시 본다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { 손 } = 가짜손((n) => (n >= 2 ? new Error('(403) 서버가 거절했다.') : 괜찮음()));
    const 거듭들: boolean[] = [];
    const 박동 = 박동손({ ...손, 거절처리: async (_글, 거듭) => (거듭들.push(거듭) >= 3 ? '줄' : '모름') }, 10);
    await 박동.손.단계('케이스를 만드는 중');
    await 박동.자식동안(() => 진척값, 멈출때까지);
    await 박동.멈추기();
    expect(거듭들).toEqual([false, true, true]);
    expect(멈춤.이유).toBeNull();
  });

  it('앞 틱이 떠 있으면 겹쳐 보내지 않는다', async () => {
    const { 손, 보낸것 } = 가짜손(괜찮음, 60);
    const 박동 = 박동손(손, 10);
    void 박동.손.단계('케이스를 만드는 중');
    await 쉬자(100);
    await 박동.멈추기();
    expect(보낸것.length).toBeLessThanOrEqual(3);
  });
});

describe('박동손 — AI 작업 기록 싣기 (도메인/작성 §7 「작성 모니터링」)', () => {
  afterEach(() => vi.restoreAllMocks());

  const 줄 = (text: string): 기록줄 => ({ at: '2026-12-01T00:00:00.000Z', kind: 'SAID', text });
  function 쌓는곳(처음: 기록줄[]) {
    let 줄들 = [...처음];
    return {
      원: { 꺼내기: () => 줄들.splice(0, 50), 되돌리기: (앞: 기록줄[]) => void (줄들 = [...앞, ...줄들]) },
      남은: () => 줄들,
    };
  }
  function 기록손(답: (n: number) => { status: number; 몸: unknown } | Error) {
    const 실은것: (기록줄[] | undefined)[] = [];
    const 손: 보고손 = {
      단계: async (_글, _진척, 기록) => {
        실은것.push(기록);
        const r = 답(실은것.length);
        if (r instanceof Error) throw r;
        return r;
      },
      끝내기: async () => undefined,
    };
    return { 손, 실은것 };
  }
  const 될때까지 = async (조건: () => boolean) => {
    for (let i = 0; i < 100 && !조건(); i++) await 쉬자(10);
  };

  it('신호가 쌓인 줄을 싣고 200 이면 비운다 · 자식이 없는 동안에도 싣는다', async () => {
    const { 손, 실은것 } = 기록손(괜찮음);
    const 박동 = 박동손(손, 10);
    const 곳 = 쌓는곳([줄('a'), 줄('b')]);
    박동.기록붙이기(곳.원);
    await 박동.손.단계('PC 를 기다리는 중');
    await 될때까지(() => 실은것.length >= 2);
    await 박동.멈추기();
    expect(실은것[0]).toBeUndefined();
    expect(실은것[1]).toEqual([줄('a'), 줄('b')]);
    expect(곳.남은()).toEqual([]);
  });

  it('5xx · 던짐이면 다음 신호에 같은 줄을 다시 싣고 · BAD_LOG 면 버린다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { 손, 실은것 } = 기록손((n) =>
      n === 2 ? { status: 500, 몸: null } : n === 3 ? new Error('fetch failed') : n === 4 ? { status: 400, 몸: { error: 'BAD_LOG' } } : 괜찮음(),
    );
    const 박동 = 박동손(손, 10);
    const 곳 = 쌓는곳([줄('a')]);
    박동.기록붙이기(곳.원);
    await 박동.손.단계('케이스를 만드는 중');
    await 될때까지(() => 실은것.length >= 5);
    await 박동.멈추기();
    expect(실은것.slice(1, 4)).toEqual([[줄('a')], [줄('a')], [줄('a')]]);
    expect(실은것[4]).toEqual([]);
    expect(곳.남은()).toEqual([]);
  });

  it('기록을 실은 신호가 3번 잇달아 실패하면 그 줄을 버린다 — 늘 500 을 부르는 줄이 뒤 기록을 막지 않게', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { 손, 실은것 } = 기록손((n) => (n >= 2 && n <= 4 ? { status: 500, 몸: null } : 괜찮음()));
    const 박동 = 박동손(손, 10);
    const 곳 = 쌓는곳([줄('a')]);
    박동.기록붙이기(곳.원);
    await 박동.손.단계('케이스를 만드는 중');
    await 될때까지(() => 실은것.length >= 5);
    await 박동.멈추기();
    expect(실은것.slice(1, 5)).toEqual([[줄('a')], [줄('a')], [줄('a')], []]);
  });

  it('자식 밖 신호는 밖 진척이 있을 때만 진척을 싣는다 · 자식이 돌면 자식 진척이 먼저다', async () => {
    const 받은: (진척 | undefined)[] = [];
    const 손: 보고손 = {
      단계: async (_글, 진척) => {
        받은.push(진척);
        return 괜찮음();
      },
      끝내기: async () => undefined,
    };
    let 기다림 = false;
    const 밖값: 진척 = { ...진척값, childRunning: false };
    const 박동 = 박동손(손, 10);
    박동.기록붙이기(쌓는곳([]).원, () => (기다림 ? 밖값 : undefined));
    await 박동.손.단계('PC 를 기다리는 중');
    await 될때까지(() => 받은.length >= 2);
    기다림 = true;
    await 될때까지(() => 받은.at(-1) === 밖값);
    await 박동.자식동안(() => 진척값, async () => {
      await 될때까지(() => 받은.at(-1) === 진척값);
      return 끝난결과;
    });
    await 박동.멈추기();
    expect(받은[1]).toBeUndefined();
    expect(받은).toContain(밖값);
    expect(받은).toContain(진척값);
  });

  it('끝내기 전에 남은 줄을 50줄씩 다 싣는다 · 한 번 실패하면 그만두고 끝내기를 보낸다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const 순서: string[] = [];
    let 실패 = false;
    const 손: 보고손 = {
      단계: async (_글, _진척, 기록) => {
        순서.push(`단계 ${String(기록?.length ?? 0)}`);
        return 실패 ? { status: 500, 몸: null } : 괜찮음();
      },
      끝내기: async () => void 순서.push('끝'),
    };
    const 많은 = Array.from({ length: 120 }, (_, i) => 줄(String(i)));
    const 박동 = 박동손(손, 60_000);
    박동.기록붙이기(쌓는곳(많은).원);
    await 박동.손.단계('결과를 올리는 중');
    await 박동.손.끝내기({ status: 'DONE' });
    expect(순서).toEqual(['단계 0', '단계 50', '단계 50', '단계 20', '끝']);
    실패 = true;
    const 막힘 = 박동손(손, 60_000);
    막힘.기록붙이기(쌓는곳(많은).원);
    await 막힘.손.단계('결과를 올리는 중');
    await 막힘.손.끝내기({ status: 'DONE' });
    expect(순서.slice(5)).toEqual(['단계 0', '단계 50', '끝']);
  });

  it('끝내기 전에 남은 줄을 한 번 더 싣는다 · 남은 줄이 없으면 안 보낸다', async () => {
    const 순서: string[] = [];
    const 손: 보고손 = {
      단계: async (_글, _진척, 기록) => {
        순서.push(`단계 ${String(기록?.length ?? 0)}`);
        return 괜찮음();
      },
      끝내기: async () => void 순서.push('끝'),
    };
    const 박동 = 박동손(손, 60_000);
    박동.기록붙이기(쌓는곳([줄('a')]).원);
    await 박동.손.단계('결과를 올리는 중');
    await 박동.손.끝내기({ status: 'DONE' });
    expect(순서).toEqual(['단계 0', '단계 1', '끝']);
    const 마감곳 = 쌓는곳([]);
    const 마감박동 = 박동손(손, 60_000);
    마감박동.기록붙이기({ ...마감곳.원, 마감: () => void 마감곳.원.되돌리기([줄('세션 1 중단')]) });
    await 마감박동.손.단계('결과를 올리는 중');
    await 마감박동.손.끝내기({ status: 'STOPPED' });
    expect(순서.slice(3)).toEqual(['단계 0', '단계 1', '끝']);
    순서.splice(3);
    const 빈 = 박동손(손, 60_000);
    빈.기록붙이기(쌓는곳([]).원);
    await 빈.손.단계('결과를 올리는 중');
    await 빈.손.끝내기({ status: 'DONE' });
    expect(순서.slice(3)).toEqual(['단계 0', '끝']);
  });
});
