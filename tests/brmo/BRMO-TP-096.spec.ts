import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 봇기록, 봇시키기 } from './helpers/game-state.helper.js';
import { 길드나와두기, 길드만들어두기, 길드새로열기, 길드원이름들, 길드원줄남은글, 길드있음기다리기, 길드장이름, 봇길드원두기, 봇길드장두기, 봇새줄, 봇접속상태, 봇줄글, 봇켜두기 } from './helpers/social.helper.js';
import { 다시켜고로그인화면, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 안내창 } from './pages/popup.page.js';

const 네명길드 = defineCase({
  tcId: 'BRMO-FN-GUILD-009',
  name: '로비 길드 창 길드원 목록 읽기 시 길드원 4명이 모두 표시된다',
  platforms: ['android'],
  precondition: ['두 · 세 · 네 번째 플레이어와 같은 길드 · 길드원 4명 상태'],
  elements: ['state:길드=있음'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player3Id: z.string().describe('세 번째 플레이어 아이디').optional().meta({ secret: true, account: '세 번째 플레이어' }),
    player3Password: z.string().describe('세 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '세 번째 플레이어' }),
    player4Id: z.string().describe('네 번째 플레이어 아이디').optional().meta({ secret: true, account: '네 번째 플레이어' }),
    player4Password: z.string().describe('네 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '네 번째 플레이어' }),
  }),
  expected: null,
});

const 탈퇴확인창없음 = defineCase({
  tcId: 'BRMO-FN-GUILD-020',
  name: '로비 [길드 탈퇴] 버튼 선택 후 확인 창 찾기 시 탈퇴 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 길드의 길드원 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 추방확인창없음 = defineCase({
  tcId: 'BRMO-FN-GUILD-028',
  name: '로비 [추방] 버튼 선택 후 확인 창 찾기 시 추방 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 같은 길드 · 내가 길드장 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 다시접속길드 = defineCase({
  tcId: 'BRMO-FN-GUILD-029',
  name: '로비 게임을 다시 켜 다시 접속 후 길드 창 진입 시 다시 접속한 뒤 길드원 목록에 길드장과 <두 번째 플레이어> 가 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 같은 길드 · 내가 길드장 상태'],
  techniques: ['상태 전이'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 초대칸없음 = defineCase({
  tcId: 'BRMO-FN-GUILD-045',
  name: '로비 길드원 화면에서 초대 칸 찾기 시 길드원 화면에 초대 칸이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 길드의 길드원 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 초대칸안내 = defineCase({
  tcId: 'BRMO-FN-GUILD-046',
  name: '로비 길드 초대 칸 안내 글 읽기 시 초대 칸 안내 글이 "초대할 캐릭터 이름" 으로 표시된다',
  platforms: ['android'],
  precondition: ['길드장 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 길드장맨위 = defineCase({
  tcId: 'BRMO-FN-GUILD-048',
  name: '로비 길드원 목록 차례 읽기 시 길드장이 맨 위에 표시된다',
  platforms: ['android'],
  precondition: ['두 · 세 번째 플레이어와 같은 길드 · 내가 길드장 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 내줄추방없음 = defineCase({
  tcId: 'BRMO-FN-GUILD-049',
  name: '로비 길드원 줄 [추방] 버튼 읽기 시 내 줄에 [추방] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 같은 길드 · 내가 길드장 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 탈퇴버튼 = defineCase({
  tcId: 'BRMO-FN-GUILD-050',
  name: '로비 길드 창 왼쪽 아래 버튼 읽기 시 길드원 화면 왼쪽 아래에 [길드 탈퇴] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 길드의 길드원 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 초대봇기록 = defineCase({
  tcId: 'BRMO-FN-GUILD-010',
  name: '로비 초대 칸에 "<두 번째 플레이어>" 입력 후 [초대] 버튼 선택 시 봇 기록에 길드 초대가 표시된다',
  platforms: ['android'],
  precondition: ['길드장 · 두 번째 플레이어 봇 로비 접속 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-096',
  name: '길드 — 로비에서 다른 플레이어와 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [네명길드, 탈퇴확인창없음, 추방확인창없음, 다시접속길드, 초대칸없음, 초대칸안내, 길드장맨위, 내줄추방없음, 탈퇴버튼, 초대봇기록],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 셋째 = 계정꺼내기(params.player3Id, params.player3Password, '세 번째 플레이어');
  const 넷째 = 계정꺼내기(params.player4Id, params.player4Password, '네 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 · 세 · 네 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째, 셋째, 넷째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 새이름 = (): string => `QA96-${String(Date.now()).slice(-6)}`;

  const 내길드맞추기 = async (봇들: { 아이디: string; 비밀번호: string }[]): Promise<string> => {
    await 길드나와두기(game);
    for (const 봇 of [둘째, 셋째, 넷째]) {
      if ((await 봇접속상태(admin, 봇.아이디)) !== '접속 안 함') await 봇시키기(admin, 봇.아이디, 'guild_leave');
    }
    await 길드만들어두기(game, 새이름());
    for (const 봇 of 봇들) {
      await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
      await 봇길드원두기(game, admin, 봇.아이디, 일반.아이디);
    }
    const 길드 = await 길드새로열기(game);
    return `길드장 ${String(await 길드장이름(길드))} · 길드원 ${String((await 길드.길드원줄들()).length)}명`;
  };

  const 둘째길드맞추기 = async (): Promise<string | null> => {
    await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
    const 처음 = await 길드새로열기(game);
    if ((await 처음.길드있음()) && (await 길드장이름(처음)) === 둘째.아이디) return 둘째.아이디;
    await 봇길드장두기(game, admin, 둘째.아이디, 일반.아이디, 새이름());
    return 길드장이름(await 길드새로열기(game));
  };

  await test.case(네명길드, async () => {
    await test.step('길드 창 길드원 목록 읽기', async () => {
      const 봇들 = [둘째, 셋째, 넷째];
      await 내길드맞추기(봇들);
      const 길드 = await 길드새로열기(game);
      const 든봇: string[] = [];
      for (const 봇 of 봇들) if ((await 길드.길드원줄찾기(봇.아이디)) !== null) 든봇.push(봇.아이디);
      await verify('두 · 세 · 네 번째 플레이어와 같은 길드 · 길드원 4명 상태', 1 + 든봇.length, 4, { blocker: true });
      await verify('길드원 4명이 모두 표시된다', (await 길드.길드원줄들()).length, 4);
    });
  });

  await test.case(탈퇴확인창없음, async () => {
    await test.step('[길드 탈퇴] 버튼 선택 후 확인 창 찾기', async () => {
      await verify('두 번째 플레이어 길드의 길드원 상태', await 둘째길드맞추기(), 둘째.아이디, { blocker: true });
      const 길드 = await 길드새로열기(game);
      await 길드.탈퇴누르기();
      await 길드있음기다리기(길드, false);
      await verify('탈퇴 확인 창이 노출되지 않는다', await 안내창.떠있나(game), false);
    });
  });

  await test.case(추방확인창없음, async () => {
    await test.step('[추방] 버튼 선택 후 확인 창 찾기', async () => {
      await verify('두 번째 플레이어와 같은 길드 · 내가 길드장 상태', await 내길드맞추기([둘째]), `길드장 ${일반.아이디} · 길드원 2명`, { blocker: true });
      const 길드 = await 길드새로열기(game);
      await 길드.추방(둘째.아이디);
      await 길드원줄남은글(길드, 둘째.아이디);
      await verify('추방 확인 창이 노출되지 않는다', await 안내창.떠있나(game), false);
    });
  });

  await test.case(다시접속길드, async () => {
    await test.step('게임을 다시 켜 다시 접속 후 길드 창 진입', async () => {
      await verify('두 번째 플레이어와 같은 길드 · 내가 길드장 상태', await 내길드맞추기([둘째]), `길드장 ${일반.아이디} · 길드원 2명`, { blocker: true });
      await 다시켜고로그인화면(game);
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      const 길드 = await 길드새로열기(game);
      await 길드있음기다리기(길드, true);
      await verify('다시 접속한 뒤 길드원 목록에 길드장과 <두 번째 플레이어> 가 표시된다', (await 길드원이름들(길드)).join(' · '), `[길드장] ${일반.아이디} · ${둘째.아이디}`);
    });
  });

  await test.case(초대칸없음, async () => {
    await test.step('길드원 화면에서 초대 칸 찾기', async () => {
      await verify('두 번째 플레이어 길드의 길드원 상태', await 둘째길드맞추기(), 둘째.아이디, { blocker: true });
      const 길드 = await 길드새로열기(game);
      await verify('길드원 화면에 초대 칸이 노출되지 않는다', await 길드.초대칸있나(), false);
    });
  });

  await test.case(초대칸안내, async () => {
    await test.step('길드 초대 칸 안내 글 읽기', async () => {
      await 내길드맞추기([]);
      const 길드 = await 길드새로열기(game);
      await verify('길드장 상태', await 길드장이름(길드), 일반.아이디, { blocker: true });
      await verify('초대 칸 안내 글이 "초대할 캐릭터 이름" 으로 표시된다', await 길드.초대칸안내글(), '초대할 캐릭터 이름');
    });
  });

  await test.case(길드장맨위, async () => {
    await test.step('길드원 목록 차례 읽기', async () => {
      await verify('두 · 세 번째 플레이어와 같은 길드 · 내가 길드장 상태', await 내길드맞추기([둘째, 셋째]), `길드장 ${일반.아이디} · 길드원 3명`, { blocker: true });
      const 길드 = await 길드새로열기(game);
      await verify('길드장이 맨 위에 표시된다', (await 길드원이름들(길드))[0] ?? null, `[길드장] ${일반.아이디}`);
    });
  });

  await test.case(내줄추방없음, async () => {
    await test.step('길드원 줄 [추방] 버튼 읽기', async () => {
      await verify('두 번째 플레이어와 같은 길드 · 내가 길드장 상태', await 내길드맞추기([둘째]), `길드장 ${일반.아이디} · 길드원 2명`, { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 내줄 = await 길드.길드원줄찾기(일반.아이디);
      await verify('내 줄에 [추방] 버튼이 노출되지 않는다', 내줄 === null ? null : (await 길드.줄단추글들(내줄.순번)).includes('추방'), false);
    });
  });

  await test.case(탈퇴버튼, async () => {
    await test.step('길드 창 왼쪽 아래 버튼 읽기', async () => {
      await verify('두 번째 플레이어 길드의 길드원 상태', await 둘째길드맞추기(), 둘째.아이디, { blocker: true });
      const 길드 = await 길드새로열기(game);
      await verify('길드원 화면 왼쪽 아래에 [길드 탈퇴] 버튼이 노출된다', await 길드.탈퇴버튼있나(), true);
    });
  });

  await test.case(초대봇기록, async () => {
    await test.step('초대 칸에 "<두 번째 플레이어>" 입력 후 [초대] 버튼 선택', async () => {
      await 길드나와두기(game);
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇시키기(admin, 둘째.아이디, 'guild_leave');
      await 길드만들어두기(game, 새이름());
      const 길드 = await 길드새로열기(game);
      await verify('길드장 · 두 번째 플레이어 봇 로비 접속 상태', `${String(await 길드장이름(길드))} · ${await 봇접속상태(admin, 둘째.아이디)}`, `${일반.아이디} · 로비 접속`, { blocker: true });
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 길드.초대(둘째.아이디);
      await verify('봇 기록에 길드 초대가 표시된다', 봇줄글(await 봇새줄(admin, 둘째.아이디, 앞수, 'invite'), 'From'), 일반.아이디);
    });
  });
});
