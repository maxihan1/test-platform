// 호환성 케이스 한 번의 AI 점검 받기 — 폰 Chrome 켜기(점검 켬) · 러너가 받아 둔 점검 파일 · 팜 Chrome 세션 점검 파일 · 끝날 때까지 기다려 화면 줄로 남기기 (도메인/호환성 §3.13 「실행」 2 · 5)

import { mkdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { StepResult } from '@platform/kit';
import { FARM_EVIDENCE_DIR, runDir } from '@platform/kit';

import { 볼륨파일읽기 } from '../artifactFile.js';
import { 팜머리 } from '../execution/farm.js';
import { 점검저장 } from './runStore.js';
import { type 점검파일, type 케이스단계, type 화면줄, type 화면파일, 그림이름, 시각맞추기, 점검읽기, 프로시저화면줄들, 한도케이스, 화면줄들 } from './uiCheck.js';

// 간격 · 상한은 한 곳에 둔다 — 검사가 짧게 줄여 쓴다
export const 설정 = {
  /** 남은 상태가 모두 사용 중이면 다시 보는 간격 */
  다시잡기ms: 30_000,
  /** 한 상태를 이만큼 못 잡으면 건너뛴다 — 다른 상태가 도는 시간은 안 센다 */
  잡기상한ms: 30 * 60_000,
  /** 점검 결과를 다시 보는 간격 — 러너가 1분마다 받는다 */
  점검간격ms: 60_000,
  /** 케이스가 끝난 뒤 이만큼 지나도 점검이 안 끝나면 미점검 — 러너가 그만 받는 때와 같은 잣대다 (§7 「러너 · kit」) */
  점검상한ms: 60 * 60_000,
};

const 팜제한ms = 10_000;
const Chrome제한ms = 40_000;
const 쉬기 = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const 글 = (e: unknown) => (e instanceof Error ? e.message : String(e));

export interface 팜곳 {
  runId: number;
  팜: string;
  토큰: string | undefined;
  /** 점검 상태마다 다르다(runHold 상태폰). now 를 주지 않는 옛 VISION 이면 없고 0 으로 본다 */
  시계차?: number;
}

export async function Chrome켜기(곳: 팜곳, serial: string): Promise<{ cdpUrl: string; sessionId: string | undefined } | { 이유: string }> {
  try {
    const res = await fetch(`${곳.팜}/api/devices/${encodeURIComponent(serial)}/chrome`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...팜머리(process.env, 곳.토큰) },
      body: JSON.stringify({ uiCheck: true }),
      signal: AbortSignal.timeout(Chrome제한ms),
    });
    const 값 = ((await res.json().catch(() => null)) as { value?: { cdpUrl?: unknown; sessionId?: unknown; message?: unknown } } | null)?.value;
    if (!res.ok) return { 이유: `Device VISION 이 디바이스 Chrome 을 켜지 못했습니다: ${typeof 값?.message === 'string' ? 값.message : `HTTP ${res.status}`}` };
    if (typeof 값?.cdpUrl !== 'string' || !/^wss?:\/\//.test(값.cdpUrl)) return { 이유: 'Device VISION 이 디바이스 Chrome 연결 주소를 주지 않았습니다' };
    // 세션 번호를 안 주는 옛 비전이면 점검 없이 돈다 — 그 화면은 미점검이다
    return { cdpUrl: 값.cdpUrl, sessionId: typeof 값.sessionId === 'string' && /^[\w-]+$/.test(값.sessionId) ? 값.sessionId : undefined };
  } catch (e) {
    return { 이유: `Device VISION 에 닿지 못했습니다: ${글(e)}` };
  }
}

export const 점검폴더 = (runId: number, id: number) => join(runDir(String(runId), String(id)), FARM_EVIDENCE_DIR);
// 점검 중인 연결이 점검할 화면 수 — 테스트 실행기 farmUiCheck.ts UI_CHECK_PROGRESS_FILE 과 같은 이름이다 (§3.13 "점검 진행 표시")
export const 진행파일 = 'ui-check.progress.json';

