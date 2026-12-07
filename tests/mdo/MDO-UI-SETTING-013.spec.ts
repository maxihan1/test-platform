import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정발견하기화면 } from './pages/settings-discovery.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-013',
  name: '[유행 활성화] · [사전 리뷰 없이 트렌드에 오르는 것을 허용] 과 [추천하지 않음] 배지가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정발견하기화면(page);

  await test.step('서버 설정 발견하기 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    const 확인1 = await verify('[유행 활성화] 체크박스가 노출된다', await 화면.유행활성화체크.isVisible(), true);
    const 확인2 = await verify('[사전 리뷰 없이 트렌드에 오르는 것을 허용] 체크박스가 노출된다', await 화면.사전리뷰없이체크.isVisible(), true);
    const 확인3 = await verify('[추천하지 않음] 배지가 노출된다', await 화면.추천하지않음배지.isVisible(), true);
    await verify('[유행 활성화] · [사전 리뷰 없이 트렌드에 오르는 것을 허용] 과 [추천하지 않음] 배지가 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
