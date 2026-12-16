import { defineCase, defineProcedure, test, verify, 폰에파일넣기 } from '@platform/kit';
import type { AppDriver } from '@platform/kit/app';
import { 될때까지, 뜰때까지, 먼저뜨는것, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 목록안글자, 사용자명 } from './helpers/app.helper.js';
import { 게시뒤글쓰기닫힐때까지, 글주소로상세열기, 글주소만들기, 내글상세열기, 내프로필글수, 새게시물새로열기, 첨부업로드끝날때까지 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈탭거쳐새게시물열기 } from './helpers/post-history.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const 표시 = 'QA MDA-TP-004';

const UI_COMPOSE_008 = defineCase({
  tcId: 'MDA-UI-COMPOSE-008',
  name: '도구 줄에 [미디어 추가] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_COMPOSE_007 = defineCase({
  tcId: 'MDA-UI-COMPOSE-007',
  name: '경고 입력칸에 "열람 주의" 힌트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_080 = defineCase({
  tcId: 'MDA-FN-COMPOSE-080',
  name: '[새 게시물] 화면 화면을 가로로 돌린 뒤 세로로 되돌리기 시 본문 입력칸에 "QA 회전"이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 회전" 입력 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_070 = defineCase({
  tcId: 'MDA-FN-COMPOSE-070',
  name: '[새 게시물] 화면 [게시] 버튼 빠르게 두 번 선택 시 내 프로필에 "QA 두 번 게시" 글이 1건만 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 두 번 게시" 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_082 = defineCase({
  tcId: 'MDA-FN-COMPOSE-082',
  name: '[새 게시물] 화면 네트워크 끊김 구간에서 [게시] 버튼 선택 시 통신 오류 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 끊김 게시" 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_081 = defineCase({
  tcId: 'MDA-FN-COMPOSE-081',
  name: '[새 게시물] 화면 삭제된 글에 답장하는 채 [게시] 버튼 선택 시 "게시물 작성 실패" 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 글에 답장하는 [새 게시물] 화면; 본문 입력칸에 "QA 거절" 입력 상태; 답장 대상 글을 두 번째 사용자가 삭제한 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_024 = defineCase({
  tcId: 'MDA-FN-COMPOSE-024',
  name: '[새 게시물] 화면 같은 항목 투표로 [게시] 버튼 선택 시 "게시물 작성 실패" 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 같은 항목 투표" 입력 상태; [투표 추가] 켬 상태; 투표 옵션 1과 옵션 2에 같은 "사과" 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_083 = defineCase({
  tcId: 'MDA-FN-COMPOSE-083',
  name: '[새 게시물] 화면 통신 복구 후 내용 그대로 [게시] 버튼 다시 선택 시 내 프로필에 "QA 재전송" 글이 1건만 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 재전송" 입력 상태; 네트워크 끊김 중 [게시] 버튼을 한 번 선택한 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_045 = defineCase({
  tcId: 'MDA-FN-COMPOSE-045',
  name: '[새 게시물] 화면 [열람 주의] 켜고 경고 문구 비운 채 사진 글 게시 시 내용 경고 문구 없이 사진이 민감한 미디어로 가려져 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 민감 글" 입력 상태; 사진 1장 첨부 상태; [열람 주의] 켬 상태; 경고 입력칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-004',
  name: '글쓰기 — 열람 주의 글을 게시하고 두 번 누르기 · 통신 끊김 · 서버 거절을 겪어 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_COMPOSE_008, UI_COMPOSE_007, FN_COMPOSE_045, FN_COMPOSE_080, FN_COMPOSE_070, FN_COMPOSE_081, FN_COMPOSE_024, FN_COMPOSE_083, FN_COMPOSE_082],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 두번째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);
  const 글쓰기 = new 글쓰기화면(driver);
  const 상세 = new 글상세화면(driver);

  await test.cleanup('"QA MDA-TP-004" 표시가 든 올린 글과 두 번째 사용자 글 · "QA 거절" 답장 · "QA 민감 글" 삭제', async () => {
    await 내글비우기(회원, 표시);
    await 내글비우기(회원, 'QA 거절');
    await 내글비우기(회원, 'QA 민감 글');
    await 내글비우기(두번째, 표시);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_COMPOSE_008, async () => {
    await test.step('[새 게시물] 화면 진입', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('도구 줄에 [미디어 추가] 버튼이 노출된다', await 글쓰기.도구버튼보이나('미디어 추가'), true);
      await verify('도구 줄에 [투표 추가] 버튼이 노출된다', await 글쓰기.도구버튼보이나('투표 추가'), true);
      await verify('도구 줄에 [에모지] 버튼이 노출된다', await 글쓰기.도구버튼보이나('에모지'), true);
      await verify('도구 줄에 [열람 주의] 버튼이 노출된다', await 글쓰기.도구버튼보이나('열람 주의'), true);
      await verify('도구 줄에 언어 버튼이 노출된다', await 글쓰기.도구버튼보이나('언어'), true);
      await verify('도구 줄에 공개 범위 버튼이 노출된다', await 글쓰기.공개범위보이나(), true);
    });
  });

  await test.case(UI_COMPOSE_007, async () => {
    await test.step('[열람 주의] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.도구버튼누르기('열람 주의');
      await verify('경고 입력칸에 "열람 주의" 힌트가 노출된다', await 글쓰기.경고힌트읽기(), '열람 주의');
    });
  });

  await test.case(FN_COMPOSE_045, async () => {
    const 사진 = await 폰에파일넣기(driver, '사진');
    try {
      await test.step('[열람 주의] 켜고 경고 문구 비운 채 사진 1장 글 작성', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        await 글쓰기.본문넣기('QA 민감 글');
        await 글쓰기.첨부.파일로첨부(사진.이름);
        await verify('첨부한 사진 업로드가 끝난다', await 첨부업로드끝날때까지(driver, 1), true, { blocker: true });
        await 글쓰기.도구버튼누르기('열람 주의');
      });
      await test.step('경고 문구 비운 채 [게시] 버튼 선택', async () => {
        await 글쓰기.게시누르기();
        await 게시뒤글쓰기닫힐때까지(driver);
        await 내글상세열기(driver, 'QA 민감 글');
        await verify('게시된 글에 내용 경고 문구가 노출되지 않는다', (await 상세.본문들읽기()).some((글) => 글.includes('QA 민감 글')), true);
        await verify('게시된 글의 사진이 민감한 미디어로 가려져 표시된다', await 뜰때까지(driver, 목록안글자('표시'), 10_000), true);
      });
    } finally {
      await 사진.지우기();
    }
  });

  await test.case(FN_COMPOSE_080, async () => {
    await test.step('화면을 가로로 돌린 뒤 세로로 되돌리기', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 회전');
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 폰상태에서(driver, { 방향: '가로' }, async () => {
        await 글쓰기.떴나();
      });
      await 글쓰기.떴나();
      await verify('본문 입력칸에 "QA 회전"이 표시된다', await 글쓰기.본문읽기(), 'QA 회전');
      await verify('[게시] 버튼이 노출된다', await 글쓰기.게시보이나(), true);
    });
  });

  await test.case(FN_COMPOSE_070, async () => {
    await test.step('[게시] 버튼 빠르게 두 번 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기(`QA 두 번 게시 ${표시}`);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.게시두번누르기();
      await 홈.떴나(30_000);
      await verify('내 프로필에 "QA 두 번 게시" 글이 1건만 표시된다', await 내프로필글수(driver, 'QA 두 번 게시'), 1);
    });
  });

  await test.case(FN_COMPOSE_081, async () => {
    await test.step('두 번째 사용자 글에 답장하는 [새 게시물] 화면에 "QA 거절" 입력', async () => {
      const 원글번호 = await 글올리기(두번째, `QA 답장 대상 ${표시}`);
      await 글주소로상세열기(driver, 글주소만들기(사용자명(두번째.아이디), 원글번호));
      await 상세.답장누르기('QA 답장 대상');
      await 상세.답장사전시트넘기기();
      if (!(await 글쓰기.떴나())) throw new Error('두 번째 사용자 글의 [답장]을 눌렀지만 [새 게시물] 화면이 안 떴다');
      await 글쓰기.본문넣기('QA 거절');
      await 내글비우기(두번째, 표시);
    });
    await test.step('삭제된 글에 답장하는 채 [게시] 버튼 선택', async () => {
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.게시누르기();
      await verify('"게시물 작성 실패" 창이 노출된다', await 글쓰기.창제목읽기(), '게시물 작성 실패');
      await verify('창에 서버 메시지가 노출된다', (await 글쓰기.창문구읽기()) !== '', true);
      const 버튼들 = await 글쓰기.창버튼들읽기();
      await verify('창에 [재시도] 버튼이 노출된다', 버튼들.includes('재시도'), true);
      await verify('창에 [취소] 버튼이 노출된다', 버튼들.includes('취소'), true);
      if (버튼들.includes('취소')) await 글쓰기.창버튼누르기('취소');
      await verify('[새 게시물] 화면 본문 입력칸에 "QA 거절"이 표시된다', (await 글쓰기.본문읽기()).includes('QA 거절'), true);
    });
  });

  await test.case(FN_COMPOSE_024, async () => {
    await test.step('같은 항목 투표로 [게시] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기(`QA 같은 항목 투표 ${표시}`);
      await 글쓰기.투표.켜기();
      await 글쓰기.투표.옵션넣기(1, '사과');
      await 글쓰기.투표.옵션넣기(2, '사과');
      await verify('[새 게시물] 화면 투표 옵션이 노출된다', await 글쓰기.투표.떴나(), true, { blocker: true });
      await 글쓰기.게시누르기();
      await verify('"게시물 작성 실패" 창이 노출된다', await 글쓰기.창제목읽기(), '게시물 작성 실패');
    });
  });

  await test.case(FN_COMPOSE_083, async () => {
    await test.step('통신 복구 후 내용 그대로 [게시] 버튼 다시 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기(`QA 재전송 ${표시}`);
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 글쓰기.게시누르기();
        if (await 글쓰기.창떴나(10_000)) await 글쓰기.창버튼누르기('취소');
      });
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 서버에닿을때까지게시하기(driver, 글쓰기);
      await 홈.떴나(30_000);
      await verify('내 프로필에 "QA 재전송" 글이 1건만 표시된다', await 내프로필글수(driver, 'QA 재전송'), 1);
    });
  });

  await test.case(FN_COMPOSE_082, async () => {
    await test.step('네트워크 끊김 구간에서 [게시] 버튼 선택', async () => {
      await 홈탭거쳐새게시물열기(driver);
      await 글쓰기.본문넣기(`QA 끊김 게시 ${표시}`);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 글쓰기.게시누르기();
        await verify('통신 오류 토스트가 노출된다', (await 글쓰기.토스트읽기()) !== '', true);
        const 실패창 = (await 글쓰기.창제목읽기(5_000)) === '게시물 작성 실패';
        await verify('"게시물 작성 실패" 창이 노출되지 않는다', 실패창, false);
        if (실패창) await 글쓰기.창버튼누르기('취소');
        await verify('[게시] 버튼이 다시 활성화된다', await 글쓰기.게시켜졌나(), true);
      });
    });
  });

});

async function 서버에닿을때까지게시하기(driver: AppDriver, 글쓰기: 글쓰기화면): Promise<void> {
  await 글쓰기.게시누르기();
  await 될때까지(
    driver,
    async () => {
      const 뜬것 = await 먼저뜨는것(driver, { 홈: 홈화면.새글버튼, 실패창: 글쓰기화면.창버튼들 }, 15_000);
      if (뜬것 !== '실패창') return 뜬것 === '홈';
      await 글쓰기.창버튼누르기('재시도');
      return false;
    },
    60_000,
  );
}
