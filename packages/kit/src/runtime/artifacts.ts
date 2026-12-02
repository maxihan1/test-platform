// 스크린샷 저장 위치. 러너와 어드민이 공유 볼륨으로 같은 경로를 본다 (SPEC §9)
// 러너가 실행할 때 runId·historyId를 환경변수로 넘긴다. 사람이 직접 돌릴 때는 0/0으로 떨어진다

import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { test } from '@playwright/test';

export function artifactsDir(): string {
  return process.env.PLATFORM_ARTIFACTS_DIR ?? resolve(process.cwd(), 'artifacts');
}

export interface ShotPath {
  absolute: string;
  // StepResult.screenshotPath에 남길 값. 어드민이 같은 볼륨에서 이 경로로 찾는다. 테스트 실행기 없이 돈 실행은 어드민에 안 가서 절대 경로다
  recorded: string;
}

// 킷이 쓰는 파일과 러너가 찾는 파일이 한 폴더를 가리켜야 한다. 경로를 두 곳에서 계산하면 어긋날 때 조용히 못 닫는다
export function runDir(runId: string, historyId: string): string {
  return resolve(artifactsDir(), 'runs', runId, historyId);
}

/**
 * 테스트 실행기 없이 돈 실행(작성 중 실행 · 손으로 실행)이면 그 케이스 회차의 Playwright 출력 폴더, 아니면 null.
 * runs/0/0 하나를 모든 케이스가 같이 써서 다음 케이스가 앞 Fail 사진을 덮었다(2026-12-03 · 도메인/작성 §3.6 "Fail 기록").
 * 출력 폴더는 작성 실행 확인이 기록마다 가르고(PLATFORM_OUTPUT_ID) Playwright 가 케이스 · 회차마다 가른다
 */
export function 로컬실행폴더(): string | null {
  if (process.env.PLATFORM_HISTORY_ID !== undefined) return null;
  try {
    return test.info().outputDir;
  } catch {
    // Playwright 테스트 밖(단위 테스트 · 스캐너)이다
    return null;
  }
}

// 이름은 절차 번호다. 멀티 디바이스 케이스의 둘째 폰 사진은 `<번호>-2` 다
export async function shotPath(seq: number | string): Promise<ShotPath> {
  const 로컬 = 로컬실행폴더();
  if (로컬 !== null) {
    const absolute = resolve(로컬, `${seq}.png`);
    await mkdir(로컬, { recursive: true });
    return { absolute, recorded: absolute };
  }
  const runId = process.env.PLATFORM_RUN_ID ?? '0';
  const historyId = process.env.PLATFORM_HISTORY_ID ?? '0';
  const recorded = `artifacts/runs/${runId}/${historyId}/${seq}.png`;
  const absolute = resolve(runDir(runId, historyId), `${seq}.png`);
  await mkdir(dirname(absolute), { recursive: true });
  return { absolute, recorded };
}

// 스크린샷이 실패해도 판정은 남겨야 한다. 대신 왜 없는지는 알린다. 브라우저·앱이 저장 방법만 다르게 넘긴다
export async function saveShot(seq: number | string, save: (absolute: string) => Promise<unknown>): Promise<string | undefined> {
  try {
    const { absolute, recorded } = await shotPath(seq);
    await save(absolute);
    return recorded;
  } catch (err) {
    console.error(`[kit] ${seq}번 절차 스크린샷 실패: ${err instanceof Error ? err.message : String(err)}`);
    return undefined;
  }
}
