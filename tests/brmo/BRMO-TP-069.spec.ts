import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 아이템이름후보글, 알림없을때까지, 지급번호찾기 } from './helpers/read.helper.js';
import { QA우편회수, 계정되돌리기, 기록없는우편넣기, 실패걸기, 우편지급, 지급상태기다리기, 지급회수 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 우편함창 } from './pages/mail.page.js';
import { 상점창 } from './pages/shop.page.js';

const 기록없음 = '[QA] TP069 기록 없음';
const 실패물약우편 = '[QA] TP069 실패 물약';
const 실패알림우편 = '[QA] TP069 실패 알림';
const 두번우편 = '[QA] TP069 두 번';
const 회수전 = '[QA] TP069 회수 전';
const 회수뒤 = '[QA] TP069 회수 뒤';
const 물약하나 = [{ itemName: '체력 물약', quantity: 1 }];

const 알수없는첨부 = defineCase({
  tcId: 'BRMO-FN-MAIL-026',
  name: '로비 화면 [우편함] 창 진입 시 그 우편 첨부가 "알 수 없는 아이템" 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 기록에 없는 첨부 우편 도착 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 첨부읽기실패 = defineCase({
  tcId: 'BRMO-FN-MAIL-016',
  name: '로비 화면 그 우편 [받기] 선택 시 "첨부 정보를 읽지 못했습니다. 잠시 뒤 다시 시도해 주세요" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 기록에 없는 첨부만 달린 우편 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 가방그대로 = defineCase({
  tcId: 'BRMO-FN-MAIL-027',
  name: '로비 화면 그 우편 [받기] 선택 후 가방 진입 시 가방이 그대로이고 우편에 첨부가 남아 있다',
  platforms: ['android'],
  precondition: ['로비 화면 · 기록에 없는 첨부 우편 상태'],
  params: null,
  expected: null,
});

const 실패물약 = defineCase({
  tcId: 'BRMO-FN-MAIL-018',
  name: '로비 화면 [받기] 선택 후 가방 진입 시 가방 체력 물약 수가 변경되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 첨부 우편 · 우편 받기 요청 실패 걸기 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 받기실패알림 = defineCase({
  tcId: 'BRMO-FN-MAIL-019',
  name: '로비 화면 [받기] 선택 시 "우편을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 우편 · 우편 받기 요청 실패 걸기 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 두번받기 = defineCase({
  tcId: 'BRMO-FN-DUP-003',
  name: '로비 화면 [받기] 버튼 빠르게 2번 선택 시 체력 물약이 1개만 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 1개 첨부 우편 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 회수첨부사라짐 = defineCase({
  tcId: 'BRMO-FN-OPS-001',
  name: '로비 화면 운영툴로 그 지급 회수 후 우편함 다시 진입 시 그 우편 첨부가 사라진다',
  platforms: ['android'],
  precondition: ['로비 화면 · 안 받은 첨부 우편 상태'],
  params: null,
  expected: null,
});

const 회수가방그대로 = defineCase({
  tcId: 'BRMO-FN-OPS-002',
  name: '로비 화면 운영툴로 그 지급 회수 시 가방 체력 물약 수가 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 첨부를 받은 우편 상태'],
  params: null,
  expected: null,
});

