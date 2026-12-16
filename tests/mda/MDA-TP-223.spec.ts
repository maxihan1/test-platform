import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 첫째항목될때까지, 프로필탭스위치제목으로맞추기, 프로필탭줄보이나 } from './helpers/noti-profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 창닫고탭화면으로, 프로필편집열기, 확인창제목읽기, 확인창취소누르기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';
import { 프로필항목화면 } from './pages/profile-fields.page.js';
import { 프로필탭설정화면 } from './pages/profile-tabs.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_PROFEDIT_012 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-012',
  name: '[Add field] 제목의 편집 창이 노출된다',
  platforms: ['android'],
  precondition: ['[프로필 편집] 화면', '프로필 항목 3개 이하', '프로필 항목 1개 이상 등록 상태'],
  params: z.object({
    editId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    editPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const UI_PROFEDIT_013 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-013',
  name: '"Delete field?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['[프로필 편집] 화면', '프로필 항목 1개 이상 등록 상태'],
  params: z.object({}),
  expected: null,
});

const FN_PROFEDIT_038 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-038',
  name: '[프로필 편집] 화면 둘째 프로필 항목을 첫째 자리로 끌어 놓기 시 둘째였던 프로필 항목이 첫째 줄에 표시된다',
  platforms: ['android'],
  precondition: ['[프로필 편집] 화면', '프로필 항목 2개 이상 등록 상태'],
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_022 = defineCase({
  tcId: 'MDA-FN-PROFILE-022',
  name: '두 탭을 모두 끈 계정 프로필 진입 시 프로필 탭 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 [‘Media’ tab] 꺼짐 상태', '프로필 고쳐도 되는 계정 [‘Featured’ tab] 꺼짐 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-223',
  name: '프로필 편집에서 항목 창과 삭제 확인을 보고 순서를 끌어 바꾼 뒤 탭을 끈 프로필을 본다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('editId', 'editPassword'),
  keepAppData: true,
  cases: [UI_PROFEDIT_012, UI_PROFEDIT_013, FN_PROFEDIT_038, FN_PROFILE_022],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.editId, params.editPassword);
  const 편집 = new 프로필편집화면(driver);
  const 항목 = new 프로필항목화면(driver);
  const 탭설정 = new 프로필탭설정화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 첫항목 = 'QA223첫째';
  const 둘째항목 = 'QA223둘째';

  const 항목화면열기 = async (): Promise<boolean> => {
    await 프로필편집열기(driver);
    const 편집떴나 = await 편집.떴나();
    await 편집.항목줄누르기();
    await 항목.떴나();
    return 편집떴나;
  };
  const 우리항목지우기 = async (): Promise<void> => {
    await 항목.항목보이나('QA223', 5_000);
    for (const 라벨 of await 항목.항목라벨들()) {
      if (라벨.startsWith('QA223')) await 항목.항목지우기(라벨);
    }
  };
  const 항목있게 = async (라벨: string, 내용: string): Promise<void> => {
    if (!(await 항목.항목보이나(라벨, 3_000))) await 항목.항목더하기(라벨, 내용);
  };
  const 탭설정열기 = async (): Promise<void> => {
    await 프로필편집열기(driver);
    await 편집.탭설정줄누르기();
    await 탭설정.떴나();
  };

  await test.cleanup('추가한 "QA223" 프로필 항목 삭제와 [‘Media’ tab] · [‘Featured’ tab] 다시 켜기', async () => {
    await 홈에들어가기(driver);
    await 항목화면열기();
    await 우리항목지우기();
    await 탭설정열기();
    await 프로필탭스위치제목으로맞추기(driver, 'Media', true);
    await 프로필탭스위치제목으로맞추기(driver, 'Featured', true);
    await 창닫고탭화면으로(driver);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('프로필 고쳐도 되는 계정 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_PROFEDIT_012, async () => {
    await test.step('[Add field] 선택', async () => {
      await verify('[프로필 편집] 화면', await 항목화면열기(), true, { blocker: true });
      await 우리항목지우기();
      await 항목있게(첫항목, 'qa223a');
      await verify('프로필 항목 3개 이하', (await 항목.항목라벨들()).length <= 3, true, { blocker: true });
      await verify('프로필 항목 1개 이상 등록 상태', await 항목.항목보이나(첫항목), true, { blocker: true });
      await 항목.추가누르기();
      await verify('[Add field] 제목의 편집 창이 노출된다', await 항목.창제목읽기(), 'Add field');
      await verify('[라벨] 입력칸이 노출된다', await 항목.창칸보이나('라벨'), true);
      await verify('[내용] 입력칸이 노출된다', await 항목.창칸보이나('내용'), true);
      await verify('라벨 입력칸에 [E.g. ‘Personal website’] 힌트가 노출된다', await 항목.창힌트보이나('라벨', 'E.g. ‘Personal website’'), true);
      await verify('내용 입력칸에 [E.g. "example.me"] 힌트가 노출된다', await 항목.창힌트보이나('내용', 'E.g. “example.me”'), true);
      await 항목.창뒤로누르기();
    });
    await test.step('프로필 항목 1개 등록', async () => {
      await 항목화면열기();
      await 항목있게(첫항목, 'qa223a');
    });
    await test.step('기존 프로필 항목 선택', async () => {
      await verify('프로필 항목이 1개 이상 등록되어 있다', await 항목.항목보이나(첫항목), true, { blocker: true });
      await 항목.항목누르기(첫항목);
      await verify('[Edit field] 제목의 편집 창이 노출된다', await 항목.창제목읽기(), 'Edit field');
      await 항목.창뒤로누르기();
    });
  });

  await test.case(UI_PROFEDIT_013, async () => {
    await test.step('삭제할 프로필 항목 편집 창 진입', async () => {
      await verify('[프로필 편집] 화면', await 항목화면열기(), true, { blocker: true });
      await 항목있게(첫항목, 'qa223a');
      await verify('프로필 항목 1개 이상 등록 상태', await 항목.항목보이나(첫항목), true, { blocker: true });
      await 항목.항목누르기(첫항목);
    });
    await test.step('프로필 항목 [삭제] 선택', async () => {
      await 항목.창삭제누르기();
      await verify('"Delete field?" 확인 팝업이 노출된다', await 확인창제목읽기(driver), 'Delete field?');
      await 확인창취소누르기(driver);
      await 항목.창뒤로누르기();
    });
  });

  await test.case(FN_PROFEDIT_038, async () => {
    await test.step('프로필 항목 2개 이상 등록', async () => {
      await verify('[프로필 편집] 화면', await 항목화면열기(), true, { blocker: true });
      await 항목있게(첫항목, 'qa223a');
      await 항목있게(둘째항목, 'qa223b');
      await verify('프로필 항목 2개 이상 등록 상태', (await 항목.항목라벨들()).length >= 2, true, { blocker: true });
    });
    await test.step('둘째 프로필 항목을 첫째 자리로 끌어 놓기', async () => {
      const 둘째였던것 = (await 항목.항목라벨들())[1] ?? '';
      await verify('둘째 프로필 항목 라벨이 표시된다', 둘째였던것 !== '', true, { blocker: true });
      await 항목.둘째를첫째로끌기();
      await verify('둘째였던 프로필 항목이 첫째 줄에 표시된다', await 첫째항목될때까지(driver, 둘째였던것), 둘째였던것);
    });
  });

  await test.case(FN_PROFILE_022, async () => {
    await test.step('[‘Media’ tab] · [‘Featured’ tab] 끄기', async () => {
      await 탭설정열기();
      await 프로필탭스위치제목으로맞추기(driver, 'Media', false);
      await 프로필탭스위치제목으로맞추기(driver, 'Featured', false);
      await verify('프로필 고쳐도 되는 계정 [‘Media’ tab] 꺼짐 상태', await 탭설정.제목줄스위치켜졌나('Media'), false, { blocker: true });
      await verify('프로필 고쳐도 되는 계정 [‘Featured’ tab] 꺼짐 상태', await 탭설정.제목줄스위치켜졌나('Featured'), false, { blocker: true });
    });
    await test.step('두 탭을 모두 끈 계정 프로필 진입', async () => {
      await 창닫고탭화면으로(driver);
      await 프로필.내프로필열기();
      await 프로필.당겨새로고침();
      await verify('프로필 탭 줄이 노출되지 않는다', await 프로필탭줄보이나(driver, 3_000), false);
    });
  });
});
