import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바, HUD알림 } from './components/hud-window.component.js';
import { 가방개수맞추기, 우편받아두기, 우편함열고기다리기, 우편함정리 } from './helpers/items.helper.js';
import { 색이름 } from './helpers/social.helper.js';
import { 바뀔때까지, 새알림기다리기, 새알림모으기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기록없는첨부우편, 기준으로되돌리기, 실패걸기, 우편지급, 제목으로지급찾기 } from './helpers/game-state.helper.js';
import { GM골드, GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 안내창 } from './pages/popup.page.js';
import { type 우편함창 } from './pages/mail.page.js';

const 받으면첨부없음 = defineCase({
  tcId: 'BRMO-FN-MAIL-016',
  name: '우편 [받기] 버튼 선택 후 우편 줄 읽기 시 우편 줄 첨부가 비워져 표시된다',
  platforms: ['android'],
  precondition: ['골드 첨부 우편 1통 상태'],
  params: z.object({
    loginId: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    loginPassword: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 저장실패알림 = defineCase({
  tcId: 'BRMO-FN-MAIL-018',
  name: '받기 저장 실패 중 [받기] 버튼 선택 후 알림 읽기 시 "우편을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['우편 받기 저장 실패 걸린 · 골드 첨부 우편 1통 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 받은단검 = defineCase({
  tcId: 'BRMO-FN-MAIL-019',
  name: '우편 [받기] 버튼 선택 후 가방 창 진입 시 가방에 "녹슨 단검"이 1개 표시된다',
  platforms: ['android'],
  precondition: ['"녹슨 단검" 첨부 우편 1통 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 재화상단바 = defineCase({
  tcId: 'BRMO-FN-MAIL-025',
  name: '재화 첨부 우편 [받기] 버튼 선택 후 상단 바 읽기 시 상단 바 골드가 받기 전보다 늘어 표시된다',
  platforms: ['android'],
  precondition: ['골드 100 첨부 우편 1통 · 골드 200 상태'],
  elements: ['flow:골드-우편'],
  params: null,
  expected: null,
});

const 모르는첨부글 = defineCase({
  tcId: 'BRMO-FN-MAIL-026',
  name: '우편함 진입 후 첨부 줄 읽기 시 첨부 줄에 "알 수 없는 아이템" 이 표시된다',
  platforms: ['android'],
  precondition: ['기록에 없는 첨부 우편 1통 상태'],
  params: null,
  expected: null,
});

const 모르는첨부가방 = defineCase({
  tcId: 'BRMO-FN-MAIL-027',
  name: '기록에 없는 첨부 [받기] 버튼 선택 후 가방 창 진입 시 가방에 알 수 없는 아이템이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['기록에 없는 첨부 우편 1통 상태'],
  params: null,
  expected: null,
});

const 지급이력받음 = defineCase({
  tcId: 'BRMO-FN-MAIL-028',
  name: '우편 [받기] 버튼 선택 후 운영툴 지급 이력 읽기 시 운영툴 지급 이력의 우편 상태가 TAKEN 으로 표시된다',
  platforms: ['android'],
  precondition: ['"체력 물약" 첨부 우편 1통 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 모두받기알림 = defineCase({
  tcId: 'BRMO-FN-MAIL-030',
  name: '[모두 받기] 버튼 선택 후 알림 읽기 시 받기 알림이 2개 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(우편함 창 Row[6] 글을 5000ms 동안 하나로 못 읽었다)',
  precondition: ['첨부 우편 2통 상태'],
  params: null,
  expected: null,
});

const 삭제확인창 = defineCase({
  tcId: 'BRMO-FN-MAIL-033',
  name: '우편 [삭제] 버튼 선택 후 확인 창 찾기 시 삭제 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['첨부 없는 우편 1통 상태'],
  params: null,
  expected: null,
});

const 회색첨부없음 = defineCase({
  tcId: 'BRMO-FN-MAIL-038',
  name: '첨부 없는 우편 줄 읽기 시 회색 "첨부 없음" 이 표시된다',
  platforms: ['android'],
  precondition: ['첨부 없는 우편 1통 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-075',
  name: '우편 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [받으면첨부없음, 저장실패알림, 받은단검, 재화상단바, 모르는첨부글, 모르는첨부가방, 지급이력받음, 삭제확인창, 회색첨부없음, 모두받기알림],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword, '두 번째 플레이어');
  const 바 = new HUD상단바(game);
  const 알림 = new HUD알림(game);

  const 지급상태 = async (제목: string): Promise<string | null> => (await 제목으로지급찾기(admin, 제목)).mails[0]?.status ?? null;

  const 보내고상태 = async (제목: string, 아이템: { itemName: string; quantity: number }[], 골드 = 0): Promise<string | null> => {
    await 우편지급(admin, 둘째.아이디, 제목, 아이템, 골드);
    return 지급상태(제목);
  };

  const 받고첨부 = async (우편함: 우편함창, 제목: string): Promise<string> => {
    const 앞 = (await 우편함.줄글(제목)).첨부;
    await 우편함.받기(제목);
    return 바뀔때까지(async () => (await 우편함.줄글(제목)).첨부, 앞);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(받으면첨부없음, async () => {
    await test.step('우편 [받기] 버튼 선택 후 우편 줄 읽기', async () => {
      await verify('골드 첨부 우편 1통 상태', await 보내고상태('QA075 골드', [], 100), 'SENT', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA075 골드');
      await verify('우편 줄 첨부가 비워져 표시된다', await 받고첨부(우편함, 'QA075 골드'), '첨부 없음');
    });
  });

  await test.case(저장실패알림, async () => {
    await test.step('받기 저장 실패 중 [받기] 버튼 선택 후 알림 읽기', async () => {
      const 우편 = await verify('골드 첨부 우편이 SENT 로 표시된다', await 보내고상태('QA075 실패 알림', [], 100), 'SENT', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA075 실패 알림');
      await verify('우편 받기 저장 실패 걸린 · 골드 첨부 우편 1통 상태', 우편, true, { blocker: true });
      const 앞알림 = await 알림.알림글들();
      await 실패걸기(admin, '/api/savemailmessage', 1);
      await 우편함.받기('QA075 실패 알림');
      await verify('"우편을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요" 오류 알림이 노출된다', await 새알림기다리기(game, 앞알림, '받지 못했'), '우편을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요');
    });
  });

  await test.case(받은단검, async () => {
    await test.step('우편 [받기] 버튼 선택 후 가방 창 진입', async () => {
      await 가방개수맞추기(game, '녹슨 단검', 0);
      await verify('"녹슨 단검" 첨부 우편 1통 상태', await 보내고상태('QA075 단검', [{ itemName: '녹슨 단검', quantity: 1 }]), 'SENT', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA075 단검');
      await 받고첨부(우편함, 'QA075 단검');
      const 가방 = await 가방창.열기(game);
      await verify('가방에 "녹슨 단검"이 1개 표시된다', (await 가방.줄순번들('녹슨 단검')).length, 1);
    });
  });

  await test.case(재화상단바, async () => {
    await test.step('재화 첨부 우편 [받기] 버튼 선택 후 상단 바 읽기', async () => {
      const 우편 = await verify('골드 100 첨부 우편이 SENT 로 표시된다', await 보내고상태('QA075 재화', [], 100), 'SENT', { blocker: true });
      await GM골드(game, 200);
      const 골드 = await verify('서버 골드가 200 으로 표시된다', (await GM상태(game))['골드'], '200', { blocker: true });
      await verify('골드 100 첨부 우편 1통 · 골드 200 상태', 우편 && 골드, true, { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA075 재화');
      const 앞 = await 바.골드글();
      await 우편함.받기('QA075 재화');
      await verify('상단 바 골드가 받기 전보다 늘어 표시된다', await 바뀔때까지(() => 바.골드글(), 앞), '300 G');
    });
  });

  await test.case(모르는첨부글, async () => {
    await test.step('우편함 진입 후 첨부 줄 읽기', async () => {
      await 기록없는첨부우편(admin, 둘째.아이디, 둘째.비밀번호, 'QA075 모름 하나');
      const 우편함 = await 우편함열고기다리기(game, 'QA075 모름 하나');
      await verify('기록에 없는 첨부 우편 1통 상태', (await 우편함.우편제목들()).filter((제목) => 제목 === 'QA075 모름 하나').length, 1, { blocker: true });
      await verify('첨부 줄에 "알 수 없는 아이템" 이 표시된다', (await 우편함.줄글('QA075 모름 하나')).첨부, '알 수 없는 아이템');
    });
  });

  await test.case(모르는첨부가방, async () => {
    await test.step('기록에 없는 첨부 [받기] 버튼 선택 후 가방 창 진입', async () => {
      const 앞목록 = await (await 가방창.열기(game)).줄이름들();
      await 기록없는첨부우편(admin, 둘째.아이디, 둘째.비밀번호, 'QA075 모름 둘');
      const 우편함 = await 우편함열고기다리기(game, 'QA075 모름 둘');
      await verify('기록에 없는 첨부 우편 1통 상태', (await 우편함.우편제목들()).filter((제목) => 제목 === 'QA075 모름 둘').length, 1, { blocker: true });
      const 앞알림 = await 알림.알림글들();
      await 우편함.받기('QA075 모름 둘');
      await 새알림기다리기(game, 앞알림, '첨부');
      const 가방 = await 가방창.열기(game);
      await verify('가방에 알 수 없는 아이템이 노출되지 않는다', await 가방.줄이름들(), 앞목록);
    });
  });

  await test.case(지급이력받음, async () => {
    await test.step('우편 [받기] 버튼 선택 후 운영툴 지급 이력 읽기', async () => {
      await verify('"체력 물약" 첨부 우편 1통 상태', await 보내고상태('QA075 물약', [{ itemName: '체력 물약', quantity: 1 }]), 'SENT', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA075 물약');
      await 받고첨부(우편함, 'QA075 물약');
      await verify('운영툴 지급 이력의 우편 상태가 TAKEN 으로 표시된다', await 바뀔때까지(() => 지급상태('QA075 물약'), 'SENT'), 'TAKEN');
    });
  });

  await test.case(삭제확인창, async () => {
    await test.step('우편 [삭제] 버튼 선택 후 확인 창 찾기', async () => {
      await 우편받아두기(game, admin, 둘째.아이디, 'QA075 빈 우편', [{ itemName: '체력 물약', quantity: 1 }]);
      await verify('첨부 없는 우편 1통 상태', await 바뀔때까지(() => 지급상태('QA075 빈 우편'), 'SENT'), 'TAKEN', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA075 빈 우편');
      const 앞 = await 우편함.우편제목들();
      await 우편함.삭제('QA075 빈 우편');
      await 바뀔때까지(async () => ((await 우편함.빈우편함안내()) !== null ? [] : 우편함.우편제목들()), 앞);
      await verify('삭제 확인 창이 노출되지 않는다', await 안내창.떠있나(game), false);
    });
  });

  await test.case(회색첨부없음, async () => {
    await test.step('첨부 없는 우편 줄 읽기', async () => {
      await 우편받아두기(game, admin, 둘째.아이디, 'QA075 회색', [{ itemName: '체력 물약', quantity: 1 }]);
      await verify('첨부 없는 우편 1통 상태', await 바뀔때까지(() => 지급상태('QA075 회색'), 'SENT'), 'TAKEN', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA075 회색');
      const 글 = await verify('첨부 줄이 "첨부 없음" 으로 표시된다', (await 우편함.줄글('QA075 회색')).첨부, '첨부 없음');
      const 색 = await verify('첨부 줄 글 색이 회색으로 표시된다', 색이름(await 우편함.첨부색('QA075 회색')), '회색');
      await verify('회색 "첨부 없음" 이 표시된다', 글 && 색, true);
    });
  });

  await test.case(모두받기알림, async () => {
    await test.step('[모두 받기] 버튼 선택 후 알림 읽기', async () => {
      await 우편함정리(game);
      const 하나 = await verify('첫째 첨부 우편이 SENT 로 표시된다', await 보내고상태('QA075 모두 하나', [{ itemName: '체력 물약', quantity: 1 }]), 'SENT', { blocker: true });
      const 둘 = await verify('둘째 첨부 우편이 SENT 로 표시된다', await 보내고상태('QA075 모두 둘', [], 50), 'SENT', { blocker: true });
      await verify('첨부 우편 2통 상태', 하나 && 둘, true, { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA075 모두 둘');
      const 앞알림 = await 알림.알림글들();
      await 우편함.모두받기();
      const 받기알림 = (await 새알림모으기(game, 앞알림, 6)).filter((글) => 글.startsWith('받음'));
      await verify('받기 알림이 2개 노출된다', 받기알림.length, 2);
    });
  });
});
