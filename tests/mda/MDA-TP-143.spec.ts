import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 뜨는메뉴항목누르기, 뜨는메뉴항목보이나, 프로필편집열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';
import { 프로필탭설정화면 } from './pages/profile-tabs.page.js';

const UI_PROFEDIT_009 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-009',
  name: '[‘Media’ tab] 스위치가 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [프로필 편집] 화면'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const UI_PROFEDIT_001 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-001',
  name: '헤더 이미지 · 프로필 이미지 팝업에 [Replace] · [제거] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [프로필 편집] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_PROFEDIT_002 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-002',
  name: '"Remove header image?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 헤더 이미지 등록 상태; [프로필 편집] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_PROFEDIT_003 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-003',
  name: '"Remove profile picture?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 프로필 이미지 등록 상태; [프로필 편집] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-143',
  name: '프로필 편집 화면에서 이미지 팝업 · 제거 확인 · 탭 설정을 본다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_PROFEDIT_009, UI_PROFEDIT_001, UI_PROFEDIT_002, UI_PROFEDIT_003],
});

test(procedure, async ({ driver }) => {
  const 편집 = new 프로필편집화면(driver);
  const 탭설정 = new 프로필탭설정화면(driver);

  await test.cleanup('치울 것 없음(탭 설정 스위치를 보기만 하고 이미지 제거 확인 팝업은 [취소]로 닫는다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_PROFEDIT_009, async () => {
    await test.step('[Profile tab settings] 줄 선택', async () => {
      await 프로필편집열기(driver);
      await verify('[프로필 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.탭설정줄누르기();
      await verify('[Profile tab settings] 화면이 노출된다', await 탭설정.떴나(), true, { blocker: true });
      await verify('[‘Media’ tab] 스위치가 노출된다', await 탭설정.스위치보이나('Media'), true);
      await verify('[Include replies] 스위치가 노출된다', await 탭설정.스위치보이나('Include replies'), true);
      await verify('[‘Featured’ tab] 스위치가 노출된다', await 탭설정.스위치보이나('Featured'), true);
      await verify(
        '"These settings customize what users see on mastodon.maxihan.com in the official apps, but they may not apply to users on other servers and 3rd party apps." 안내가 노출된다',
        await 탭설정.안내읽기(),
        'These settings customize what users see on mastodon.maxihan.com in the official apps, but they may not apply to users on other servers and 3rd party apps.',
      );
    });
  });

  await test.case(UI_PROFEDIT_001, async () => {
    await test.step('헤더 이미지 선택', async () => {
      await 프로필편집열기(driver);
      await verify('[프로필 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.헤더이미지누르기();
      await verify('헤더 이미지 팝업에 [Replace] 항목이 노출된다', await 뜨는메뉴항목보이나(driver, 'Replace'), true);
      await verify('헤더 이미지 팝업에 [제거] 항목이 노출된다', await 뜨는메뉴항목보이나(driver, '제거'), true);
      await driver.back();
    });
    await test.step('프로필 이미지 선택', async () => {
      await verify('[프로필 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.아바타누르기();
      await verify('프로필 이미지 팝업에 [Replace] 항목이 노출된다', await 뜨는메뉴항목보이나(driver, 'Replace'), true);
      await verify('프로필 이미지 팝업에 [제거] 항목이 노출된다', await 뜨는메뉴항목보이나(driver, '제거'), true);
      await driver.back();
    });
  });

  await test.case(UI_PROFEDIT_002, async () => {
    await test.step('헤더 팝업 [제거] 선택', async () => {
      await 프로필편집열기(driver);
      await verify('[프로필 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.헤더이미지누르기();
      await 뜨는메뉴항목누르기(driver, '제거');
      await verify('"Remove header image?" 확인 팝업이 노출된다', await 편집.확인창제목읽기(), 'Remove header image?');
      await 편집.확인창취소누르기();
    });
  });

  await test.case(UI_PROFEDIT_003, async () => {
    await test.step('프로필 이미지 팝업 [제거] 선택', async () => {
      await 프로필편집열기(driver);
      await verify('[프로필 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.아바타누르기();
      await 뜨는메뉴항목누르기(driver, '제거');
      await verify('"Remove profile picture?" 확인 팝업이 노출된다', await 편집.확인창제목읽기(), 'Remove profile picture?');
      await 편집.확인창취소누르기();
    });
  });
});
