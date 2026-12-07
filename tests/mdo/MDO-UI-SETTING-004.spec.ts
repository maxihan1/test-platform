import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정브랜딩화면 } from './pages/settings-branding.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-004',
  name: '[새 방문자를 위한 랜딩 페이지] 선택지 [정보 페이지] · [로컬 실시간 피드] · [개요] · [유행중] 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정브랜딩화면(page);

  await test.step('서버 설정 브랜딩 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    const 확인1 = await verify('[정보 페이지] 선택지가 노출된다', await 화면.랜딩선택지('정보 페이지').isVisible(), true);
    const 확인2 = await verify('[로컬 실시간 피드] 선택지가 노출된다', await 화면.랜딩선택지('로컬 실시간 피드').isVisible(), true);
    const 확인3 = await verify('[개요] 선택지가 노출된다', await 화면.랜딩선택지('개요').isVisible(), true);
    const 확인4 = await verify('[유행중] 선택지가 노출된다', await 화면.랜딩선택지('유행중').isVisible(), true);
    await verify('[새 방문자를 위한 랜딩 페이지] 선택지 [정보 페이지] · [로컬 실시간 피드] · [개요] · [유행중] 이 노출된다', 확인1 && 확인2 && 확인3 && 확인4, true);
  });
});
