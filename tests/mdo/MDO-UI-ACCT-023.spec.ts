import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정게시물상세화면 } from './pages/account-status-detail.page.js';
import { 계정게시물화면 } from './pages/account-statuses.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-023',
  name: '게시물 상세에 [버전 이력] · [메타데이터] · [공개 설정] 과 [게시물 열기] · [공개시점으로 보기] 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 계정 게시물 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정게시물화면(page);
  const 글상세 = new 계정게시물상세화면(page);

  await test.step('qa_user2 계정 게시물 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기(await 계정번호찾기(page, params.대상아이디));
    await 화면.그려질때까지();
    await verify('게시물 줄이 1건 이상 표시된다', (await 화면.표.줄들.count()) > 0, true, { blocker: true });
  });

  await test.step('게시물 행 선택', async () => {
    await 화면.첫글열기();
    await 글상세.그려질때까지();
    const 이력 = await verify('[버전 이력]이 노출된다', await 글상세.제목('버전 이력').isVisible(), true);
    const 메타 = await verify('[메타데이터]가 노출된다', await 글상세.제목('메타데이터').isVisible(), true);
    const 공개 = await verify('[공개 설정]이 노출된다', await 글상세.정보줄('공개 설정').isVisible(), true);
    const 열기 = await verify('[게시물 열기] 링크가 노출된다', await 글상세.링크('게시물 열기').isVisible(), true);
    const 공개보기 = await verify('[공개시점으로 보기] 링크가 노출된다', await 글상세.링크('공개시점으로 보기').isVisible(), true);
    await verify('게시물 상세에 [버전 이력] · [메타데이터] · [공개 설정] 과 [게시물 열기] · [공개시점으로 보기] 링크가 노출된다', 이력 && 메타 && 공개 && 열기 && 공개보기, true);
  });
});
