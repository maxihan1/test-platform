import type { AppDriver } from '@platform/kit/app';
import { 될때까지, 웹뷰에서, 줄찾기, type 앱요소 } from '@platform/kit/parts';

import { 신고화면 } from '../pages/report.page.js';
import { 목록안글자포함, 서버, 앱id } from './app.helper.js';
import { 토큰받기 } from './login-inject.helper.js';
import type { 계정 } from './mastodon-api.helper.js';

type 받은글 = { id: string; content?: string; language?: string | null; in_reply_to_id?: string | null; quote_approval?: { current_user?: string } | null; quote?: { state?: string } | null };

async function 부르기(누구: 계정, 어떻게: 'GET' | 'POST', 경로: string, 본문?: Record<string, unknown>): Promise<unknown> {
  const { token } = await 토큰받기(누구.아이디, 누구.암호);
  const res = await fetch(new URL(경로, `https://${서버}`), {
    method: 어떻게,
    headers: { authorization: `Bearer ${token}`, ...(본문 !== undefined && { 'content-type': 'application/json' }) },
    ...(본문 !== undefined && { body: JSON.stringify(본문) }),
    signal: AbortSignal.timeout(15_000),
  });
  const 글 = await res.text();
  if (!res.ok) throw new Error(`${어떻게} ${경로} 실패 — HTTP ${String(res.status)} ${글.slice(0, 200)}`);
  return 글 === '' ? null : (JSON.parse(글) as unknown);
}

function 본문글자(content: string | undefined): string {
  return (content ?? '').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
}

async function 사람글목록(누구: 계정, 사용자명: string): Promise<받은글[]> {
  const 사람 = (await 부르기(누구, 'GET', `/api/v1/accounts/lookup?acct=${encodeURIComponent(사용자명)}`)) as { id: string };
  return (await 부르기(누구, 'GET', `/api/v1/accounts/${사람.id}/statuses?limit=40`)) as 받은글[];
}

export async function 투표글게시(누구: 계정, 본문: string, 항목들: string[], 마감초: number, 여럿 = false): Promise<string> {
  const 올림 = (await 부르기(누구, 'POST', '/api/v1/statuses', {
    status: 본문,
    visibility: 'public',
    poll: { options: 항목들, expires_in: 마감초, multiple: 여럿 },
  })) as { id: string; poll?: unknown };
  if (올림.poll === null || 올림.poll === undefined) throw new Error(`투표 글 ${올림.id} 을 올렸지만 응답에 poll 이 없다`);
  return 올림.id;
}

export async function 인용글게시(누구: 계정, 본문: string, 인용할글번호: string): Promise<string> {
  const 올림 = (await 부르기(누구, 'POST', '/api/v1/statuses', { status: 본문, visibility: 'public', quoted_status_id: 인용할글번호 })) as { id: string; quote?: unknown };
  if (올림.quote === null || 올림.quote === undefined) throw new Error(`인용 글 ${올림.id} 을 올렸지만 응답에 quote 가 없다`);
  return 올림.id;
}

export async function 인용범위글게시(누구: 계정, 본문: string, 인용범위: 'public' | 'followers' | 'nobody'): Promise<string> {
  const 올림 = (await 부르기(누구, 'POST', '/api/v1/statuses', { status: 본문, visibility: 'public', quote_approval_policy: 인용범위 })) as {
    id: string;
    quote_approval?: { automatic?: string[] } | null;
  };
  if (올림.quote_approval === null || 올림.quote_approval === undefined) throw new Error(`글 ${올림.id} 을 올렸지만 응답에 quote_approval 이 없다`);
  return 올림.id;
}

export async function 언어글찾기(누구: 계정, 사용자명: string, 언어: string): Promise<{ 번호: string; 앞글자: string }> {
  const 찾음 = (await 사람글목록(누구, 사용자명)).find((g) => g.language === 언어 && 본문글자(g.content) !== '');
  if (찾음 === undefined) throw new Error(`${사용자명} 의 최근 글 40건에 언어가 ${언어} 인 글이 없다`);
  return { 번호: 찾음.id, 앞글자: 본문글자(찾음.content).slice(0, 15) };
}

export async function 인용대기글찾기(누구: 계정, 사용자명: string): Promise<{ 번호: string; 앞글자: string }> {
  const 찾음 = (await 사람글목록(누구, 사용자명)).find((g) => g.quote?.state === 'pending');
  if (찾음 === undefined) throw new Error(`${사용자명} 의 최근 글 40건에 승인 대기 인용 글이 없다`);
  return { 번호: 찾음.id, 앞글자: 본문글자(찾음.content).slice(0, 15) };
}

export async function 인용상태글찾기(누구: 계정, 사용자명: string, 상태: 'automatic' | 'manual' | 'denied'): Promise<{ 번호: string; 앞글자: string }> {
  const 찾음 = (await 사람글목록(누구, 사용자명)).find((g) => g.quote_approval?.current_user === 상태 && 본문글자(g.content) !== '');
  if (찾음 === undefined) throw new Error(`${사용자명} 의 최근 글 40건에 내 인용 상태가 ${상태} 인 글이 없다`);
  return { 번호: 찾음.id, 앞글자: 본문글자(찾음.content).slice(0, 15) };
}

