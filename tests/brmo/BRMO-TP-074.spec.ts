import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 색떼기 } from './components/hud-window.component.js';
import { 메뉴우편숫자, 우편받아두기, 우편함열고기다리기, 우편함정리 } from './helpers/items.helper.js';
import { 글색 } from './helpers/social.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 우편지급, 제목으로지급찾기 } from './helpers/game-state.helper.js';
import { 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로그인, 로비로, 메인메뉴로, 지금장면 } from './helpers/play.helper.js';
import { 우편함창 } from './pages/mail.page.js';

const 지급하나 = defineCase({
  tcId: 'BRMO-FN-MAIL-001',
  name: '운영툴 지급으로 우편 1통 보낸 뒤 우편함 진입 시 우편함에 보낸 우편 1통이 표시된다',
  platforms: ['android'],
  precondition: ['우편함 빈 상태'],
  params: z.object({
    loginId: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    loginPassword: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 쓰기없음 = defineCase({
  tcId: 'BRMO-FN-MAIL-002',
  name: '로비 우편함 창 버튼 읽기 시 우편 쓰기 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 제목보임 = defineCase({
  tcId: 'BRMO-FN-MAIL-003',
  name: '우편함 진입 후 우편 줄 읽기 시 우편 줄에 보낸 우편 제목이 표시된다',
  platforms: ['android'],
  precondition: ['골드 첨부 우편 1통 상태'],
  params: null,
  expected: null,
});

const 최근위 = defineCase({
  tcId: 'BRMO-FN-MAIL-004',
  name: '우편함 진입 후 맨 위 줄 읽기 시 나중에 보낸 우편이 맨 위에 표시된다',
  platforms: ['android'],
  precondition: ['우편 2통 상태'],
  params: null,
  expected: null,
});

const 금색점 = defineCase({
  tcId: 'BRMO-FN-MAIL-005',
  name: '우편함 진입 후 제목 앞 글자 읽기 시 제목 앞에 금색 "●" 가 노출된다',
  platforms: ['android'],
  precondition: ['안 읽은 우편 1통 상태'],
  params: null,
  expected: null,
});

const 바탕다름 = defineCase({
  tcId: 'BRMO-FN-MAIL-006',
  name: '우편함 진입 후 줄 바탕 색 읽기 시 안 읽은 우편 줄 바탕이 읽은 우편 줄과 다른 색으로 표시된다',
  platforms: ['android'],
  precondition: ['안 읽은 우편 1통 · 읽은 우편 1통 상태'],
  params: null,
  expected: null,
});

const 다시접속읽음 = defineCase({
  tcId: 'BRMO-FN-MAIL-007',
  name: '우편함을 연 뒤 다시 접속해 우편함 진입 시 제목 앞에 "●" 가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['안 읽은 우편 1통 상태'],
  params: null,
  expected: null,
});

const 첨부남은숫자 = defineCase({
  tcId: 'BRMO-FN-MAIL-010',
  name: '메뉴 우편 버튼 숫자 읽기 시 메뉴 우편 숫자가 1 로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(우편함 창 Row[7] 글을 5000ms 동안 하나로 못 읽었다)',
  precondition: ['읽었고 첨부가 남은 우편 1통 상태'],
  params: null,
  expected: null,
});

const 숫자없음 = defineCase({
  tcId: 'BRMO-FN-MAIL-011',
  name: '메뉴 우편 버튼 글자 읽기 시 메뉴 우편 버튼이 숫자 없이 "우편" 으로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-MAIL-010 가 통과하지 못해 실행되지 않음)',
  precondition: ['우편함 빈 상태'],
  params: null,
  expected: null,
});

const 빈안내 = defineCase({
  tcId: 'BRMO-FN-MAIL-014',
  name: '우편함 창 진입 시 "받은 우편이 없습니다" 문구가 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-MAIL-010 가 통과하지 못해 실행되지 않음)',
  precondition: ['우편함 빈 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-074',
  name: '우편 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [지급하나, 쓰기없음, 제목보임, 최근위, 금색점, 바탕다름, 다시접속읽음, 숫자없음, 빈안내, 첨부남은숫자],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword, '두 번째 플레이어');
  const 물약하나 = [{ itemName: '체력 물약', quantity: 1 }];

  const 보내고상태 = async (제목: string, 골드 = 0): Promise<string | null> => {
    await 우편지급(admin, 둘째.아이디, 제목, 골드 > 0 ? [] : 물약하나, 골드);
    return (await 제목으로지급찾기(admin, 제목)).mails[0]?.status ?? null;
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(지급하나, async () => {
    await test.step('운영툴 지급으로 우편 1통 보낸 뒤 우편함 진입', async () => {
      await verify('우편함 빈 상태', (await 우편함정리(game)).length, 0, { blocker: true });
      await 우편지급(admin, 둘째.아이디, 'QA074 하나', 물약하나);
      const 우편함 = await 우편함열고기다리기(game, 'QA074 하나');
      await verify('우편함에 보낸 우편 1통이 표시된다', await 우편함.우편제목들(), ['QA074 하나']);
    });
  });

  await test.case(쓰기없음, async () => {
    await test.step('우편함 창 버튼 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 열린창모두닫기(game);
      const 우편함 = await 우편함창.열기(game);
      await verify('우편 쓰기 버튼이 노출되지 않는다', (await 우편함.창단추들()).filter((이름) => 이름.includes('쓰기')), []);
    });
  });

  await test.case(제목보임, async () => {
    await test.step('우편함 진입 후 우편 줄 읽기', async () => {
      await verify('골드 첨부 우편 1통 상태', await 보내고상태('QA074 골드', 100), 'SENT', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA074 골드');
      await verify('우편 줄에 보낸 우편 제목이 표시된다', (await 우편함.줄글('QA074 골드')).제목, 'QA074 골드');
    });
  });

  await test.case(최근위, async () => {
    await test.step('우편함 진입 후 맨 위 줄 읽기', async () => {
      const 먼저 = await verify('먼저 보낸 우편이 SENT 로 표시된다', await 보내고상태('QA074 먼저'), 'SENT', { blocker: true });
      const 나중 = await verify('나중에 보낸 우편이 SENT 로 표시된다', await 보내고상태('QA074 나중'), 'SENT', { blocker: true });
      await verify('우편 2통 상태', 먼저 && 나중, true, { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA074 나중');
      await verify('나중에 보낸 우편이 맨 위에 표시된다', (await 우편함.우편제목들())[0] ?? null, 'QA074 나중');
    });
  });

  await test.case(금색점, async () => {
    await test.step('우편함 진입 후 제목 앞 글자 읽기', async () => {
      await verify('안 읽은 우편 1통 상태', await 보내고상태('QA074 금색 점'), 'SENT', { blocker: true });
      const 줄 = await (await 우편함열고기다리기(game, 'QA074 금색 점')).줄글('QA074 금색 점');
      const 점 = await verify('제목 앞에 "●" 가 노출된다', 색떼기(줄.안읽음표시), '●');
      const 색 = await verify('"●" 색이 #FFD152 로 표시된다', 글색(줄.안읽음표시), '#FFD152');
      await verify('제목 앞에 금색 "●" 가 노출된다', 점 && 색, true);
    });
  });

  await test.case(바탕다름, async () => {
    await test.step('우편함 진입 후 줄 바탕 색 읽기', async () => {
      await 우편받아두기(game, admin, 둘째.아이디, 'QA074 읽은 우편', 물약하나);
      const 읽음 = await verify('읽은 우편이 TAKEN 으로 표시된다', (await 제목으로지급찾기(admin, 'QA074 읽은 우편')).mails[0]?.status, 'TAKEN', { blocker: true });
      const 안읽음 = await verify('안 읽은 우편이 SENT 로 표시된다', await 보내고상태('QA074 안 읽은 바탕'), 'SENT', { blocker: true });
      await verify('안 읽은 우편 1통 · 읽은 우편 1통 상태', 읽음 && 안읽음, true, { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA074 안 읽은 바탕');
      const 안읽은색 = await 우편함.바탕색('QA074 안 읽은 바탕');
      const 읽은색 = await 우편함.바탕색('QA074 읽은 우편');
      await verify('안 읽은 우편 줄 바탕이 읽은 우편 줄과 다른 색으로 표시된다', JSON.stringify(안읽은색) === JSON.stringify(읽은색), false);
    });
  });

  await test.case(다시접속읽음, async () => {
    await test.step('우편함을 연 뒤 다시 접속해 우편함 진입', async () => {
      await 우편지급(admin, 둘째.아이디, 'QA074 안 읽음', 물약하나);
      const 처음 = await 우편함열고기다리기(game, 'QA074 안 읽음');
      await verify('안 읽은 우편 1통 상태', 색떼기((await 처음.줄글('QA074 안 읽음')).안읽음표시), '●', { blocker: true });
      await 메인메뉴로(game);
      await 로그인(game, 둘째.아이디, 둘째.비밀번호);
      const 다시 = await 우편함열고기다리기(game, 'QA074 안 읽음');
      await verify('제목 앞에 "●" 가 노출되지 않는다', (await 다시.줄글('QA074 안 읽음')).안읽음표시, null);
    });
  });

  await test.case(숫자없음, async () => {
    await test.step('메뉴 우편 버튼 글자 읽기', async () => {
      await verify('우편함 빈 상태', (await 우편함정리(game)).length, 0, { blocker: true });
      await verify('메뉴 우편 버튼이 숫자 없이 "우편" 으로 표시된다', await 메뉴우편숫자(game), null);
    });
  });

  await test.case(빈안내, async () => {
    await test.step('우편함 창 진입', async () => {
      await verify('우편함 빈 상태', (await 우편함정리(game)).length, 0, { blocker: true });
      await 열린창모두닫기(game);
      const 우편함 = await 우편함창.열기(game);
      await verify('"받은 우편이 없습니다" 문구가 노출된다', await 우편함.빈우편함안내(), '받은 우편이 없습니다');
    });
  });

  await test.case(첨부남은숫자, async () => {
    await test.step('메뉴 우편 버튼 숫자 읽기', async () => {
      await 우편함정리(game);
      await 우편지급(admin, 둘째.아이디, 'QA074 읽음 첨부', 물약하나);
      await (await 우편함열고기다리기(game, 'QA074 읽음 첨부')).닫기();
      const 다시연 = await 우편함열고기다리기(game, 'QA074 읽음 첨부');
      const 읽음 = await verify('우편 제목 앞에 안 읽음 표시가 노출되지 않는다', (await 다시연.줄글('QA074 읽음 첨부')).안읽음표시, null, { blocker: true });
      const 첨부 = await verify('우편 줄에 [받기] 버튼이 노출된다', (await 다시연.줄단추들('QA074 읽음 첨부')).includes('받기'), true, { blocker: true });
      await verify('읽었고 첨부가 남은 우편 1통 상태', 읽음 && 첨부, true, { blocker: true });
      await 열린창모두닫기(game);
      await verify('메뉴 우편 숫자가 1 로 표시된다', await 메뉴우편숫자(game), 1);
    });
  });
});
