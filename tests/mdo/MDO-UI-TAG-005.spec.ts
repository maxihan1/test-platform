import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 해시태그상세화면 } from './pages/tag-detail.page.js';
import { 해시태그목록화면 } from './pages/tags.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TAG-005',
  name: '"사용 가능" · "유행 목록에 나타내지 않음" · "추천될 수 있음" 상태 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · #가을 해시태그 상세 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    태그이름: z.string().min(1).describe('열어 볼 해시태그 이름 — 로컬 사용 허용 · 유행 비허용 · 추천 허용 상태의 해시태그').default('가을'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 해시태그목록화면(page);
  const 상세 = new 해시태그상세화면(page);

  await test.step('#가을 해시태그 상세 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 상세.열기(await 목록.태그번호(params.태그이름));
    await verify('[표시되는 이름] 입력칸이 노출된다', await 상세.표시이름칸.isVisible(), true, { blocker: true });
    const 사용 = await verify('"사용 가능" 상태 링크가 노출된다', await 상세.상태링크('사용 가능').isVisible(), true);
    const 유행 = await verify('"유행 목록에 나타내지 않음" 상태 링크가 노출된다', await 상세.상태링크('유행 목록에 나타내지 않음').isVisible(), true);
    const 추천 = await verify('"추천될 수 있음" 상태 링크가 노출된다', await 상세.상태링크('추천될 수 있음').isVisible(), true);
    await verify('"사용 가능" · "유행 목록에 나타내지 않음" · "추천될 수 있음" 상태 링크가 노출된다', 사용 && 유행 && 추천, true);
  });
});
