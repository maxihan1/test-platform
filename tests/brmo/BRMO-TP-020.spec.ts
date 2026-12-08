import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 건제재풀기, 계정, 점검설정, 제재걸기, 제재풀기 } from './helpers/game-state.helper.js';
import { 메인메뉴로, 안내창닫기, 장면, 장면기다리기 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 정지막힘 = defineCase({
  tcId: 'BRMO-FN-LOGIN-014',
  name: '두 번째 플레이어 정지 상태에서 두 번째 플레이어로 로그인 시 로비로 넘어가지 않고 [이용 정지 계정] 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 정지 상태'],
  params: null,
  expected: null,
});

const 정지문구 = defineCase({
  tcId: 'BRMO-FN-LOGIN-024',
  name: '두 번째 플레이어 정지 상태에서 두 번째 플레이어로 접속 시도 시 [이용 정지 계정] 창에 "운영 정책에 따라 이용이 정지된 계정입니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 정지 상태'],
  params: null,
  expected: null,
});

const 정지사유 = defineCase({
  tcId: 'BRMO-FN-LOGIN-025',
  name: '사유 있는 정지 중 두 번째 플레이어로 접속 시도 시 [이용 정지 계정] 창에 "사유: QA 정지 시험" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 사유 "QA 정지 시험" 정지 상태'],
  params: null,
  expected: null,
});

const 정지끝시각 = defineCase({
  tcId: 'BRMO-FN-LOGIN-026',
  name: '끝나는 시각 있는 정지 중 두 번째 플레이어로 접속 시도 시 [이용 정지 계정] 창에 "종료 예정:" 줄과 "(UTC)" 가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 끝나는 시각 있는 정지 상태'],
  params: null,
  expected: null,
});

const 정지우선 = defineCase({
  tcId: 'BRMO-FN-LOGIN-016',
  name: '정지 · 점검이 함께 걸린 중 두 번째 플레이어로 접속 시도 시 [서버 점검 중] 이 아니라 [이용 정지 계정] 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 정지 · 점검 켬 상태'],
  params: null,
  expected: null,
});

const 해제뒤입장 = defineCase({
  tcId: 'BRMO-FN-SANCT-009',
  name: '두 번째 플레이어 정지 해제 직후 30초 안에 두 번째 플레이어로 로그인 시 [로비] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 정지 해제 직후 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-020',
  name: '두 번째 플레이어 계정에 정지를 건 채 로그인해 정지 안내를 보고, 해제한 뒤 다시 로그인한다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  cases: [정지막힘, 정지문구, 정지사유, 정지끝시각, 정지우선, 해제뒤입장],
});

