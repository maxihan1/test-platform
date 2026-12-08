import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 골드수, 메뉴우편숫자기다리기, 왼쪽아래인가, 지급번호찾기 } from './helpers/read.helper.js';
import { GM골드, QA우편회수, 계정되돌리기, 우편지급, 지급상태기다리기 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 우편함창 } from './pages/mail.page.js';

const 물약둘 = '[QA] TP067 물약 둘';
const 골드백 = '[QA] TP067 골드 백';
const 재화오십 = '[QA] TP067 재화 오십';
const 셋묶음 = '[QA] TP067 셋 묶음';
const 물약셋 = '[QA] TP067 물약 셋';
const 물약넷 = '[QA] TP067 물약 넷';
const 마지막 = '[QA] TP067 마지막';

const 삭제버튼 = defineCase({
  tcId: 'BRMO-FN-MAIL-041',
  name: '로비 화면 우편 줄 [삭제] 버튼 영역 진입 시 모든 우편 줄에 [삭제] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 우편함 창 노출 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 모두받기자리 = defineCase({
  tcId: 'BRMO-FN-MAIL-042',
  name: '로비 화면 우편함 왼쪽 아래 영역 진입 시 왼쪽 아래에 [모두 받기] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 우편함 창 노출 상태'],
  params: null,
  expected: null,
});

const 물약받기 = defineCase({
  tcId: 'BRMO-FN-MAIL-020',
  name: '로비 화면 [받기] 버튼 선택 시 가방 체력 물약이 2개 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 2개 첨부 우편 상태'],
  params: null,
  expected: null,
});

const 골드받기 = defineCase({
  tcId: 'BRMO-FN-MAIL-021',
  name: '로비 화면 [받기] 버튼 선택 후 골드 영역 진입 시 골드가 300 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 · 100 골드 첨부 우편 상태'],
  params: null,
  expected: null,
});

const 재화받기 = defineCase({
  tcId: 'BRMO-FN-MAIL-025',
  name: '로비 화면 [받기] 선택 후 골드 대기 시 골드가 50 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 재화 50 첨부 우편 상태'],
  params: null,
  expected: null,
});

const 받음알림 = defineCase({
  tcId: 'BRMO-FN-MAIL-022',
  name: '로비 화면 [받기] 선택 후 알림 대기 시 "받음: 체력 물약 x1, 사슬 갑옷 x1, 100 골드" 꼴로 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 1개 · 사슬 갑옷 1개 · 100 골드 첨부 우편 상태'],
  params: null,
  expected: null,
});

const 수량알림 = defineCase({
  tcId: 'BRMO-FN-MAIL-023',
  name: '로비 화면 [받기] 선택 후 받기 알림 대기 시 받기 알림에 "체력 물약 x3" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 3개 첨부 우편 상태'],
  params: null,
  expected: null,
});

const 골드맨뒤 = defineCase({
  tcId: 'BRMO-FN-MAIL-024',
  name: '로비 화면 [받기] 선택 후 받기 알림 영역 대기 시 받기 알림 맨 뒤에 골드가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 · 골드 첨부 우편 상태'],
  params: null,
  expected: null,
});

const 지급상태 = defineCase({
  tcId: 'BRMO-FN-MAIL-028',
  name: '운영 API 지급 이력 읽기 시 그 우편 상태가 "TAKEN" 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 운영툴 지급 우편 받음 상태'],
  params: null,
  expected: null,
});

