import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 해시태그줄메뉴열기 } from './helpers/noti-profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 사람최근글 } from './helpers/mastodon-api.helper.js';
import { 뜨는메뉴항목누르기, 확인창글보이나 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 해시태그관리화면 } from './pages/hashtag-manage.page.js';
import { 홈화면 } from './pages/home.page.js';

const FN_HASHTAG_002 = defineCase({
  tcId: 'MDA-FN-HASHTAG-002',
  name: '하단 홈 탭 진입 시 홈 타임라인에 시드 cafe_moon 의 #카페 글이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 #카페 팔로우 상태', '시드 cafe_moon #카페 공개 글 1건'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_HASHTAG_007 = defineCase({
  tcId: 'MDA-UI-HASHTAG-007',
  name: '"#카페 님을 언팔로우 할까요?" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 #카페 팔로우 상태', '[해시태그 관리] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-219',
  name: '팔로우한 #카페 글이 홈에 들어오는지 보고 해시태그 관리에서 해제 확인 창을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_HASHTAG_002, UI_HASHTAG_007],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 관리 = new 해시태그관리화면(driver);

  const 관리화면열기 = async (): Promise<void> => {
    await 홈.뒤로가며첫화면으로();
    await 홈.드롭다운열기();
    await 홈.드롭다운항목누르기('팔로우 중인 해시태그');
    await 홈.드롭다운항목누르기('해시태그 관리');
  };

  await test.cleanup('치울 것 없음(해제 확인 창은 [취소]로 닫아 #카페 팔로우를 그대로 둔다)', async () => {
    await Promise.resolve();
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await 홈.떴나(), true, { blocker: true });
  });

  await test.case(FN_HASHTAG_002, async () => {
    await test.step('홈 탭 진입', async () => {
      const 카페글있음 = (await 사람최근글(회원, 'cafe_moon')).some((g) => (g.content ?? '').includes('카페') && 'visibility' in g && g.visibility === 'public');
      await verify('시드 cafe_moon #카페 공개 글 1건', 카페글있음, true, { blocker: true });
      await 관리화면열기();
      await verify('일반 회원 #카페 팔로우 상태', (await 관리.태그이름들읽기()).includes('카페'), true, { blocker: true });
      await 홈.뒤로가며첫화면으로();
      await 홈.열기();
      await verify('홈 타임라인 [새 게시물] 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.당겨서새로고침();
      await verify('홈 타임라인에 시드 cafe_moon 의 #카페 글이 표시된다', await 홈.글뜰때까지('@cafe_moon', 15), true);
    });
  });

  await test.case(UI_HASHTAG_007, async () => {
    await test.step('"#카페" 줄 해제 버튼 선택', async () => {
      await 관리화면열기();
      await verify('[해시태그 관리] 화면', await 관리.떴나(), true, { blocker: true });
      await verify('일반 회원 #카페 팔로우 상태', (await 관리.태그이름들읽기()).includes('카페'), true, { blocker: true });
      await 해시태그줄메뉴열기(driver, '#카페');
      await 뜨는메뉴항목누르기(driver, '#카페 팔로우 해제');
      await verify('"#카페 님을 언팔로우 할까요?" 문구가 노출된다', await 확인창글보이나(driver, '#카페 님을 언팔로우 할까요?'), true);
      const 버튼들 = await 관리.창버튼들읽기();
      await verify('[팔로우 해제] 버튼이 노출된다', 버튼들.includes('팔로우 해제'), true);
      await verify('[취소] 버튼이 노출된다', 버튼들.includes('취소'), true);
      await 관리.창버튼누르기('취소');
    });
  });
});
