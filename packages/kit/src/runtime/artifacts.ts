// 스크린샷 저장 위치. 러너와 어드민이 공유 볼륨으로 같은 경로를 본다 (SPEC §9)
// 러너가 실행할 때 runId·historyId를 환경변수로 넘긴다. 사람이 직접 돌릴 때는 0/0으로 떨어진다

import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

export function artifactsDir(): string {
  return process.env.PLATFORM_ARTIFACTS_DIR ?? resolve(process.cwd(), 'artifacts');
}

export interface ShotPath {
  absolute: string;
  // StepResult.screenshotPath에 남길 값. 어드민이 같은 볼륨에서 이 경로로 찾는다
  recorded: string;
}

// 킷이 쓰는 파일과 러너가 찾는 파일이 한 폴더를 가리켜야 한다. 경로를 두 곳에서 계산하면 어긋날 때 조용히 못 닫는다
export function runDir(runId: string, historyId: string): string {
  return resolve(artifactsDir(), 'runs', runId, historyId);
}

// 이름은 절차 번호다. 멀티 디바이스 케이스의 둘째 폰 사진은 `<번호>-2` 다
export async function shotPath(seq: number | string): Promise<ShotPath> {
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
