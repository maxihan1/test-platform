// 리포터는 상대 import를 둘 수 없어 표시자를 따로 들고 있다. 두 벌이 어긋나면 러너가 결과 줄을 영영 못 찾는다

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { TestCase, TestResult } from '@playwright/test/reporter';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { runDir } from './artifacts.js';
import { DEVICE2_ATTACHMENT, DEVICE_ATTACHMENT, GAME_ATTACHMENT, GAME_LAUNCHED_ATTACHMENT, PROGRESS_MARKER, RESULT_MARKER, STEP_ATTACHMENT } from './protocol.js';
import PlatformReporter, {
  DEVICE_ATTACHMENT as REPORTER_DEVICE,
  DEVICE2_ATTACHMENT as REPORTER_DEVICE2,
  GAME_ATTACHMENT as REPORTER_GAME,
  GAME_LAUNCHED_ATTACHMENT as REPORTER_GAME_LAUNCHED,
  moveTrace,
  RESULT_MARKER as REPORTER_MARKER,
  STEP_ATTACHMENT as REPORTER_ATTACHMENT,
  traceDest,
} from './reporter.js';

describe('리포터가 들고 있는 표시자', () => {
  it('protocol.ts의 값과 같다', () => {
    expect(REPORTER_MARKER).toBe(RESULT_MARKER);
    expect(REPORTER_ATTACHMENT).toBe(STEP_ATTACHMENT);
    expect(REPORTER_DEVICE).toBe(DEVICE_ATTACHMENT);
    expect(REPORTER_DEVICE2).toBe(DEVICE2_ATTACHMENT);
    expect(REPORTER_GAME).toBe(GAME_ATTACHMENT);
    expect(REPORTER_GAME_LAUNCHED).toBe(GAME_LAUNCHED_ATTACHMENT);
  });
});

describe('리포터가 워커 출력을 넘겨받는다', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('진행 줄을 진짜 stdout으로 다시 쓴다', () => {
    const 쓰기 = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const 진행 = `${PROGRESS_MARKER}{"historyId":12,"seq":1,"title":"로그인 API를 호출한다"}\n`;

    new PlatformReporter().onStdOut(진행);

    expect(쓰기).toHaveBeenCalledTimes(1);
    expect(쓰기).toHaveBeenCalledWith(진행);
  });

  it('진행 줄이 아닌 보통 출력도 빠짐없이 다시 쓴다', () => {
    const 쓰기 = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const 리포터 = new PlatformReporter();
    const 문법오류 = 'SyntaxError: Unexpected identifier\n';
    const 스택 = Buffer.from('    at file:///work/tests/cases/TC-1.spec.ts:3:1\n');

    리포터.onStdOut(문법오류);
    리포터.onStdOut(스택);

    expect(쓰기.mock.calls.map(([조각]) => String(조각))).toEqual([문법오류, String(스택)]);
  });

  it('워커의 stderr(kit 경고)를 진짜 stderr 로 다시 쓴다 — 버리면 장면 실패 같은 경고가 러너 기록에 안 남는다', () => {
    const 쓰기 = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    const 경고 = '[kit] 테스트 모드 장면을 못 걸었다: 연결이 끊겼다\n';

    new PlatformReporter().onStdErr(경고);

    expect(쓰기).toHaveBeenCalledWith(경고);
  });
});

describe('리포터가 케이스 파일을 못 읽은 오류를 넘겨받는다', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('onError 로 온 오류 문장을 stderr 로 흘린다 — 러너가 그것을 실패 사유로 싣는다', () => {
    const 쓰기 = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    const 문법오류 = 'SyntaxError: /tests/demo/DEMO-001.spec.ts: Unexpected token (3:12)\n\n> 3 |   const a = ;';

    new PlatformReporter().onError({ message: 문법오류 });

    expect(쓰기).toHaveBeenCalledWith(`${문법오류}\n`);
  });

  it('문장이 없는 오류는 값을 글자로 흘린다', () => {
    const 쓰기 = vi.spyOn(process.stderr, 'write').mockReturnValue(true);

    new PlatformReporter().onError({ value: 'boom' });

    expect(쓰기).toHaveBeenCalledWith('boom\n');
  });

  it('문장 · 스택 · 값이 다 없으면 아무것도 흘리지 않는다 — 「undefined」가 사유가 되지 않게', () => {
    const 쓰기 = vi.spyOn(process.stderr, 'write').mockReturnValue(true);

    new PlatformReporter().onError({});

    expect(쓰기).not.toHaveBeenCalled();
  });
});

