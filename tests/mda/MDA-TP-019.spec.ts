import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import {
  게시뒤글쓰기닫힐때까지,
  글주소로상세열기,
  글주소만들기,
  내글상세열기,
  목록에글자포함보이나,
  인용글쓰기열기,
  하단탭보일때까지뒤로,
} from './helpers/compose.helper.js';
import { 마지막수정누르기, 마지막수정보이나, 수정내역글수, 수정내역떴나, 수정내역요약보이나 } from './helpers/post-history.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 사용자명 } from './helpers/app.helper.js';
import { 범위고르기 } from './helpers/list-filter.helper.js';
import { 계정꺼내기, 글고치기, 글올리기, 내글비우기, 사람글찾기 } from './helpers/mastodon-api.helper.js';
import { 투표글게시 } from './helpers/poll.helper.js';
import { 앱필터지우기, 필터목록열기 } from './helpers/profile.helper.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 뮤트단어화면 } from './pages/mute-word.page.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const UI_THREAD_013 = defineCase({
  tcId: 'MDA-UI-THREAD-013',
  name: '인용 카드에 "게시 대기중" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 승인 대기 인용 글'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    대기인용글: z.string().min(1).describe('시드 hana_photo 승인 대기 인용 글 본문 일부 — 원문 작성자가 아직 승인하지 않은 인용 글').default('승인을 기다리는 인용 글'),
    지호인용글: z.string().min(1).describe('시드 jiho_cafe 인용 글 본문 일부 — 다른 글을 인용한 공개 글').default('시험 계정 반가워요'),
  }),
  expected: null,
});

const FN_THREAD_008 = defineCase({
  tcId: 'MDA-FN-THREAD-008',
  name: '[수정 내역] 화면 본문 수정 글의 [수정 내역] 화면 진입 시 "내용을 수정함" 요약이 표시된다',
  platforms: ['android'],
  precondition: [
    '일반 회원 로그인 상태; 본문만 수정한 일반 회원 글 1건',
    '일반 회원 로그인 상태; 열람 주의를 추가한 일반 회원 글 1건',
    '일반 회원 로그인 상태; 열람 주의 문구를 고친 일반 회원 글 1건',
    '일반 회원 로그인 상태; 열람 주의를 지운 일반 회원 글 1건',
  ],
  params: z.object({}),
  expected: null,
});

const FN_THREAD_009 = defineCase({
  tcId: 'MDA-FN-THREAD-009',
  name: '[수정 내역] 화면 투표 추가 글의 [수정 내역] 화면 진입 시 "투표를 추가함" 요약이 표시된다',
  platforms: ['android'],
  precondition: [
    '일반 회원 로그인 상태; 투표를 추가한 일반 회원 글 1건',
    '일반 회원 로그인 상태; 투표 항목을 고친 일반 회원 글 1건',
    '일반 회원 로그인 상태; 투표를 지운 일반 회원 글 1건',
  ],
  params: z.object({}),
  expected: null,
});

