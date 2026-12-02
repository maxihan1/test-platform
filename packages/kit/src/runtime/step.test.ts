// 절차 실행 규칙(SPEC §4 verify 실패 규칙)을 Playwright 없이 검사한다. 스크린샷과 결과 전달은 가짜 함수로 바꿔 끼운다

import type { APIRequestContext, APIResponse } from '@playwright/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { StepResult } from '../types.js';
import { runScope, type RunScope } from './context.js';
import { recordHttpTrace, traced } from './http.js';
import { runStep, step } from './step.js';
import { verify } from './verify.js';

function makeRun(shot: string | null = 'artifacts/runs/1/1/SEQ.png') {
  const emitted: StepResult[] = [];
  const run: RunScope = {
    seq: 0,
    failed: false,
    stopped: false,
    capture: async (seq) => (shot === null ? undefined : shot.replace('SEQ', String(seq))),
    emit: async (result) => {
      emitted.push(result);
    },
  };
  return { run, emitted };
}

describe('runStep', () => {
  it('검증이 전부 통과하면 PASS 절차를 남기고 스크린샷은 찍지 않는다', async () => {
    const { run, emitted } = makeRun();

    const outcome = await runStep(run, '메인 화면을 연다', async () => {
      await verify('제목이 보인다', true, true);
    });

    expect(outcome.stopped).toBe(false);
    expect(run.failed).toBe(false);
    expect(emitted[0]).toMatchObject({ seq: 1, title: '메인 화면을 연다', status: 'PASS' });
    expect(emitted[0].assertions).toHaveLength(1);
    expect(emitted[0].durationMs).toBeTypeOf('number');
    expect(emitted[0].screenshotPath).toBeUndefined();
  });

  it('절차를 시작한 시각을 싣는다 — 호환성이 찍힌 화면의 단계를 찾는다', async () => {
    const { run, emitted } = makeRun();
    const 전 = Date.now();

    await runStep(run, '메인 화면을 연다', async () => {
      await new Promise((r) => setTimeout(r, 20));
    });

    const 시작 = Date.parse(emitted[0].startedAt ?? '');
    expect(시작).toBeGreaterThanOrEqual(전);
    expect(시작 + emitted[0].durationMs).toBeLessThanOrEqual(Date.now());
  });

  it('검증이 실패해도 절차는 끝까지 돌고 다음 절차로 넘어간다', async () => {
    const { run, emitted } = makeRun();

    const outcome = await runStep(run, '토큰을 검증한다', async () => {
      await verify('토큰이 발급된다', false, true);
      await verify('응답 코드가 정상이다', 200, 200);
    });

    expect(outcome.stopped).toBe(false);
    expect(run.failed).toBe(true);
    expect(emitted[0].status).toBe('FAIL');
    expect(emitted[0].assertions.map((a) => a.status)).toEqual(['FAIL', 'PASS']);
    expect(emitted[0].line).toBeTypeOf('number');
  });

  it('실패한 절차는 스크린샷을 찍어 경로를 남긴다', async () => {
    const { run, emitted } = makeRun();

    await runStep(run, '토큰을 검증한다', async () => {
      await verify('토큰이 발급된다', false, true);
    });

    expect(emitted[0].screenshotPath).toBe('artifacts/runs/1/1/1.png');
  });

  it('capture:true면 통과한 절차도 스크린샷을 남긴다', async () => {
    const { run, emitted } = makeRun();

    await runStep(run, '로그인 후 화면을 확인한다', async () => {
      await verify('대시보드가 열린다', true, true);
    }, { capture: true });

    expect(emitted[0].screenshotPath).toBe('artifacts/runs/1/1/1.png');
  });

  it('화면이 없는 케이스는 스크린샷 경로를 남기지 않는다', async () => {
    const { run, emitted } = makeRun(null);

    await runStep(run, '글을 등록한다', async () => {
      await verify('응답 코드가 정상이다', 500, 201);
    });

    expect(emitted[0].screenshotPath).toBeUndefined();
  });

  it('blocker 문장이 실패하면 그 절차를 끝으로 멈춘다', async () => {
    const { run, emitted } = makeRun();

    const outcome = await runStep(run, '로그인 API를 호출한다', async () => {
      await verify('로그인에 성공한다', 401, 200, { blocker: true });
      await verify('여기는 돌지 않는다', 1, 1);
    });

    expect(outcome.stopped).toBe(true);
    expect(outcome.fatal).toBeUndefined();
    expect(emitted[0].status).toBe('FAIL');
    expect(emitted[0].assertions).toHaveLength(1);
    expect(emitted[0].assertions[0].blocker).toBe(true);
  });

  it('예외는 항상 멈추고 그 절차를 FAIL + error로 남긴다', async () => {
    const { run, emitted } = makeRun();
    const boom = new Error('요소를 찾지 못했다');

    const outcome = await runStep(run, '버튼을 누른다', async () => {
      throw boom;
    });

    expect(outcome.stopped).toBe(true);
    expect(outcome.fatal).toBe(boom);
    expect(emitted[0].status).toBe('FAIL');
    expect(emitted[0].error?.message).toBe('요소를 찾지 못했다');
    expect(emitted[0].error?.stack).toBeTypeOf('string');
  });

  it('절차 번호는 1부터 순서대로 올라간다', async () => {
    const { run, emitted } = makeRun();

    await runStep(run, '첫 번째 절차', async () => {
      await verify('무언가 확인한다', 1, 1);
    });
    await runStep(run, '두 번째 절차', async () => {
      await verify('무언가 확인한다', 1, 1);
    });

    expect(emitted.map((s) => s.seq)).toEqual([1, 2]);
  });

  it('절차 안에서 오간 요청·응답 원문을 결과에 싣는다', async () => {
    const { run, emitted } = makeRun(null);

    await runStep(run, '글을 등록한다', async () => {
      recordHttpTrace({ method: 'POST', url: 'https://example.test/posts' }, { status: 201, body: '{}' });
      await verify('응답 코드가 정상이다', 201, 201);
    });

    expect(emitted[0].httpTrace).toEqual({
      request: { method: 'POST', url: 'https://example.test/posts' },
      response: { status: 201, body: '{}' },
    });
  });
});

