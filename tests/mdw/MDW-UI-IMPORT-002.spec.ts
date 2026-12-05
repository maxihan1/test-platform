import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 가져오기화면 } from './pages/imports.page.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-IMPORT-002',
  name: '최근의 가져오기 표에 "가져오기 유형" · "상태" · "가져옴" · "시작 시각" · "실패"가 노출된다',
  precondition: ['가져오기 기록이 있는 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 가져오기화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('팔로잉 목록 가져오기', async () => {
    await 화면.열기();
    await 화면.올리고결과기다리기('following', { name: 'following.csv', mimeType: 'text/csv', buffer: Buffer.from('Account address,Show boosts,Notify on new posts,Languages\nminjun_dev@mastodon.maxihan.com,true,false,\n') });
    await 화면.확인누르기();
    await verify('최근의 가져오기 표가 노출된다', await 화면.최근표.isVisible(), true, { blocker: true });
  });

  await test.step('/settings/imports 진입', async () => {
    await 화면.열기();
    const 유형 = await verify('"가져오기 유형"이 노출된다', await 화면.표머리('가져오기 유형').isVisible(), true);
    const 상태 = await verify('"상태"가 노출된다', await 화면.표머리('상태').isVisible(), true);
    const 가져옴 = await verify('"가져옴"이 노출된다', await 화면.표머리('가져옴').isVisible(), true);
    const 시각 = await verify('"시작 시각"이 노출된다', await 화면.표머리('시작 시각').isVisible(), true);
    const 실패 = await verify('"실패"가 노출된다', await 화면.표머리('실패').isVisible(), true);
    await verify('최근의 가져오기 표에 "가져오기 유형" · "상태" · "가져옴" · "시작 시각" · "실패"가 노출된다', 유형 && 상태 && 가져옴 && 시각 && 실패, true);
  });
});
