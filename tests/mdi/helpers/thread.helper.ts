import type { APIRequestContext } from '@playwright/test';

import { 고유이름, 글쓰기, 글지우기, 본문읽기, 예약글지우기, 인증머리, 줄목록 } from './api.helper.js';
import type { 만든것 } from './api.helper.js';

async function 나눠하기<T, R>(할일: readonly T[], 동시: number, 하기: (하나: T) => Promise<R>): Promise<R[]> {
  const 남은 = [...할일];
  const 결과: R[] = [];
  const 손 = async (): Promise<void> => {
    for (let 하나 = 남은.shift(); 하나 !== undefined; 하나 = 남은.shift()) 결과.push(await 하기(하나));
  };
  await Promise.all(Array.from({ length: 동시 }, 손));
  return 결과;
}

export async function 이어진답글쓰기(request: APIRequestContext, 토큰: string | undefined, 개수: number): Promise<string[]> {
  const 번호들: string[] = [];
  const 이름 = 고유이름('thread');
  for (let i = 0; i < 개수; i += 1) {
    const 글 = await 글쓰기(request, 토큰, { status: `${이름} ${i + 1}`, visibility: 'unlisted', ...(i === 0 ? {} : { in_reply_to_id: 번호들[i - 1] }) });
    if (글.id === '') return 번호들;
    번호들.push(글.id);
  }
  return 번호들;
}

export async function 답글여럿달기(request: APIRequestContext, 토큰: string | undefined, 글: string, 개수: number): Promise<string[]> {
  const 이름 = 고유이름('reply');
  const 달기 = (i: number): Promise<만든것> => 글쓰기(request, 토큰, { status: `${이름} ${i}`, visibility: 'unlisted', in_reply_to_id: 글 });
  const 첫답글 = await 달기(1);
  const 나머지 = await 나눠하기(Array.from({ length: 개수 - 1 }, (_, i) => i + 2), 4, 달기);
  return [첫답글, ...나머지].map((답글) => 답글.id).filter((번호) => 번호 !== '');
}

export async function 글여럿지우기(request: APIRequestContext, 토큰: string | undefined, 번호들: readonly string[]): Promise<void> {
  await 나눠하기(번호들, 6, (번호) => 글지우기(request, 토큰, 번호));
}

export async function 대화읽기(request: APIRequestContext, 번호: string, 토큰?: string): Promise<{ 위: string[]; 아래: string[] }> {
  const 응답 = await request.get(`/api/v1/statuses/${번호}/context`, 토큰 === undefined ? {} : { headers: 인증머리(토큰) });
  const 몸 = await 본문읽기(응답);
  const 번호들 = (칸: unknown): string[] => (Array.isArray(칸) ? (칸 as { id?: unknown }[]).map((글) => String(글.id)) : []);
  return { 위: 번호들(몸.ancestors), 아래: 번호들(몸.descendants) };
}

export async function 예약하기(request: APIRequestContext, 토큰: string | undefined, 날: number): Promise<만든것> {
  const 때 = new Date();
  때.setUTCDate(때.getUTCDate() + 60 + 날);
  때.setUTCHours(12, 0, 0, 0);
  return 글쓰기(request, 토큰, { status: 고유이름('schedule'), visibility: 'direct', scheduled_at: 때.toISOString() });
}

export async function 예약여럿하기(request: APIRequestContext, 토큰: string | undefined, 날: number, 개수: number): Promise<number> {
  const 만든 = await 나눠하기(Array.from({ length: 개수 }, (_, i) => i + 1), 6, () => 예약하기(request, 토큰, 날));
  return 만든.filter((글) => 글.id !== '').length;
}

export async function 예약모두지우기(request: APIRequestContext, 토큰: string | undefined): Promise<number> {
  const 읽기 = async (): Promise<string[]> =>
    줄목록(await 본문읽기(await request.get('/api/v1/scheduled_statuses?limit=40', { headers: 인증머리(토큰) }))).map((글) => String(글.id));
  let 남은 = await 읽기();
  for (let 번 = 0; 번 < 12 && 남은.length > 0; 번 += 1) {
    await 나눠하기(남은, 6, (번호) => 예약글지우기(request, 토큰, 번호));
    남은 = await 읽기();
  }
  return 남은.length;
}
