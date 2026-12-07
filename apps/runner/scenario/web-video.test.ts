// 데스크톱 · 에뮬레이션 모바일 웹 실패 영상 실측. 러너가 진짜 Playwright 자식으로 케이스 · 시나리오를 돌려 Fail 만 farm/video-N.webm 이 남는지 본다
// 영상은 탭을 닫기 전에 멈춰야 파일로 써지는데, 그 순서는 kit fixture · 고정 spec · 러너가 같이 맞아야 해서 단위 검사로 안 보인다 (SPEC 도메인/러너 §5.2 "데스크톱 웹 · 에뮬레이션 모바일 웹 실패 영상")

import { existsSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { runDir, type ExecuteRequest, type Platform } from '@platform/kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { execute } from '../src/execute.js';
import { executeScenario } from '../src/scenario.js';

const 폴더 = resolve(dirname(fileURLToPath(import.meta.url)), 'fixtures/web-video');
let 산출물 = '';
const 옛값 = { 산출물: process.env.PLATFORM_ARTIFACTS_DIR, 테스트: process.env.PLATFORM_TESTS_DIR };

beforeAll(() => {
  산출물 = mkdtempSync(join(tmpdir(), 'xfv-'));
  process.env.PLATFORM_ARTIFACTS_DIR = 산출물;
  process.env.PLATFORM_TESTS_DIR = 폴더;
});

afterAll(() => {
  for (const [키, 값] of [['PLATFORM_ARTIFACTS_DIR', 옛값.산출물], ['PLATFORM_TESTS_DIR', 옛값.테스트]] as const) {
    if (값 === undefined) delete process.env[키];
    else process.env[키] = 값;
  }
  rmSync(산출물, { recursive: true, force: true });
});

const 케이스 = (tcId: string, 덧: Partial<ExecuteRequest> = {}): ExecuteRequest => ({
  runId: 0, historyId: 0, platform: 'desktop', filePath: `${tcId}.spec.ts`, baseUrl: 'http://127.0.0.1:9', cases: [{ tcId, params: {}, expected: {} }], timeoutMs: 60_000, ...덧,
});
const 돌리기 = (tcId: string, 덧: Partial<ExecuteRequest>) => execute(케이스(tcId, 덧), join(폴더, `${tcId}.spec.ts`));
const 증적 = (runId: number, historyId: number | 'scenario') => join(runDir(String(runId), String(historyId)), 'farm');

describe('웹 실패 영상 실측 (브라우저)', () => {
  it.each<[Platform, number]>([
    ['desktop', 11],
    ['mobile', 12],
  ])('%s 정식 실행 항목이 Fail 이면 탭 영상을 farm/video-1.webm 으로 남긴다', async (platform, historyId) => {
    const 결과 = await 돌리기('XFV-001', { platform, runId: 81, historyId });

    expect(결과.results[0]?.status).toBe('FAIL');
    expect(statSync(join(증적(81, historyId), 'video-1.webm')).size).toBeGreaterThan(0);
    expect(existsSync(join(runDir('81', String(historyId)), 'phone-video.webm'))).toBe(false);
  }, 90_000);

  it('Pass 항목과 테스트 모드는 영상을 남기지 않는다', async () => {
    const 통과 = await 돌리기('XFV-002', { runId: 82, historyId: 13 });
    const 테스트모드 = await 돌리기('XFV-001', { runId: 0, historyId: 0 });

    expect(통과.results[0]?.status).toBe('PASS');
    expect(테스트모드.results[0]?.status).toBe('FAIL');
    expect(existsSync(증적(82, 13))).toBe(false);
    expect(existsSync(join(runDir('82', '13'), 'phone-video.webm'))).toBe(false);
    expect(existsSync(증적(0, 0))).toBe(false);
  }, 90_000);

  it('화면을 연 적 없는 Fail 항목(API 케이스 · 건너뛴 케이스)은 빈 화면 영상을 남기지 않는다', async () => {
    const 결과 = await 돌리기('XFV-005', { runId: 86, historyId: 15 });

    expect(결과.results[0]?.status).toBe('FAIL');
    expect(existsSync(증적(86, 15))).toBe(false);
  }, 90_000);

  it('케이스가 탭을 닫고 Fail 이면 닫기 전까지의 영상이 남는다', async () => {
    const 결과 = await 돌리기('XFV-006', { runId: 87, historyId: 16 });

    expect(결과.results[0]?.status).toBe('FAIL');
    expect(statSync(join(증적(87, 16), 'video-1.webm')).size).toBeGreaterThan(0);
  }, 90_000);

  it('제한 시간으로 끊긴 항목은 반쯤 쓰인 영상을 남기지 않는다 — 영상은 멈출 때 한 번에 써진다', async () => {
    const 결과 = await 돌리기('XFV-004', { runId: 83, historyId: 14, timeoutMs: 8_000 });

    expect(결과.results[0]?.status).toBe('NA');
    expect(existsSync(증적(83, 14))).toBe(false);
    expect(readdirSync(runDir('83', '14')).filter((f) => f.endsWith('.webm'))).toEqual([]);
  }, 90_000);

  it('웹 시나리오가 Fail 이면 탭마다 다음 번호로 이어 찍은 영상이 남는다 — 단계가 탭을 닫으면 새 탭이 video-2 다', async () => {
    const 단계 = (tcId: string) => ({ kind: 'case' as const, tcId, params: {}, expected: {}, skipSteps: [], filePath: join(폴더, `${tcId}.spec.ts`) });
    const 결과 = await executeScenario({
      runId: 84, platform: 'desktop', baseUrl: 'http://127.0.0.1:9', timeoutMs: 60_000,
      parts: [단계('XFV-003'), 단계('XFV-001')],
    });

    expect(결과.parts.map((p) => p.status)).toEqual(['PASS', 'FAIL']);
    expect(readdirSync(증적(84, 'scenario')).sort()).toEqual(['video-1.webm', 'video-2.webm']);
    for (const 이름 of ['video-1.webm', 'video-2.webm']) expect(statSync(join(증적(84, 'scenario'), 이름)).size).toBeGreaterThan(0);
  }, 90_000);

  it('Pass 시나리오는 영상을 남기지 않는다', async () => {
    const 단계 = { kind: 'case' as const, tcId: 'XFV-002', params: {}, expected: {}, skipSteps: [], filePath: join(폴더, 'XFV-002.spec.ts') };
    const 통과 = await executeScenario({ runId: 85, platform: 'desktop', baseUrl: 'http://127.0.0.1:9', timeoutMs: 60_000, parts: [단계] });

    expect(통과.status).toBe('PASS');
    expect(existsSync(증적(85, 'scenario'))).toBe(false);
    expect(readdirSync(runDir('85', 'scenario')).filter((f) => f.endsWith('.webm'))).toEqual([]);
  }, 90_000);
});
