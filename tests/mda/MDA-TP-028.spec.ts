import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정설정열기, 새게시물새로열기, 홈첫화면으로 } from './helpers/compose.helper.js';
import { 게시기본값되돌리기, 게시기본값열기 } from './helpers/post-history.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 선택창항목보이나, 설정값고르기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정설정화면 } from './pages/account-settings.page.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 언어선택창 } from './pages/language-sheet.page.js';
import { 게시기본값화면 } from './pages/post-defaults.page.js';

const UI_POSTDEF_001 = defineCase({
  tcId: 'MDA-UI-POSTDEF-001',
  name: '"이러한 설정은 게시물을 올릴 때 기본값으로 사용될 것이지만, 작성기 내에서 게시물별로 편집할 수 있습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const UI_POSTDEF_002 = defineCase({
  tcId: 'MDA-UI-POSTDEF-002',
  name: '"공개" 항목이 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [게시 기본값] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_POSTDEF_003 = defineCase({
  tcId: 'MDA-UI-POSTDEF-003',
  name: '"모든 사용자" 항목이 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [게시 기본값] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_POSTDEF_004 = defineCase({
  tcId: 'MDA-UI-POSTDEF-004',
  name: '언어 목록이 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [게시 기본값] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_POSTDEF_001 = defineCase({
  tcId: 'MDA-FN-POSTDEF-001',
  name: '[게시 기본값] 화면 [게시 범위]에서 "팔로워" 선택 시 [인용 가능한 사용자] 항목이 비활성화된다',
  platforms: ['android'],
  techniques: ['상태 전이'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [게시 기본값] 화면; 게시 범위 "공개" 상태'],
  params: z.object({}),
  expected: null,
});

const FN_POSTDEF_002 = defineCase({
  tcId: 'MDA-FN-POSTDEF-002',
  name: '[게시 기본값] 화면 잠긴 [인용 가능한 사용자] 항목 선택 시 인용 선택지 목록이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [게시 기본값] 화면; 게시 범위 "팔로워" 상태'],
  techniques: ['상태 전이'],
  params: z.object({}),
  expected: null,
});