const 이름후보 = defineCase({
  tcId: 'BRMO-FN-OPS-003',
  name: '운영 API 아이템 이름 후보 읽기 시 아이템 이름 후보에 "조약돌" 이 표시된다',
  platforms: ['android'],
  precondition: ['조약돌 구매 경험 있는 캐릭터 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-069',
  name: '기록에 없는 첨부가 달린 우편과 받기 저장 실패를 만들어 받기 오류를 보고, 운영툴로 회수해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [알수없는첨부, 첨부읽기실패, 가방그대로, 실패물약, 받기실패알림, 두번받기, 회수첨부사라짐, 회수가방그대로, 이름후보],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);

  await test.cleanup('QA 우편 회수 · 일반 회원 기준 상태로 되돌리기', async () => {
    await QA우편회수(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기록에 없는 첨부 우편과 첨부 우편을 받은 일반 회원으로 로비 화면 진입', async () => {
    await 기록없는우편넣기(admin, '일반 회원', 기록없음);
    for (const 제목 of [실패물약우편, 실패알림우편, 두번우편, 회수전, 회수뒤]) await 우편지급(admin, '일반 회원', { 제목, 아이템: 물약하나 });
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
  });

  await test.case(알수없는첨부, async () => {
    await test.step('[우편함] 창 진입', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(기록없음);
      await verify('기록에 없는 첨부 우편 줄이 표시된다', 줄 !== null, true, {
        blocker: true,
      });
      await verify('그 우편 첨부가 "알 수 없는 아이템" 으로 표시된다', 줄?.첨부.includes('알 수 없는 아이템') ?? false, true);
    });
  });

  await test.case(첨부읽기실패, async () => {
    await test.step('그 우편 [받기] 선택', async () => {
      const 창 = await 우편함창.열기(game);
      await verify('기록에 없는 첨부 우편 줄이 표시된다', (await 창.줄기다리기(기록없음)) !== null, true, { blocker: true });
      await 창.받기(기록없음);
      await verify('"첨부 정보를 읽지 못했습니다. 잠시 뒤 다시 시도해 주세요" 오류 알림이 노출된다', (await hud.알림기다리기('첨부 정보를 읽지 못했습니다. 잠시 뒤 다시 시도해 주세요', 10_000)) !== null, true);
    });
  });

  await test.case(가방그대로, async () => {
    await test.step('그 우편 [받기] 선택 후 가방 진입', async () => {
      await 알림없을때까지(game);
      const 앞 = await (await 가방창.열기(game)).줄수();
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(기록없음);
      await verify('기록에 없는 첨부 우편 줄이 표시된다', 줄 !== null, true, {
        blocker: true,
      });
      await 창.받기(기록없음);
      await hud.알림기다리기('첨부 정보를 읽지 못했습니다', 10_000);
      const 뒤 = await (await 가방창.열기(game)).줄수();
      const 가방 = await verify('가방 줄 수가 그대로 표시된다', 뒤, 앞);
      const 남은줄 = await (await 우편함창.열기(game)).줄기다리기(기록없음);
      const 첨부 = await verify('우편 줄에 첨부가 남아 표시된다', 남은줄?.첨부.includes('알 수 없는 아이템') ?? false, true);
      await verify('가방이 그대로이고 우편에 첨부가 남아 있다', 가방 && 첨부, true);
    });
  });

  await test.case(실패물약, async () => {
    await test.step('[받기] 선택 후 가방 진입', async () => {
      const 앞 = await (await 가방창.열기(game)).개수('체력 물약');
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(실패물약우편);
      await verify('체력 물약 첨부 우편 줄이 표시된다', 줄?.첨부.includes('체력 물약') ?? false, true, { blocker: true });
      await 실패걸기(admin, '/api/savemailmessage');
      await 창.받기(실패물약우편);
      await hud.알림기다리기('우편을 받지 못했습니다', 10_000);
      const 뒤 = await (await 가방창.열기(game)).개수('체력 물약');
      await verify('가방 체력 물약 수가 변경되지 않는다', 뒤, 앞);
    });
  });

  await test.case(받기실패알림, async () => {
    await test.step('[받기] 선택', async () => {
      await 알림없을때까지(game);
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(실패알림우편);
      await verify('첨부 우편 줄이 표시된다', 줄?.첨부.includes('체력 물약') ?? false, true, { blocker: true });
      await 실패걸기(admin, '/api/savemailmessage');
      await 창.받기(실패알림우편);
      await verify('"우편을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요" 오류 알림이 노출된다', (await hud.알림기다리기('우편을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요', 10_000)) !== null, true);
    });
  });

  await test.case(두번받기, async () => {
    await test.step('[받기] 버튼 빠르게 2번 선택', async () => {
      const 앞 = await (await 가방창.열기(game)).개수('체력 물약');
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(두번우편);
      await verify('체력 물약 1개 첨부 우편 줄이 표시된다', 줄?.첨부.includes('체력 물약') ?? false, true, { blocker: true });
      await 창.빠르게두번받기(두번우편);
      await 창.첨부바뀔때까지(두번우편, 줄?.첨부 ?? '');
      const 뒤 = await (await 가방창.열기(game)).개수기다리기('체력 물약', 앞 + 2, 5_000);
      await verify('체력 물약이 1개만 늘어난다', 뒤 - 앞, 1);
    });
  });

  await test.case(회수첨부사라짐, async () => {
    await test.step('운영툴로 그 지급 회수 후 우편함 다시 진입', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(회수전);
      await verify('안 받은 첨부 우편 줄이 표시된다', 줄?.첨부.includes('체력 물약') ?? false, true, { blocker: true });
      await 지급회수(admin, await 지급번호찾기(admin, 회수전));
      await 창.닫기();
      const 다시 = await 우편함창.열기(game);
      const 첨부 = await 다시.첨부바뀔때까지(회수전, 줄?.첨부 ?? '', 15_000);
      await verify('그 우편 첨부가 사라진다', 첨부.includes('체력 물약'), false);
    });
  });

  await test.case(회수가방그대로, async () => {
    await test.step('체력 물약 첨부 우편 받기', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(회수뒤);
      if (줄 !== null && 줄.첨부 !== '첨부 없음') {
        await 창.받기(회수뒤);
        await 창.첨부바뀔때까지(회수뒤, 줄.첨부);
      }
      const 번호 = await 지급번호찾기(admin, 회수뒤);
      await verify('받은 우편 지급 상태가 "TAKEN" 으로 표시된다', await 지급상태기다리기(admin, 번호, 'TAKEN', 20_000), 'TAKEN', { blocker: true });
    });
    await test.step('운영툴로 그 지급 회수', async () => {
      const 앞 = await (await 가방창.열기(game)).개수('체력 물약');
      await 지급회수(admin, await 지급번호찾기(admin, 회수뒤));
      const 뒤 = await (await 가방창.열기(game)).개수기다리기('체력 물약', 앞 - 1, 5_000);
      await verify('가방 체력 물약 수가 그대로 표시된다', 뒤, 앞);
    });
  });

  await test.case(이름후보, async () => {
    await test.step('상점에서 조약돌 구매', async () => {
      await (await 상점창.열기(game)).구매('조약돌');
      const 개수 = await (await 가방창.열기(game)).개수기다리기('조약돌', 1);
      await verify('가방에 조약돌이 1개 이상 표시된다', 개수 >= 1, true, {
        blocker: true,
      });
    });
    await test.step('운영 API 아이템 이름 후보 읽기', async () => {
      await verify('아이템 이름 후보에 "조약돌" 이 표시된다', (await 아이템이름후보글(admin)).includes('조약돌'), true);
    });
  });
});
