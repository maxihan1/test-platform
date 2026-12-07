import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-MUTE-003',
  name: '기간 [내가 뮤트를 해제하기 전까지] · [6 시간] · [24 시간] · [7 일] · [30 일]과 체크된 [알림에서 숨기기]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기('hana_photo');
    await 화면.메뉴로확인창열기('계정 뮤트');
    await verify('[옵션 보기] 버튼이 노출된다', await 나타났나(화면.뜬창.버튼('옵션 보기')), true, { blocker: true });
  });

  await test.step('뮤트 창 [옵션 보기] 선택', async () => {
    await 화면.뮤트옵션보기();
    const 해제전 = await verify('[내가 뮤트를 해제하기 전까지]가 노출된다', await 화면.뮤트옵션('내가 뮤트를 해제하기 전까지').isVisible(), true);
    const 여섯 = await verify('[6 시간]이 노출된다', await 화면.뮤트옵션('6 시간').isVisible(), true);
    const 하루 = await verify('[24 시간]이 노출된다', await 화면.뮤트옵션('24 시간').isVisible(), true);
    const 일주 = await verify('[7 일]이 노출된다', await 화면.뮤트옵션('7 일').isVisible(), true);
    const 한달 = await verify('[30 일]이 노출된다', await 화면.뮤트옵션('30 일').isVisible(), true);
    const 숨기기 = await verify('[알림에서 숨기기]가 체크되어 노출된다', await 화면.알림숨기기.isChecked(), true);
    await verify('기간 [내가 뮤트를 해제하기 전까지] · [6 시간] · [24 시간] · [7 일] · [30 일]과 체크된 [알림에서 숨기기]가 노출된다', 해제전 && 여섯 && 하루 && 일주 && 한달 && 숨기기, true);
  });
});
