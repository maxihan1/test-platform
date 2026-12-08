import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 방로비로, 공지올리기, QA공지지우기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 메인메뉴로, 장면 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 공지제목 = '[QA] 공지 시험';
const 로비공지띠 = `${HUD부품.공지띠}/Bg/Text`;

const 로그인띠 = defineCase({
  tcId: 'BRMO-FN-NOTICE-002',
  name: '로그인 화면 [QA] 공지 1건 상태에서 공지 띠 영역 대기 시 로그인 화면 위쪽 공지 띠에 "[QA] 공지 시험" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · [QA] 공지 1건 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 띠모양 = defineCase({
  tcId: 'BRMO-FN-NOTICE-005',
  name: '로그인 화면 제목 · 본문 공지 띠 영역 대기 시 공지 띠에 "[공지] [QA] 공지 시험 — QA 본문" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 제목 "[QA] 공지 시험" · 본문 "QA 본문" 공지 상태'],
  params: null,
  expected: null,
});

const 금색머리 = defineCase({
  tcId: 'BRMO-FN-NOTICE-006',
  name: '로그인 화면 [QA] 공지 1건 상태에서 공지 띠 영역 대기 시 공지 띠 "[공지]" 글자가 금색으로 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · [QA] 공지 1건 상태'],
  params: null,
  expected: null,
});

const 돌아가며 = defineCase({
  tcId: 'BRMO-FN-NOTICE-009',
  name: '로그인 화면 [QA] 공지 2건 상태에서 공지 띠 영역 12초 대기 시 공지 띠 글이 다음 공지로 변경된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · [QA] 공지 2건 상태'],
  params: null,
  expected: null,
});

const 다시읽기 = defineCase({
  tcId: 'BRMO-FN-NOTICE-001',
  name: '로그인 화면 운영툴로 [QA] 공지 1건 더 올린 뒤 70초 대기 시 공지 띠에 새로 올린 공지가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 공지 띠 노출 상태'],
  params: null,
  expected: null,
});

const 로비띠 = defineCase({
  tcId: 'BRMO-FN-NOTICE-003',
  name: '일반 회원 로그인 상태에서 로비 화면 진입 시 로비 위쪽 공지 띠에 "[QA] 공지 시험" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태 · [QA] 공지 1건 상태'],
  params: null,
  expected: null,
});

