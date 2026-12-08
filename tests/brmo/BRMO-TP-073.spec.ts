import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇모두끄기, 캐릭터정보 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 채팅창 } from './pages/chat.page.js';

const 메시지 = (글: string): string => 글.slice(글.indexOf(': ') + 2);

const 창열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-016',
  name: '로비 화면 채팅 띠 선택 시 [채팅] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 제목 = defineCase({
  tcId: 'BRMO-FN-CHAT-024',
  name: '[채팅] 창 진입 시 창 제목에 "채팅" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 창 노출 상태'],
  params: null,
  expected: null,
});

const 탭셋 = defineCase({
  tcId: 'BRMO-FN-CHAT-001',
  name: '[채팅] 창 채팅 탭 영역 진입 시 [전체] · [파티] · [길드] 탭이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 창 노출 상태'],
  params: null,
  expected: null,
});

const 안내글 = defineCase({
  tcId: 'BRMO-FN-CHAT-027',
  name: '[채팅] 창 입력칸 영역 진입 시 입력칸 안내 글에 "메시지 입력 (100자)" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 창 노출 상태'],
  params: null,
  expected: null,
});

const 보낸줄 = defineCase({
  tcId: 'BRMO-FN-CHAT-028',
  name: '[채팅] 창 "QA 둘" 입력 후 [보내기] 선택 시 채팅 창에 "[전체]" 줄로 "QA 둘" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 창 [전체] 탭 상태'],
  params: z.object({
    보낼글: z.string().min(1).max(100).describe('보낼 채팅 글 — 공백만이 아닌 100자 이하').default('QA 둘'),
  }),
  expected: null,
});

const 채팅띠두줄 = defineCase({
  tcId: 'BRMO-FN-HUD-011',
  name: '로비 화면 채팅 창 닫은 뒤 채팅 띠 영역 진입 시 채팅 띠에 최근 채팅 2줄이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 2줄 이상 보낸 상태'],
  params: null,
  expected: null,
});

const 줄꼴 = defineCase({
  tcId: 'BRMO-FN-CHAT-011',
  name: '[채팅] 창 전체 줄 진입 시 전체 채팅 줄이 "[전체] 캐릭터 이름: 글" 꼴로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 전체 채팅 1줄 보낸 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-073',
  name: '로비에서 채팅 창을 열어 탭 · 입력 칸을 보고 글을 보내 입력 칸과 채팅 띠가 바뀌는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [창열기, 제목, 탭셋, 안내글, 보낸줄, 채팅띠두줄, 줄꼴],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);

  await test.cleanup('치울 것 없음 — 켜 둔 봇만 끈다', async () => {
    await 봇모두끄기(admin);
  });

  await test.step('일반 회원 로그인 후 로비 화면 진입', async () => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(창열기, async () => {
    await test.step('채팅 띠 선택', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 창 = await 채팅창.열기(game);
      await verify('[채팅] 창이 노출된다', await 채팅창.열렸나(game), true);
      await verify('[채팅] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', await 창.배치문제(), []);
    });
  });

  await test.case(제목, async () => {
    await test.step('채팅 창 진입', async () => {
      const 창 = await 채팅창.열기(game);
      await verify('[채팅] 창이 열린 채 표시된다', await 채팅창.열렸나(game), true, { blocker: true });
      await verify('창 제목에 "채팅" 문구가 노출된다', await 창.제목(), '채팅');
    });
  });

  await test.case(탭셋, async () => {
    await test.step('채팅 탭 영역 진입', async () => {
      const 창 = await 채팅창.열기(game);
      await verify('[채팅] 창이 열린 채 표시된다', await 채팅창.열렸나(game), true, { blocker: true });
      await verify('[전체] · [파티] · [길드] 탭이 노출된다', (await 창.탭들()).join(', '), '전체, 파티, 길드');
    });
  });

  await test.case(안내글, async () => {
    await test.step('입력칸 영역 진입', async () => {
      const 창 = await 채팅창.열기(game);
      await verify('[채팅] 창이 열린 채 표시된다', await 채팅창.열렸나(game), true, { blocker: true });
      await verify('입력칸 안내 글에 "메시지 입력 (100자)" 문구가 노출된다', await 창.안내글(), '메시지 입력 (100자)');
    });
  });

  await test.case(보낸줄, async ({ params: 입력 }) => {
    await test.step('"QA 둘" 입력 후 [보내기] 선택', async () => {
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('전체');
      await verify('[채팅] 창이 열린 채 표시된다', await 채팅창.열렸나(game), true, { blocker: true });
      await 창.글보내기(입력.보낼글);
      const 줄 = await 창.줄기다리기(입력.보낼글);
      const 전체 = await verify('보낸 줄이 "[전체]" 로 시작해 표시된다', (줄?.글 ?? '').startsWith('[전체]'), true);
      const 글 = await verify('보낸 줄에 입력한 글이 표시된다', 메시지(줄?.글 ?? ''), 입력.보낼글);
      await verify('채팅 창에 "[전체]" 줄로 "QA 둘" 이 표시된다', 전체 && 글, true);
    });
  });

  await test.case(채팅띠두줄, async () => {
    await test.step('전체 채팅 2줄 보내기', async () => {
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('전체');
      await 창.글보내기('QA 띠 하나');
      await 창.줄기다리기('QA 띠 하나');
      await 창.글보내기('QA 띠 둘');
      await verify('채팅 창에 "QA 띠 둘" 줄이 표시된다', (await 창.줄기다리기('QA 띠 둘')) !== null, true, { blocker: true });
    });
    await test.step('채팅 창 닫은 뒤 채팅 띠 영역 진입', async () => {
      await (await 채팅창.열기(game)).닫기();
      const 띠 = await hud.채팅띠줄();
      const 두줄 = await verify('채팅 띠에 2줄이 표시된다', 띠.length, 2);
      const 앞줄 = await verify('채팅 띠 첫 줄에 "QA 띠 하나" 가 표시된다', (띠[0] ?? '').includes('QA 띠 하나'), true);
      const 뒷줄 = await verify('채팅 띠 둘째 줄에 "QA 띠 둘" 이 표시된다', (띠[1] ?? '').includes('QA 띠 둘'), true);
      await verify('채팅 띠에 최근 채팅 2줄이 표시된다', 두줄 && 앞줄 && 뒷줄, true);
    });
  });

  await test.case(줄꼴, async () => {
    await test.step('전체 채팅 1줄 보내기', async () => {
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('전체');
      await 창.글보내기('QA 꼴');
      await verify('채팅 창에 "QA 꼴" 줄이 표시된다', (await 창.줄기다리기('QA 꼴')) !== null, true, { blocker: true });
    });
    await test.step('채팅 창 전체 줄 진입', async () => {
      const 창 = await 채팅창.열기(game);
      const 줄 = await 창.줄기다리기('QA 꼴');
      const 캐릭터이름 = (await 캐릭터정보(admin, '일반 회원')).name;
      await verify('전체 채팅 줄이 "[전체] 캐릭터 이름: 글" 꼴로 표시된다', 줄?.글 === `[전체] ${캐릭터이름}: QA 꼴`, true);
    });
  });
});
