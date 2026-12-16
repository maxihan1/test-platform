import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 홈피드로돌아가기 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';

const UI_HOME_009 = defineCase({
  tcId: 'MDA-UI-HOME-009',
  name: '홈 목록에 글이 0건 표시된다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태; 팔로우 0명; [홈] 화면'],
  params: z.object({
    loginId: z.string().describe('빈 계정 아이디').optional().meta({ secret: true, account: '빈 계정' }),
    loginPassword: z.string().describe('빈 계정 비밀번호').optional().meta({ secret: true, account: '빈 계정' }),
  }),
  expected: null,
});

const UI_HOME_004 = defineCase({
  tcId: 'MDA-UI-HOME-004',
  name: '"목록으로 홈 피드를 관리하세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태; 목록 0건; 홈 드롭다운 [목록] 하위 펼침 상태'],
  params: z.object({}),
  expected: null,
});

const UI_HOME_006 = defineCase({
  tcId: 'MDA-UI-HOME-006',
  name: '"해시태그를 팔로우해서 관심사 따라잡기" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태; 팔로우 해시태그 0건; 홈 드롭다운 [팔로우 중인 해시태그] 하위 펼침 상태'],
  params: z.object({}),
  expected: null,
});

const UI_HOME_010 = defineCase({
  tcId: 'MDA-UI-HOME-010',
  name: '빈 화면 안내 문구가 노출된다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태; 팔로우 0명; [홈] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-117',
  name: '빈 계정으로 홈과 드롭다운 하위의 빈 안내를 본다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_HOME_009, UI_HOME_004, UI_HOME_006, UI_HOME_010],
});

test(procedure, async ({ driver }) => {
  const 홈 = new 홈화면(driver);

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_HOME_009, async () => {
    await test.step('빈 계정 [홈] 화면 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.빈안내읽기();
      await verify('홈 목록에 글이 0건 표시된다', (await 홈.보이는본문들()).length, 0);
    });
  });

  await test.case(UI_HOME_004, async () => {
    await test.step('빈 계정 드롭다운 [목록] 하위 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.드롭다운열기();
      await 홈.드롭다운항목누르기('목록');
      await verify('"목록으로 홈 피드를 관리하세요" 문구가 노출된다', await 홈.드롭다운항목보이나('목록으로 홈 피드를 관리하세요', 10_000), true);
      await verify('"여기에 당신의 제목이 나타납니다" 문구가 노출된다', await 홈.드롭다운항목보이나('여기에 당신의 제목이 나타납니다'), true);
    });
  });

  await test.case(UI_HOME_006, async () => {
    await test.step('빈 계정 드롭다운 [팔로우 중인 해시태그] 하위 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.드롭다운열기();
      await 홈.드롭다운항목누르기('팔로우 중인 해시태그');
      await verify('"해시태그를 팔로우해서 관심사 따라잡기" 문구가 노출된다', await 홈.드롭다운항목보이나('해시태그를 팔로우해서 관심사 따라잡기', 10_000), true);
      await verify('"팔로우중인 사람들이 여기 나타날 것입니다" 문구가 노출된다', await 홈.드롭다운항목보이나('팔로우중인 사람들이 여기 나타날 것입니다'), true);
    });
  });

  await test.case(UI_HOME_010, async () => {
    await test.step('빈 계정 홈 빈 화면 영역 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('빈 화면 안내 문구가 노출된다', (await 홈.빈안내읽기()) !== '', true);
    });
  });
});
