import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 밀며보일때까지, 사용자명 } from './helpers/app.helper.js';
import { 컬렉션메뉴열기, 컬렉션아래글읽기, 프로필컬렉션열기 } from './helpers/noti-profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 서버발견허용 } from './helpers/mastodon-api.helper.js';
import { 발견허용바꾸기, 컬렉션만들기, 컬렉션지우기 } from './helpers/prep-api.helper.js';
import { 앞글자요소누르기 } from './helpers/onboarding.helper.js';
import { 화면글자보이나 } from './helpers/post-history.helper.js';
import { 남의프로필열기, 뜨는메뉴항목보이나, 프로필글자까지굴리기, 확인창글보이나, 확인창취소누르기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_MEDIA_014 = defineCase({
  tcId: 'MDA-UI-MEDIA-014',
  name: '"Collections" 구간이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 컬렉션 "좋아하는 사진가"'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_MEDIA_015 = defineCase({
  tcId: 'MDA-UI-MEDIA-015',
  name: '컬렉션 구간에 [모두 보기] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 컬렉션 "좋아하는 사진가"'],
  params: z.object({}),
  expected: null,
});

const UI_MEDIA_016 = defineCase({
  tcId: 'MDA-UI-MEDIA-016',
  name: '"You’re featured in this collection" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자가 일반 회원을 넣은 컬렉션 1건'],
  params: z.object({}),
  expected: null,
});

const UI_MEDIA_018 = defineCase({
  tcId: 'MDA-UI-MEDIA-018',
  name: '"공유" 항목이 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(「~추가 옵션」가 15000ms 안에 안 보인다)',
  precondition: ['두 번째 사용자가 일반 회원을 넣은 컬렉션 1건', '두 번째 사용자 컬렉션 화면'],
  params: z.object({}),
  expected: null,
});

const UI_MEDIA_017 = defineCase({
  tcId: 'MDA-UI-MEDIA-017',
  name: '"Remove yourself from" 으로 시작하는 확인 창이 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(확인 팝업 [취소](button2) 버튼이 안 보인다)',
  precondition: ['두 번째 사용자가 일반 회원을 넣은 컬렉션 1건', '두 번째 사용자 컬렉션 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-236',
  name: '컬렉션 — 추천 탭 컬렉션 구간을 보고 두 번째 사용자 컬렉션에서 메뉴와 나를 빼는 창을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_MEDIA_014, UI_MEDIA_015, UI_MEDIA_016, UI_MEDIA_018, UI_MEDIA_017],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 프로필 = new 프로필화면(driver);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 내컬렉션 = '좋아하는 사진가';

  const 내추천탭열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 프로필.내프로필열기();
    await 밀며보일때까지(driver, 'scroller', '~추천', 6);
    await 프로필.탭누르기('추천');
  };
  const 둘째컬렉션열기 = async (): Promise<void> => {
    await 남의프로필열기(driver, 둘째이름);
    await verify('두 번째 사용자 [프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
    await 밀며보일때까지(driver, 'scroller', '~추천', 6);
    await 프로필.탭누르기('추천');
    await 프로필컬렉션열기(driver, `by @${둘째이름}`);
  };

  let 컬렉션번호 = '';
  let 처음발견허용: boolean | undefined;
  const 둘째컬렉션있게 = async (): Promise<string> => {
    if (컬렉션번호 !== '') return 컬렉션번호;
    처음발견허용 ??= await 서버발견허용(회원);
    await 발견허용바꾸기(회원, true);
    컬렉션번호 = await 컬렉션만들기(둘째, 'QA MDA-TP-236 컬렉션', [사용자명(회원.아이디)]);
    return 컬렉션번호;
  };

  await test.cleanup('두 번째 사용자가 만든 QA MDA-TP-236 컬렉션 삭제와 일반 회원 발견 가능 복원([Remove me] 확인 창은 취소한다)', async () => {
    if (컬렉션번호 !== '') await 컬렉션지우기(둘째, 컬렉션번호);
    if (처음발견허용 !== undefined) await 발견허용바꾸기(회원, 처음발견허용);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_MEDIA_014, async () => {
    await test.step('[추천] 탭 [Collections] 구간 진입', async () => {
      await 내추천탭열기();
      await verify('내 프로필 [추천] 탭이 선택된 상태로 표시된다', await 프로필.탭선택됐나('추천'), true, { blocker: true });
      await verify('일반 회원 컬렉션 "좋아하는 사진가"', await 프로필글자까지굴리기(driver, 내컬렉션), true, { blocker: true });
      await verify('"Collections" 구간이 노출된다', await 프로필글자까지굴리기(driver, 'Collections'), true);
      await verify('"좋아하는 사진가" 컬렉션 이름이 표시된다', await 프로필글자까지굴리기(driver, 내컬렉션), true);
      await verify('컬렉션 이름 아래에 "by @" 표시가 노출된다', (await 컬렉션아래글읽기(driver, 내컬렉션)).startsWith('by @'), true);
    });
  });

  await test.case(UI_MEDIA_015, async () => {
    await test.step('내 프로필 [추천] 탭 진입', async () => {
      await 내추천탭열기();
      await verify('내 프로필 [추천] 탭에 "Collections" 구간이 노출된다', await 프로필글자까지굴리기(driver, 'Collections'), true, { blocker: true });
      await verify('일반 회원 컬렉션 "좋아하는 사진가"', await 프로필글자까지굴리기(driver, 내컬렉션), true, { blocker: true });
      await verify('컬렉션 구간에 [모두 보기] 버튼이 노출되지 않는다', await 화면글자보이나(driver, '모두 보기', 3_000), false);
    });
  });

  await test.case(UI_MEDIA_016, async () => {
    await test.step('두 번째 사용자가 일반 회원을 넣은 컬렉션 만들기', async () => {
      await verify('두 번째 사용자가 일반 회원을 넣은 컬렉션 1건', (await 둘째컬렉션있게()) !== '', true, { blocker: true });
    });
    await test.step('두 번째 사용자 컬렉션 화면 진입', async () => {
      await 둘째컬렉션열기();
      await verify('두 번째 사용자 컬렉션 화면이 노출된다', await 화면글자보이나(driver, `by @${둘째이름}`), true, { blocker: true });
      await verify('"You’re featured in this collection" 문구가 노출된다', await 화면글자보이나(driver, 'You’re featured in this collection'), true);
      await verify('[Remove me] 버튼이 노출된다', await 화면글자보이나(driver, 'Remove me'), true);
    });
  });

  await test.case(UI_MEDIA_018, async () => {
    await test.step('두 번째 사용자 컬렉션 화면 다시 진입', async () => {
      await verify('두 번째 사용자가 일반 회원을 넣은 컬렉션 1건', (await 둘째컬렉션있게()) !== '', true, { blocker: true });
      await 둘째컬렉션열기();
      await verify('두 번째 사용자 컬렉션 화면', await 화면글자보이나(driver, `by @${둘째이름}`), true, { blocker: true });
    });
    await test.step('컬렉션 화면 [추가 옵션] 메뉴 진입', async () => {
      await 컬렉션메뉴열기(driver);
      await verify('"공유" 항목이 노출된다', await 뜨는메뉴항목보이나(driver, '공유'), true);
      await verify('"브라우저에서 열기" 항목이 노출된다', await 뜨는메뉴항목보이나(driver, '브라우저에서 열기'), true);
      await verify('"Report collection" 항목이 노출된다', await 뜨는메뉴항목보이나(driver, 'Report collection'), true);
      await verify('"Block account" 항목이 노출된다', await 뜨는메뉴항목보이나(driver, 'Block account'), true);
      await driver.back();
    });
  });

  await test.case(UI_MEDIA_017, async () => {
    await test.step('두 번째 사용자 컬렉션 화면 한 번 더 진입', async () => {
      await verify('두 번째 사용자가 일반 회원을 넣은 컬렉션 1건', (await 둘째컬렉션있게()) !== '', true, { blocker: true });
      await 둘째컬렉션열기();
      await verify('두 번째 사용자 컬렉션 화면', await 화면글자보이나(driver, `by @${둘째이름}`), true, { blocker: true });
    });
    await test.step('[Remove me] 버튼 선택', async () => {
      await 앞글자요소누르기(driver, 'Remove me');
      await verify('"Remove yourself from" 으로 시작하는 확인 창이 노출된다', await 확인창글보이나(driver, 'Remove yourself from'), true);
      await 확인창취소누르기(driver);
    });
  });
});
