import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NOTI-004',
  name: '조건 [나를 팔로우하지 않는 사람들] 등 6개마다 [허용] · [필터] · [무시] 선택지가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);

  await test.step('일반 회원 로그인 후 [알림] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 알림.열기();
    await verify('[알림] 머리말 설정 버튼이 노출된다', await 알림.설정버튼.isVisible(), true, { blocker: true });
  });

  await test.step('알림 조건 설정 진입', async () => {
    await 알림.설정열기();
    await 알림.조건선택지열기('내가 팔로우하지 않는 사람들');
    const 조건1 = await verify('조건 [내가 팔로우하지 않는 사람들]에 [허용] · [필터] · [무시] 선택지가 노출된다', await 알림.선택지이름들(), '허용, 필터, 무시');
    await 알림.선택지닫기();
    await 알림.조건선택지열기('나를 팔로우하지 않는 사람들');
    const 조건2 = await verify('조건 [나를 팔로우하지 않는 사람들]에 [허용] · [필터] · [무시] 선택지가 노출된다', await 알림.선택지이름들(), '허용, 필터, 무시');
    await 알림.선택지닫기();
    await 알림.조건선택지열기('새 계정');
    const 조건3 = await verify('조건 [새 계정]에 [허용] · [필터] · [무시] 선택지가 노출된다', await 알림.선택지이름들(), '허용, 필터, 무시');
    await 알림.선택지닫기();
    await 알림.조건선택지열기('청하지 않은 개인 멘션');
    const 조건4 = await verify('조건 [청하지 않은 개인 멘션]에 [허용] · [필터] · [무시] 선택지가 노출된다', await 알림.선택지이름들(), '허용, 필터, 무시');
    await 알림.선택지닫기();
    await 알림.조건선택지열기('중재된 계정');
    const 조건5 = await verify('조건 [중재된 계정]에 [허용] · [필터] · [무시] 선택지가 노출된다', await 알림.선택지이름들(), '허용, 필터, 무시');
    await 알림.선택지닫기();
    await 알림.조건선택지열기('봇');
    const 조건6 = await verify('조건 [봇]에 [허용] · [필터] · [무시] 선택지가 노출된다', await 알림.선택지이름들(), '허용, 필터, 무시');
    await 알림.선택지닫기();
    await verify('조건 [나를 팔로우하지 않는 사람들] 등 6개마다 [허용] · [필터] · [무시] 선택지가 노출된다', 조건1 && 조건2 && 조건3 && 조건4 && 조건5 && 조건6, true);
  });
});
