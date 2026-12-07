import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 도메인차단추가화면 } from './pages/domain-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-FED-009',
  name: '[심각도] 선택지 [없음] · [제한] · [정지] 가 노출되고 [제한]이 선택되어 있다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 도메인차단추가화면(page);

  await test.step('새로운 도메인 차단 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[새로운 도메인 차단] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '새로운 도메인 차단', { blocker: true });
    const 확인1 = await verify('[심각도] 선택지 [없음] · [제한] · [정지] 가 노출된다', (await 화면.선택지들()).split(', ').sort().join(', '), ['없음', '제한', '정지'].sort().join(', '));
    const 확인2 = await verify('[제한]이 선택되어 있다', await 화면.선택된심각도(), '제한');
    await verify('[심각도] 선택지 [없음] · [제한] · [정지] 가 노출되고 [제한]이 선택되어 있다', 확인1 && 확인2, true);
  });
});
