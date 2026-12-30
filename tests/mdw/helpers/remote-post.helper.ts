import type { Page } from '@playwright/test';

import { API } from './api.helper.js';

export interface 다른서버글 {
  번호: string;
  계정: string;
  도메인: string;
  원문: Record<string, unknown>;
}

export async function 다른서버글찾기(page: Page): Promise<다른서버글> {
  const 글들 = (await API(page, 'GET', '/api/v1/timelines/public?remote=true&limit=20')) as { id: string; in_reply_to_id: string | null; account: { acct: string } }[];
  const 글 = 글들.find((g) => g.in_reply_to_id === null) ?? 글들[0];
  const 도메인 = 글?.account.acct.split('@')[1];
  if (!글 || !도메인) throw new Error('이 서버에 다른 서버에서 온 공개 글이 없다');
  return { 번호: 글.id, 계정: 글.account.acct, 도메인, 원문: 글 as unknown as Record<string, unknown> };
}
