import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치하기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-040',
  name: '그 계정 상세 화면 진입 시 조치 버튼 대신 "계정이 정지되었습니다, 그리고" 로 시작하는 안내가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 정지된 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('정지된 신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 계정조치하기(page, 계정.번호, 'suspend');
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정 상세 화면 진입', async () => {
      const 번호 = 계정?.번호 ?? '';
      await 상세.열기(번호);
      const 경고없음 = await verify('조치 버튼 [경고]가 노출되지 않는다', await 상세.조치('경고').isVisible(), false);
      const 동결없음 = await verify('조치 버튼 [동결]이 노출되지 않는다', await 상세.조치('동결').isVisible(), false);
      const 민감함없음 = await verify('조치 버튼 [민감함 강제]가 노출되지 않는다', await 상세.조치('민감함 강제').isVisible(), false);
      const 제한없음 = await verify('조치 버튼 [제한]이 노출되지 않는다', await 상세.조치('제한').isVisible(), false);
      const 정지없음 = await verify('조치 버튼 [정지]가 노출되지 않는다', await 상세.조치('정지').isVisible(), false);
      const 버튼없음 = 경고없음 && 동결없음 && 민감함없음 && 제한없음 && 정지없음;
      const 안내 = await verify('"계정이 정지되었습니다, 그리고" 로 시작하는 안내가 노출된다', await 상세.정지안내.isVisible(), true);
      await verify('조치 버튼 대신 "계정이 정지되었습니다, 그리고" 로 시작하는 안내가 노출된다', 버튼없음 && 안내, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
