import type { Page } from '@playwright/test';

import { API, 계정번호 } from './api.helper.js';

export interface 다른서버글 {
  번호: string;
  계정: string;
  도메인: string;
  글자: string;
  원문: Record<string, unknown>;
}

export async function 저장된다른서버글(page: Page, 계정 = 'Mastodon@mastodon.social', 글자 = '4.6 is here'): Promise<다른서버글> {
  const 글들 = (await API(page, 'GET', `/api/v1/accounts/${await 계정번호(page, 계정)}/statuses?limit=40&exclude_reblogs=true`)) as (Record<string, unknown> & { id: string; content: string })[];
  const 원문 = 글들.find((g) => g.content.replace(/<[^>]+>/g, '').includes(글자));
  if (!원문) throw new Error(`이 서버에 저장된 @${계정} 글 가운데 "${글자}" 글이 없다`);
  return { 번호: 원문.id, 계정, 도메인: 계정.split('@')[1] ?? '', 글자, 원문 };
}