describe('runStep — 응답 모양 확인', () => {
  const 문서 = {
    openapi: '3.1.0',
    paths: {
      '/v1/pushes': {
        post: {
          responses: {
            '201': {
              content: {
                'application/json': { schema: { type: 'object', required: ['status'], properties: { status: { type: 'string' } } } },
              },
            },
          },
        },
      },
    },
  };
  const 가짜도구 = (본문: unknown): APIRequestContext => {
    // 절차 기록이 자르는 2000자보다 길게 — 잘린 본문으로 보면 JSON 이 아니라 깨진다
    const 글 = JSON.stringify({ ...(본문 as object), note: 'x'.repeat(3000) });
    const 응답 = { status: () => 201, text: async () => 글 } as unknown as APIResponse;
    return { post: async () => 응답 } as unknown as APIRequestContext;
  };

  it('모양이 틀려도 절차 결과는 확인 문장이 정한다 — 모양 줄만 FAIL 로 남는다', async () => {
    const { run, emitted } = makeRun(null);
    const outcome = await runStep(run, '푸시를 보낸다', async () => {
      await traced(가짜도구({ id: 'p1' }), new Set(), 문서).post('/v1/pushes');
      await verify('푸시 번호가 p1 이다', 'p1', 'p1');
    });

    expect(outcome.stopped).toBe(false);
    expect(emitted[0].status).toBe('PASS');
    expect(run.failed).toBe(false);
    expect(run.firstFailure).toBeUndefined();
    expect(emitted[0].shapeChecks).toEqual([
      { method: 'POST', path: '/v1/pushes', status: 201, result: 'FAIL', problems: ['필수 필드 없음 — status'] },
    ]);
  });

  it('실패한 확인 문장이 모양 문제보다 먼저 사유가 된다 · 맞는 모양은 PASS 줄만 남긴다', async () => {
    const { run, emitted } = makeRun(null);
    await runStep(run, '푸시를 보낸다', async () => {
      await traced(가짜도구({ status: 'QUEUED' }), new Set(), 문서).post('/v1/pushes');
      await verify('상태가 SENT 다', 'QUEUED', 'SENT');
    });

    expect(emitted[0].shapeChecks?.map((c) => c.result)).toEqual(['PASS']);
    expect(run.firstFailure).toBe('상태가 SENT 다');
  });

  it('본문을 못 읽었으면 모양 실패로 적지 않는다', async () => {
    const { run, emitted } = makeRun(null);
    const 못읽음 = { status: () => 201, text: async () => Promise.reject(new Error('닫힌 연결')) } as unknown as APIResponse;
    await runStep(run, '푸시를 보낸다', async () => {
      await traced({ post: async () => 못읽음 } as unknown as APIRequestContext, new Set(), 문서).post('/v1/pushes');
    });

    expect(emitted[0].status).toBe('PASS');
    expect(emitted[0].shapeChecks).toBeUndefined();
  });

  it('판이 없으면 모양 줄을 싣지 않는다', async () => {
    const { run, emitted } = makeRun(null);
    await runStep(run, '푸시를 보낸다', async () => {
      await traced(가짜도구({}), new Set()).post('/v1/pushes');
    });

    expect(emitted[0].status).toBe('PASS');
    expect(emitted[0].shapeChecks).toBeUndefined();
  });
});

