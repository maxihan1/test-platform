import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 프로필편집열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 소개해시태그화면 } from './pages/featured-hashtags.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

const UI_PROFEDIT_007 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-007',
  name: '입력칸에 "Hashtag" 힌트가 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Featured hashtags] 화면'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const FN_PROFEDIT_029 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-029',
  name: '[Add hashtag] 창 해시태그 입력칸에 "qa테스트" 입력 후 [추가] 선택 시 소개 해시태그 목록에 "#qa테스트"가 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add hashtag] 창'],
  params: null,
  expected: null,
});

const UI_PROFEDIT_008 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-008',
  name: '"Remove hashtag?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 소개 해시태그 "#qa테스트" 등록 상태'],
  params: null,
  expected: null,
});

const FN_PROFEDIT_027 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-027',
  name: '[Featured hashtags] 화면 열 번째 해시태그 "qa열번째" 추가 시 [Featured hashtags (10)] 줄이 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 소개 해시태그 9개 등록 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const FN_PROFEDIT_028 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-028',
  name: '[Featured hashtags] 화면 열한 번째 해시태그 "qa열한번째" 추가 시 "#qa열한번째"가 소개 해시태그 목록에 추가되지 않는다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 소개 해시태그 10개 등록 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-148',
  name: '소개 해시태그를 더하고 지우며 개수 한도와 빈 값 · 끊김을 겪어 본다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_PROFEDIT_007, FN_PROFEDIT_029, UI_PROFEDIT_008, FN_PROFEDIT_027, FN_PROFEDIT_028],
});

test(procedure, async ({ driver }) => {
  const 편집 = new 프로필편집화면(driver);
  const 해시태그 = new 소개해시태그화면(driver);

  const 목록열기 = async (): Promise<void> => {
    await 프로필편집열기(driver);
    await 편집.해시태그줄누르기();
    await 해시태그.떴나();
  };

  const qa태그지우기 = async (): Promise<void> => {
    for (const 태그 of await 해시태그.전체태그들()) {
      if (태그.startsWith('#qa')) await 해시태그.해시태그지우기(태그);
    }
  };

  const 개수맞추기 = async (개수: number): Promise<void> => {
    let 지금 = (await 해시태그.전체태그들()).length;
    for (let 번째 = 1; 지금 < 개수; 번째 += 1) {
      await 해시태그.해시태그더하기(`qa채움${String(번째)}`);
      지금 = (await 해시태그.전체태그들()).length;
    }
  };

  await test.cleanup('추가한 "#qa" 소개 해시태그 삭제', async () => {
    await 홈에들어가기(driver);
    await 목록열기();
    await qa태그지우기();
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_PROFEDIT_007, async () => {
    await test.step('[Featured hashtags] 화면 진입', async () => {
      await 프로필편집열기(driver);
      await 편집.해시태그줄누르기();
    });
    await test.step('[Add hashtag] 선택', async () => {
      await verify('[소개 해시태그] 화면이 노출된다', await 해시태그.떴나(), true, { blocker: true });
      await 해시태그.추가누르기();
      await verify('입력칸에 "Hashtag" 힌트가 노출된다', await 해시태그.창칸읽기(), 'Hashtag');
      await verify('[추가] 버튼이 노출된다', await 해시태그.창추가보이나(), true);
    });
  });

  await test.case(FN_PROFEDIT_029, async () => {
    await test.step('해시태그 입력칸에 "qa테스트" 입력 후 [추가] 선택', async () => {
      await 목록열기();
      await 해시태그.추가누르기();
      await verify('[Add hashtag] 창이 노출된다', await 해시태그.창떴나(), true, { blocker: true });
      await 해시태그.창칸넣기('qa테스트');
      await 해시태그.창추가누르기();
      await verify('소개 해시태그 목록에 "#qa테스트"가 표시된다', await 해시태그.해시태그보이나('#qa테스트', 15_000), true);
    });
  });

  await test.case(UI_PROFEDIT_008, async () => {
    await test.step('"#qa테스트" 해시태그 줄 [삭제] 선택', async () => {
      await 목록열기();
      if (!(await 해시태그.해시태그보이나('#qa테스트', 3_000))) await 해시태그.해시태그더하기('qa테스트');
      await verify('소개 해시태그 목록에 "#qa테스트" 줄이 노출된다', await 해시태그.해시태그보이나('#qa테스트'), true, { blocker: true });
      await 해시태그.해시태그삭제누르기('#qa테스트');
      await verify('"Remove hashtag?" 확인 팝업이 노출된다', await 해시태그.삭제창떴나(), true);
      await 해시태그.삭제창제거누르기();
    });
  });

  await test.case(FN_PROFEDIT_027, async () => {
    await test.step('소개 해시태그를 9개로 맞추기', async () => {
      await 목록열기();
      await 개수맞추기(9);
      await verify('소개 해시태그가 9개 등록되어 있다', (await 해시태그.전체태그들()).length, 9, { blocker: true });
    });
    await test.step('열 번째 해시태그 "qa열번째" 추가', async () => {
      await 해시태그.해시태그더하기('qa열번째');
      await 해시태그.닫기();
      await 편집.떴나();
      await verify('[Featured hashtags (10)] 줄이 표시된다', await 편집.해시태그줄제목읽기(), 'Featured hashtags (10)');
    });
  });

  await test.case(FN_PROFEDIT_028, async () => {
    await test.step('소개 해시태그를 10개로 맞추기', async () => {
      await 목록열기();
      await 개수맞추기(10);
      await verify('소개 해시태그가 10개 등록되어 있다', (await 해시태그.전체태그들()).length, 10, { blocker: true });
    });
    await test.step('열한 번째 해시태그 "qa열한번째" 추가', async () => {
      if (await 해시태그.추가버튼보이나(3_000)) {
        await 해시태그.추가누르기();
        await 해시태그.창칸넣기('qa열한번째');
        await 해시태그.창추가누르기();
        await 해시태그.떴나();
      }
      await verify('"#qa열한번째"가 소개 해시태그 목록에 추가되지 않는다', await 해시태그.해시태그보이나('#qa열한번째', 5_000), false);
    });
  });
});
