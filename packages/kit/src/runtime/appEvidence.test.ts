// 앱 Fail 기록 검사 — 작성 중 실행일 때만 화면 구조 · logcat 오류 줄을 사진 옆에 두고, 실패해도 던지지 않는지 본다 (도메인/작성 §3.6 "Fail 기록")
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AppDriver } from './app.js';

const 폴더 = vi.hoisted(() => ({ 값: null as string | null }));
vi.mock('./artifacts.js', () => ({ 로컬실행폴더: () => 폴더.값 }));

const { 앱오류를남긴다, 케이스화면구조파일, 화면구조를남긴다 } = await import('./appEvidence.js');

const 폰 = (logcat: unknown[] | Error = []) =>
  ({
    getPageSource: async () => '<hierarchy><node text="글 B"/></hierarchy>',
    getLogs: async () => {
      if (logcat instanceof Error) throw logcat;
      return logcat;
    },
  }) as unknown as AppDriver;

beforeEach(async () => {
  폴더.값 = await mkdtemp(join(tmpdir(), 'app-evidence-'));
});

describe('화면구조를남긴다', () => {
  it('작성 중 실행이면 page source 를 그대로 두고, 프로시저 케이스는 케이스 이름 파일로 둔다', async () => {
    await 화면구조를남긴다(폰());
    await 화면구조를남긴다(폰(), 케이스화면구조파일('MTA-FN-150'));
    expect(await readFile(join(폴더.값!, 'app-screen.xml'), 'utf8')).toContain('글 B');
    expect((await readdir(폴더.값!)).sort()).toEqual(['app-screen-MTA-FN-150.xml', 'app-screen.xml']);
  });

  it('앱이 멈춰 10초 안에 답이 없으면 그 파일만 건너뛴다 — 연결 닫기를 막지 않는다', async () => {
    vi.useFakeTimers();
    const 알림 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const 멈춘폰 = { getPageSource: () => new Promise<string>(() => undefined) } as unknown as AppDriver;
    const 남기기 = 화면구조를남긴다(멈춘폰);
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(남기기).resolves.toBeUndefined();
    expect(String(알림.mock.calls[0]?.[0])).toContain('10초 안에 답이 없었다');
    알림.mockRestore();
    vi.useRealTimers();
  });

  it('테스트 실행기를 거친 실행(폴더 없음)이면 아무것도 안 만든다', async () => {
    폴더.값 = null;
    await expect(화면구조를남긴다(폰())).resolves.toBeUndefined();
  });
});

describe('앱오류를남긴다', () => {
  it('threadtime 글의 수준이 E · F 인 줄과 앱이 죽은 줄만 남기고, 없으면 파일을 안 만든다 — Appium 항목의 수준 칸은 늘 ALL 이다', async () => {
    await 앱오류를남긴다(
      폰([
        { level: 'ALL', message: '12-03 11:00:00.100  1200  1200 I ActivityManager: Start proc 4321:com.shop' },
        { level: 'ALL', message: '12-03 11:00:01.200  4321  4321 E Mastodon: 401 Unauthorized' },
        { level: 'ALL', message: '12-03 11:00:02.300  4321  4321 I AndroidRuntime: FATAL EXCEPTION: main' },
      ]),
    );
    expect(await readFile(join(폴더.값!, 'app-errors.txt'), 'utf8')).toBe(
      '# logcat 오류 2줄\n12-03 11:00:01.200  4321  4321 E Mastodon: 401 Unauthorized\n12-03 11:00:02.300  4321  4321 I AndroidRuntime: FATAL EXCEPTION: main\n',
    );
    const 빈폴더 = await mkdtemp(join(tmpdir(), 'app-evidence-'));
    폴더.값 = 빈폴더;
    await 앱오류를남긴다(폰([{ level: 'ALL', message: '12-03 11:00:00.100  1200  1200 W Foo: ok' }]));
    expect(await readdir(빈폴더)).toEqual([]);
  });

  it('200줄이 넘으면 앱이 죽은 줄은 앞에 있어도 남기고 나머지는 뒤에서 채운다', async () => {
    const 시스템 = (n: number) => ({ message: `12-03 11:00:00.100  1000  1000 E System: 오류 ${n}` });
    await 앱오류를남긴다(폰([{ message: '12-03 10:59:59.000  4321  4321 E AndroidRuntime: FATAL EXCEPTION: main' }, ...Array.from({ length: 300 }, (_, n) => 시스템(n))]));
    const 줄 = (await readFile(join(폴더.값!, 'app-errors.txt'), 'utf8')).trimEnd().split('\n');
    expect(줄[0]).toBe('# logcat 오류 301줄 — 200줄만 남겼습니다(앱이 죽거나 응답이 없던 줄은 모두)');
    expect(줄[1]).toContain('FATAL EXCEPTION');
    expect(줄[2]).toContain('오류 101');
    expect(줄).toHaveLength(201);
  });

  it('logcat 을 못 읽어도 던지지 않는다 — 이미 난 판정을 덮지 않는다', async () => {
    const 알림 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(앱오류를남긴다(폰(new Error('logcat 을 안 연 드라이버')))).resolves.toBeUndefined();
    expect(String(알림.mock.calls[0]?.[0])).toContain('앱 Fail 기록 app-errors.txt 을 남기지 못했다');
    알림.mockRestore();
  });
});
