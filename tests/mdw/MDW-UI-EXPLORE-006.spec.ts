import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { API } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 유행중화면 } from './pages/explore.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EXPLORE-006',
  name: '해시태그 줄에 "명의 사용자" 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유행중화면(page);

  await test.step('일반 회원 로그인 후 [유행 중] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 유행해시태그채우기(page, '오늘의사진');
    await 화면.비어도열기();
    await verify('[유행 중] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });

  await test.step('[유행 중] [해시태그] 탭 선택', async () => {
    await 화면.탭선택('해시태그', '/explore/tags');
    const 떴다 = await 화면.문구('명의 사용자').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('해시태그 줄에 "명의 사용자" 문구가 노출된다', 떴다, true);
  });
});

async function 유행해시태그채우기(page: Page, 태그: string): Promise<void> {
  const 원본 = (await API(page, 'GET', `/api/v1/tags/${encodeURIComponent(태그)}`)) as Record<string, unknown>;
  const 오늘 = Math.floor(Date.now() / 86_400_000) * 86_400;
  const 기록 = Array.from({ length: 7 }, (_값, i) => ({ day: String(오늘 - i * 86_400), uses: i < 2 ? '6' : '0', accounts: i < 2 ? '3' : '0' }));
  await 응답바꾸기(page, (주소, 메서드) => 메서드 === 'GET' && 주소.pathname === '/api/v1/trends/tags', { json: [{ ...원본, history: 기록 }] });
}
