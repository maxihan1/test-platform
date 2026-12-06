import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 해시태그상세화면 } from './pages/tag-detail.page.js';
import { 해시태그목록화면 } from './pages/tags.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TAG-004',
  name: '[표시 이름] 과 체크박스 3개, [변경 사항을 저장] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    태그이름: z.string().min(1).describe('열어 볼 해시태그 이름 — 서버에 있는 해시태그').default('가을'),
  }),
  expected: z.object({
    체크박스수: z.number().describe('체크박스 개수').default(3),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 목록 = new 해시태그목록화면(page);
  const 상세 = new 해시태그상세화면(page);

  await test.step('#가을 해시태그 상세 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 상세.열기(await 목록.태그번호(params.태그이름));
    await verify('[표시되는 이름] 입력칸이 노출된다', await 상세.표시이름칸.isVisible(), true, { blocker: true });
    const 이름칸 = await verify('[표시 이름] 입력칸이 노출된다', await 상세.표시이름칸.isVisible(), true);
    const 체크 = await verify('체크박스 3개가 노출된다', await 상세.체크박스들.count(), expected.체크박스수);
    const 저장 = await verify('[변경 사항을 저장] 버튼이 노출된다', await 상세.저장버튼.isVisible(), true);
    await verify('[표시 이름] 과 체크박스 3개, [변경 사항을 저장] 버튼이 노출된다', 이름칸 && 체크 && 저장, true);
  });
});
