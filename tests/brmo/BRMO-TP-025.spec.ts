import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 안내닫힌던전으로, 안내창뜬던전으로 } from './helpers/dungeon.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 안내제목 = defineCase({
  tcId: 'BRMO-FN-CTRL-008',
  smoke: true,
  name: '로비 화면 [준비!] 선택 후 던전 진입 시 조작 안내 창 제목에 "보스를 쓰러뜨리세요!" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 탱커 자리 선택 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 안내확인버튼 = defineCase({
  tcId: 'BRMO-FN-CTRL-009',
  name: '조작 안내 창 진입 후 버튼 영역 대기 시 조작 안내 창에 [확인] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['던전 진입 직후 조작 안내 창 노출 상태'],
  params: null,
  expected: null,
});

const 안내닫기 = defineCase({
  tcId: 'BRMO-FN-DHUD-006',
  name: '조작 안내 창 [확인] 버튼 선택 시 조작 안내 창이 닫힌다',
  platforms: ['android'],
  precondition: ['던전 진입 직후 조작 안내 창 노출 상태'],
  params: null,
  expected: null,
});

const 내초상화 = defineCase({
  tcId: 'BRMO-FN-DHUD-001',
  name: '던전 왼쪽 위 초상화 영역 진입 시 초상화에 내 영웅 얼굴 · 이름 · 체력 막대가 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 조작 안내 창 닫음 상태'],
  params: null,
  expected: null,
});

const 초상화배치 = defineCase({
  tcId: 'BRMO-FN-CTRL-005',
  name: '던전 왼쪽 위 초상화 배치 영역 진입 시 초상화가 화면 안전 영역 안쪽에 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 조작 안내 창 닫음 상태'],
  params: null,
  expected: null,
});

const 던전HUD = defineCase({
  tcId: 'BRMO-FN-SCREEN-018',
  name: '로비 화면 [준비!] 선택 후 던전 진입 대기 시 던전 장면에 던전 HUD 가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 탱커 자리 선택 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-025',
  name: '로비에서 영웅을 골라 던전에 들어가 조작 안내 창을 읽고 [확인]으로 닫은 뒤 초상화와 상단 바를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [안내제목, 던전HUD, 안내확인버튼, 안내닫기, 내초상화, 초상화배치],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);

  await test.cleanup('치울 것 없음(던전 입장만 한다)', async () => {
    await Promise.resolve();
  });

  await test.step('일반 회원 로그인 후 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
  });

  await test.case(안내제목, async () => {
    await test.step('[준비!] 선택 후 던전 진입', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 던전들어가기(game, 0, false);
      await 화면.조작안내뜰때까지();
      await verify('조작 안내 창 제목에 "보스를 쓰러뜨리세요!" 문구가 노출된다', await 화면.조작안내제목(), '보스를 쓰러뜨리세요!');
    });
  });

  await test.case(던전HUD, async () => {
    await test.step('[준비!] 선택 후 던전 진입 대기', async () => {
      await 로비로(game, admin);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 던전들어가기(game, 0, false);
      const 떴다 = await 던전화면.뜰때까지(game).then(
        () => true,
        () => false,
      );
      await verify('던전 장면에 던전 HUD 가 노출된다', 떴다, true);
    });
  });

  await test.case(안내확인버튼, async () => {
    await test.step('조작 안내 창 진입 후 버튼 영역 대기', async () => {
      await 안내창뜬던전으로(game, admin);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      await verify('조작 안내 창에 [확인] 버튼이 노출된다', await 화면.조작안내확인버튼있나(), true);
    });
  });

  await test.case(안내닫기, async () => {
    await test.step('조작 안내 창 [확인] 버튼 선택', async () => {
      await 안내창뜬던전으로(game, admin);
      await verify('조작 안내 창에 [확인] 버튼이 노출된다', await 화면.조작안내확인버튼있나(), true, { blocker: true });
      const 닫힘 = await 화면.조작안내닫기().then(
        () => true,
        () => false,
      );
      await verify('조작 안내 창이 닫힌다', 닫힘, true);
    });
  });

  await test.case(내초상화, async () => {
    await test.step('던전 왼쪽 위 초상화 영역 진입', async () => {
      await 안내닫힌던전으로(game);
      await verify('조작 안내 창에 [확인] 버튼이 노출되지 않는다', await 화면.조작안내확인버튼있나(), false, { blocker: true });
      const 보임 = await 화면.내초상화보임();
      const 얼굴 = await verify('초상화에 내 영웅 얼굴이 노출된다', 보임.얼굴, true);
      const 이름 = await verify('초상화에 내 영웅 이름이 노출된다', 보임.이름, true);
      const 체력막대 = await verify('초상화에 체력 막대가 노출된다', 보임.체력막대, true);
      await verify('초상화에 내 영웅 얼굴 · 이름 · 체력 막대가 노출된다', 얼굴 && 이름 && 체력막대, true);
    });
  });

  await test.case(초상화배치, async () => {
    await test.step('던전 왼쪽 위 초상화 배치 영역 진입', async () => {
      await 안내닫힌던전으로(game);
      await verify('조작 안내 창에 [확인] 버튼이 노출되지 않는다', await 화면.조작안내확인버튼있나(), false, { blocker: true });
      await verify('초상화가 화면 안전 영역 안쪽에 노출된다', await 화면.초상화배치문제(), []);
    });
  });
});
