import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이용약관화면 } from './pages/terms-of-service.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TOS-002',
  name: '이용 약관 화면 진입 시 "현재 설정된 이용약관이 없습니다." 로 시작하는 안내와 [직접 사용] · [템플릿 사용] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 게시된 이용 약관 0건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이용약관화면(page);

  await test.step('이용 약관 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[이용 약관] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '이용 약관', { blocker: true });
    const 확인1 = await verify('"현재 설정된 이용약관이 없습니다." 로 시작하는 안내가 노출된다', await 화면.없음안내.isVisible(), true);
    const 확인2 = await verify('[직접 사용] 버튼이 노출된다', await 화면.직접사용.isVisible(), true);
    const 확인3 = await verify('[템플릿 사용] 버튼이 노출된다', await 화면.템플릿사용.isVisible(), true);
    await verify('"현재 설정된 이용약관이 없습니다." 로 시작하는 안내와 [직접 사용] · [템플릿 사용] 버튼이 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