describe('runStep — 서버 오류(5xx) 확인', () => {
  const 도구 = (코드: number): APIRequestContext => {
    const 응답 = { status: () => 코드, text: async () => '{}' } as unknown as APIResponse;
    return { get: async () => 응답, post: async () => 응답 } as unknown as APIRequestContext;
  };

  it('판이 없어도 5xx 를 받으면 확인 문장 한 줄을 더해 절차를 FAIL 로 만들고 멈추지 않는다', async () => {
    const { run, emitted } = makeRun(null);
    const outcome = await runStep(run, '목록을 본다', async () => {
      await traced(도구(500), new Set()).get('/v1/pushes?page=2');
      await traced(도구(500), new Set()).get('/v1/pushes?page=3');
    });

    expect(outcome.stopped).toBe(false);
    expect(emitted[0].status).toBe('FAIL');
    expect(emitted[0].assertions).toEqual([
      { statement: '서버 오류 없이 응답한다 — GET /v1/pushes 500', status: 'FAIL', actual: 500, expected: '500 미만' },
    ]);
    expect(run.firstFailure).toBe('서버 오류 없이 응답한다 — GET /v1/pushes 500');
  });

  it('같은 절차에서 그 코드를 기대한 확인 문장이 있으면 5xx 를 실패로 보지 않는다', async () => {
    const { run, emitted } = makeRun(null);
    await runStep(run, '점검 중 로그인한다', async () => {
      const 응답 = await traced(도구(503), new Set()).post('https://game.test/api/login');
      await verify('점검 중 로그인 응답 코드가 503 이다', 응답.status(), 503);
    });

    expect(emitted[0].status).toBe('PASS');
    expect(emitted[0].assertions).toHaveLength(1);
  });

  it('케이스의 실패한 확인 문장이 서버 오류보다 먼저 사유가 된다 · 4xx 는 보지 않는다', async () => {
    const { run, emitted } = makeRun(null);
    await runStep(run, '푸시를 보낸다', async () => {
      await traced(도구(404), new Set()).get('/v1/pushes/9');
      await traced(도구(502), new Set()).post('/v1/pushes');
      await verify('발송이 접수된다', 502, 201);
    });

    expect(emitted[0].assertions.map((a) => a.statement)).toEqual(['발송이 접수된다', '서버 오류 없이 응답한다 — POST /v1/pushes 502']);
    expect(run.firstFailure).toBe('발송이 접수된다');
  });

  it('번호 마디는 접어 한 줄로 · 경로의 비밀값은 가린다 · 절차를 멈춘 예외가 서버 오류보다 먼저 사유가 된다', async () => {
    const { run, emitted } = makeRun(null);
    await runStep(run, '푸시를 지운다', async () => {
      await traced(도구(500), new Set()).get('/v1/pushes/1');
      await traced(도구(500), new Set()).get('/v1/pushes/2');
      await traced(도구(502), new Set(['sk_live_abc'])).post('/v1/keys/sk_live_abc');
      throw new Error('Unexpected token <');
    });

    expect(emitted[0].assertions.map((a) => a.statement)).toEqual([
      '서버 오류 없이 응답한다 — GET /v1/pushes/:n 500',
      '서버 오류 없이 응답한다 — POST /v1/keys/******** 502',
    ]);
    expect(run.firstFailure).toBe('Unexpected token <');
  });

  it('같은 요청이 뒤에 다시 성공하면 앞의 5xx 는 빼고 · 다른 번호의 성공은 빼지 않는다', async () => {
    const { run, emitted } = makeRun(null);
    await runStep(run, '작업이 끝날 때까지 기다린다', async () => {
      await traced(도구(503), new Set()).get('/v1/jobs/1');
      await traced(도구(200), new Set()).get('/v1/jobs/1');
      await traced(도구(500), new Set()).get('/v1/jobs/2');
      await traced(도구(200), new Set()).get('/v1/jobs/3');
    });

    expect(emitted[0].assertions.map((a) => a.statement)).toEqual(['서버 오류 없이 응답한다 — GET /v1/jobs/:n 500']);
  });
});

