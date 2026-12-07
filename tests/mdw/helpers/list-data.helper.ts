import type { Page } from '@playwright/test';

import { API, 계정번호, 내번호 } from './api.helper.js';
import { API응답, type 받은응답 } from './api-response.helper.js';

export async function 리스트만들기(page: Page, 이름: string, 홈에서숨기기 = false): Promise<string> {
  const 리스트 = (await API(page, 'POST', '/api/v1/lists', { title: 이름, exclusive: 홈에서숨기기, replies_policy: 'list' })) as { id: string };
  return 리스트.id;
}

export async function 리스트수(page: Page, 이름머리: string): Promise<number> {
  const 리스트들 = (await API(page, 'GET', '/api/v1/lists')) as { title: string }[];
  return 리스트들.filter((l) => l.title.startsWith(이름머리)).length;
}

export async function 리스트번호찾기(page: Page, 이름: string): Promise<string> {
  const 리스트들 = (await API(page, 'GET', '/api/v1/lists')) as { id: string; title: string }[];
  const 찾은 = 리스트들.find((l) => l.title === 이름);
  if (!찾은) throw new Error(`리스트 "${이름}" 을 못 찾았다`);
  return 찾은.id;
}

export async function 리스트구성원넣기(page: Page, 리스트번호: string, 사용자명: string): Promise<받은응답> {
  const 번호 = await 계정번호(page, 사용자명);
  return API응답(page, 'POST', `/api/v1/lists/${리스트번호}/accounts`, { account_ids: [번호] });
}

export async function 리스트지우기(page: Page, 이름머리: string): Promise<void> {
  const 리스트들 = (await API(page, 'GET', '/api/v1/lists')) as { id: string; title: string }[];
  for (const 리스트 of 리스트들.filter((l) => l.title.startsWith(이름머리))) await API(page, 'DELETE', `/api/v1/lists/${리스트.id}`);
}

export async function 컬렉션만들기(page: Page, 이름: string, 사용자명들: string[]): Promise<string> {
  const 번호들: string[] = [];
  for (const 사용자명 of 사용자명들) 번호들.push(await 계정번호(page, 사용자명));
  const 응답 = (await API(page, 'POST', '/api/v1/collections', { name: 이름, description: '', discoverable: true, sensitive: false, account_ids: 번호들, language: 'ko' })) as { collection: { id: string } };
  return 응답.collection.id;
}

export async function 내컬렉션들(page: Page): Promise<{ id: string; name: string }[]> {
  const 응답 = (await API(page, 'GET', `/api/v1/accounts/${await 내번호(page)}/collections`)) as { collections?: { id: string; name: string }[] } | { id: string; name: string }[];
  return Array.isArray(응답) ? 응답 : (응답.collections ?? []);
}

export async function 컬렉션지우기(page: Page, 이름머리: string): Promise<void> {
  for (const 컬렉션 of (await 내컬렉션들(page)).filter((c) => c.name.startsWith(이름머리))) await API(page, 'DELETE', `/api/v1/collections/${컬렉션.id}`);
}
