import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정게시물상세화면 } from './pages/account-status-detail.page.js';
import { 계정게시물화면 } from './pages/account-statuses.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-032',
  name: '[작성자] · [애플리케이션] · [언어] · [리블로그] · [인용] · [좋아요] 줄이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 게시물 상세 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('게시물이 있는 로컬 계정 아이디').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 계정게시물화면(page);
  const 상세 = new 계정게시물상세화면(page);

  await test.step('qa_user2 게시물 상세 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 목록.열기(await 계정번호찾기(page, params.대상아이디));
    await 목록.첫글열기();
    await 상세.그려질때까지();
    await verify('[메타데이터] 제목이 노출된다', await 상세.제목('메타데이터').isVisible(), true, { blocker: true });
    const 작성자 = await verify('[작성자] 줄이 노출된다', await 상세.줄이름('작성자').isVisible(), true);
    const 애플리케이션 = await verify('[애플리케이션] 줄이 노출된다', await 상세.줄이름('애플리케이션').isVisible(), true);
    const 언어 = await verify('[언어] 줄이 노출된다', await 상세.줄이름('언어').isVisible(), true);
    const 리블로그 = await verify('[리블로그] 줄이 노출된다', await 상세.줄이름('리블로그').isVisible(), true);
    const 인용 = await verify('[인용] 줄이 노출된다', await 상세.줄이름('인용').isVisible(), true);
    const 좋아요 = await verify('[좋아요] 줄이 노출된다', await 상세.줄이름('좋아요').isVisible(), true);
    await verify('[작성자] · [애플리케이션] · [언어] · [리블로그] · [인용] · [좋아요] 줄이 노출된다', 작성자 && 애플리케이션 && 언어 && 리블로그 && 인용 && 좋아요, true);
  });
});