/** 러너가 받아 둔 끝난 점검 파일(앱 · 게임). 아직 없으면 null, 러너가 점검 없음(none)을 남겼으면 '없음'. 있는데 못 읽으면 던진다 — 기다려도 안 고쳐진다 */
async function 러너점검(runId: number, id: number): Promise<점검파일 | null | '없음'> {
  let 글자: string;
  try {
    글자 = (await 볼륨파일읽기(join(점검폴더(runId, id), 'ui-check.json'))).toString('utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw new Error(`러너가 받아 둔 점검 파일을 읽지 못했습니다: ${글(e)}`);
  }
  const 값 = JSON.parse(글자) as { status?: unknown } | null;
  // 비전이 꺼졌거나 모르는 세션이라 러너가 한 번 묻고 그만둔 것 — 기다려도 안 생긴다 (§7 「러너 · kit」)
  if (값?.status === 'none') return '없음';
  const 점검 = 점검읽기(값);
  if (점검 === null) throw new Error('러너가 받아 둔 점검 파일의 형태가 틀립니다');
  return 점검;
}

/**
 * 팜에서 Chrome 세션의 점검 파일을 받는다. 아직 못 받으면 null — 다음 간격에 다시 본다.
 * 끝났으면 의심 화면 그림도 실행 폴더에 받아 둔다(팜 30일 보관과 상관없이 남게). 그림 하나를 못 받아도 화면 줄은 남긴다 — 카드에 그림만 빈다
 */
async function Chrome점검(곳: 팜곳, id: number, sid: string): Promise<점검파일 | null | '없음'> {
  const 주소 = `${곳.팜}/api/sessions/${encodeURIComponent(sid)}/artifacts`;
  const res = await fetch(`${주소}/ui-check.json`, { headers: 팜머리(process.env, 곳.토큰), signal: AbortSignal.timeout(팜제한ms) }).catch((e: unknown) => {
    console.error(`[compat] 케이스 ${id} 의 Chrome 점검 파일을 못 받았다(다음에 다시): ${글(e)}`);
    return null;
  });
  // 모르는 세션이면 기다려도 안 생긴다 — 러너의 「한 번 묻고 그만」과 같다 (§7 「러너 · kit」)
  if (res?.status === 404) return '없음';
  if (res === null || !res.ok) return null;
  const 원문 = await res.text().catch(() => '');
  // 형태가 틀린 파일은 null 이다 — 다음 간격에 다시 본다
  const 점검 = 점검읽기((() => { try { return JSON.parse(원문) as unknown; } catch { return null; } })());
  if (점검 === null) return 점검;
  const 폴더 = 점검폴더(곳.runId, id);
  if (점검.status === 'checking') {
    // 테스트 실행기와 같이 화면 줄 수를 남긴다. 보여 주기만 하므로 못 남겨도 기다리기는 이어 간다
    await mkdir(폴더, { recursive: true })
      .then(() => writeFile(join(폴더, `${진행파일}.part`), JSON.stringify({ screens: 점검.screens.length, at: new Date().toISOString() })))
      .then(() => rename(join(폴더, `${진행파일}.part`), join(폴더, 진행파일)))
      .catch((e: unknown) => console.error(`[compat] 케이스 ${id} 의 Chrome 점검 진행을 남기지 못했다: ${글(e)}`));
    return 점검;
  }
  await mkdir(폴더, { recursive: true });
  // 두 번째 그림(ui-NNN-b.png)도 받고 점검 파일도 둔다 — 결과 카드가 두 그림의 시각 차이를 읽는다 (§3.13 "두 장 판정")
  for (const f of new Set(점검.screens.flatMap((x) => [x.file, x.second?.file].filter((n): n is string => n !== undefined && 그림이름.test(n))))) {
    try {
      const 그림 = await fetch(`${주소}/${f}`, { headers: 팜머리(process.env, 곳.토큰), signal: AbortSignal.timeout(팜제한ms) });
      if (그림.ok) await writeFile(join(폴더, f), Buffer.from(await 그림.arrayBuffer()));
    } catch (e) {
      console.error(`[compat] 케이스 ${id} 의 의심 화면 ${f} 를 못 받았다: ${글(e)}`);
    }
  }
  await writeFile(join(폴더, 'ui-check.json'), 원문).catch((e: unknown) => console.error(`[compat] 케이스 ${id} 의 Chrome 점검 파일을 두지 못했다(카드의 두 번째 그림만 빠진다): ${글(e)}`));
  return 점검;
}

/** 점검이 끝날 때까지 받는다 — 끝난 점검, 기다려도 안 오면 'missing'. 받다 깨지면 던진다. 번호는 러너 폴더 번호(옛 형태 케이스 줄 · 프로시저 실행 단위)다 */
async function 점검받기(곳: 팜곳, 번호: number, 끝: number, Chrome세션: string | undefined): Promise<점검파일 | 'missing'> {
  for (;;) {
    await 쉬기(설정.점검간격ms);
    const 점검 = Chrome세션 === undefined ? await 러너점검(곳.runId, 번호) : await Chrome점검(곳, 번호, Chrome세션);
    if (점검 === '없음') return 'missing';
    if (점검 !== null && 점검.status !== 'checking') return 점검;
    if (Date.now() - 끝 >= 설정.점검상한ms) return 'missing';
  }
}

/**
 * 점검을 받아 케이스 줄마다 화면 줄로 남긴다. 케이스가 끝난 뒤 60분이 지났거나 러너가 점검 없음을 남겼으면 미점검(missing)이다.
 * 받다 깨지면 미점검으로 닫는다 — checking 에 남으면 그 상태 · 실행이 끝나지 않는다
 */
async function 점검남기기(곳: 팜곳, 번호: number, ids: readonly number[], 끝: number, Chrome세션: string | undefined, 나누기: (점검: 점검파일) => [number, 화면줄[], number | null][]): Promise<void> {
  try {
    const 점검 = await 점검받기(곳, 번호, 끝, Chrome세션);
    if (점검 === 'missing') {
      for (const id of ids) await 점검저장(id, 'missing', []);
      return;
    }
    // 상태 · 화면은 줄마다 따로 쓴다 — 마지막 줄을 쓸 때 그 점검 상태가 DONE 으로 닫힌다
    for (const [id, 줄들, 상한] of 나누기(시각맞추기(점검, 곳.시계차 ?? 0))) await 점검저장(id, 점검.status as Exclude<점검파일['status'], 'checking'>, 줄들, 상한);
  } catch (e) {
    console.error(`[compat] 실행 ${곳.runId} 의 ${ids.length === 1 && ids[0] === 번호 ? '케이스 줄' : '프로시저 실행 단위'} ${번호} 점검 결과를 받다 깨져 미점검으로 닫는다: ${글(e)}`);
    for (const id of ids) await 점검저장(id, 'missing', []).catch((x: unknown) => console.error(`[compat] 케이스 ${id} 를 미점검으로도 못 닫았다(다시 켜기 정리가 닫는다): ${글(x)}`));
  }
}

/** 옛 형태 케이스 한 번 — 점검 파일이 그 케이스 줄 하나 것이다 */
export async function 점검기다리기(곳: 팜곳, c: { id: number; tcId: string }, 파일들: 화면파일[], 끝: number, 결과: { steps: StepResult[] }, Chrome세션: string | undefined, 앱파일들: 화면파일[] = []): Promise<void> {
  await 점검남기기(곳, c.id, [c.id], 끝, Chrome세션, (점검) => [[c.id, 화면줄들(점검, c.tcId, 파일들, 끝, 결과.steps, 앱파일들), 점검.capped?.max ?? null]]);
}

/**
 * 프로시저 한 번 — 폰 연결이 하나라 점검 파일도 하나다. 찍힌 화면은 찍은 시각에 든 절차의 케이스 줄로 나누고,
 * 화면이 하나도 안 든 케이스 줄도 같은 점검 상태를 든다 (§3.13 「테스트 프로시저」 「점검 결과는 프로시저에 하나다」)
 */
export async function 프로시저점검기다리기(
  곳: 팜곳,
  execId: number,
  줄들: readonly { id: number; tcId: string; 파일들: 화면파일[] }[],
  끝: number,
  단계들: readonly 케이스단계[],
  Chrome세션: string | undefined,
  앱파일들: 화면파일[] = [],
): Promise<void> {
  await 점검남기기(곳, execId, 줄들.map((c) => c.id), 끝, Chrome세션, (점검) => {
    const 나눔 = 프로시저화면줄들(점검, 줄들, 끝, 단계들, 앱파일들);
    const 한도 = 한도케이스(점검, 줄들.map((c) => c.tcId), 끝, 단계들);
    return 줄들.map((c) => [c.id, 나눔.get(c.tcId) ?? [], 한도?.tcId === c.tcId ? 한도.max : null]);
  });
}
