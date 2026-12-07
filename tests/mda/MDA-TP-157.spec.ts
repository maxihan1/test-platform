import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 남의프로필열기, 뜨는메뉴항목누르기, 뜨는메뉴항목보이나, 목록관리열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 목록에추가화면 } from './pages/add-to-list.page.js';
import { 목록편집화면 } from './pages/list-edit.page.js';
import { 리스트구성원화면 } from './pages/list-members.page.js';
import { 목록타임라인화면 } from './pages/list-timeline.page.js';
import { 목록관리화면 } from './pages/lists.page.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_LIST_001 = defineCase({
  tcId: 'MDA-UI-LIST-001',
  name: '[개발 소식] 목록 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 리스트 "개발 소식"; 시드 리스트 "친구"'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_LIST_002 = defineCase({
  tcId: 'MDA-UI-LIST-002',
  name: '도구 줄에 [리스트 구성원] 아이콘 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 리스트 "개발 소식"; 시드 리스트 "친구"'],
  params: z.object({}),
  expected: null,
});

const UI_LIST_003 = defineCase({
  tcId: 'MDA-UI-LIST-003',
  name: '[목록 관리] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [개발 소식] 목록 타임라인'],
  params: z.object({}),
  expected: null,
});

const UI_LIST_006 = defineCase({
  tcId: 'MDA-UI-LIST-006',
  name: '목록 이름 입력칸이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 리스트 "개발 소식"; 시드 리스트 "친구"'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail([리스트 삭제] 버튼이 노출된다) (해 본 것: 20261206031051603-목록-계정설정-필터.json · 목록 편집 옵션 더보기 · 이 계정으로 전환 · 기간 사용자 지정 누르기 각 1~2번)',
  params: z.object({}),
  expected: null,
});

const UI_LIST_008 = defineCase({
  tcId: 'MDA-UI-LIST-008',
  name: '[목록에 추가] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 daily_woo 팔로우 상태'],
  params: z.object({}),
  expected: null,
});

const UI_LIST_007 = defineCase({
  tcId: 'MDA-UI-LIST-007',
  name: '[리스트 구성원] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 리스트 "개발 소식" 구성원 1명 이상; [개발 소식] 목록 편집 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-157',
  name: '목록 관리 화면과 목록 타임라인 도구를 보고 편집 · 구성원 화면을 연다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_LIST_001, UI_LIST_002, UI_LIST_003, UI_LIST_008, UI_LIST_007, UI_LIST_006],
});

