import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  탭화면으로,
} from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 둘러보기화면 } from './pages/explore.page.js';

const UI_EXPLORE_002 = defineCase({
  tcId: 'MDA-UI-EXPLORE-002',
  name: '[게시물] 탭이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});
export const procedure = defineProcedure({
  procId: 'MDA-TP-152',
  name: '둘러보기 탭을 하나씩 눌러 안내 문구와 목록을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_EXPLORE_002],
});

test(procedure, async ({ driver }) => {
  const 둘러보기 = new 둘러보기화면(driver);
  const 둘러보기열기 = async (): Promise<void> => {
    await 탭화면으로(driver);
    await 둘러보기.열기();
  };

  await test.cleanup('치울 것 없음(둘러보기 탭을 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_EXPLORE_002, async () => {
    await test.step('[둘러보기] 탭 진입', async () => {
      await 둘러보기열기();
      await verify('[둘러보기] 화면이 노출된다', await 둘러보기.떴나(), true, { blocker: true });
      await verify('[게시물] 탭이 노출된다', await 둘러보기.탭보이나('게시물'), true);
      await verify('[해시태그] 탭이 노출된다', await 둘러보기.탭보이나('해시태그'), true);
      await verify('[소식] 탭이 노출된다', await 둘러보기.탭보이나('소식'), true);
      await verify('[추천] 탭이 노출된다', await 둘러보기.탭보이나('추천'), true);
    });
  });
});
