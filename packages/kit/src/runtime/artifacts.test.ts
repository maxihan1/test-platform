// 절차 스크린샷 자리를 검사한다. 테스트 실행기가 준 번호가 없으면 케이스 회차마다 다른 폴더여야 한다

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { test, type TestInfo } from '@playwright/test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { shotPath } from './artifacts.js';

describe('shotPath', () => {
  let 곳: string;
  beforeEach(async () => {
    곳 = await mkdtemp(join(tmpdir(), 'kit-shot-'));
    process.env.PLATFORM_ARTIFACTS_DIR = 곳;
  });
  afterEach(async () => {
    delete process.env.PLATFORM_ARTIFACTS_DIR;
    delete process.env.PLATFORM_RUN_ID;
    delete process.env.PLATFORM_HISTORY_ID;
    vi.restoreAllMocks();
    await rm(곳, { recursive: true, force: true });
  });

  it('테스트 실행기가 번호를 줬으면 그 실행 폴더에 두고 볼륨 기준 경로를 남긴다', async () => {
    process.env.PLATFORM_RUN_ID = '7';
    process.env.PLATFORM_HISTORY_ID = '42';
    vi.spyOn(test, 'info').mockReturnValue({ outputDir: join(곳, 'pw', '케이스') } as TestInfo);

    expect(await shotPath(3)).toEqual({ absolute: join(곳, 'runs', '7', '42', '3.png'), recorded: 'artifacts/runs/7/42/3.png' });
  });

  it('테스트 실행기 없이 돈 두 케이스의 같은 절차 번호 사진은 서로 다른 파일이다', async () => {
    const 정보 = vi.spyOn(test, 'info');
    정보.mockReturnValue({ outputDir: join(곳, 'pw', '첫-케이스') } as TestInfo);
    const 첫 = await shotPath(1);
    정보.mockReturnValue({ outputDir: join(곳, 'pw', '둘째-케이스') } as TestInfo);
    const 둘째 = await shotPath(1);

    expect(첫.absolute).toBe(join(곳, 'pw', '첫-케이스', '1.png'));
    expect(둘째.absolute).toBe(join(곳, 'pw', '둘째-케이스', '1.png'));
    expect(첫.recorded).toBe(첫.absolute);
  });

  it('Playwright 테스트 밖에서 부르면 예전처럼 runs/0/0 이다', async () => {
    expect((await shotPath(2)).absolute).toBe(join(곳, 'runs', '0', '0', '2.png'));
  });
});
