import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바, HUD알림, 색떼기 } from './components/hud-window.component.js';
import { 메뉴우편숫자, 우편받아두기, 우편함열고기다리기, 우편함정리 } from './helpers/items.helper.js';
import { 바뀔때까지, 새알림기다리기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기록없는첨부우편, 기준으로되돌리기, 실패걸기, 우편지급, 제목으로지급찾기 } from './helpers/game-state.helper.js';
import { GM골드, GM상태, 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 우편함창 } from './pages/mail.page.js';

const 계정칸 = z.object({
  loginId: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  loginPassword: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
});

const 받기없음 = defineCase({
  tcId: 'BRMO-FN-MAIL-039',
  name: '첨부 없는 우편 줄 버튼 읽기 시 첨부 없는 줄에 [받기] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['첨부 없는 우편 1통 상태'],
  params: 계정칸,
  expected: null,
});

const 삭제있음 = defineCase({
  tcId: 'BRMO-FN-MAIL-040',
  name: '첨부 없는 우편 줄 [삭제] 버튼 읽기 시 첨부 없는 줄에도 [삭제] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['첨부 없는 우편 1통 상태'],
  params: null,
  expected: null,
});

const 모두받기자리 = defineCase({
  tcId: 'BRMO-FN-MAIL-041',
  name: '우편함 왼쪽 아래 버튼 읽기 시 왼쪽 아래에 [모두 받기] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 열자마자 = defineCase({
  tcId: 'BRMO-FN-MAIL-042',
  name: '운영툴 지급 직후 우편함 창 진입 시 창을 열자마자 방금 보낸 우편이 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(우편함 창 Row[1] 글을 5000ms 동안 하나로 못 읽었다)',
  precondition: ['우편함 빈 상태'],
  params: null,
  expected: null,
});

const 받고메뉴 = defineCase({
  tcId: 'BRMO-FN-MAIL-043',
  name: '우편 [받기] 버튼 선택 후 메뉴 읽기 시 메뉴 우편 버튼이 숫자 없이 "우편" 으로 바뀌어 표시된다',
  platforms: ['android'],
  precondition: ['첨부 우편 1통 상태'],
  params: null,
  expected: null,
});

const 다시열기 = defineCase({
  tcId: 'BRMO-FN-MAIL-008',
  name: '우편함을 닫았다 다시 열기 시 다시 연 우편함에 "●" 가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['안 읽은 우편 1통 상태'],
  params: null,
  expected: null,
});

