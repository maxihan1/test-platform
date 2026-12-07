import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 작은그림 } from './helpers/media-file.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PREF-006',
  name: '대체 텍스트 없는 이미지 첨부 후 [게시] 선택 시 "대체 텍스트를 추가할까요?" 창 없이 게시된다',
  precondition: ['대체 텍스트 경고를 끈 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 설정 = new 환경설정화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('대체 텍스트 경고 끄기', async () => {
    await 설정.열기('외관');
    await 설정.확인칸('대체텍스트가 없는 미디어를 포함하여 게시하기 전 경고').uncheck();
    await 설정.저장하기();
    await verify('대체 텍스트 경고가 꺼진다', await 설정.켜짐(설정.확인칸('대체텍스트가 없는 미디어를 포함하여 게시하기 전 경고')), false, { blocker: true });
  });

  await test.step('대체 텍스트 없는 이미지 첨부 후 [게시] 선택', async () => {
    await 웹.홈열기();
    const 게시됨 = await 웹.그림붙여게시(작은그림(), 'MDW-FN-PREF-006 대체 텍스트 없는 그림');
    const 창없음 = await verify('대체 텍스트 확인 창이 노출되지 않는다', await 웹.문구보임('대체 텍스트를 추가할까요?'), false);
    const 게시 = await verify('게시된다', 게시됨, true);
    await verify('"대체 텍스트를 추가할까요?" 창 없이 게시된다', 창없음 && 게시, true);
  });
});
