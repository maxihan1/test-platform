import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 저장된리모트계정 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 조치화면 } from './pages/account-action.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACTION-007',
  name: '유형 라디오에 [민감함] · [제한] · [정지]만 노출된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태', '리모트 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 조치 = new 조치화면(page);
  let 계정: { 번호: string; 도메인: string } | undefined;

  await test.step('이 서버에 저장된 리모트 계정 확인', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    계정 = await 저장된리모트계정(page);
    await verify('리모트 계정이 있다', 계정.도메인.length > 0, true, { blocker: true });
  });

  await test.step('리모트 계정 조치 취하기 화면 진입', async () => {
    if (계정 === undefined) throw new Error('리모트 계정이 없다');
    await 조치.열기(계정.번호);
    await verify('유형 라디오에 [민감함] · [제한] · [정지]만 노출된다', (await 조치.유형이름들()).join(' · '), '민감함 · 제한 · 정지');
  });
});