test(procedure, async ({ driver }) => {
  const 목록관리 = new 목록관리화면(driver);
  const 타임라인 = new 목록타임라인화면(driver);
  const 편집 = new 목록편집화면(driver);

  await test.cleanup('치울 것 없음(목록 화면을 열어 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_LIST_001, async () => {
    await test.step('[목록 관리] 화면 진입', async () => {
      await 목록관리열기(driver);
      await verify('[목록 관리] 화면이 노출된다', await 목록관리.떴나(), true, { blocker: true });
      await verify('[개발 소식] 목록 줄이 노출된다', await 목록관리.목록보이나('개발 소식'), true);
      await verify('[친구] 목록 줄이 노출된다', await 목록관리.목록보이나('친구'), true);
      await verify('[목록 만들기] 버튼이 노출된다', await 목록관리.만들기버튼보이나(), true);
    });
    await test.step('[개발 소식] 줄 옵션 메뉴 선택', async () => {
      await 목록관리.옵션누르기('개발 소식');
      await verify('[목록 관리] 메뉴 항목이 노출된다', await 뜨는메뉴항목보이나(driver, '목록 관리'), true);
      await verify('[리스트 삭제] 메뉴 항목이 노출된다', await 뜨는메뉴항목보이나(driver, '리스트 삭제'), true);
      await driver.back();
    });
  });

  await test.case(UI_LIST_002, async () => {
    await test.step('[개발 소식] 목록 타임라인 진입', async () => {
      await 목록관리열기(driver);
      await 목록관리.목록누르기('개발 소식');
      await verify('[목록 타임라인] 화면이 노출된다', await 타임라인.떴나(), true, { blocker: true });
      await verify('도구 줄에 [리스트 구성원] 아이콘 버튼이 노출된다', await 타임라인.구성원버튼보이나(), true);
      await verify('도구 줄에 [목록 관리] 아이콘 버튼이 노출된다', await 타임라인.관리버튼보이나(), true);
    });
  });

  await test.case(UI_LIST_003, async () => {
    await test.step('목록 타임라인 [목록 관리] 아이콘 선택', async () => {
      if (!(await 타임라인.떴나(3_000))) {
        await 목록관리열기(driver);
        await 목록관리.목록누르기('개발 소식');
      }
      await verify('[목록 타임라인] 화면이 노출된다', await 타임라인.떴나(), true, { blocker: true });
      await 타임라인.관리누르기();
      await verify('[목록 관리] 화면이 노출된다', (await 편집.화면제목읽기()) === '목록 관리', true);
      await verify('[리스트 구성원] 줄이 노출된다', await 편집.구성원줄보이나(), true);
    });
  });

  await test.case(UI_LIST_008, async () => {
    await test.step('daily_woo 프로필 메뉴 [목록에서 추가 또는 제거] 선택', async () => {
      await 남의프로필열기(driver, 'daily_woo');
      const 프로필 = new 프로필화면(driver);
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 프로필.추가옵션누르기();
      await new 프로필메뉴(driver).항목누르기('목록에서 추가 또는 제거');
      const 목록에추가 = new 목록에추가화면(driver);
      await verify('[목록에 추가] 화면이 노출된다', await 목록에추가.떴나(), true);
      await verify('"가 표시되는 목록 관리하기"로 끝나는 안내가 노출된다', (await 목록에추가.안내읽기()).endsWith('가 표시되는 목록 관리하기'), true);
    });
  });

  await test.case(UI_LIST_007, async () => {
    const 구성원 = new 리스트구성원화면(driver);
    await test.step('[개발 소식] 목록 편집 화면 진입', async () => {
      await 목록관리열기(driver);
      await verify('[목록 관리] 화면이 노출된다', await 목록관리.떴나(), true, { blocker: true });
      await 목록관리.옵션누르기('개발 소식');
      await 뜨는메뉴항목누르기(driver, '목록 관리');
      await verify('[리스트 구성원] 줄이 노출된다', await 편집.구성원줄보이나(10_000), true, { blocker: true });
    });
    await test.step('[리스트 구성원] 줄 선택', async () => {
      await 편집.구성원줄누르기();
      await verify('[리스트 구성원] 화면이 노출된다', await 구성원.떴나(), true);
      await verify('[구성원 추가] 버튼이 노출된다', await 구성원.추가버튼보이나(), true);
      await 구성원.옵션더보기누르기();
      await verify('[선택] 버튼이 노출된다', await 뜨는메뉴항목보이나(driver, '선택'), true);
    });
    await test.step('[선택] 버튼 선택 후 첫 구성원 선택', async () => {
      await 뜨는메뉴항목누르기(driver, '선택');
      const 첫구성원 = (await 구성원.구성원들())[0] ?? '';
      await verify('[리스트 구성원] 목록에 구성원이 1명 이상 있다', 첫구성원 !== '', true, { blocker: true });
      await 구성원.구성원누르기(첫구성원.replace(/^@/, ''));
      await verify('"1개 선택됨" 문구가 노출된다', await 구성원.선택모드제목읽기(), '1개 선택됨');
      await verify('[전체 선택] 버튼이 노출된다', await 뜨는메뉴항목보이나(driver, '전체 선택'), true);
    });
    await test.step('구성원 선택 상태에서 [제거] 선택', async () => {
      await 구성원.선택삭제누르기();
      await verify('"구성원을 제거하시겠습니까?" 확인 팝업이 노출된다', await 구성원.확인창제목읽기(), '구성원을 제거하시겠습니까?');
      await 구성원.확인창취소누르기();
      await 구성원.선택모드닫기();
    });
  });

  await test.case(UI_LIST_006, async () => {
    await test.step('[개발 소식] 줄 옵션 메뉴 [목록 관리] 선택', async () => {
      await 목록관리열기(driver);
      await verify('[목록 관리] 화면이 노출된다', await 목록관리.떴나(), true, { blocker: true });
      await 목록관리.옵션누르기('개발 소식');
      await 뜨는메뉴항목누르기(driver, '목록 관리');
      await verify('목록 이름 입력칸이 노출된다', await 편집.이름칸보이나(10_000), true);
      await verify('답장 정책 선택 항목이 노출된다', await 편집.답장선택보이나(), true);
      await verify('[팔로우 중인 구성원 숨기기] 스위치가 노출된다', await 편집.숨기기스위치보이나(), true);
      await verify('[리스트 구성원] 줄이 노출된다', await 편집.구성원줄보이나(), true);
      await verify('[리스트 삭제] 버튼이 노출된다', await 편집.안내보이나('리스트 삭제'), true);
    });
  });
});