const FN_THREAD_011 = defineCase({
  tcId: 'MDA-FN-THREAD-011',
  name: '[수정 내역] 화면 변경 1개 글의 [수정 내역] 화면 진입 시 "내용을 수정함" 요약이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 본문만 한 번 수정한 일반 회원 글 1건'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_THREAD_012 = defineCase({
  tcId: 'MDA-FN-THREAD-012',
  name: '[수정 내역] 화면 변경 2개 글의 [수정 내역] 화면 진입 시 "게시물 수정함" 요약이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 본문과 투표를 한 번에 같이 수정한 일반 회원 글 1건'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const UI_THREAD_014 = defineCase({
  tcId: 'MDA-UI-THREAD-014',
  name: '안쪽 인용 자리에 "님에 의해 인용된 게시물" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 jiho_cafe 인용 글을 인용한 글 1건'],
  params: z.object({}),
  expected: null,
});

const UI_THREAD_015 = defineCase({
  tcId: 'MDA-UI-THREAD-015',
  name: '"수정 내역" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 minjun_dev 수정된 글 상세 화면'],
  params: null,
  expected: null,
});

const FN_THREAD_002 = defineCase({
  tcId: 'MDA-FN-THREAD-002',
  name: '필터 걸린 답글이 있는 내 글 상세 진입 시 "QA필터 답글"이 필터에 걸린 글로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 필터 "QA필터"(범위 스레드 & 답글); 일반 회원 글 1건; 두 번째 사용자가 그 글에 단 "QA필터 답글" 1건'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_THREAD_010 = defineCase({
  tcId: 'MDA-FN-THREAD-010',
  name: '미디어 추가 글의 [수정 내역] 화면 진입 시 "미디어를 추가함" 요약이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 미디어를 추가한 일반 회원 글 1건', '일반 회원 로그인 상태; 미디어를 지운 일반 회원 글 1건', '일반 회원 로그인 상태; 미디어 순서를 바꾼 일반 회원 글 1건', '일반 회원 로그인 상태; 민감함으로 바꾼 일반 회원 글 1건', '일반 회원 로그인 상태; 민감하지 않음으로 바꾼 일반 회원 글 1건'],
  held: '보류 — 글 편집 화면의 첨부 조각에는 대체 텍스트 편집만 있어 미디어 순서 변경 · 민감함 설정 수정 내역을 만들 길이 없고, 미디어를 업로드하는 API 경로도 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205122605332-첨부편집메뉴.json · 첨부 조각 편집 버튼 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-019',
  name: '글 상세 — 수정 내역과 인용 카드 표시 · 필터에 걸린 답글을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_THREAD_013, UI_THREAD_015, FN_THREAD_008, FN_THREAD_009, FN_THREAD_011, FN_THREAD_012, FN_THREAD_002, UI_THREAD_014, FN_THREAD_010],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);
  const 상세 = new 글상세화면(driver);
  const 표시 = 'QA MDA-TP-019';
  const 중첩인용글 = 'QA MDA-TP-019 중첩 인용';
  const 내주소 = (번호: string): string => 글주소만들기(사용자명(회원.아이디), 번호);
  const 주소수정내역열기 = async (주소: string): Promise<void> => {
    await 글주소로상세열기(driver, 주소);
    await 마지막수정보이나(driver);
    await 마지막수정누르기(driver);
    if (!(await 수정내역떴나(driver, 8_000)) && (await 마지막수정보이나(driver, 2_000))) await 마지막수정누르기(driver);
  };
  let 대기인용주소 = '';
  let 지호인용주소 = '';

  await test.cleanup('올린 중첩 인용 글과 수정 내역용 내 글 · 필터 시험 답글 · 앱에서 저장한 "QA필터" 필터 삭제', async () => {
    await 내글비우기(회원, 'QA MDA-TP-019');
    await 앱필터지우기(driver, 회원.아이디, 'QA필터');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    대기인용주소 = 글주소만들기('hana_photo', await 사람글찾기(회원, 'hana_photo', params.대기인용글));
    지호인용주소 = 글주소만들기('jiho_cafe', await 사람글찾기(회원, 'jiho_cafe', params.지호인용글));
  });

  await test.case(UI_THREAD_013, async () => {
    await test.step('시드 hana_photo 승인 대기 인용 글 상세 진입', async () => {
      await 글주소로상세열기(driver, 대기인용주소);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await verify('인용 카드에 "게시 대기중" 문구가 노출된다', (await 상세.본문들읽기()).includes('게시 대기중'), true);
    });
  });

  await test.case(UI_THREAD_015, async () => {
    await test.step('시드 minjun_dev 수정된 글 상세 진입', async () => {
      await 글주소로상세열기(driver, 글주소만들기('minjun_dev', await 사람글찾기(회원, 'minjun_dev', '테스트 자동화 도구 비교글')));
      await verify('[글 상세] 화면에 "마지막 수정" 줄이 노출된다', await 마지막수정보이나(driver), true, { blocker: true });
    });
    await test.step('[수정 내역] 화면 진입', async () => {
      await 마지막수정누르기(driver);
      await verify('"수정 내역" 제목이 노출된다', await 수정내역떴나(driver), true);
      await verify('버전별 카드가 표시된다', (await 수정내역글수(driver, '테스트 자동화 도구 비교글')) >= 2, true);
      await verify('카드마다 변경 요약이 표시된다', await 수정내역요약보이나(driver, '수정함'), true);
      await verify('첫 버전 카드에 "원본 게시물"이 표시된다', await 수정내역요약보이나(driver, '원본 게시물'), true);
      await driver.back();
    });
  });

  await test.case(FN_THREAD_008, async () => {
    const 주소들 = { 본문: '', 추가: '', 수정: '', 삭제: '' };
    await test.step('본문만 수정한 내 글 · 열람 주의를 추가 · 수정 · 삭제한 내 글 준비', async () => {
      const 본문번호 = await 글올리기(회원, `본문 수정 원본 ${표시}`);
      await 글고치기(회원, 본문번호, `본문 수정함 ${표시}`);
      const 추가번호 = await 글올리기(회원, `열람 주의 추가 원본 ${표시}`);
      await 글고치기(회원, 추가번호, `열람 주의 추가 원본 ${표시}`, { 열람주의: 'QA 경고 추가' });
      const 수정번호 = await 글올리기(회원, `열람 주의 수정 원본 ${표시}`, { 열람주의: 'QA 경고 원본' });
      await 글고치기(회원, 수정번호, `열람 주의 수정 원본 ${표시}`, { 열람주의: 'QA 경고 바꿈' });
      const 삭제번호 = await 글올리기(회원, `열람 주의 삭제 원본 ${표시}`, { 열람주의: 'QA 경고 지울 것' });
      await 글고치기(회원, 삭제번호, `열람 주의 삭제 원본 ${표시}`);
      Object.assign(주소들, { 본문: 내주소(본문번호), 추가: 내주소(추가번호), 수정: 내주소(수정번호), 삭제: 내주소(삭제번호) });
    });
    await test.step('본문 수정 글의 [수정 내역] 화면 진입', async () => {
      await 하단탭보일때까지뒤로(driver);
      await 글주소로상세열기(driver, 주소들.본문);
      await verify('[글 상세] 화면에 "마지막 수정:" 문구가 노출된다', await 마지막수정보이나(driver), true, { blocker: true });
      await 마지막수정누르기(driver);
      await verify('"내용을 수정함" 요약이 표시된다', await 수정내역요약보이나(driver, '내용을 수정함'), true);
    });
    await test.step('열람 주의 추가 글의 [수정 내역] 화면 진입', async () => {
      await 주소수정내역열기(주소들.추가);
      await verify('"열람 주의 추가함" 요약이 표시된다', await 수정내역요약보이나(driver, '열람 주의 추가함'), true);
    });
    await test.step('열람 주의 수정 글의 [수정 내역] 화면 진입', async () => {
      await 주소수정내역열기(주소들.수정);
      await verify('"열람 주의 수정함" 요약이 표시된다', await 수정내역요약보이나(driver, '열람 주의 수정함'), true);
    });
    await test.step('열람 주의 삭제 글의 [수정 내역] 화면 진입', async () => {
      await 주소수정내역열기(주소들.삭제);
      await verify('"열람 주의 삭제함" 요약이 표시된다', await 수정내역요약보이나(driver, '열람 주의 삭제함'), true);
    });
  });

  await test.case(FN_THREAD_009, async () => {
    const 주소들 = { 추가: '', 수정: '', 삭제: '' };
    await test.step('투표를 추가 · 수정 · 삭제한 내 글 준비', async () => {
      const 추가번호 = await 글올리기(회원, `투표 추가 원본 ${표시}`);
      await 글고치기(회원, 추가번호, `투표 추가 원본 ${표시}`, { 투표: ['사과', '배'] });
      const 수정번호 = await 투표글게시(회원, `투표 수정 원본 ${표시}`, ['사과', '배'], 24 * 60 * 60);
      await 글고치기(회원, 수정번호, `투표 수정 원본 ${표시}`, { 투표: ['사과', '귤'] });
      const 삭제번호 = await 투표글게시(회원, `투표 삭제 원본 ${표시}`, ['사과', '배'], 24 * 60 * 60);
      await 글고치기(회원, 삭제번호, `투표 삭제 원본 ${표시}`);
      Object.assign(주소들, { 추가: 내주소(추가번호), 수정: 내주소(수정번호), 삭제: 내주소(삭제번호) });
    });
    await test.step('투표 추가 글의 [수정 내역] 화면 진입', async () => {
      await 하단탭보일때까지뒤로(driver);
      await 글주소로상세열기(driver, 주소들.추가);
      await verify('[글 상세] 화면에 "마지막 수정:" 문구가 노출된다', await 마지막수정보이나(driver), true, { blocker: true });
      await 마지막수정누르기(driver);
      await verify('"투표를 추가함" 요약이 표시된다', await 수정내역요약보이나(driver, '투표를 추가함'), true);
    });
    await test.step('투표 수정 글의 [수정 내역] 화면 진입', async () => {
      await 주소수정내역열기(주소들.수정);
      await verify('"투표를 수정함" 요약이 표시된다', await 수정내역요약보이나(driver, '투표를 수정함'), true);
    });
    await test.step('투표 삭제 글의 [수정 내역] 화면 진입', async () => {
      await 주소수정내역열기(주소들.삭제);
      await verify('"투표를 삭제함" 요약이 표시된다', await 수정내역요약보이나(driver, '투표를 삭제함'), true);
    });
  });


  await test.case(FN_THREAD_011, async () => {
    await test.step('본문만 한 번 수정한 내 글 준비', async () => {
      await 하단탭보일때까지뒤로(driver);
      await 글고치기(회원, await 글올리기(회원, `변경 하나 원본 ${표시}`), `변경 하나 수정 ${표시}`);
    });
    await test.step('변경 1개 글의 [수정 내역] 화면 진입', async () => {
      await 내글상세열기(driver, '변경 하나 수정');
      await verify('[글 상세] 화면에 "마지막 수정:" 문구가 노출된다', await 마지막수정보이나(driver), true, { blocker: true });
      await 마지막수정누르기(driver);
      await verify('"내용을 수정함" 요약이 표시된다', await 수정내역요약보이나(driver, '내용을 수정함'), true);
    });
  });

  await test.case(FN_THREAD_012, async () => {
    await test.step('본문과 투표를 한 번에 같이 수정한 내 글 준비', async () => {
      await 하단탭보일때까지뒤로(driver);
      await 글고치기(회원, await 글올리기(회원, `변경 둘 원본 ${표시}`), `변경 둘 수정 ${표시}`, { 투표: ['사과', '배'] });
    });
    await test.step('변경 2개 글의 [수정 내역] 화면 진입', async () => {
      await 내글상세열기(driver, '변경 둘 수정');
      await verify('[글 상세] 화면에 "마지막 수정:" 문구가 노출된다', await 마지막수정보이나(driver), true, { blocker: true });
      await 마지막수정누르기(driver);
      await verify('"게시물 수정함" 요약이 표시된다', await 수정내역요약보이나(driver, '게시물 수정함'), true);
    });
  });

  await test.case(FN_THREAD_002, async ({ params: 칸 }) => {
    const 둘째 = 계정꺼내기(칸.user2Id, 칸.user2Password);
    let 내글주소 = '';
    try {
      await test.step('범위 스레드 & 답글인 "QA필터" 필터를 앱에서 저장', async () => {
        const 편집 = new 필터편집화면(driver);
        const 단어 = new 뮤트단어화면(driver);
        await 필터목록열기(driver, 회원.아이디);
        await new 필터목록화면(driver).추가누르기();
        await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
        await 편집.제목넣기('QA필터');
        await 편집.줄누르기('뮤트된 단어');
        await 단어.떴나();
        await 단어.단어창열기();
        await 단어.단어칸넣기('QA필터');
        await 단어.창확인누르기();
        await verify('뮤트할 단어 "QA필터"가 추가된다', await 단어.단어보이나('QA필터'), true, { blocker: true });
        await 단어.위뒤로누르기();
        await 범위고르기(driver, ['스레드 & 답글']);
        await 편집.저장누르기();
      });
      await test.step('일반 회원 글과 두 번째 사용자의 "QA필터 답글" 준비', async () => {
        const 내글 = await 글올리기(회원, `필터 답글 원글 ${표시}`);
        await 글올리기(둘째, `@${사용자명(회원.아이디)} QA필터 답글`, { 답글대상: 내글 });
        내글주소 = 글주소만들기(사용자명(회원.아이디), 내글);
      });
      await test.step('필터 걸린 답글이 있는 내 글 상세 진입', async () => {
        await 글주소로상세열기(driver, 내글주소);
        await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
        await verify('"QA필터 답글"이 필터에 걸린 글로 표시된다', await 목록에글자포함보이나(driver, '필터와 일치함'), true);
      });
    } finally {
      await 내글비우기(둘째, 'QA필터 답글');
    }
  });

  await test.case(UI_THREAD_014, async () => {
    await test.step('시드 jiho_cafe 인용 글 인용 후 게시', async () => {
      await 인용글쓰기열기(driver, 지호인용주소, params.지호인용글);
      await 글쓰기.본문넣기(중첩인용글);
      await 글쓰기.게시누르기();
      await 게시뒤글쓰기닫힐때까지(driver);
    });
    await test.step('중첩 인용 글 상세 진입', async () => {
      await 내글상세열기(driver, 중첩인용글);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await verify('안쪽 인용 자리에 "님에 의해 인용된 게시물" 문구가 노출된다', await 목록에글자포함보이나(driver, '님에 의해 인용된 게시물'), true);
      await verify('인용 카드가 한 단계만 표시된다', (await 목록에글자포함보이나(driver, '@jiho_cafe')) && (await 목록에글자포함보이나(driver, '님에 의해 인용된 게시물')), true);
    });
  });

  await test.case(FN_THREAD_010, async () => {
    await test.step('미디어 추가 글의 [수정 내역] 화면 진입', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('"미디어를 추가함" 요약이 표시된다', false, true);
    });
    await test.step('미디어 삭제 글의 [수정 내역] 화면 진입', async () => {
      await verify('"미디어를 삭제함" 요약이 표시된다', false, true);
    });
    await test.step('미디어 순서 변경 글의 [수정 내역] 화면 진입', async () => {
      await verify('"미디어 순서를 바꿈" 요약이 표시된다', false, true);
    });
    await test.step('민감함 설정 글의 [수정 내역] 화면 진입', async () => {
      await verify('"민감함으로 설정함" 요약이 표시된다', false, true);
    });
    await test.step('민감하지 않음 설정 글의 [수정 내역] 화면 진입', async () => {
      await verify('"민감하지 않음으로 설정함" 요약이 표시된다', false, true);
    });
  });
});
