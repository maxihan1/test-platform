import type { Locator, Page, Request, Response } from '@playwright/test';

import type { 요청조건 } from './mock.helper.js';

export async function 화면바뀔때까지(page: Page, 동작: () => Promise<void>): Promise<void> {
  const 문서 = page.waitForResponse((r) => r.request().resourceType() === 'document' && r.request().frame() === page.mainFrame() && (r.status() < 300 || r.status() >= 400));
  await 동작();
  await 문서;
  await page.waitForLoadState('load');
}

export async function 요청없이끝났나(page: Page, 주소조각: RegExp, 동작: () => Promise<void>): Promise<boolean> {
  let 나감 = false;
  const 듣기 = (요청: { method: () => string; url: () => string }): void => {
    if (요청.method() === 'POST' && 주소조각.test(new URL(요청.url()).pathname)) 나감 = true;
  };
  page.on('request', 듣기);
  try {
    await 동작();
    await page.evaluate(() => new Promise<void>((끝) => requestAnimationFrame(() => requestAnimationFrame(() => 끝())))).catch(() => {
      나감 = true;
    });
  } finally {
    page.off('request', 듣기);
  }
  return !나감;
}

export async function 나타났나(대상: Locator): Promise<boolean> {
  return 대상.waitFor({ timeout: 10_000 }).then(() => true, () => false);
}

export async function 사라졌나(대상: Locator): Promise<boolean> {
  return 대상.waitFor({ state: 'hidden', timeout: 10_000 }).then(() => true, () => false);
}

export async function 응답올때까지(page: Page, 경로: RegExp, 동작: () => Promise<void>): Promise<void> {
  const 응답 = page.waitForResponse((r) => 경로.test(new URL(r.url()).pathname));
  await 동작();
  await 응답;
}

export async function 늦은개수(읽기: () => Promise<number>, 더볼초 = 3): Promise<number> {
  let 수 = await 읽기();
  let 번 = 0;
  while (수 === 0 && 번 < 10) {
    await new Promise((끝) => setTimeout(끝, 500));
    수 = await 읽기();
    번 += 1;
  }
  if (수 === 0) return 0;
  const 끝시각 = Date.now() + 더볼초 * 1000;
  let 최대 = 수;
  while (Date.now() < 끝시각) {
    await new Promise((끝) => setTimeout(끝, 500));
    최대 = Math.max(최대, await 읽기());
  }
  return 최대;
}

export async function 한도안에생겼나(확인: () => Promise<boolean>, 한도초: number): Promise<boolean> {
  const 끝시각 = Date.now() + 한도초 * 1000;
  do {
    if (await 확인()) return true;
    await new Promise((끝) => setTimeout(끝, 1000));
  } while (Date.now() < 끝시각);
  return 확인();
}

export function 끊긴이동만넘기기(오류: unknown): null {
  const 글 = 오류 instanceof Error ? 오류.message : String(오류);
  if (/net::ERR_ABORTED|NS_BINDING_ABORTED|interrupted by another navigation|frame was detached/i.test(글)) return null;
  throw 오류;
}

export async function 다시열며기다리기(열기: () => Promise<void>, 보일것: Locator, 한도초: number): Promise<boolean> {
  const 끝시각 = Date.now() + 한도초 * 1000;
  do {
    await 열기();
    if (await 보일것.isVisible()) return true;
    await new Promise((r) => setTimeout(r, 1000));
  } while (Date.now() < 끝시각);
  return 보일것.isVisible();
}

export async function 요청세며하기(page: Page, 조건: 요청조건, 동작: () => Promise<void>): Promise<number> {
  const 응답들: Promise<Response | null>[] = [];
  const 듣기 = (요청: Request): void => {
    if (조건(new URL(요청.url()), 요청.method())) 응답들.push(요청.response());
  };
  page.on('request', 듣기);
  try {
    await 동작();
    await page.evaluate(() => new Promise<void>((끝) => requestAnimationFrame(() => requestAnimationFrame(() => 끝()))));
  } finally {
    page.off('request', 듣기);
  }
  const 받은 = await Promise.all(응답들);
  return 받은.filter((r) => r?.ok()).length;
}
