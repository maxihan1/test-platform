import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFEDIT-003',
  name: '머리말 "프로필 편집" · [완료]와 [필드 추가] · "팔로워와 팔로잉 보여주기" · "자동화된 계정"이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 편집 = new 프로필편집화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('내 사용자명을 읽는다', (await 내사용자명(page)).length > 0, true, { blocker: true });
  });

  await test.step('[프로필 편집] 화면 진입 후 [사용자 지정] 선택', async () => {
    await 편집.열기();
    const 제목 = await verify('머리말 "프로필 편집"이 노출된다', await 편집.제목.isVisible(), true);
    const 완료 = await verify('[완료] 버튼이 노출된다', await 편집.완료.isVisible(), true);
    const 필드 = await verify('[필드 추가] 버튼이 노출된다', await 편집.필드추가.isVisible(), true);
    const 자동 = await verify('"자동화된 계정"이 노출된다', await 편집.자동화글.isVisible(), true);
    await 편집.표시설정열기();
    const 팔로워 = await verify('"팔로워와 팔로잉 보여주기"가 노출된다', await 편집.창문구('팔로워와 팔로잉 보여주기').isVisible(), true);
    await verify('머리말 "프로필 편집" · [완료]와 [필드 추가] · "팔로워와 팔로잉 보여주기" · "자동화된 계정"이 노출된다', 제목 && 완료 && 필드 && 팔로워 && 자동, true);
  });
});