const FN_POSTDEF_003 = defineCase({
  tcId: 'MDA-FN-POSTDEF-003',
  name: '[게시 기본값] 화면 [게시 범위]에서 "제한적 공개" 선택 후 화면 나가기 시 다시 진입한 [게시 기본값] 화면 [게시 범위]에 "제한적 공개"가 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [게시 기본값] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_058 = defineCase({
  tcId: 'MDA-FN-COMPOSE-058',
  name: '[새 게시물] 화면 [새 게시물] 화면 진입 시 공개 범위 버튼에 "팔로워"가 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 게시 기본값 게시 범위 "팔로워" 저장 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-028',
  name: '게시 기본값 — 기본값 화면을 보고 게시 범위를 바꿔 새 글에 반영되는지 본다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_POSTDEF_001, UI_POSTDEF_002, UI_POSTDEF_003, UI_POSTDEF_004, FN_POSTDEF_001, FN_POSTDEF_002, FN_POSTDEF_003, FN_COMPOSE_058],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 기본값 = new 게시기본값화면(driver);
  const 언어창 = new 언어선택창(driver);
  const 글쓰기 = new 글쓰기화면(driver);
  const 인용줄 = '인용 가능한 사용자';
  const 인용줄눌러선택창떴나 = async (): Promise<boolean> => {
    await 기본값.항목누르기(인용줄);
    const 창떴다 = await 선택창항목보이나(driver, '모든 사용자', 3_000);
    if (창떴다) await driver.back();
    return 창떴다;
  };

  await test.cleanup('게시 기본값의 게시 범위 "공개" · 인용 가능한 사용자 "모든 사용자"로 되돌리기', async () => {
    await 게시기본값되돌리기(driver);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_POSTDEF_001, async () => {
    await test.step('[게시 기본값] 화면 진입', async () => {
      await 계정설정열기(driver);
      await new 계정설정화면(driver).게시기본값열기();
      await verify('[게시 기본값] 화면이 노출된다', await 기본값.떴나(), true, { blocker: true });
      await verify(
        '"이러한 설정은 게시물을 올릴 때 기본값으로 사용될 것이지만, 작성기 내에서 게시물별로 편집할 수 있습니다." 문구가 노출된다',
        await 기본값.안내읽기(),
        '이러한 설정은 게시물을 올릴 때 기본값으로 사용될 것이지만, 작성기 내에서 게시물별로 편집할 수 있습니다.',
      );
    });
  });

  await test.case(UI_POSTDEF_002, async () => {
    await test.step('[게시 범위] 메뉴 진입', async () => {
      await 게시기본값열기(driver);
      await verify('[게시 기본값] 화면이 노출된다', await 기본값.떴나(), true, { blocker: true });
      await 기본값.항목누르기('게시 범위');
      await verify('"공개" 항목이 노출된다', await 선택창항목보이나(driver, '공개'), true);
      await verify('"제한적 공개" 항목이 노출된다', await 선택창항목보이나(driver, '제한적 공개'), true);
      await verify('"팔로워" 항목이 노출된다', await 선택창항목보이나(driver, '팔로워'), true);
      await driver.back();
    });
  });

  await test.case(UI_POSTDEF_003, async () => {
    await test.step('[인용 가능한 사용자] 메뉴 진입', async () => {
      await 게시기본값열기(driver);
      await 설정값고르기(driver, '게시 범위', '공개');
      await verify('[게시 기본값] 화면이 노출된다', await 기본값.떴나(), true, { blocker: true });
      await 기본값.항목누르기(인용줄);
      await verify('"모든 사용자" 항목이 노출된다', await 선택창항목보이나(driver, '모든 사용자'), true);
      await verify('"팔로워만" 항목이 노출된다', await 선택창항목보이나(driver, '팔로워만'), true);
      await verify('"본인만" 항목이 노출된다', await 선택창항목보이나(driver, '본인만'), true);
      await driver.back();
    });
  });

  await test.case(UI_POSTDEF_004, async () => {
    await test.step('[게시 언어] 메뉴 진입', async () => {
      if (!(await 기본값.떴나(5_000))) {
        await driver.back();
        await 계정설정열기(driver);
        await new 계정설정화면(driver).게시기본값열기();
      }
      await verify('[게시 기본값] 화면이 노출된다', await 기본값.떴나(), true, { blocker: true });
      await 기본값.항목누르기('게시 언어');
      await verify('언어 목록이 표시된다', (await 언어창.전체언어들읽기()).length > 0, true);
      await verify('[취소] 버튼이 노출된다', await 언어창.취소보이나(), true);
      if (await 언어창.취소보이나()) await 언어창.취소누르기();
    });
  });

  await test.case(FN_POSTDEF_001, async () => {
    await test.step('게시 범위 "공개" 상태로 맞추기', async () => {
      await 게시기본값열기(driver);
      await 설정값고르기(driver, '게시 범위', '공개');
    });
    await test.step('[게시 범위]에서 "팔로워" 선택', async () => {
      await verify('[게시 기본값] 화면 [게시 범위]에 "공개"가 표시된다', await 기본값.항목값읽기('게시 범위'), '공개', { blocker: true });
      await 설정값고르기(driver, '게시 범위', '팔로워');
      await verify('[인용 가능한 사용자] 항목이 비활성화된다', await 인용줄눌러선택창떴나(), false);
    });
  });

  await test.case(FN_POSTDEF_002, async () => {
    await test.step('게시 범위 "팔로워" 상태로 맞추기', async () => {
      await 게시기본값열기(driver);
      await 설정값고르기(driver, '게시 범위', '팔로워');
    });
    await test.step('잠긴 [인용 가능한 사용자] 항목 선택', async () => {
      await verify('[게시 기본값] 화면 [게시 범위]에 "팔로워"가 표시된다', await 기본값.항목값읽기('게시 범위'), '팔로워', { blocker: true });
      await 기본값.항목누르기(인용줄);
      const 목록떴다 = await 선택창항목보이나(driver, '모든 사용자', 3_000);
      await verify('인용 선택지 목록이 노출되지 않는다', 목록떴다, false);
      if (목록떴다) await driver.back();
    });
  });

  await test.case(FN_POSTDEF_003, async () => {
    await test.step('[게시 범위]에서 "제한적 공개" 선택 후 화면 나가기', async () => {
      await 게시기본값열기(driver);
      await verify('[게시 기본값] 화면이 노출된다', await 기본값.떴나(), true, { blocker: true });
      await 설정값고르기(driver, '게시 범위', '제한적 공개');
      await driver.back();
      await 게시기본값열기(driver);
      await verify('다시 진입한 [게시 기본값] 화면 [게시 범위]에 "제한적 공개"가 표시된다', await 기본값.항목값읽기('게시 범위'), '제한적 공개');
    });
  });

  await test.case(FN_COMPOSE_058, async () => {
    await test.step('게시 기본값 게시 범위를 "팔로워"로 저장', async () => {
      await 게시기본값열기(driver);
      await 설정값고르기(driver, '게시 범위', '팔로워');
      await driver.back();
    });
    await test.step('[새 게시물] 화면 진입', async () => {
      await 홈첫화면으로(driver);
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('공개 범위 버튼에 "팔로워"가 표시된다', (await 글쓰기.공개범위읽기()).includes('팔로워'), true);
      await 글쓰기.뒤로가기();
    });
  });
});