const 다시그림 = defineCase({
  tcId: 'BRMO-FN-MAIL-044',
  name: '로비 화면 [받기] 선택 시 우편 목록과 메뉴 숫자가 바로 다시 그려져 숫자가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 우편 1통 · 메뉴 숫자 1 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-067',
  name: '아이템 · 골드 첨부 우편을 [받기]로 받아 가방 · 골드 · 알림 · 운영툴 지급 상태를 보고 목록이 다시 그려지는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [삭제버튼, 모두받기자리, 물약받기, 골드받기, 재화받기, 받음알림, 수량알림, 골드맨뒤, 지급상태, 다시그림],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);

  await test.cleanup('QA 우편 회수 · 일반 회원 기준 상태로 되돌리기', async () => {
    await QA우편회수(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원을 기준 상태로 되돌려 로그인한 뒤 첨부 우편 일곱 통을 보내고 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 우편지급(admin, '일반 회원', {
      제목: 물약둘,
      아이템: [{ itemName: '체력 물약', quantity: 2 }],
    });
    await 우편지급(admin, '일반 회원', { 제목: 골드백, 골드: 100 });
    await 우편지급(admin, '일반 회원', { 제목: 재화오십, 골드: 50 });
    await 우편지급(admin, '일반 회원', {
      제목: 셋묶음,
      아이템: [
        { itemName: '체력 물약', quantity: 1 },
        { itemName: '사슬 갑옷', quantity: 1 },
      ],
      골드: 100,
    });
    await 우편지급(admin, '일반 회원', {
      제목: 물약셋,
      아이템: [{ itemName: '체력 물약', quantity: 3 }],
    });
    await 우편지급(admin, '일반 회원', {
      제목: 물약넷,
      아이템: [{ itemName: '체력 물약', quantity: 4 }],
      골드: 70,
    });
    await 우편지급(admin, '일반 회원', {
      제목: 마지막,
      아이템: [{ itemName: '체력 물약', quantity: 1 }],
    });
    await 로비로(game, admin);
  });

  await test.case(삭제버튼, async () => {
    await test.step('우편 줄 [삭제] 버튼 영역 진입', async () => {
      const 창 = await 우편함창.열기(game);
      await verify('"[QA] TP067 마지막" 우편 줄이 표시된다', (await 창.줄기다리기(마지막)) !== null, true, { blocker: true });
      const 줄들 = await 창.우편줄들();
      await verify(
        '모든 우편 줄에 [삭제] 버튼이 노출된다',
        줄들.every((줄) => 줄.버튼들.includes('삭제')),
        true,
      );
    });
  });

  await test.case(모두받기자리, async () => {
    await test.step('우편함 왼쪽 아래 영역 진입', async () => {
      const 창 = await 우편함창.열기(game);
      await verify('[우편함] 창 목록 영역이 노출된다', await 우편함창.열렸나(game), true, { blocker: true });
      const 자리 = await 창.모두받기자리();
      await verify('왼쪽 아래에 [모두 받기] 버튼이 노출된다', 왼쪽아래인가(자리.버튼, 자리.창), true);
    });
  });

  await test.case(물약받기, async () => {
    await test.step('[받기] 버튼 선택', async () => {
      const 앞 = await (await 가방창.열기(game)).개수('체력 물약');
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(물약둘);
      await verify('체력 물약 첨부 우편 줄이 표시된다', 줄?.첨부.includes('체력 물약') ?? false, true, { blocker: true });
      await 창.받기(물약둘);
      await 창.첨부바뀔때까지(물약둘, 줄?.첨부 ?? '');
      const 뒤 = await (await 가방창.열기(game)).개수기다리기('체력 물약', 앞 + 2);
      await verify('가방 체력 물약이 2개 늘어난다', 뒤 - 앞, 2);
    });
  });

  await test.case(골드받기, async () => {
    await test.step('골드 200 으로 맞추기', async () => {
      await GM골드(game, 200);
      await verify('상단 바 골드가 200 으로 맞춰진다', await new HUD부품(game).골드수기다리기(200), 200, { blocker: true });
    });
    await test.step('[받기] 버튼 선택 후 골드 영역 진입', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(골드백);
      await 창.받기(골드백);
      await 창.첨부바뀔때까지(골드백, 줄?.첨부 ?? '');
      await verify('골드가 300 으로 표시된다', await new HUD부품(game).골드수기다리기(300), 300);
    });
  });

  await test.case(재화받기, async () => {
    await test.step('[받기] 선택 후 골드 대기', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(재화오십);
      await verify('50 골드 첨부 우편 줄이 표시된다', 줄?.첨부.includes('50 골드') ?? false, true, { blocker: true });
      const 앞 = await 골드수(game);
      await 창.받기(재화오십);
      const 뒤 = await new HUD부품(game).골드수기다리기(앞 + 50);
      await verify('골드가 50 늘어난다', 뒤 - 앞, 50);
    });
  });

  await test.case(받음알림, async () => {
    await test.step('[받기] 선택 후 알림 대기', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(셋묶음);
      await verify('사슬 갑옷 첨부 우편 줄이 표시된다', 줄?.첨부.includes('사슬 갑옷') ?? false, true, { blocker: true });
      await 창.받기(셋묶음);
      await verify('"받음: 체력 물약 x1, 사슬 갑옷 x1, 100 골드" 꼴로 알림이 노출된다', (await hud.알림기다리기('받음: 체력 물약 x1, 사슬 갑옷 x1, 100 골드', 10_000)) !== null, true);
    });
  });

  await test.case(수량알림, async () => {
    await test.step('[받기] 선택 후 받기 알림 대기', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(물약셋);
      await verify('체력 물약 3개 첨부 우편 줄이 표시된다', 줄?.첨부.includes('체력 물약 x3') ?? false, true, { blocker: true });
      await 창.받기(물약셋);
      const 알림 = await hud.알림모으기(10_000, '체력 물약 x3');
      await verify(
        '받기 알림에 "체력 물약 x3" 이 표시된다',
        알림.some((글) => 글.startsWith('받음') && 글.includes('체력 물약 x3')),
        true,
      );
    });
  });

  await test.case(골드맨뒤, async () => {
    await test.step('[받기] 선택 후 받기 알림 영역 대기', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(물약넷);
      await verify('체력 물약 · 골드 첨부 우편 줄이 표시된다', 줄?.첨부.includes('골드') ?? false, true, { blocker: true });
      await 창.받기(물약넷);
      const 알림 = await hud.알림모으기(10_000, '체력 물약 x4');
      const 받기알림 = 알림.find((글) => 글.startsWith('받음') && 글.includes('체력 물약 x4')) ?? '';
      await verify('받기 알림 맨 뒤에 골드가 표시된다', /\d+ 골드$/.test(받기알림), true);
    });
  });

  await test.case(지급상태, async () => {
    await test.step('운영 API 지급 이력 읽기', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(물약둘);
      await verify('받은 우편 줄이 "첨부 없음" 으로 표시된다', 줄?.첨부 ?? '', '첨부 없음', { blocker: true });
      const 번호 = await 지급번호찾기(admin, 물약둘);
      await verify('그 우편 상태가 "TAKEN" 으로 표시된다', await 지급상태기다리기(admin, 번호, 'TAKEN', 20_000), 'TAKEN');
    });
  });

  await test.case(다시그림, async () => {
    await test.step('[받기] 선택', async () => {
      await verify('메뉴 우편 숫자가 1 로 표시된다', await 메뉴우편숫자기다리기(game, 1, 15_000), 1, { blocker: true });
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(마지막);
      await 창.받기(마지막);
      const 목록 = await verify('우편 목록이 다시 그려져 "첨부 없음" 으로 표시된다', await 창.첨부바뀔때까지(마지막, 줄?.첨부 ?? ''), '첨부 없음');
      const 숫자 = await verify('메뉴 우편 숫자가 노출되지 않는다', await 메뉴우편숫자기다리기(game, 0, 10_000), 0);
      await verify('우편 목록과 메뉴 숫자가 바로 다시 그려져 숫자가 노출되지 않는다', 목록 && 숫자, true);
    });
  });
});
