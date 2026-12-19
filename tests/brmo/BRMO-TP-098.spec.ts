import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림, 초대창 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇기록, 봇끄기, 봇시키기 } from './helpers/game-state.helper.js';
import { 길드나와두기, 길드만들어두기, 길드새로열기, 길드있음기다리기, 길드장이름, 봇길드만들기, 봇길드원두기, 봇새줄, 봇접속상태, 봇줄글, 봇켜두기, 앞글색, 초대본문기다리기, 초대창치우기, 시각글 } from './helpers/social.helper.js';
import { GM골드 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';

const 길드원초대 = defineCase({
  tcId: 'BRMO-FN-GUILD-037',
  name: '로비 길드원 봇으로 길드 초대 요청 시 봇 기록에 "길드장만 초대할 수 있습니다" 알림이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 길드의 길드원 봇 상태'],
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

const 접속안함초대 = defineCase({
  tcId: 'BRMO-FN-GUILD-038',
  name: '로비 접속하지 않은 <세 번째 플레이어> 길드 초대 시 "접속 중인 캐릭터만 초대할 수 있습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['길드장 · 세 번째 플레이어 접속 안 함 상태'],
  params: null,
  expected: null,
});

const 길드없어짐 = defineCase({
  tcId: 'BRMO-FN-GUILD-040',
  name: '로비 봇 길드가 없어진 뒤 [수락] 버튼 선택 시 "초대한 길드를 찾지 못했습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 길드 초대 받은 상태'],
  params: null,
  expected: null,
});

const 내길드뒤수락 = defineCase({
  tcId: 'BRMO-FN-GUILD-041',
  name: '로비 내 길드를 만든 뒤 [수락] 버튼 선택 시 "이미 길드에 들어가 있습니다" 문구가 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(길드 초대 창이 [만들기 · 500G] 버튼을 가림)',
  precondition: ['두 번째 플레이어 봇 길드 초대 받은 상태'],
  params: null,
  expected: null,
});

const 초대보냄알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-011',
  name: '로비 길드 초대 보낸 뒤 알림 읽기 시 "<두 번째 플레이어> 님을 길드에 초대했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['길드장 · 두 번째 플레이어 봇 로비 접속 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 초대창글 = defineCase({
  tcId: 'BRMO-FN-GUILD-013',
  name: '로비 봇이 길드 초대한 뒤 창 글 읽기 시 창에 "<두 번째 플레이어> 님이 길드 ’QA봇길드<시각>’에 초대했습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 두 번째 플레이어 봇 길드장 상태'],
  params: z.object({
    봇길드이름: z.string().min(1).max(7).describe('두 번째 플레이어 봇이 만들 길드 이름 앞부분 — 7자까지 · 뒤에 시각 5자리를 붙인다').default('QA봇길드'),
  }),
  expected: null,
});

