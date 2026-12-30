import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 표식 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 부스트취소, 부스트하기 } from './helpers/post-data.helper.js';
import { 설정바꾸기 } from './helpers/settings-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import type { Page } from '@playwright/test';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-BOOST-013',
  name: '홈에 있는 글을 두 번째 사용자가 부스트 시 [홈]에 그 글이 부스트로 다시 표시되지 않는다',
  precondition: ['부스트 그룹화가 켜진 일반 회원 로그인 상태', '홈에 있는 공개 글 1건'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글자 = 표식('MDW-FN-BOOST-013');
  let 둘째: Page | undefined;
  let 글번호 = '';
  let 이전: Record<string, string> = {};

  try {
    await test.step('부스트 그룹화를 켜고 홈에 있는 글 확인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      이전 = await 설정바꾸기(page, '/settings/preferences/other', { 'user[settings_attributes][aggregate_reblogs]': '1' });
      글번호 = (await 글올리기(page, 글자)).id;
      await 화면.열기();
      const 노출 = await 화면.홈글들.글(글자).답장.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('홈에 그 글이 노출된다', 노출, true, { blocker: true });
    });

    await test.step('홈에 있는 글을 두 번째 사용자가 부스트', async () => {
      둘째 = await 다른계정새창(page, params.user2Id, params.user2Password);
      await 부스트하기(둘째, 글번호);
      await 화면.열기();
      await 화면.홈글들.글(글자).답장.waitFor();
      const 보임 = await 화면.홈글카드문구(글자, 'qa_user2 님이 부스트했습니다').waitFor({ timeout: 8_000 }).then(() => true, () => false);
      await verify('[홈]에 그 글이 부스트로 다시 표시되지 않는다', 보임, false);
    });
  } finally {
    if (둘째 && 글번호) await 부스트취소(둘째, 글번호);
    if (둘째) await 둘째.context().close();
    if (글번호) await 글지우기(page, 글번호);
    const 원래 = 이전['user[settings_attributes][aggregate_reblogs]'];
    if (원래 !== undefined && 원래 !== '1') await 설정바꾸기(page, '/settings/preferences/other', { 'user[settings_attributes][aggregate_reblogs]': 원래 });
  }
});
