import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 안내창부품 } from './components/popup.component.js';
import { GM골드, 계정되돌리기, 실패걸기, 점검설정 } from './helpers/game-state.helper.js';
import { 골드값기다리기 } from './helpers/ops-wait.helper.js';
import { 로그인하기, 로비로, 메인메뉴로, 안내창닫기, 장면 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 점검안내 = '[QA] 점검 안내';
const 본문주소 = `${안내창부품.루트}/MainText`;

const 내보냄 = defineCase({
  tcId: 'BRMO-FN-MAINT-002',
  name: '로비 화면 점검 켬 직후 30초 대기 시 [서버 점검 중] 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 점검 켬 직후 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 내보냄문구 = defineCase({
  tcId: 'BRMO-FN-MAINT-003',
  name: '로비 화면 안내 문구 "[QA] 점검 안내" 로 점검 켬 직후 내보내질 때까지 대기 시 [서버 점검 중] 창에 "[QA] 점검 안내" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 안내 문구 "[QA] 점검 안내" 로 점검 켬 직후 상태'],
  params: null,
  expected: null,
});

const 내보내기전저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-004',
  name: '로비 화면 골드 444 설정 직후 점검으로 내보내질 때까지 대기 시 운영 API 캐릭터 골드가 444 로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 444 설정 직후 점검 켬 상태'],
  held: '보류 — 운영 API 골드가 444 로 변경돼도 내보내기 전 저장인지 주기 저장인지 구분할 길이 없다',
  params: null,
  expected: null,
});

const 재연결없음 = defineCase({
  tcId: 'BRMO-FN-LOGIN-044',
  name: '로비 화면 점검으로 내보내질 때까지 대기 시 "다시 연결하는 중…" 문구가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 점검 켬 직후 상태'],
  params: null,
  expected: null,
});

const 확인뒤로그인 = defineCase({
  tcId: 'BRMO-FN-LOGIN-045',
  name: '로비 화면 [서버 점검 중] 창 [확인] 선택 시 로그인 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로비 화면 · 점검으로 내보내진 상태'],
  params: null,
  expected: null,
});

const 문구못읽음 = defineCase({
  tcId: 'BRMO-FN-MAINT-004',
  name: '로비 화면 점검 문구 읽기 실패를 건 뒤 내보내질 때까지 대기 시 [서버 점검 중] 창에 "서버 점검 중입니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 점검 문구 읽기 요청 실패 걸기 후 점검 켬 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-019',
  name: '로비에 있는 동안 점검이 걸려 30초 안에 저장된 뒤 내보내지고 로그인 화면으로 돌아가는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [내보냄, 내보냄문구, 재연결없음, 확인뒤로그인, 문구못읽음, 내보내기전저장],
});

test(procedure, async ({ game, admin, params }) => {
  const 안내창 = new 안내창부품(game);
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const 로비에서기 = async (): Promise<void> => {
    await 점검설정(admin, false);
    await 안내창닫기(game);
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  };
  const 내보내질때까지 = (): Promise<boolean> =>
    game
      .waitFor(`${안내창부품.루트}/TitleText`, {
        text: '서버 점검 중',
        timeoutMs: 45_000,
      })
      .then(
        () => true,
        () => false,
      );

  await test.cleanup('점검 끄기 · 떠 있는 접속 안내 창 닫기 · 일반 회원 골드를 기준 상태로 되돌린다', async () => {
    await 점검설정(admin, false);
    await 안내창닫기(game);
    await 메인메뉴로(game);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 로비 진입', async () => {
    await 로비에서기();
  });

  await test.case(내보냄, async () => {
    await test.step('30초 대기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 점검설정(admin, true, 점검안내);
      const 떴다 = await 안내창.뜰때까지(40_000).then(
        () => true,
        () => false,
      );
      await verify('[서버 점검 중] 안내 창이 노출된다', 떴다 ? await 안내창.제목() : '', '서버 점검 중');
    });
  });

  await test.case(내보냄문구, async () => {
    await test.step('내보내질 때까지 대기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 점검설정(admin, true, 점검안내);
      const 떴다 = await 내보내질때까지();
      const 본문 = 떴다 ? await 안내창.본문() : '';
      await verify('[서버 점검 중] 창에 "[QA] 점검 안내" 문구가 노출된다', 본문.includes(점검안내), true);
    });
  });

  await test.case(재연결없음, async () => {
    await test.step('점검으로 내보내질 때까지 대기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 점검설정(admin, true, 점검안내);
      const 재연결 = await game.waitFor(본문주소, { text: '다시 연결하는 중', timeoutMs: 45_000 }).then(
        () => true,
        () => false,
      );
      await verify('점검으로 내보내진 [서버 점검 중] 창이 노출된다', await 안내창.떴나() ? await 안내창.제목() : '', '서버 점검 중', { blocker: true });
      await verify('"다시 연결하는 중…" 문구가 노출되지 않는다', 재연결, false);
    });
  });

  await test.case(확인뒤로그인, async () => {
    await test.step('[서버 점검 중] 창 [확인] 선택', async () => {
      if (!(await 안내창.떴나()) || (await 안내창.제목()) !== '서버 점검 중') {
        await 로비에서기();
        await 점검설정(admin, true, 점검안내);
        await 내보내질때까지();
      }
      await verify('점검으로 내보내진 [서버 점검 중] 창이 노출된다', await 안내창.제목(), '서버 점검 중', { blocker: true });
      await 안내창.확인();
      const 간곳 = await 로그인화면.기다리기(game, 20_000).then(
        () => true,
        () => false,
      );
      await verify('로그인 화면으로 이동한다', 간곳, true);
    });
  });

  await test.case(문구못읽음, async () => {
    await test.step('점검 문구 읽기 실패를 건 뒤 내보내질 때까지 대기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 실패걸기(admin, '/api/serverstatus', 1);
      await 점검설정(admin, true, 점검안내);
      const 떴다 = await 내보내질때까지();
      const 본문 = 떴다 ? await 안내창.본문() : '';
      await verify('[서버 점검 중] 창에 "서버 점검 중입니다" 문구가 노출된다', 본문.includes('서버 점검 중입니다'), true);
    });
  });

  await test.case(내보내기전저장, async () => {
    await test.step('골드 444 설정 직후 점검으로 내보내질 때까지 대기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM골드(game, 444);
      await 점검설정(admin, true, 점검안내);
      await 내보내질때까지();
      await verify('운영 API 캐릭터 골드가 444 로 변경된다', await 골드값기다리기(admin, '일반 회원', 444, 20_000), 444);
    });
  });
});
