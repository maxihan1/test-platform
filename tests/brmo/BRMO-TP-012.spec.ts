import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 봇모두끄기, 봇켜기, 손님봇켜기, 접속읽기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 지금장면 } from './helpers/play.helper.js';
import { 로그인화면 } from './pages/login.page.js';
import { 안내창 } from './pages/popup.page.js';

const 같은계정본문 = defineCase({
  tcId: 'BRMO-FN-LOGIN-030',
  name: '일반 회원 봇 접속 상태에서 같은 계정 접속 중 로그인 후 안내 창 본문 읽기 시 안내 창 본문에 "같은 계정으로 이미 접속 중입니다. 다른 기기의 접속을 끊고 다시 시도해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 봇 접속 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 여덟째 = defineCase({
  tcId: 'BRMO-FN-LOGIN-012',
  name: '손님 봇 7명 접속 상태에서 여덟째로 일반 회원 로그인 시 로비로 이동한다',
  platforms: ['android'],
  precondition: ['손님 봇 7명 접속 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 아홉째 = defineCase({
  tcId: 'BRMO-FN-LOGIN-013',
  name: '손님 봇 8명 접속 상태에서 아홉째로 일반 회원 로그인 시 "접속 실패" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['손님 봇 8명 접속 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 같은계정거절 = defineCase({
  tcId: 'BRMO-FN-LOGIN-020',
  name: '일반 회원 봇 접속 상태에서 같은 계정 접속 중 로그인 시 같은 계정 거절로 "접속 실패" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 봇 접속 상태'],
  params: null,
  expected: null,
});

const 가득본문 = defineCase({
  tcId: 'BRMO-FN-LOGIN-029',
  name: '손님 봇 8명 접속 상태에서 서버 인원 가득 찬 상태에서 로그인 시 안내 창 본문에 "서버 인원이 가득 찼습니다. 잠시 뒤 다시 시도해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['손님 봇 8명 접속 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-012',
  name: '로그인 — 로그인 화면에서 다른 플레이어와 차례로 해 본다',
  platforms: ['android'],
  precondition: [],
  cases: [같은계정본문, 여덟째, 아홉째, 같은계정거절, 가득본문],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 로그인창 = async (): Promise<로그인화면> => 로그인화면.열기(game);
  const 봇들 = async (): Promise<string[]> => (await 접속읽기(admin)).bots;
  const 손님채우기 = async (수: number): Promise<number> => {
    const 있는 = (await 봇들()).filter((봇) => 봇.startsWith('qatp012_'));
    const 켤 = Array.from({ length: 수 }, (_, 순번) => `qatp012_${String(순번 + 1)}`).filter((이름) => !있는.includes(이름));
    await Promise.all(켤.map(async (이름) => 손님봇켜기(admin, 이름)));
    return (await 봇들()).filter((봇) => 봇.startsWith('qatp012_')).length;
  };

  await test.cleanup('켠 봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(같은계정본문, async () => {
    await test.step('일반 회원 계정으로 봇 켜기', async () => {
      await 봇모두끄기(admin);
      await 봇켜기(admin, 일반.아이디, 일반.비밀번호);
      await verify('일반 회원 봇 접속 상태', (await 봇들()).includes(일반.아이디), true, { blocker: true });
    });
    await test.step('같은 계정 접속 중 로그인 후 안내 창 본문 읽기', async () => {
      await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
      await verify('안내 창 본문에 "같은 계정으로 이미 접속 중입니다. 다른 기기의 접속을 끊고 다시 시도해 주세요" 문구가 노출된다', await (await 안내창.뜰때까지(game)).본문(), '같은 계정으로 이미 접속 중입니다. 다른 기기의 접속을 끊고 다시 시도해 주세요');
    });
  });

  await test.case(여덟째, async () => {
    await test.step('손님 봇 7명 켜기', async () => {
      await 봇모두끄기(admin);
      await 로그인화면으로(game);
      await verify('손님 봇 7명 접속 상태', await 손님채우기(7), 7, { blocker: true });
    });
    await test.step('여덟째로 일반 회원 로그인', async () => {
      await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
      await verify('로비로 이동한다', await 바뀔때까지읽기(async (): Promise<string> => 지금장면(game), (장면) => 장면 === '로비', 40), '로비');
    });
  });

  await test.case(아홉째, async () => {
    await test.step('손님 봇 8명 채우기', async () => {
      await 로그인화면으로(game);
      await verify('손님 봇 8명 접속 상태', await 손님채우기(8), 8, { blocker: true });
    });
    await test.step('아홉째로 일반 회원 로그인', async () => {
      await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
      await verify('"접속 실패" 안내 창이 노출된다', await (await 안내창.뜰때까지(game)).제목(), '접속 실패');
    });
  });

  await test.case(같은계정거절, async () => {
    await test.step('봇을 끄고 일반 회원 계정으로 봇 다시 켜기', async () => {
      await 봇모두끄기(admin);
      await 로그인화면으로(game);
      await 봇켜기(admin, 일반.아이디, 일반.비밀번호);
      await verify('일반 회원 봇 접속 상태', (await 봇들()).includes(일반.아이디), true, { blocker: true });
    });
    await test.step('같은 계정 접속 중 로그인', async () => {
      await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
      await verify('같은 계정 거절로 "접속 실패" 안내 창이 노출된다', await (await 안내창.뜰때까지(game)).제목(), '접속 실패');
    });
  });

  await test.case(가득본문, async () => {
    await test.step('봇을 끄고 손님 봇 8명 켜기', async () => {
      await 봇모두끄기(admin);
      await 로그인화면으로(game);
      await verify('손님 봇 8명 접속 상태', await 손님채우기(8), 8, { blocker: true });
    });
    await test.step('서버 인원 가득 찬 상태에서 로그인', async () => {
      await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
      await verify('안내 창 본문에 "서버 인원이 가득 찼습니다. 잠시 뒤 다시 시도해 주세요" 문구가 노출된다', await (await 안내창.뜰때까지(game)).본문(), '서버 인원이 가득 찼습니다. 잠시 뒤 다시 시도해 주세요');
    });
  });
});
