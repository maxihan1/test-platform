import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 계정되돌리기, 봇모두끄기, 봇켜기, 실패걸기, 우편지급, QA우편회수 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 메인메뉴로, 안내창닫기, 장면 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 우편숫자 = defineCase({
  tcId: 'BRMO-FN-CHAR-011',
  name: '첨부 우편 1통 도착 상태에서 일반 회원으로 로그인 시 메뉴 [우편] 버튼에 숫자 1이 표시된다',
  platforms: ['android'],
  precondition: ['첨부 우편 1통 도착 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 접속알림 = defineCase({
  tcId: 'BRMO-FN-CHAR-012',
  name: '일반 회원 로비 상태에서 두 번째 플레이어 봇 접속 시 채팅 띠에 "[알림] … 님이 접속했습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로비 상태'],
  params: null,
  expected: null,
});

const 불러오기실패 = defineCase({
  tcId: 'BRMO-FN-CHAR-010',
  name: '캐릭터 불러오기 실패를 건 뒤 일반 회원으로 로그인 시 "캐릭터 정보를 불러오지 못했습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['캐릭터 불러오기 요청 1번 실패 걸기 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-014',
  name: '우편이 온 계정으로 로그인해 메뉴 숫자와 접속 알림을 보고, 캐릭터 불러오기를 실패시켜 오류 알림을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 계정'],
  cases: [우편숫자, 접속알림, 불러오기실패],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 로그인화면(game);
  const hud = new HUD부품(game);
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';

  await test.cleanup('두 번째 플레이어 봇 끄기 · 안 받은 [QA] 우편 회수 · 떠 있는 접속 안내 창 닫기', async () => {
    await 봇모두끄기(admin);
    await QA우편회수(admin);
    await 안내창닫기(game);
  });

  await test.step('로그인 화면에서 우편함 비우기', async () => {
    await 메인메뉴로(game);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.case(우편숫자, async () => {
    await test.step('일반 회원으로 로그인', async () => {
      await 메인메뉴로(game);
      await 우편지급(admin, '일반 회원', {
        제목: '[QA] TP014 우편 숫자',
        아이템: [{ itemName: '체력 물약', quantity: 1 }],
      });
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      await 로그인하기(game, 아이디, 비밀번호);
      await verify('메뉴 [우편] 버튼에 숫자 1이 표시된다', /\d+/.exec(await hud.메뉴글('우편'))?.[0] ?? '', '1');
    });
  });

  await test.case(접속알림, async () => {
    await test.step('두 번째 플레이어 봇 접속', async () => {
      await 봇모두끄기(admin);
      await 로그인하기(game, 아이디, 비밀번호);
      await 로비로(game, admin);
      await verify('일반 회원 로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 봇 = await 봇켜기(admin, '두 번째 플레이어');
      await game
        .waitFor(`${HUD부품.채팅띠}/Text`, {
          text: `${봇} 님이 접속했습니다`,
          timeoutMs: 15_000,
        })
        .catch(() => undefined);
      const 줄 = (await hud.채팅띠줄()).some((g) => g.startsWith('[알림]') && g.endsWith(`${봇} 님이 접속했습니다`));
      await verify('채팅 띠에 "[알림] … 님이 접속했습니다" 문구가 노출된다', 줄, true);
    });
  });

  await test.case(불러오기실패, async () => {
    await test.step('캐릭터 불러오기 실패를 건 뒤 일반 회원으로 로그인', async () => {
      await 봇모두끄기(admin);
      await 메인메뉴로(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(비밀번호);
      await 실패걸기(admin, '/api/getplayercharacters', 1);
      await 화면.게임시작누르기();
      const 알림 = await hud.알림기다리기('캐릭터 정보를 불러오지 못했습니다', 20_000);
      await verify('"캐릭터 정보를 불러오지 못했습니다" 오류 알림이 노출된다', 알림 !== null, true);
    });
  });
});
