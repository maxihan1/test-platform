import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기 } from '@platform/kit/parts';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 안내창부품 } from './components/popup.component.js';
import { 서버상태 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';

const 내렸다올리기 = defineCase({
  tcId: 'BRMO-FN-DUP-008',
  name: '로비 화면 앱을 내렸다가 30초 뒤 다시 올리기 시 로비 화면이 그대로 노출되고 접속이 이어진다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-097',
  name: '로그인 화면과 로비에서 입력 오류 줄 · 접속 중 글 · 일반 글씨 · 레벨 · 골드 색을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [내렸다올리기],
});

test(procedure, async ({ game, driver, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const 안내창 = new 안내창부품(game);

  await test.cleanup('바꾼 서버 상태 없음 — 치울 것 없음', async () => {});

  await test.step('일반 회원 로그인 후 로비 진입', async () => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(내렸다올리기, async () => {
    await test.step('앱을 내렸다가 30초 뒤 다시 올리기', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 이름줄 = `${HUD부품.상단바}/Label[0]/Text`;
      const 앞이름 = await game.text(이름줄);
      await 뒤로보냈다오기(driver, 30);
      const 돌아옴 = await game
        .waitForValue(이름줄, 'TextMeshProUGUI.text', 앞이름, {
          timeoutMs: 30_000,
        })
        .then(
          () => true,
          () => false,
        );
      await verify('다시 올린 뒤 로비 상단 바가 노출된다', 돌아옴, true, {
        blocker: true,
      });
      const 로비 = await verify('로비 화면이 그대로 노출된다', (await 장면(game)) === 'CharSelect' && !(await 안내창.떴나()), true);
      const 접속 = await verify(
        '서버 접속자에 일반 회원이 남아 있다',
        (await 서버상태(admin)).players.some((p) => p.user === 아이디 && !p.bot),
        true,
      );
      await verify('로비 화면이 그대로 노출되고 접속이 이어진다', 로비 && 접속, true);
    });
  });
});
