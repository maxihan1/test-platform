import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정정보화면 } from './pages/settings-about.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-006',
  name: '[도메인 차단 보여주기] 선택지 [아무에게도 안 함] · [로그인 한 사용자에게] · [모두에게] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정정보화면(page);

  await test.step('서버 설정 정보 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    const 확인1 = await verify('[도메인 차단 보여주기] [아무에게도 안 함] 선택지가 노출된다', (await 화면.선택지글(화면.도메인차단보여주기)).includes('아무에게도 안 함'), true);
    const 확인2 = await verify('[도메인 차단 보여주기] [로그인 한 사용자에게] 선택지가 노출된다', (await 화면.선택지글(화면.도메인차단보여주기)).includes('로그인 한 사용자에게'), true);
    const 확인3 = await verify('[도메인 차단 보여주기] [모두에게] 선택지가 노출된다', (await 화면.선택지글(화면.도메인차단보여주기)).includes('모두에게'), true);
    await verify('[도메인 차단 보여주기] 선택지 [아무에게도 안 함] · [로그인 한 사용자에게] · [모두에게] 가 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
