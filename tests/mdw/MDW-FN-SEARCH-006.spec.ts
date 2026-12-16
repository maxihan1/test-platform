import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { API } from './helpers/api.helper.js';
import { 내컬렉션들 } from './helpers/list-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 검색화면 } from './pages/search.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SEARCH-006',
  name: '컬렉션 "좋아하는 사진가" 주소로 검색 시 [전부] 탭에 [컬렉션] 구획이 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    컬렉션이름: z.string().min(1).describe('검색할 컬렉션 이름 — 일반 회원의 컬렉션 이름').default('좋아하는 사진가'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 검색 = new 검색화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 홈.열기();
    await verify('검색칸이 노출된다', await 홈.메뉴.검색칸.isVisible(), true, { blocker: true });
  });

  await test.step('컬렉션 "좋아하는 사진가" 주소로 검색', async () => {
    await 검색.검색하기(await 컬렉션주소(page, params.컬렉션이름));
    const 떴다 = await 검색.구획('컬렉션').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('[전부] 탭에 [컬렉션] 구획이 표시된다', 떴다, true);
  });
});

async function 컬렉션주소(page: Page, 이름: string): Promise<string> {
  const 찾은 = (await 내컬렉션들(page)).find((c) => c.name === 이름);
  if (!찾은) throw new Error(`컬렉션 "${이름}" 을 내 컬렉션에서 못 찾았다. 시드를 본다`);
  const 응답 = (await API(page, 'GET', `/api/v1/collections/${찾은.id}`)) as { url?: string; collection?: { url?: string } };
  const 주소 = 응답.collection?.url ?? 응답.url;
  return 주소 ?? new URL(`/collections/${찾은.id}`, page.url()).toString();
}
