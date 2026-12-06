import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정관계화면 } from './pages/account-relationships.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-025',
  name: '[위치] 필터 [전체] · [로컬] · [리모트] 와 [관계] 필터 [팔로잉] · [팔로워] · [상호 팔로우] · [초대함] 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정관계화면(page);

  await test.step('qa_user2 관계 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기(await 계정번호찾기(page, params.대상아이디));
    await verify('"qa_user2의 관계" 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), `${params.대상아이디}의 관계`, { blocker: true });
    const 위치1 = await verify('[위치] 필터 [전체]이 노출된다', await 화면.필터('전체').isVisible(), true);
    const 위치2 = await verify('[위치] 필터 [로컬]이 노출된다', await 화면.필터('로컬').isVisible(), true);
    const 위치3 = await verify('[위치] 필터 [리모트]이 노출된다', await 화면.필터('리모트').isVisible(), true);
    const 관계1 = await verify('[관계] 필터 [팔로잉]이 노출된다', await 화면.필터('팔로잉').isVisible(), true);
    const 관계2 = await verify('[관계] 필터 [팔로워]이 노출된다', await 화면.필터('팔로워').isVisible(), true);
    const 관계3 = await verify('[관계] 필터 [상호 팔로우]이 노출된다', await 화면.필터('상호 팔로우').isVisible(), true);
    const 관계4 = await verify('[관계] 필터 [초대함]이 노출된다', await 화면.필터('초대함').isVisible(), true);
    await verify('[위치] 필터 [전체] · [로컬] · [리모트] 와 [관계] 필터 [팔로잉] · [팔로워] · [상호 팔로우] · [초대함] 이 노출된다', 위치1 && 위치2 && 위치3 && 관계1 && 관계2 && 관계3 && 관계4, true);
  });
});
