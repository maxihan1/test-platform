import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정발견하기화면 } from './pages/settings-discovery.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-015',
  name: '검색엔진 인덱싱 · 통계 발행 · [연합된 서버들에게서 인증 필수] · [프로필 책자 활성화] · [랩스토돈 활성화] 항목이 노출된다',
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
    const 확인1 = await verify('검색엔진 인덱싱 항목이 노출된다', await 화면.검색엔진체크.isVisible(), true);
    const 확인2 = await verify('통계 발행 항목이 노출된다', await 화면.통계발행제목.isVisible(), true);
    const 확인3 = await verify('[연합된 서버들에게서 인증 필수] 항목이 노출된다', await 화면.연합인증체크.isVisible(), true);
    const 확인4 = await verify('[프로필 책자 활성화] 항목이 노출된다', await 화면.프로필책자체크.isVisible(), true);
    const 확인5 = await verify('[랩스토돈 활성화] 항목이 노출된다', await 화면.랩스토돈체크.isVisible(), true);
    await verify('검색엔진 인덱싱 · 통계 발행 · [연합된 서버들에게서 인증 필수] · [프로필 책자 활성화] · [랩스토돈 활성화] 항목이 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5, true);
  });
});
