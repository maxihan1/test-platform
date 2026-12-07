import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 해시태그상세화면 } from './pages/tag-detail.page.js';
import { 해시태그목록화면 } from './pages/tags.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TAG-003',
  name: '"#가을" 제목과 [공개시점으로 보기] 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 해시태그 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    태그이름: z.string().min(1).describe('열어 볼 해시태그 이름 — 서버에 있는 해시태그').default('가을'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 해시태그목록화면(page);
  const 상세 = new 해시태그상세화면(page);

  await test.step('해시태그 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 목록.열기(params.태그이름);
    await verify('#가을 행이 노출된다', await 목록.태그링크(params.태그이름).isVisible(), true, { blocker: true });
  });

  await test.step('#가을 행 선택', async () => {
    await 목록.태그열기(params.태그이름);
    await 상세.그려질때까지();
    const 제목 = await verify('"#가을" 제목이 노출된다', (await 상세.틀.제목.textContent())?.trim() ?? '', `#${params.태그이름}`);
    const 링크 = await verify('[공개시점으로 보기] 링크가 노출된다', await 상세.공개시점으로보기.isVisible(), true);
    await verify('"#가을" 제목과 [공개시점으로 보기] 링크가 노출된다', 제목 && 링크, true);
  });
});