const 삼십초 = defineCase({
  tcId: 'BRMO-FN-MAIL-012',
  name: '로비 운영툴로 우편 지급 후 30초 기다리기 시 메뉴 우편 숫자가 1 로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-MAIL-042 가 통과하지 못해 실행되지 않음)',
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 모르는첨부받기 = defineCase({
  tcId: 'BRMO-FN-MAIL-015',
  name: '기록에 없는 첨부 우편 [받기] 버튼 선택 시 "첨부 정보를 읽지 못했습니다. 잠시 뒤 다시 시도해 주세요" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['기록에 없는 첨부 우편 1통 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 실패골드 = defineCase({
  tcId: 'BRMO-FN-MAIL-017',
  name: '받기 저장 실패 중 [받기] 버튼 선택 시 골드가 받기 전 값으로 표시된다',
  platforms: ['android'],
  precondition: ['우편 받기 저장 실패 걸린 · 골드 첨부 우편 1통 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 골드더하기 = defineCase({
  tcId: 'BRMO-FN-MAIL-020',
  name: '우편 [받기] 버튼 선택 시 골드가 300 G 로 표시된다',
  platforms: ['android'],
  precondition: ['골드 100 첨부 우편 1통 · 골드 200 상태'],
  elements: ['flow:골드-우편'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-076',
  name: '우편 — 로비에서 차례로 해 본다 (3)',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [받기없음, 삭제있음, 모두받기자리, 받고메뉴, 다시열기, 모르는첨부받기, 실패골드, 골드더하기, 삼십초, 열자마자],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword, '두 번째 플레이어');
  const 바 = new HUD상단바(game);
  const 알림 = new HUD알림(game);
  const 물약하나 = [{ itemName: '체력 물약', quantity: 1 }];

  const 지급상태 = async (제목: string): Promise<string | null> => (await 제목으로지급찾기(admin, 제목)).mails[0]?.status ?? null;

  const 보내고상태 = async (제목: string, 골드 = 0): Promise<string | null> => {
    await 우편지급(admin, 둘째.아이디, 제목, 골드 > 0 ? [] : 물약하나, 골드);
    return 지급상태(제목);
  };

  const 비운우편 = async (제목: string): Promise<string | null> => {
    await 우편받아두기(game, admin, 둘째.아이디, 제목, 물약하나);
    return 바뀔때까지(() => 지급상태(제목), 'SENT');
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(받기없음, async () => {
    await test.step('첨부 없는 우편 줄 버튼 읽기', async () => {
      await verify('첨부 없는 우편 1통 상태', await 비운우편('QA076 빈 하나'), 'TAKEN', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA076 빈 하나');
      await verify('첨부 없는 줄에 [받기] 버튼이 노출되지 않는다', (await 우편함.줄단추들('QA076 빈 하나')).includes('받기'), false);
    });
  });

  await test.case(삭제있음, async () => {
    await test.step('첨부 없는 우편 줄 [삭제] 버튼 읽기', async () => {
      await verify('첨부 없는 우편 1통 상태', await 비운우편('QA076 빈 둘'), 'TAKEN', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA076 빈 둘');
      await verify('첨부 없는 줄에도 [삭제] 버튼이 노출된다', (await 우편함.줄단추들('QA076 빈 둘')).includes('삭제'), true);
    });
  });

  await test.case(모두받기자리, async () => {
    await test.step('우편함 왼쪽 아래 버튼 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 열린창모두닫기(game);
      const 우편함 = await 우편함창.열기(game);
      await verify('왼쪽 아래에 [모두 받기] 버튼이 노출된다', await 우편함.모두받기자리(), '왼쪽 아래');
    });
  });

  await test.case(받고메뉴, async () => {
    await test.step('우편 [받기] 버튼 선택 후 메뉴 읽기', async () => {
      await 우편함정리(game);
      await verify('첨부 우편 1통 상태', await 보내고상태('QA076 받고 메뉴'), 'SENT', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA076 받고 메뉴');
      const 앞 = await 메뉴우편숫자(game);
      await 우편함.받기('QA076 받고 메뉴');
      await verify('메뉴 우편 버튼이 숫자 없이 "우편" 으로 바뀌어 표시된다', await 바뀔때까지(() => 메뉴우편숫자(game), 앞), null);
    });
  });

  await test.case(다시열기, async () => {
    await test.step('우편함을 닫았다 다시 열기', async () => {
      await 우편지급(admin, 둘째.아이디, 'QA076 다시 열기', 물약하나);
      const 처음 = await 우편함열고기다리기(game, 'QA076 다시 열기');
      await verify('안 읽은 우편 1통 상태', 색떼기((await 처음.줄글('QA076 다시 열기')).안읽음표시), '●', { blocker: true });
      await 처음.닫기();
      const 다시 = await 우편함열고기다리기(game, 'QA076 다시 열기');
      await verify('다시 연 우편함에 "●" 가 노출되지 않는다', (await 다시.줄글('QA076 다시 열기')).안읽음표시, null);
    });
  });

  await test.case(모르는첨부받기, async () => {
    await test.step('기록에 없는 첨부 우편 [받기] 버튼 선택', async () => {
      await 기록없는첨부우편(admin, 둘째.아이디, 둘째.비밀번호, 'QA076 모름');
      const 우편함 = await 우편함열고기다리기(game, 'QA076 모름');
      await verify('기록에 없는 첨부 우편 1통 상태', (await 우편함.우편제목들()).filter((제목) => 제목 === 'QA076 모름').length, 1, { blocker: true });
      const 앞알림 = await 알림.알림글들();
      await 우편함.받기('QA076 모름');
      await verify('"첨부 정보를 읽지 못했습니다. 잠시 뒤 다시 시도해 주세요" 오류 알림이 노출된다', await 새알림기다리기(game, 앞알림, '첨부 정보'), '첨부 정보를 읽지 못했습니다. 잠시 뒤 다시 시도해 주세요');
    });
  });

  await test.case(실패골드, async () => {
    await test.step('받기 저장 실패 중 [받기] 버튼 선택', async () => {
      const 우편 = await verify('골드 첨부 우편이 SENT 로 표시된다', await 보내고상태('QA076 실패 골드', 100), 'SENT', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA076 실패 골드');
      await verify('우편 받기 저장 실패 걸린 · 골드 첨부 우편 1통 상태', 우편, true, { blocker: true });
      const 앞골드 = await 바.골드글();
      const 앞알림 = await 알림.알림글들();
      await 실패걸기(admin, '/api/savemailmessage', 1);
      await 우편함.받기('QA076 실패 골드');
      await 새알림기다리기(game, 앞알림, '받지 못했');
      await verify('골드가 받기 전 값으로 표시된다', await 바.골드글(), 앞골드);
    });
  });

  await test.case(골드더하기, async () => {
    await test.step('우편 [받기] 버튼 선택', async () => {
      const 우편 = await verify('골드 100 첨부 우편이 SENT 로 표시된다', await 보내고상태('QA076 골드 더하기', 100), 'SENT', { blocker: true });
      await GM골드(game, 200);
      const 골드 = await verify('서버 골드가 200 으로 표시된다', (await GM상태(game))['골드'], '200', { blocker: true });
      await verify('골드 100 첨부 우편 1통 · 골드 200 상태', 우편 && 골드, true, { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA076 골드 더하기');
      const 앞 = await 바.골드글();
      await 우편함.받기('QA076 골드 더하기');
      await verify('골드가 300 G 로 표시된다', await 바뀔때까지(() => 바.골드글(), 앞), '300 G');
    });
  });

  await test.case(삼십초, async () => {
    await test.step('운영툴로 우편 지급 후 30초 기다리기', async () => {
      await 우편함정리(game);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 열린창모두닫기(game);
      const 앞 = await 메뉴우편숫자(game);
      await 우편지급(admin, 둘째.아이디, 'QA076 삼십 초', 물약하나);
      await verify('메뉴 우편 숫자가 1 로 표시된다', await 바뀔때까지(() => 메뉴우편숫자(game), 앞, 30), 1);
    });
  });

  await test.case(열자마자, async () => {
    await test.step('운영툴 지급 직후 우편함 창 진입', async () => {
      await verify('우편함 빈 상태', (await 우편함정리(game)).length, 0, { blocker: true });
      await 우편지급(admin, 둘째.아이디, 'QA076 바로', 물약하나);
      const 우편함 = await 우편함열고기다리기(game, 'QA076 바로');
      await verify('창을 열자마자 방금 보낸 우편이 표시된다', (await 우편함.우편제목들())[0] ?? null, 'QA076 바로');
    });
  });
});