describe('step — 제목으로 건너뛰기 (E2E 시나리오)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.PLATFORM_HISTORY_ID;
  });

  it('건너뛸 제목이면 본문을 안 돌리고 판정 없이 건너뜀 한 건을 순번을 올려 적는다', async () => {
    const { run, emitted } = makeRun();
    run.skip = new Set(['계정을 만든다']);
    const 본문 = vi.fn();

    await runScope.run(run, async () => {
      await step('계정을 만든다', 본문);
    });

    expect(본문).not.toHaveBeenCalled();
    expect(emitted).toEqual([
      { seq: 1, title: '계정을 만든다', status: 'PASS', durationMs: 0, assertions: [], skipped: true },
    ]);
  });

  it('건너뛸 목록에 없는 절차는 그대로 돌고 순번이 이어진다', async () => {
    const { run, emitted } = makeRun();
    run.skip = new Set(['계정을 만든다']);

    await runScope.run(run, async () => {
      await step('계정을 만든다', async () => {});
      await step('로그인한다', async () => {
        await verify('로그인됐다', true, true);
      });
    });

    expect(emitted.map((s) => [s.seq, s.title, s.skipped])).toEqual([
      [1, '계정을 만든다', true],
      [2, '로그인한다', undefined],
    ]);
  });

  it('건너뛴 절차는 진행 줄을 흘리지 않는다', async () => {
    process.env.PLATFORM_HISTORY_ID = '7';
    const 쓰기 = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const { run } = makeRun();
    run.skip = new Set(['계정을 만든다']);

    await runScope.run(run, async () => {
      await step('계정을 만든다', async () => {});
    });

    expect(쓰기).not.toHaveBeenCalled();
  });
});

describe('verify.unread', () => {
  it('문장을 NA 로 남기고 절차를 NA 로 닫으며 멈춘다 · 오류와 실패 화면은 남기지 않는다', async () => {
    const { run, emitted } = makeRun();

    const outcome = await runStep(run, '값을 읽는다', async () => {
      await verify.unread('값 비교', '값 오브젝트를 못 찾았다');
      throw new Error('여기까지 오면 안 된다');
    });

    expect(outcome).toEqual({ stopped: true });
    expect(run.failed).toBe(false);
    expect(run.unread).toBe(true);
    expect(emitted[0]).toMatchObject({ status: 'NA', assertions: [{ statement: '값 비교', status: 'NA', actual: '값 오브젝트를 못 찾았다', expected: null }] });
    expect(emitted[0].error).toBeUndefined();
    expect(emitted[0].screenshotPath).toBeUndefined();
  });

  it('절차 밖에서 부르면 던진다', async () => {
    await expect(verify.unread('값 비교', '못 찾았다')).rejects.toThrow('절차 밖');
  });
});
