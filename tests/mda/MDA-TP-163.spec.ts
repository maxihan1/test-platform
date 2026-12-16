import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뜰때까지, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 앱id } from './helpers/app.helper.js';
import {
  글푸터숫자들,
  디스플레이설정되돌리기,
  디스플레이열기,
  설정값고르기,
  설정스위치맞추기,
  어두운화면될때까지,
  창닫고탭화면으로,
} from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 디스플레이화면 } from './pages/display.page.js';
import { 홈화면 } from './pages/home.page.js';

const FN_BEHAVIOR_004 = defineCase({
  tcId: 'MDA-FN-BEHAVIOR-004',
  name: '[디스플레이] 화면 [테마-화면 스타일]에서 [어두움] 선택 시 화면이 어두운 테마로 바로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [디스플레이] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_BEHAVIOR_005 = defineCase({
  tcId: 'MDA-FN-BEHAVIOR-005',
  name: '[디스플레이] 화면 [테마-화면 스타일]에서 [밝음] 선택 시 화면이 밝은 테마로 바로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [디스플레이] 화면; [테마-화면 스타일] 어두움 상태'],
  params: z.object({}),
  expected: null,
});

const FN_BEHAVIOR_006 = defineCase({
  tcId: 'MDA-FN-BEHAVIOR-006',
  name: '[디스플레이] 화면 [테마-화면 스타일]에서 [기기 모드에 맞춰 자동 적용] 선택 시 화면이 기기 모드와 같은 어두운 테마로 바로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [디스플레이] 화면; 기기 다크 모드 켬 상태'],
  params: z.object({}),
  expected: null,
});

const FN_BEHAVIOR_009 = defineCase({
  tcId: 'MDA-FN-BEHAVIOR-009',
  name: '[홈] 화면 [홈] 타임라인 진입 시 글 푸터에 답장 · 부스트 · 좋아요 숫자가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [게시물 상호작용 수] 끔 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-163',
  name: '디스플레이 설정에서 테마 · 열람 주의 · 상호작용 수를 바꿔 화면에 바로 반영되는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_BEHAVIOR_004, FN_BEHAVIOR_005, FN_BEHAVIOR_006, FN_BEHAVIOR_009],
});

test(procedure, async ({ driver }) => {
  const 화면 = new 디스플레이화면(driver);
  const 홈 = new 홈화면(driver);

  await test.cleanup('테마 · [열람 주의 표시] · [게시물 상호작용 수]를 기본값으로 되돌리기', async () => {
    await 디스플레이설정되돌리기(driver);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_BEHAVIOR_004, async () => {
    await test.step('[테마-화면 스타일]에서 [어두움] 선택', async () => {
      await 디스플레이열기(driver);
      await verify('[디스플레이] 화면 제목이 노출된다', await 화면.떴나(), true, { blocker: true });
      await 설정값고르기(driver, '테마-화면 스타일', '어두움');
      await verify('화면이 어두운 테마로 바로 변경된다', await 어두운화면될때까지(driver, true), true);
    });
  });

  await test.case(FN_BEHAVIOR_005, async () => {
    await test.step('[테마-화면 스타일] 어두움 상태로 준비', async () => {
      await 디스플레이열기(driver);
      await 설정값고르기(driver, '테마-화면 스타일', '어두움');
      await verify('[디스플레이] 화면 제목이 노출된다', await 화면.떴나(), true, { blocker: true });
    });
    await test.step('[테마-화면 스타일]에서 [밝음] 선택', async () => {
      await 설정값고르기(driver, '테마-화면 스타일', '밝음');
      await verify('화면이 밝은 테마로 바로 변경된다', await 어두운화면될때까지(driver, false), true);
    });
  });

  await test.case(FN_BEHAVIOR_006, async () => {
    await test.step('[테마-화면 스타일] 밝음 상태로 준비', async () => {
      await 디스플레이열기(driver);
      await 설정값고르기(driver, '테마-화면 스타일', '밝음');
      await verify('[디스플레이] 화면 제목이 노출된다', await 화면.떴나(), true, { blocker: true });
    });
    await test.step('[테마-화면 스타일]에서 [기기 모드에 맞춰 자동 적용] 선택', async () => {
      await 폰상태에서(driver, { 어두운화면: true }, async () => {
        await 화면.떴나();
        await 설정값고르기(driver, '테마-화면 스타일', '기기 모드에 맞춰 자동 적용');
        await verify('화면이 기기 모드와 같은 어두운 테마로 바로 변경된다', await 어두운화면될때까지(driver, true), true);
      });
    });
  });

  await test.case(FN_BEHAVIOR_009, async () => {
    await test.step('[디스플레이] 화면 [게시물 상호작용 수] 끔', async () => {
      await 디스플레이열기(driver);
      await 설정스위치맞추기(driver, '게시물 상호작용 수', false);
      await verify('[게시물 상호작용 수] 스위치 끔 상태가 표시된다', await 화면.스위치켜졌나('게시물 상호작용 수'), false, { blocker: true });
    });
    await test.step('[홈] 타임라인 진입', async () => {
      await 창닫고탭화면으로(driver);
      await 홈.열기();
      await verify('[홈] 화면 [새 게시물] 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.당겨서새로고침();
      await verify('[홈] 목록에 글 카드 [좋아요] 버튼이 노출된다', await 뜰때까지(driver, 앱id('favorite_btn'), 15_000), true, { blocker: true });
      await verify('글 푸터에 답장 · 부스트 · 좋아요 숫자가 노출되지 않는다', (await 글푸터숫자들(driver)).join(', '), '');
    });
  });
});