describe('리포터가 trace 를 스크린샷 옆으로 옮긴다', () => {
  const 원래 = { ...process.env };
  let 임시: string;

  beforeEach(() => {
    임시 = mkdtempSync(join(tmpdir(), 'reporter-trace-'));
    process.env.PLATFORM_ARTIFACTS_DIR = 임시;
    process.env.PLATFORM_RUN_ID = '5';
    process.env.PLATFORM_HISTORY_ID = '77';
  });

  afterEach(() => {
    process.env = { ...원래 };
    rmSync(임시, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  function 결과(attachments: TestResult['attachments'], status: TestResult['status'] = 'failed'): TestResult {
    return { status, duration: 3, attachments, annotations: [], errors: [], steps: [] } as unknown as TestResult;
  }

  function 첨부된trace(): TestResult['attachments'] {
    const 원본 = join(임시, 'playwright', 'out', 'trace.zip');
    mkdirSync(dirname(원본), { recursive: true });
    writeFileSync(원본, 'zip');
    return [{ name: 'trace', contentType: 'application/zip', path: 원본 }];
  }

  it('옮길 자리가 kit 의 runDir 과 같다 — 서버가 그 자리에서 찾는다', () => {
    expect(traceDest('5', '77')).toBe(join(runDir('5', '77'), 'trace.zip'));
  });

  it('trace 첨부를 runs/{runId}/{historyId}/trace.zip 으로 옮긴다', () => {
    moveTrace(결과(첨부된trace()));

    expect(readFileSync(traceDest('5', '77'), 'utf8')).toBe('zip');
    expect(existsSync(join(임시, 'playwright', 'out', 'trace.zip'))).toBe(false);
  });

  it('테스트 실행(runId 0)은 옮기지 않는다', () => {
    process.env.PLATFORM_RUN_ID = '0';

    moveTrace(결과(첨부된trace()));

    expect(existsSync(traceDest('0', '77'))).toBe(false);
  });

  it('옮기다 실패해도 결과 줄은 그대로 나가고 사유는 stderr 로 간다', () => {
    const 쓰기 = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const 오류 = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    const 없는파일: TestResult['attachments'] = [{ name: 'trace', contentType: 'application/zip', path: join(임시, '없음.zip') }];

    new PlatformReporter().onTestEnd({ annotations: [] } as unknown as TestCase, 결과(없는파일, 'passed'));

    expect(String(오류.mock.calls[0]?.[0])).toContain('[kit] trace 를 옮기지 못했다');
    const 줄 = String(쓰기.mock.calls.at(-1)?.[0]);
    expect(줄.startsWith(RESULT_MARKER)).toBe(true);
    expect(JSON.parse(줄.slice(RESULT_MARKER.length))).toMatchObject({ historyId: 77, status: 'PASS' });
  });
});

describe('결과 줄의 기기 정보 (APP-F1-05)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const 끝줄 = (attachments: TestResult['attachments']) => {
    const 쓰기 = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const result = { status: 'passed', duration: 3, attachments, annotations: [], errors: [], steps: [] } as unknown as TestResult;
    new PlatformReporter().onTestEnd({ annotations: [] } as unknown as TestCase, result);
    const 줄 = String(쓰기.mock.calls.at(-1)?.[0]);
    return JSON.parse(줄.slice(RESULT_MARKER.length)) as Record<string, unknown>;
  };

  it('기기 첨부가 있으면 device 로 싣는다', () => {
    const 기기 = { model: 'SM-G996N', osVersion: '14', appVersion: null };
    const body = Buffer.from(JSON.stringify(기기));
    expect(끝줄([{ name: DEVICE_ATTACHMENT, contentType: 'application/json', body }]).device).toEqual(기기);
  });

  it('둘째 폰 기기 첨부가 있으면 device2 로 싣는다 — 멀티 디바이스 케이스', () => {
    const 첫째 = { model: 'SM-G996N', osVersion: '14', appVersion: null };
    const 둘째 = { model: 'SM-S911N', osVersion: '15', appVersion: null };
    const 줄 = 끝줄([
      { name: DEVICE_ATTACHMENT, contentType: 'application/json', body: Buffer.from(JSON.stringify(첫째)) },
      { name: DEVICE2_ATTACHMENT, contentType: 'application/json', body: Buffer.from(JSON.stringify(둘째)) },
    ]);
    expect(줄.device).toEqual(첫째);
    expect(줄.device2).toEqual(둘째);
    expect('device2' in 끝줄([{ name: DEVICE_ATTACHMENT, contentType: 'application/json', body: Buffer.from(JSON.stringify(첫째)) }])).toBe(false);
  });

  it('기기 첨부가 깨졌으면 device 만 빼고 결과 줄은 낸다', () => {
    vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    expect('device' in 끝줄([{ name: DEVICE_ATTACHMENT, contentType: 'application/json', body: Buffer.from('{깨짐') }])).toBe(false);
  });

  it('게임을 다시 띄운 첨부가 있으면 gameLaunched: true 를 싣고, 없으면 키가 없다', () => {
    expect(끝줄([{ name: GAME_LAUNCHED_ATTACHMENT, contentType: 'text/plain', body: Buffer.from('true') }]).gameLaunched).toBe(true);
    expect('gameLaunched' in 끝줄([])).toBe(false);
  });

  it('없으면 device 칸이 없다 — 브라우저 항목', () => {
    expect('device' in 끝줄([])).toBe(false);
  });

  it('게임 첨부의 대조 줄 · 부른 API 를 싣고, 빈 목록은 칸을 안 싣는다', () => {
    const 대조 = [{ key: 'item:sword_long', serverValue: 12, same: true }];
    const body = Buffer.from(JSON.stringify({ elementChecks: 대조, apiCalls: [] }));
    const 줄 = 끝줄([{ name: GAME_ATTACHMENT, contentType: 'application/json', body }]);
    expect(줄.elementChecks).toEqual(대조);
    expect('apiCalls' in 줄).toBe(false);
  });
});

describe('결과 줄의 실패 사유', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const 단계 = (status: 'PASS' | 'FAIL', seq: number) => ({
    name: STEP_ATTACHMENT,
    contentType: 'application/json',
    body: Buffer.from(JSON.stringify({ seq, title: `${seq}단계`, status, durationMs: 1, assertions: [] })),
  });

  const 끝줄 = (attachments: TestResult['attachments'], message: string) => {
    const 쓰기 = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const result = {
      status: 'failed', duration: 3, attachments, annotations: [], errors: [], steps: [],
      error: { message, stack: `${message}\n    at 뒷정리` },
    } as unknown as TestResult;
    new PlatformReporter().onTestEnd({ annotations: [] } as unknown as TestCase, result);
    const 줄 = String(쓰기.mock.calls.at(-1)?.[0]);
    return JSON.parse(줄.slice(RESULT_MARKER.length)) as { status: string; error?: { message: string; stack?: string } };
  };

  it('단계가 다 통과했는데 실패로 끝나면 그 오류 글을 싣는다 — 단계 밖 뒷정리에서 던진 경우', () => {
    const 줄 = 끝줄([단계('PASS', 1), 단계('PASS', 2)], 'Can\'t call click on element with selector "id=cart_button" because element wasn\'t found');
    expect(줄.status).toBe('FAIL');
    expect(줄.error?.message).toContain('cart_button');
    expect(줄.error?.stack).toContain('뒷정리');
  });

  it('확인 문장으로 실패한 단계가 있으면 오류 글을 싣지 않는다 — 문장이 사유다', () => {
    const 줄 = 끝줄([단계('PASS', 1), 단계('FAIL', 2)], '검증 실패: 상품 목록이 보인다');
    expect(줄.status).toBe('FAIL');
    expect('error' in 줄).toBe(false);
  });

  it('실패한 단계가 있으면 단계 밖 오류도 싣지 않는다 — 사유가 둘로 갈리지 않게', () => {
    const 줄 = 끝줄([단계('FAIL', 1), 단계('PASS', 2)], 'Can\'t call click on element with selector "id=cart_button" because element wasn\'t found');
    expect(줄.status).toBe('FAIL');
    expect('error' in 줄).toBe(false);
  });

  it('단계 결과가 하나도 없이 실패하면 오류 글을 싣는다', () => {
    expect(끝줄([], '앱 연결을 열지 못했다').error?.message).toBe('앱 연결을 열지 못했다');
  });
});
