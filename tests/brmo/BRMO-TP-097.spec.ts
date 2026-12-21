import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림, 초대창 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇기록, 봇시키기 } from './helpers/game-state.helper.js';
import { 길드나와두기, 길드만들어두기, 길드새로열기, 길드원줄기다리기, 길드원줄남은글, 길드이름, 길드있음기다리기, 길드장이름, 봇길드만들기, 봇길드원두기, 봇길드장두기, 봇새줄, 봇접속상태, 봇줄글, 봇켜두기, 초대본문기다리기, 초대창치우기, 캐릭터골드기다리기, 시각글 } from './helpers/social.helper.js';
import { GM골드 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 바뀔때까지, 새알림기다리기 } from './helpers/wait.helper.js';

const 초대창뜸 = defineCase({
  tcId: 'BRMO-FN-GUILD-012',
  name: '로비 봇이 일반 회원을 길드 초대 시 "길드 초대" 창이 노출된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 두 번째 플레이어 봇 길드장 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player3Id: z.string().describe('세 번째 플레이어 아이디').optional().meta({ secret: true, account: '세 번째 플레이어' }),
    player3Password: z.string().describe('세 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '세 번째 플레이어' }),
  }),
  expected: null,
});

const 나중초대수락 = defineCase({
  tcId: 'BRMO-FN-GUILD-014',
  name: '로비 두 봇이 차례로 길드 초대한 뒤 [수락] 버튼 선택 시 <세 번째 플레이어> 길드의 길드원으로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(길드 초대 창 둘이 포개져 앞 창 [수락] 이 가려짐)',
  precondition: ['길드 없음 · 두 · 세 번째 플레이어 봇 길드장 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 초대창하나 = defineCase({
  tcId: 'BRMO-FN-GUILD-015',
  name: '로비 두 봇이 차례로 길드 초대 시 "길드 초대" 창이 1개만 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 초대 창이 1개 노출된다 · 화면 2)',
  precondition: ['길드 없음 · 두 · 세 번째 플레이어 봇 길드장 상태'],
  params: null,
  expected: null,
});

const 수락길드이름 = defineCase({
  tcId: 'BRMO-FN-GUILD-016',
  name: '로비 "길드 초대" 창 [수락] 버튼 선택 시 길드 창에 초대한 길드 이름이 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-GUILD-015 가 통과하지 못해 실행되지 않음)',
  precondition: ['길드 초대 받은 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 길드원탈퇴 = defineCase({
  tcId: 'BRMO-FN-GUILD-019',
  name: '로비 [길드 탈퇴] 버튼 선택 시 길드 창에 "아직 길드가 없습니다" 가 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-GUILD-015 가 통과하지 못해 실행되지 않음)',
  precondition: ['두 번째 플레이어 길드의 길드원 상태'],
  params: null,
  expected: null,
});

const 길드장넘김 = defineCase({
  tcId: 'BRMO-FN-GUILD-022',
  name: '로비 길드장 봇이 길드 탈퇴 시 내 이름이 "[길드장]" 으로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-GUILD-015 가 통과하지 못해 실행되지 않음)',
  precondition: ['두 번째 플레이어 길드장 · 일반 회원 · 세 번째 플레이어 길드 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 추방 = defineCase({
  tcId: 'BRMO-FN-GUILD-025',
  name: '로비 <두 번째 플레이어> 줄 [추방] 버튼 선택 시 길드원 목록에서 <두 번째 플레이어> 가 노출되지 않는다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-GUILD-015 가 통과하지 못해 실행되지 않음)',
  precondition: ['두 번째 플레이어와 같은 길드 · 내가 길드장 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 봇이미길드 = defineCase({
  tcId: 'BRMO-FN-GUILD-031',
  name: '로비 봇으로 길드 만들기 요청 시 봇 기록에 "이미 길드에 들어가 있습니다" 알림이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 길드 있음 상태'],
  params: null,
  expected: null,
});

const 봇열세자 = defineCase({
  tcId: 'BRMO-FN-GUILD-033',
  name: '로비 봇으로 13자 이름 길드 만들기 요청 시 봇 기록에 "길드 이름은 2~12자로 지어 주세요" 알림이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 길드 없음 · 골드 600 상태'],
  params: z.object({
    길드이름: z.string().length(13).describe('봇이 만들 길드 이름 — 13자').default('QD열세글자길드이름이다요'),
  }),
  expected: null,
});

const 같은이름 = defineCase({
  tcId: 'BRMO-FN-GUILD-034',
  name: '로비 길드 이름 "QA같은이름<시각>" 입력 후 [만들기 · 500G] 버튼 선택 시 "이미 있는 길드 이름입니다" 문구가 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-GUILD-015 가 통과하지 못해 실행되지 않음)',
  precondition: ['두 번째 플레이어 봇 길드 "QA같은이름<시각>" 있음 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    길드이름: z.string().min(1).max(7).describe('봇 길드와 같은 이름의 앞부분 — 7자까지 · 뒤에 시각 5자리를 붙인다').default('QA같은이름'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-097',
  name: '길드 — 로비에서 다른 플레이어와 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [초대창뜸, 봇이미길드, 봇열세자, 수락길드이름, 길드원탈퇴, 길드장넘김, 추방, 같은이름, 나중초대수락, 초대창하나],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 셋째 = 계정꺼내기(params.player3Id, params.player3Password, '세 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 · 세 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째, 셋째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 새이름 = (): string => `QA97-${String(Date.now()).slice(-6)}`;

  const 내길드없음 = async (): Promise<string> => {
    await 초대창치우기(game, '거절');
    await 길드나와두기(game);
    return (await (await 길드새로열기(game)).길드있음()) ? '길드 있음' : '길드 없음';
  };

  await test.case(초대창뜸, async () => {
    await test.step('봇이 일반 회원을 길드 초대', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      const 이름 = 새이름();
      const 내상태 = await 내길드없음();
      const 봇알림 = await 봇길드만들기(admin, 둘째.아이디, 이름);
      await verify('길드 없음 · 두 번째 플레이어 봇 길드장 상태', `${내상태} · ${봇알림.includes(이름) ? '봇 길드장' : 봇알림}`, '길드 없음 · 봇 길드장', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `guild_invite:${일반.아이디}`);
      const 뜬창 = await 초대창.뜰때까지(game, '길드 초대');
      await verify('"길드 초대" 창이 노출된다', await 뜬창.제목(), '길드 초대');
    });
  });

  await test.case(봇이미길드, async () => {
    await test.step('봇으로 길드 만들기 요청', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      const 이름 = 새이름();
      const 봇알림 = await 봇길드만들기(admin, 둘째.아이디, 이름);
      await verify('두 번째 플레이어 봇 길드 있음 상태', 봇알림.includes(이름) ? '길드 있음' : 봇알림, '길드 있음', { blocker: true });
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 봇시키기(admin, 둘째.아이디, `guild_create:${새이름()}2`);
      await verify('봇 기록에 "이미 길드에 들어가 있습니다" 알림이 표시된다', 봇줄글(await 봇새줄(admin, 둘째.아이디, 앞수, 'toast'), 'Text'), '이미 길드에 들어가 있습니다');
    });
  });

  await test.case(봇열세자, async ({ params }) => {
    await test.step('봇으로 13자 이름 길드 만들기 요청', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇시키기(admin, 둘째.아이디, 'guild_leave');
      await 봇시키기(admin, 둘째.아이디, 'gm:gold 600');
      await verify('두 번째 플레이어 봇 길드 없음 · 골드 600 상태', `골드 ${String(await 캐릭터골드기다리기(admin, 둘째.아이디, 600))} · ${await 봇접속상태(admin, 둘째.아이디)}`, '골드 600 · 로비 접속', { blocker: true });
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 봇시키기(admin, 둘째.아이디, `guild_create:${params.길드이름}`);
      await verify('봇 기록에 "길드 이름은 2~12자로 지어 주세요" 알림이 표시된다', 봇줄글(await 봇새줄(admin, 둘째.아이디, 앞수, 'toast'), 'Text'), '길드 이름은 2~12자로 지어 주세요');
    });
  });

  await test.case(수락길드이름, async () => {
    await test.step('"길드 초대" 창 [수락] 버튼 선택', async () => {
      await 내길드없음();
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      const 이름 = 새이름();
      await 봇길드만들기(admin, 둘째.아이디, 이름);
      await 봇시키기(admin, 둘째.아이디, `guild_invite:${일반.아이디}`);
      await 초대창.뜰때까지(game, '길드 초대');
      await verify('길드 초대 받은 상태', await 초대본문기다리기(game, 둘째.아이디), 둘째.아이디, { blocker: true });
      await new 초대창(game).수락();
      const 길드 = await 길드새로열기(game);
      await 길드있음기다리기(길드, true);
      await verify('길드 창에 초대한 길드 이름이 표시된다', 길드이름(await 길드.머리글()), 이름);
    });
  });

  await test.case(길드원탈퇴, async () => {
    await test.step('[길드 탈퇴] 버튼 선택', async () => {
      await 초대창치우기(game, '거절');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      const 처음 = await 길드새로열기(game);
      if (!(await 처음.길드있음()) || (await 길드장이름(처음)) !== 둘째.아이디) await 봇길드장두기(game, admin, 둘째.아이디, 일반.아이디, 새이름());
      const 길드 = await 길드새로열기(game);
      await verify('두 번째 플레이어 길드의 길드원 상태', await 길드장이름(길드), 둘째.아이디, { blocker: true });
      await 길드.탈퇴누르기();
      await 길드있음기다리기(길드, false);
      await verify('길드 창에 "아직 길드가 없습니다" 가 표시된다', await 길드.머리글(), '아직 길드가 없습니다');
    });
  });

  await test.case(길드장넘김, async () => {
    await test.step('길드장 봇이 길드 탈퇴', async () => {
      await 초대창치우기(game, '거절');
      for (const 봇 of [둘째, 셋째]) await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
      await 봇길드장두기(game, admin, 둘째.아이디, 일반.아이디, 새이름());
      await 봇시키기(admin, 셋째.아이디, 'guild_leave');
      const 앞수 = (await 봇기록(admin, 셋째.아이디)).length;
      await 봇시키기(admin, 둘째.아이디, `guild_invite:${셋째.아이디}`);
      await 봇새줄(admin, 셋째.아이디, 앞수, 'invite');
      await 봇시키기(admin, 셋째.아이디, `guild_accept:${둘째.아이디}`);
      const 길드 = await 길드새로열기(game);
      await 길드원줄기다리기(길드, 셋째.아이디);
      await verify('두 번째 플레이어 길드장 · 일반 회원 · 세 번째 플레이어 길드 상태', `길드장 ${String(await 길드장이름(길드))} · 길드원 ${String((await 길드.길드원줄들()).length)}명`, `길드장 ${둘째.아이디} · 길드원 3명`, { blocker: true });
      await 봇시키기(admin, 둘째.아이디, 'guild_leave');
      await 길드원줄남은글(길드, 둘째.아이디);
      await verify('내 이름이 "[길드장]" 으로 표시된다', (await 길드.길드원줄찾기(일반.아이디))?.글 ?? null, '[길드장]');
    });
  });

  await test.case(추방, async () => {
    await test.step('<두 번째 플레이어> 줄 [추방] 버튼 선택', async () => {
      await 내길드없음();
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇시키기(admin, 둘째.아이디, 'guild_leave');
      await 길드만들어두기(game, 새이름());
      await 봇길드원두기(game, admin, 둘째.아이디, 일반.아이디);
      const 길드 = await 길드새로열기(game);
      await verify('두 번째 플레이어와 같은 길드 · 내가 길드장 상태', `길드장 ${String(await 길드장이름(길드))} · ${(await 길드.길드원줄찾기(둘째.아이디)) === null ? '둘째 없음' : '둘째 있음'}`, `길드장 ${일반.아이디} · 둘째 있음`, { blocker: true });
      await 길드.추방(둘째.아이디);
      await verify('길드원 목록에서 <두 번째 플레이어> 가 노출되지 않는다', (await 길드원줄남은글(길드, 둘째.아이디)) === null, true);
    });
  });

  await test.case(같은이름, async ({ params }) => {
    await test.step('길드 이름 "QA같은이름<시각>" 입력 후 [만들기 · 500G] 버튼 선택', async () => {
      const 이름 = `${params.길드이름}${시각글()}`;
      await 내길드없음();
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇시키기(admin, 둘째.아이디, 'guild_leave');
      const 봇알림 = await 봇길드만들기(admin, 둘째.아이디, 이름);
      await verify('두 번째 플레이어 봇 길드 "QA같은이름<시각>" 있음 상태', 봇알림, 이름, { blocker: true });
      await GM골드(game, 600);
      const 길드 = await 길드새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 길드.만들기(이름);
      await verify('"이미 있는 길드 이름입니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '이미 있는 길드 이름입니다'), '이미 있는 길드 이름입니다');
    });
  });

  await test.case(나중초대수락, async () => {
    await test.step('두 봇이 차례로 길드 초대한 뒤 [수락] 버튼 선택', async () => {
      const 내상태 = await 내길드없음();
      let 봇길드장 = 0;
      for (const 봇 of [둘째, 셋째]) {
        await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
        const 이름 = 새이름();
        if ((await 봇길드만들기(admin, 봇.아이디, 이름)).includes(이름)) 봇길드장 += 1;
      }
      await verify('길드 없음 · 두 · 세 번째 플레이어 봇 길드장 상태', `${내상태} · 봇 길드장 ${String(봇길드장)}`, '길드 없음 · 봇 길드장 2', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `guild_invite:${일반.아이디}`);
      await 초대창.뜰때까지(game, '길드 초대');
      await 봇시키기(admin, 셋째.아이디, `guild_invite:${일반.아이디}`);
      await 초대본문기다리기(game, 셋째.아이디);
      await new 초대창(game).수락();
      const 길드 = await 길드새로열기(game);
      await 길드있음기다리기(길드, true);
      await verify('<세 번째 플레이어> 길드의 길드원으로 표시된다', await 길드장이름(길드), `${셋째.아이디}`);
    });
  });

  await test.case(초대창하나, async () => {
    await test.step('두 봇이 차례로 길드 초대', async () => {
      const 내상태 = await 내길드없음();
      let 봇길드장 = 0;
      for (const 봇 of [둘째, 셋째]) {
        await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
        const 이름 = 새이름();
        if ((await 봇길드만들기(admin, 봇.아이디, 이름)).includes(이름)) 봇길드장 += 1;
      }
      await verify('길드 없음 · 두 · 세 번째 플레이어 봇 길드장 상태', `${내상태} · 봇 길드장 ${String(봇길드장)}`, '길드 없음 · 봇 길드장 2', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `guild_invite:${일반.아이디}`);
      const 앞본문 = await (await 초대창.뜰때까지(game, '길드 초대')).본문();
      await 봇시키기(admin, 셋째.아이디, `guild_invite:${일반.아이디}`);
      const 뒤본문 = await 바뀔때까지(async () => ((await 초대창.패널수(game)) === 1 ? new 초대창(game).본문() : '초대 창 여러 개'), 앞본문);
      const 하나 = await verify('초대 창이 1개 노출된다', await 초대창.패널수(game), 1);
      const 셋째것 = await verify('남은 초대 창 본문에 <세 번째 플레이어> 가 표시된다', 뒤본문, 셋째.아이디);
      await verify('"길드 초대" 창이 1개만 노출된다', 하나 && 셋째것, true);
    });
  });
});
