import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정가입화면 } from './pages/settings-registrations.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-010',
  name: '[누가 가입할 수 있는지] 선택지 [누구나 가입 할 수 있음] · [가입하려면 승인이 필요함] · [아무도 가입 할 수 없음] 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정가입화면(page);

  await test.step('서버 설정 가입 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    const 확인1 = await verify('[누가 가입할 수 있는지] [누구나 가입 할 수 있음] 선택지가 노출된다', (await 화면.선택지글(화면.가입방식선택)).includes('누구나 가입 할 수 있음'), true);
    const 확인2 = await verify('[누가 가입할 수 있는지] [가입하려면 승인이 필요함] 선택지가 노출된다', (await 화면.선택지글(화면.가입방식선택)).includes('가입하려면 승인이 필요함'), true);
    const 확인3 = await verify('[누가 가입할 수 있는지] [아무도 가입 할 수 없음] 선택지가 노출된다', (await 화면.선택지글(화면.가입방식선택)).includes('아무도 가입 할 수 없음'), true);
    await verify('[누가 가입할 수 있는지] 선택지 [누구나 가입 할 수 있음] · [가입하려면 승인이 필요함] · [아무도 가입 할 수 없음] 이 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
