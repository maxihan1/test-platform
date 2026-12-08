import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 폰상태에서 } from '@platform/kit/parts';

import { 계정 } from './helpers/game-state.helper.js';
import { 메인메뉴로, 안내창닫기, 장면 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 연결실패 = defineCase({
  tcId: 'BRMO-FN-LOGIN-031',
  name: '로그인 화면 폰 네트워크 끊김 상태에서 일반 회원으로 접속 시도 시 [접속 실패] 창에 "서버에 연결하지 못했습니다. 네트워크를 확인해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 폰 네트워크 끊김 상태'],
  held: '보류 — 디바이스 네트워크를 끊을 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

const 확인키 = defineCase({
  tcId: 'BRMO-FN-LOGIN-011',
  name: '로그인 화면 아이디 입력칸 선택 상태에서 화면 키보드 확인 키 입력 시 엔터와 같은 동작으로 비밀번호 입력칸으로 이동한다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 아이디 입력칸 선택 상태'],
  held: '보류 — 화면 키보드 확인 키를 보낼 길 없음(가이드: 엔터 키를 보내는 길은 없다)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-011',
  name: '네트워크가 끊긴 폰으로 로그인해 서버 연결 실패 안내를 본다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  cases: [연결실패, 확인키],
});

test(procedure, async ({ game, driver }) => {
  const 화면 = new 로그인화면(game);

  await test.cleanup('떠 있는 접속 안내 창 닫기 — 끊은 통신은 구간이 끝나면 다시 켜진다', async () => {
    await 안내창닫기(game);
  });

  await test.step('로그인 화면 진입', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
  });

  await test.case(연결실패, async () => {
    await test.step('일반 회원으로 접속 시도', async () => {
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      const 회원 = 계정('일반 회원');
      const 본문 = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 화면.아이디넣기(회원.아이디);
        await 화면.비밀번호넣기(회원.비밀번호);
        await 화면.게임시작누르기();
        const 떴다 = await 화면.안내창.뜰때까지(20_000).then(
          () => true,
          () => false,
        );
        return 떴다 ? 화면.안내창.본문() : '';
      });
      await verify('[접속 실패] 창에 "서버에 연결하지 못했습니다. 네트워크를 확인해 주세요" 문구가 노출된다', 본문.includes('서버에 연결하지 못했습니다. 네트워크를 확인해 주세요'), true);
    });
  });

  await test.case(확인키, async () => {
    await test.step('화면 키보드 확인 키 입력', async () => {
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      await 화면.아이디넣기('qa');
      await game.key('Return');
      await verify('엔터와 같은 동작으로 비밀번호 입력칸으로 이동한다', await game.get(`${로그인화면.창}/${로그인화면.비밀번호칸}`, 'TMP_InputField.isFocused'), true);
    });
  });
});