test(procedure, async ({ game, admin }) => {
  const 화면 = new 로그인화면(game);
  const 둘째 = 계정('두 번째 플레이어');
  const 접속시도 = async (): Promise<boolean> => {
    await 안내창닫기(game);
    await 화면.아이디넣기(둘째.아이디);
    await 화면.비밀번호넣기(둘째.비밀번호);
    await 화면.게임시작누르기();
    return 화면.안내창.뜰때까지(20_000).then(
      () => true,
      () => false,
    );
  };
  const 제재다시걸기 = async (걸기: () => Promise<number>): Promise<number> => {
    await 건제재풀기(admin);
    await 건제재풀기(admin);
    return 걸기();
  };

  await test.cleanup('두 번째 플레이어 제재 풀기 · 점검 끄기 · 떠 있는 접속 안내 창 닫기', async () => {
    await 건제재풀기(admin);
    await 건제재풀기(admin);
    await 점검설정(admin, false);
    await 안내창닫기(game);
  });

  await test.step('로그인 화면 진입', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
  });

  await test.case(정지막힘, async () => {
    await test.step('두 번째 플레이어로 로그인', async () => {
      await 제재다시걸기(() => 제재걸기(admin, '두 번째 플레이어', 'SUSPEND'));
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      const 떴다 = await 접속시도();
      const 안넘어감 = await verify('로비로 넘어가지 않는다', await 장면(game), 'MainMenu');
      const 창 = await verify('[이용 정지 계정] 창 제목이 노출된다', 떴다 ? await 화면.안내창.제목() : '', '이용 정지 계정');
      await verify('로비로 넘어가지 않고 [이용 정지 계정] 안내 창이 노출된다', 안넘어감 && 창, true);
    });
  });

  await test.case(정지문구, async () => {
    await test.step('두 번째 플레이어로 접속 시도', async () => {
      await 제재다시걸기(() => 제재걸기(admin, '두 번째 플레이어', 'SUSPEND'));
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      const 떴다 = await 접속시도();
      const 본문 = 떴다 ? await 화면.안내창.본문() : '';
      await verify('[이용 정지 계정] 창에 "운영 정책에 따라 이용이 정지된 계정입니다" 문구가 노출된다', 본문.includes('운영 정책에 따라 이용이 정지된 계정입니다'), true);
    });
  });

  await test.case(정지사유, async () => {
    await test.step('사유 있는 정지 중 두 번째 플레이어로 접속 시도', async () => {
      await 제재다시걸기(() => 제재걸기(admin, '두 번째 플레이어', 'SUSPEND', undefined, 'QA 정지 시험'));
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      const 떴다 = await 접속시도();
      const 본문 = 떴다 ? await 화면.안내창.본문() : '';
      await verify('[이용 정지 계정] 창에 "사유: QA 정지 시험" 줄이 노출된다', 본문.split('\n').includes('사유: QA 정지 시험'), true);
    });
  });

  await test.case(정지끝시각, async () => {
    await test.step('끝나는 시각 있는 정지 중 두 번째 플레이어로 접속 시도', async () => {
      await 제재다시걸기(() => 제재걸기(admin, '두 번째 플레이어', 'SUSPEND', new Date(Date.now() + 86_400_000).toISOString()));
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      const 떴다 = await 접속시도();
      const 본문 = 떴다 ? await 화면.안내창.본문() : '';
      const 종료줄 = await verify(
        '[이용 정지 계정] 창에 "종료 예정:" 줄이 노출된다',
        본문.split('\n').some((줄) => 줄.startsWith('종료 예정:')),
        true,
      );
      const 표준시 = await verify('[이용 정지 계정] 창에 "(UTC)" 가 노출된다', 본문.includes('(UTC)'), true);
      await verify('[이용 정지 계정] 창에 "종료 예정:" 줄과 "(UTC)" 가 노출된다', 종료줄 && 표준시, true);
    });
  });

  await test.case(정지우선, async () => {
    await test.step('정지 · 점검이 함께 걸린 중 두 번째 플레이어로 접속 시도', async () => {
      await 제재다시걸기(() => 제재걸기(admin, '두 번째 플레이어', 'SUSPEND'));
      await 점검설정(admin, true, '[QA] 점검 안내');
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      const 떴다 = await 접속시도();
      await verify('[서버 점검 중] 이 아니라 [이용 정지 계정] 안내 창이 노출된다', 떴다 ? await 화면.안내창.제목() : '', '이용 정지 계정');
      await 점검설정(admin, false);
    });
  });

  await test.case(해제뒤입장, async () => {
    await test.step('30초 안에 두 번째 플레이어로 로그인', async () => {
      await 점검설정(admin, false);
      const 번호 = await 제재다시걸기(() => 제재걸기(admin, '두 번째 플레이어', 'SUSPEND'));
      await 제재풀기(admin, 번호);
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      await 화면.아이디넣기(둘째.아이디);
      await 화면.비밀번호넣기(둘째.비밀번호);
      await 화면.게임시작누르기();
      const 간곳 = await 장면기다리기(game, ['CharSelect', 'BossRoom'], 30_000).catch(() => '모름');
      await verify('[로비] 화면으로 이동한다', 간곳, 'CharSelect');
    });
  });
});