const 추방알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-027',
  name: '로비 <두 번째 플레이어> 추방 후 알림 읽기 시 "<두 번째 플레이어> 님이 길드를 떠났습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 · 세 번째 플레이어와 같은 길드 · 내가 길드장 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 길드장줄 = defineCase({
  tcId: 'BRMO-FN-GUILD-047',
  name: '로비 길드원 줄 글 읽기 시 길드원 줄에 금색 "[길드장]" 과 "<일반 회원> Lv.1" 이 표시된다',
  platforms: ['android'],
  precondition: ['길드장 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 들어옴알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-017',
  name: '로비 세 번째 플레이어 봇이 길드 초대 수락 시 "<세 번째 플레이어> 님이 길드에 들어왔습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 같은 길드 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 거절알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-018',
  name: '로비 길드 초대 후 봇이 거절 시 "<두 번째 플레이어> 님이 길드 초대를 거절했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['길드장 · 두 번째 플레이어 봇 로비 접속 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-098',
  name: '길드 — 로비에서 다른 플레이어와 차례로 해 본다 (3)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [길드원초대, 접속안함초대, 길드없어짐, 초대보냄알림, 초대창글, 추방알림, 길드장줄, 들어옴알림, 거절알림, 내길드뒤수락],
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

  const 새이름 = (): string => `QA98-${String(Date.now()).slice(-6)}`;

  const 내길드맞추기 = async (봇들: { 아이디: string; 비밀번호: string }[]): Promise<string> => {
    await 초대창치우기(game, '거절');
    await 길드나와두기(game);
    for (const 봇 of [둘째, 셋째]) {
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

  const 봇초대받기 = async (): Promise<string | null> => {
    await 초대창치우기(game, '거절');
    await 길드나와두기(game);
    await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
    await 봇길드만들기(admin, 둘째.아이디, 새이름());
    await 봇시키기(admin, 둘째.아이디, `guild_invite:${일반.아이디}`);
    await 초대창.뜰때까지(game, '길드 초대');
    return 초대본문기다리기(game, 둘째.아이디);
  };

  await test.case(길드원초대, async () => {
    await test.step('길드원 봇으로 길드 초대 요청', async () => {
      await 봇켜두기(admin, 셋째.아이디, 셋째.비밀번호);
      await verify('두 번째 플레이어 길드의 길드원 봇 상태', await 내길드맞추기([둘째]), `길드장 ${일반.아이디} · 길드원 2명`, { blocker: true });
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 봇시키기(admin, 둘째.아이디, `guild_invite:${셋째.아이디}`);
      await verify('봇 기록에 "길드장만 초대할 수 있습니다" 알림이 표시된다', 봇줄글(await 봇새줄(admin, 둘째.아이디, 앞수, 'toast'), 'Text'), '길드장만 초대할 수 있습니다');
    });
  });

  await test.case(접속안함초대, async () => {
    await test.step('접속하지 않은 <세 번째 플레이어> 길드 초대', async () => {
      const 상태 = await 내길드맞추기([]);
      if ((await 봇접속상태(admin, 셋째.아이디)) !== '접속 안 함') await 봇끄기(admin, 셋째.아이디);
      await verify('길드장 · 세 번째 플레이어 접속 안 함 상태', `${상태} · ${await 봇접속상태(admin, 셋째.아이디)}`, `길드장 ${일반.아이디} · 길드원 1명 · 접속 안 함`, { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 길드.초대(셋째.아이디);
      await verify('"접속 중인 캐릭터만 초대할 수 있습니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '접속 중인 캐릭터만 초대할 수 있습니다'), '접속 중인 캐릭터만 초대할 수 있습니다');
    });
  });

  await test.case(길드없어짐, async () => {
    await test.step('봇 길드가 없어진 뒤 [수락] 버튼 선택', async () => {
      await verify('두 번째 플레이어 봇 길드 초대 받은 상태', await 봇초대받기(), 둘째.아이디, { blocker: true });
      await 봇시키기(admin, 둘째.아이디, 'guild_leave');
      const 앞알림 = await new HUD알림(game).알림글들();
      await new 초대창(game).수락();
      await verify('"초대한 길드를 찾지 못했습니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '초대한 길드를 찾지 못했습니다'), '초대한 길드를 찾지 못했습니다');
    });
  });

  await test.case(초대보냄알림, async () => {
    await test.step('길드 초대 보낸 뒤 알림 읽기', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('길드장 · 두 번째 플레이어 봇 로비 접속 상태', `${await 내길드맞추기([])} · ${await 봇접속상태(admin, 둘째.아이디)}`, `길드장 ${일반.아이디} · 길드원 1명 · 로비 접속`, { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 길드.초대(둘째.아이디);
      await verify('"<두 번째 플레이어> 님을 길드에 초대했습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${둘째.아이디} 님을 길드에 초대했습니다`), `${둘째.아이디} 님을 길드에 초대했습니다`);
    });
  });

  await test.case(초대창글, async ({ params }) => {
    await test.step('봇이 길드 초대한 뒤 창 글 읽기', async () => {
      const 봇길드 = `${params.봇길드이름}${시각글()}`;
      await 초대창치우기(game, '거절');
      await 길드나와두기(game);
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      const 봇알림 = await 봇길드만들기(admin, 둘째.아이디, 봇길드);
      const 내상태 = (await (await 길드새로열기(game)).길드있음()) ? '길드 있음' : '길드 없음';
      await verify('길드 없음 · 두 번째 플레이어 봇 길드장 상태', `${내상태} · ${봇알림.includes(봇길드) ? '봇 길드장' : 봇알림}`, '길드 없음 · 봇 길드장', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `guild_invite:${일반.아이디}`);
      const 뜬창 = await 초대창.뜰때까지(game, '길드 초대');
      await verify('창에 "<두 번째 플레이어> 님이 길드 ’QA봇길드<시각>’에 초대했습니다" 문구가 노출된다', await 뜬창.본문(), `${둘째.아이디} 님이 길드 ’${봇길드}’에 초대했습니다`);
    });
  });

  await test.case(추방알림, async () => {
    await test.step('<두 번째 플레이어> 추방 후 알림 읽기', async () => {
      await verify('두 · 세 번째 플레이어와 같은 길드 · 내가 길드장 상태', await 내길드맞추기([둘째, 셋째]), `길드장 ${일반.아이디} · 길드원 3명`, { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 길드.추방(둘째.아이디);
      await verify('"<두 번째 플레이어> 님이 길드를 떠났습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${둘째.아이디} 님이 길드를 떠났습니다`), `${둘째.아이디} 님이 길드를 떠났습니다`);
    });
  });

  await test.case(길드장줄, async () => {
    await test.step('길드원 줄 글 읽기', async () => {
      await 내길드맞추기([]);
      const 길드 = await 길드새로열기(game);
      await verify('길드장 상태', await 길드장이름(길드), 일반.아이디, { blocker: true });
      const 내줄 = await 길드.길드원줄찾기(일반.아이디);
      const 금색 = await verify('"[길드장]" 이 금색으로 표시된다', 앞글색(내줄?.원문, '[길드장]'), '#FFD152');
      const 이름레벨 = await verify('"<일반 회원> Lv.1" 이 표시된다', 내줄?.글 ?? null, `${일반.아이디} Lv.1`);
      await verify('길드원 줄에 금색 "[길드장]" 과 "<일반 회원> Lv.1" 이 표시된다', 금색 && 이름레벨, true);
    });
  });

  await test.case(들어옴알림, async () => {
    await test.step('세 번째 플레이어 봇이 길드 초대 수락', async () => {
      await 봇켜두기(admin, 셋째.아이디, 셋째.비밀번호);
      await verify('두 번째 플레이어와 같은 길드 상태', await 내길드맞추기([둘째]), `길드장 ${일반.아이디} · 길드원 2명`, { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 앞수 = (await 봇기록(admin, 셋째.아이디)).length;
      await 길드.초대(셋째.아이디);
      await 봇새줄(admin, 셋째.아이디, 앞수, 'invite');
      const 앞알림 = await new HUD알림(game).알림글들();
      await 봇시키기(admin, 셋째.아이디, `guild_accept:${일반.아이디}`);
      await verify('"<세 번째 플레이어> 님이 길드에 들어왔습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${셋째.아이디} 님이 길드에 들어왔습니다`), `${셋째.아이디} 님이 길드에 들어왔습니다`);
    });
  });

  await test.case(거절알림, async () => {
    await test.step('길드 초대 후 봇이 거절', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('길드장 · 두 번째 플레이어 봇 로비 접속 상태', `${await 내길드맞추기([])} · ${await 봇접속상태(admin, 둘째.아이디)}`, `길드장 ${일반.아이디} · 길드원 1명 · 로비 접속`, { blocker: true });
      const 길드 = await 길드새로열기(game);
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 길드.초대(둘째.아이디);
      await 봇새줄(admin, 둘째.아이디, 앞수, 'invite');
      const 앞알림 = await new HUD알림(game).알림글들();
      await 봇시키기(admin, 둘째.아이디, `guild_decline:${일반.아이디}`);
      await verify('"<두 번째 플레이어> 님이 길드 초대를 거절했습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${둘째.아이디} 님이 길드 초대를 거절했습니다`), `${둘째.아이디} 님이 길드 초대를 거절했습니다`);
    });
  });

  await test.case(내길드뒤수락, async () => {
    await test.step('내 길드를 만든 뒤 [수락] 버튼 선택', async () => {
      await 초대창치우기(game, '거절');
      await 길드나와두기(game);
      await GM골드(game, 600);
      const 길드 = await 길드새로열기(game);
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇길드만들기(admin, 둘째.아이디, 새이름());
      await 봇시키기(admin, 둘째.아이디, `guild_invite:${일반.아이디}`);
      await 초대창.뜰때까지(game, '길드 초대');
      await verify('두 번째 플레이어 봇 길드 초대 받은 상태', await 초대본문기다리기(game, 둘째.아이디), 둘째.아이디, { blocker: true });
      await 길드.만들기(새이름());
      await 길드있음기다리기(길드, true);
      const 앞알림 = await new HUD알림(game).알림글들();
      await new 초대창(game).수락();
      await verify('"이미 길드에 들어가 있습니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '이미 길드에 들어가 있습니다'), '이미 길드에 들어가 있습니다');
    });
  });
});
