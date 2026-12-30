import type { APIResponse } from '@playwright/test';

export const 한도문구 = '요청 횟수 제한에 도달했습니다';

export function 시험IP(): string {
  const 칸 = (수: number): string => String(Math.floor(Math.random() * 수));
  return `198.${18 + Math.floor(Math.random() * 2)}.${칸(256)}.${칸(256)}`;
}

export function IP헤더(주소: string): Record<string, string> {
  return { 'X-QA-Client-IP': 주소 };
}

export interface 한도결과 {
  안에서제한된수: number;
  넘긴상태: number;
  넘긴글: string;
}

async function 집계구간여유두기(주기초: number, 여유초: number): Promise<void> {
  while (주기초 - ((Date.now() / 1000) % 주기초) < 여유초) await new Promise((끝) => setTimeout(끝, 500));
}

export async function 한도까지보내기(한도: number, 주기초: number, 보내기: (차례: number) => Promise<APIResponse>, 여유초 = 한도 >= 300 ? 15 : 8): Promise<한도결과> {
  await 집계구간여유두기(주기초, 여유초);
  let 안에서제한된수 = 0;
  for (let 보낸 = 0; 보낸 < 한도; ) {
    const 묶음 = Math.min(20, 한도 - 보낸);
    const 앞 = 보낸;
    const 응답들 = await Promise.all(Array.from({ length: 묶음 }, (_, n) => 보내기(앞 + n)));
    안에서제한된수 += 응답들.filter((r) => r.status() === 429).length;
    보낸 += 묶음;
  }
  const 넘긴 = await 보내기(한도);
  return { 안에서제한된수, 넘긴상태: 넘긴.status(), 넘긴글: await 넘긴.text() };
}
