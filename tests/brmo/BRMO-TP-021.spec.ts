import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 안내창부품 } from './components/popup.component.js';
import { 건제재풀기, 제재걸기 } from './helpers/game-state.helper.js';
import { 로비로, 메인메뉴로, 안내창닫기, 역할로그인, 장면 } from './helpers/scene.helper.js';

const 정지내보냄 = defineCase({
  tcId: 'BRMO-FN-SANCT-001',
  name: '로비 화면 두 번째 플레이어 정지 직후 30초 대기 시 [이용 정지 계정] 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 정지 직후 상태'],
  params: null,
  expected: null,
});

const 내보냄사유 = defineCase({
  tcId: 'BRMO-FN-SANCT-002',
  name: '로비 화면 사유 "QA 정지 시험" 정지 직후 내보내질 때까지 대기 시 [이용 정지 계정] 창에 "사유: QA 정지 시험" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 사유 "QA 정지 시험" 정지 직후 상태'],
  params: null,
  expected: null,
});

const 종료줄없음 = defineCase({
  tcId: 'BRMO-FN-SANCT-003',
  name: '로비 화면 끝나는 시각 있는 정지로 내보내질 때까지 대기 시 [이용 정지 계정] 창에 "종료 예정" 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 끝나는 시각 있는 정지 직후 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-021',
  name: '두 번째 플레이어로 로비에 있는 동안 정지가 걸려 30초 안에 내보내지고 정지 안내를 본다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [정지내보냄, 내보냄사유, 종료줄없음],
});

test(procedure, async ({ game, admin }) => {
  const 안내창 = new 안내창부품(game);
  const 로비에서기 = async (): Promise<void> => {
    await 건제재풀기(admin);
    await 건제재풀기(admin);
    await 안내창닫기(game);
    await 역할로그인(game, '두 번째 플레이어');
    await 로비로(game, admin);
  };
  const 내보내질때까지 = (): Promise<boolean> =>
    game
      .waitFor(`${안내창부품.루트}/TitleText`, {
        text: '이용 정지 계정',
        timeoutMs: 45_000,
      })
      .then(
        () => true,
        () => false,
      );

  await test.cleanup('두 번째 플레이어 제재 풀기 · 떠 있는 접속 안내 창 닫기', async () => {
    await 건제재풀기(admin);
    await 건제재풀기(admin);
    await 안내창닫기(game);
  });

  await test.step('두 번째 플레이어 로그인 후 로비 진입', async () => {
    await 메인메뉴로(game);
    await 로비에서기();
  });

  await test.case(정지내보냄, async () => {
    await test.step('30초 대기', async () => {
      await 로비에서기();
      await verify('두 번째 플레이어 로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await 제재걸기(admin, '두 번째 플레이어', 'SUSPEND');
      const 떴다 = await 안내창.뜰때까지(40_000).then(
        () => true,
        () => false,
      );
      await verify('[이용 정지 계정] 안내 창이 노출된다', 떴다 ? await 안내창.제목() : '', '이용 정지 계정');
    });
  });

  await test.case(내보냄사유, async () => {
    await test.step('내보내질 때까지 대기', async () => {
      await 로비에서기();
      await verify('두 번째 플레이어 로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await 제재걸기(admin, '두 번째 플레이어', 'SUSPEND', undefined, 'QA 정지 시험');
      const 떴다 = await 내보내질때까지();
      const 본문 = 떴다 ? await 안내창.본문() : '';
      await verify('[이용 정지 계정] 창에 "사유: QA 정지 시험" 줄이 노출된다', 본문.split('\n').includes('사유: QA 정지 시험'), true);
    });
  });

  await test.case(종료줄없음, async () => {
    await test.step('끝나는 시각 있는 정지로 내보내질 때까지 대기', async () => {
      await 로비에서기();
      await verify('두 번째 플레이어 로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await 제재걸기(admin, '두 번째 플레이어', 'SUSPEND', new Date(Date.now() + 86_400_000).toISOString());
      const 떴다 = await 내보내질때까지();
      await verify('점검이 아닌 정지로 내보내진다', 떴다, true, {
        blocker: true,
      });
      await verify('[이용 정지 계정] 창에 "종료 예정" 줄이 노출되지 않는다', (await 안내창.본문()).includes('종료 예정'), false);
    });
  });
});