export async function 인용상태원글찾기(누구: 계정, 사용자명: string, 상태: 'automatic' | 'manual' | 'denied'): Promise<{ 번호: string; 앞글자: string }> {
  const 찾음 = (await 사람글목록(누구, 사용자명)).find((g) => g.quote_approval?.current_user === 상태 && (g.in_reply_to_id ?? null) === null && 본문글자(g.content) !== '');
  if (찾음 === undefined) throw new Error(`${사용자명} 의 최근 글 40건에 답글이 아니면서 내 인용 상태가 ${상태} 인 글이 없다`);
  return { 번호: 찾음.id, 앞글자: 본문글자(찾음.content).slice(0, 15) };
}

async function 카드안요소들(driver: AppDriver, 본문: string, 이름: string, 목록 = 'list'): Promise<앱요소[]> {
  const 기준요소 = driver.$(목록안글자포함(본문, 목록));
  if (!(await 기준요소.isExisting())) return [];
  const 위 = (await 기준요소.getLocation()).y;
  let 아래 = Number.POSITIVE_INFINITY;
  for (const 칸 of await driver.$$(앱id('reply_btn')).getElements()) {
    const y = (await 칸.getLocation()).y;
    if (y > 위 && y < 아래) 아래 = y;
  }
  const 고른: { 요소: 앱요소; y: number }[] = [];
  for (const 요소 of await driver.$$(앱id(이름)).getElements()) {
    const y = (await 요소.getLocation()).y;
    if (y > 위 && y < 아래) 고른.push({ 요소, y });
  }
  return 고른.sort((가, 나) => 가.y - 나.y).map((하나) => 하나.요소);
}

export async function 투표줄글읽기(driver: AppDriver, 본문: string): Promise<string> {
  for (const 칸 of await 카드안요소들(driver, 본문, 'text')) {
    const 글 = await 칸.getText();
    if (/\d+ 투표/.test(글)) return 글;
  }
  return '';
}

export async function 투표버튼켜졌나(driver: AppDriver, 본문: string): Promise<boolean | undefined> {
  const 버튼 = (await 카드안요소들(driver, 본문, 'vote_btn'))[0];
  return 버튼 === undefined ? undefined : (await 버튼.getAttribute('enabled')) === 'true';
}

export async function 투표버튼누르기(driver: AppDriver, 본문: string): Promise<void> {
  const 버튼 = (await 카드안요소들(driver, 본문, 'vote_btn'))[0];
  if (버튼 === undefined) throw new Error(`"${본문}" 투표 카드에 [투표] 버튼이 안 보인다`);
  await 버튼.click();
}

export async function 결과버튼글읽기(driver: AppDriver, 본문: string): Promise<string | undefined> {
  const 버튼 = (await 카드안요소들(driver, 본문, 'show_results_btn'))[0];
  return 버튼 === undefined ? undefined : 버튼.getText();
}

export async function 결과버튼누르기(driver: AppDriver, 본문: string): Promise<void> {
  const 버튼 = (await 카드안요소들(driver, 본문, 'show_results_btn'))[0];
  if (버튼 === undefined) throw new Error(`"${본문}" 투표 카드에 [결과 보기] 버튼이 안 보인다`);
  await 버튼.click();
}

export async function 투표항목수(driver: AppDriver, 본문: string): Promise<number> {
  return (await 카드안요소들(driver, 본문, 'button')).length;
}

export async function 투표항목누르기(driver: AppDriver, 본문: string, 순서: number): Promise<boolean> {
  const 항목 = (await 카드안요소들(driver, 본문, 'button'))[순서];
  if (항목 === undefined) return false;
  await 항목.click();
  return true;
}

export async function 투표하고기다리기(driver: AppDriver, 본문: string, 시간 = 15_000): Promise<boolean> {
  if (!(await 투표항목누르기(driver, 본문, 0))) throw new Error(`"${본문}" 투표 카드의 첫 번째 항목이 안 보인다`);
  await 투표버튼누르기(driver, 본문);
  return 될때까지(driver, async () => (await 결과버튼글읽기(driver, 본문)) === undefined, 시간);
}

export async function 신고이유부제읽기(driver: AppDriver, 이유: string): Promise<string | undefined> {
  const 줄 = await 줄찾기(driver, 이유, { 목록: 신고화면.목록 });
  const 부제 = (await 줄.$$(앱id('subtitle')).getElements())[0];
  return 부제 === undefined ? undefined : 부제.getText();
}

export async function 웹화면제목읽기(driver: AppDriver, 글자: string, 시간 = 20_000): Promise<string> {
  return 웹뷰에서(driver, async () => {
    let 제목 = '';
    await 될때까지(
      driver,
      async () => {
        제목 = await driver.getTitle();
        return 제목.includes(글자);
      },
      시간,
    );
    return 제목;
  });
}