const 던전숨김 = defineCase({
  tcId: 'BRMO-FN-NOTICE-004',
  name: '로비 화면 영웅 선택 후 [준비!] 로 던전 진입 시 던전 화면에 공지 띠가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · [QA] 공지 1건 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-023',
  name: '운영툴로 공지를 올리고 로그인 화면 공지 띠를 본 뒤 로그인해 로비 띠와 던전에서 숨는 것을 본다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  cases: [로그인띠, 띠모양, 금색머리, 돌아가며, 다시읽기, 로비띠, 던전숨김],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 로그인화면(game);
  const hud = new HUD부품(game);
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const 로그인화면에서기 = async (): Promise<void> => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
  };

  await test.cleanup('[QA] 공지 지우기 · 방을 로비로 되돌린다', async () => {
    await QA공지지우기(admin);
    await 방로비로(admin);
  });

  await test.step('로그인 화면 진입 후 [QA] 공지 올리기', async () => {
    await 로그인화면에서기();
    await 공지올리기(admin, 공지제목, 'QA 본문');
  });

  await test.case(로그인띠, async () => {
    await test.step('로그인 화면 공지 띠 영역 대기', async () => {
      await 로그인화면에서기();
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      const 띠 = (await 화면.공지띠뜰때까지(공지제목, 90_000)) ?? '';
      await verify('로그인 화면 위쪽 공지 띠에 "[QA] 공지 시험" 문구가 노출된다', 띠.includes(공지제목), true);
    });
  });

  await test.case(띠모양, async () => {
    await test.step('제목 · 본문 공지 띠 영역 대기', async () => {
      await 로그인화면에서기();
      const 띠 = (await 화면.공지띠뜰때까지(공지제목, 90_000)) ?? '';
      await verify('로그인 화면 공지 띠에 [QA] 공지가 노출된다', 띠.includes(공지제목), true, { blocker: true });
      await verify('공지 띠에 "[공지] [QA] 공지 시험 — QA 본문" 이 표시된다', 띠, '[공지] [QA] 공지 시험 — QA 본문');
    });
  });

  await test.case(금색머리, async () => {
    await test.step('공지 띠 영역 대기', async () => {
      await 로그인화면에서기();
      await 화면.공지띠뜰때까지(공지제목, 90_000);
      await verify('로그인 화면 공지 띠에 [QA] 공지가 노출된다', ((await 화면.공지띠글()) ?? '').includes(공지제목), true, { blocker: true });
      await verify('공지 띠 "[공지]" 글자가 금색으로 표시된다', ((await 화면.공지띠원문()) ?? '').includes('<color=#FFD152>[공지]</color>'), true);
    });
  });

  await test.case(돌아가며, async () => {
    await test.step('공지 띠 영역 12초 대기', async () => {
      await 로그인화면에서기();
      await 공지올리기(admin, '[QA] 공지 시험 둘째', 'QA 본문 둘째');
      await 화면.공지띠뜰때까지('[QA] 공지 시험 둘째', 90_000);
      const 앞글 = (await 화면.공지띠글()) ?? '';
      await verify('로그인 화면 공지 띠에 [QA] 공지 2건이 돌아가며 노출된다', 앞글.includes('[QA]'), true, { blocker: true });
      const 뒤글 = await 화면.공지띠바뀔때까지(앞글, 12_000);
      await verify('공지 띠 글이 다음 공지로 변경된다', 뒤글 !== null && 뒤글 !== 앞글, true);
    });
  });

  await test.case(다시읽기, async () => {
    await test.step('운영툴로 [QA] 공지 1건 더 올린 뒤 70초 대기', async () => {
      await 로그인화면에서기();
      await 화면.공지띠뜰때까지('[QA]', 90_000);
      await verify('로그인 화면 공지 띠가 노출된다', (await 화면.공지띠글()) !== null, true, { blocker: true });
      await QA공지지우기(admin);
      await 공지올리기(admin, '[QA] 새로 올린 공지', 'QA 본문 셋째');
      const 띠 = (await 화면.공지띠뜰때까지('[QA] 새로 올린 공지', 70_000)) ?? '';
      await verify('공지 띠에 새로 올린 공지가 노출된다', 띠.includes('[QA] 새로 올린 공지'), true);
    });
  });

  await test.case(로비띠, async () => {
    await test.step('로비 화면 진입', async () => {
      await QA공지지우기(admin);
      await 공지올리기(admin, 공지제목, 'QA 본문');
      await 로그인하기(game, 아이디, 비밀번호);
      await verify('일반 회원 로그인 상태로 로비 상단 바가 노출된다', await hud.떴나(), true, { blocker: true });
      await 로비로(game, admin);
      const 떴다 = await game.waitFor(로비공지띠, { text: 공지제목, timeoutMs: 90_000 }).then(
        () => true,
        () => false,
      );
      await verify('로비 위쪽 공지 띠에 "[QA] 공지 시험" 문구가 노출된다', 떴다, true);
    });
  });

  await test.case(던전숨김, async () => {
    await test.step('영웅 선택 후 [준비!] 로 던전 진입', async () => {
      await 로그인하기(game, 아이디, 비밀번호);
      await 로비로(game, admin);
      await game.waitFor(로비공지띠, { text: 공지제목, timeoutMs: 90_000 }).catch(() => undefined);
      await verify('로비 공지 띠에 [QA] 공지가 노출된다', ((await hud.공지띠글()) ?? '').includes(공지제목), true, { blocker: true });
      await 던전들어가기(game);
      await verify('던전 화면에 공지 띠가 노출되지 않는다', await hud.공지띠글(), null);
    });
  });
});
