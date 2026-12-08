import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM경험치, GM골드, GM레벨, GM읽기, 값꺼내기, 계정되돌리기, 실패걸기 } from './helpers/game-state.helper.js';
import { 골드값기다리기, 레벨값기다리기, 저장될때까지 } from './helpers/ops-wait.helper.js';
import { 로그인하기, 로비로, 메인메뉴로, 장면 } from './helpers/scene.helper.js';

const 주기저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-001',
  name: '로비 화면 GM 명령으로 골드 777 설정 후 20초 대기 시 운영 API 캐릭터 골드가 777 로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 골드남음 = defineCase({
  tcId: 'BRMO-FN-SAVE-008',
  name: '로비 화면 메인 메뉴로 나간 뒤 다시 로그인 시 상단 바 골드가 "777 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 777 저장 완료 상태'],
  params: null,
  expected: null,
});

const 레벨남음 = defineCase({
  tcId: 'BRMO-FN-SAVE-006',
  name: '로비 화면 레벨 4 저장 뒤 메인 메뉴로 나갔다가 다시 로그인 시 상단 바 레벨이 "Lv.4" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 4 설정 후 저장 완료 상태'],
  params: null,
  expected: null,
});

const 경험치남음 = defineCase({
  tcId: 'BRMO-FN-SAVE-007',
  name: '로비 화면 다시 로그인 후 GM stat 명령 입력 시 GM stat 경험치가 50 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 경험치 50 설정 후 저장 완료 상태'],
  params: null,
  expected: null,
});

const 끊을때저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-002',
  name: '로비 화면 저장 주기를 기다리지 않고 메인 메뉴로 나가기 시 운영 API 캐릭터 골드가 555 로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 555 설정 직후 상태'],
  params: null,
  expected: null,
});

const 다시저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-005',
  name: '저장 요청 1번 실패 걸기 상태에서 GM 명령으로 골드 333 설정 후 30초 대기 시 운영 API 캐릭터 골드가 333 으로 변경된다',
  platforms: ['android'],
  precondition: ['저장 요청 1번 실패 걸기 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-015',
  name: '로비에서 골드 · 레벨 · 경험치를 바꾸고 저장을 기다려 운영 API 값과 다시 로그인한 값을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [주기저장, 골드남음, 레벨남음, 경험치남음, 끊을때저장, 다시저장],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const 로비에서기 = async (): Promise<void> => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  };

  await test.cleanup('일반 회원 골드 · 레벨 · 경험치를 기준 상태로 되돌린다', async () => {
    await 메인메뉴로(game);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 로비 진입', async () => {
    await 로비에서기();
  });

  await test.case(주기저장, async () => {
    await test.step('GM 명령으로 골드 777 설정 후 20초 대기', async () => {
      await 로비에서기();
      await verify('로비 상단 바 골드가 "200 G" 로 표시된다', await hud.골드글(), '200 G', { blocker: true });
      await GM골드(game, 777);
      await verify('운영 API 캐릭터 골드가 777 로 변경된다', await 골드값기다리기(admin, '일반 회원', 777, 20_000), 777);
    });
  });

  await test.case(골드남음, async () => {
    await test.step('메인 메뉴로 나간 뒤 다시 로그인', async () => {
      await 로비에서기();
      await verify('운영 API 캐릭터 골드 777 이 저장된다', await 골드값기다리기(admin, '일반 회원', 777, 5_000), 777, { blocker: true });
      await 메인메뉴로(game);
      await 로그인하기(game, 아이디, 비밀번호);
      await verify('상단 바 골드가 "777 G" 로 표시된다', await hud.골드글기다리기('777 G'), '777 G');
    });
  });

  await test.case(레벨남음, async () => {
    await test.step('레벨 4 저장 뒤 메인 메뉴로 나갔다가 다시 로그인', async () => {
      await 로비에서기();
      await GM레벨(game, 4);
      await verify('운영 API 캐릭터 레벨 4 가 저장된다', await 레벨값기다리기(admin, '일반 회원', 4, 20_000), 4, { blocker: true });
      await 메인메뉴로(game);
      await 로그인하기(game, 아이디, 비밀번호);
      await verify('상단 바 레벨이 "Lv.4" 로 표시된다', /^Lv\.\d+/.exec(await hud.이름줄())?.[0] ?? '', 'Lv.4');
    });
  });

  await test.case(경험치남음, async () => {
    await test.step('다시 로그인 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await GM경험치(game, 50);
      await 저장될때까지(game);
      await verify('GM stat 저장대기가 "아니오" 로 표시된다', 값꺼내기(await GM읽기(game, 'stat'), '저장대기'), '아니오', { blocker: true });
      await 메인메뉴로(game);
      await 로그인하기(game, 아이디, 비밀번호);
      await verify('GM stat 경험치가 50 으로 표시된다', 값꺼내기(await GM읽기(game, 'stat'), '경험치'), '50');
    });
  });

  await test.case(끊을때저장, async () => {
    await test.step('저장 주기를 기다리지 않고 메인 메뉴로 나가기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM골드(game, 555);
      await 메인메뉴로(game);
      await verify('운영 API 캐릭터 골드가 555 로 변경된다', await 골드값기다리기(admin, '일반 회원', 555, 20_000), 555);
    });
  });

  await test.case(다시저장, async () => {
    await test.step('GM 명령으로 골드 333 설정 후 30초 대기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 실패걸기(admin, '/api/saveplayercharacter', 1);
      await GM골드(game, 333);
      await verify('운영 API 캐릭터 골드가 333 으로 변경된다', await 골드값기다리기(admin, '일반 회원', 333, 30_000), 333);
    });
  });
});
