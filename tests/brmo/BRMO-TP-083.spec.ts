import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇시키기 } from './helpers/game-state.helper.js';
import { 글색, 길드만들어두기, 길드새로열기, 봇과파티, 봇길드원두기, 봇접속상태, 봇켜두기, 줄종류들, 채팅본문, 친구파티새로열기, 파티나와두기 } from './helpers/social.helper.js';
import { GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';
import { 채팅창 } from './pages/chat.page.js';

const 파티색 = defineCase({
  tcId: 'BRMO-FN-CHAT-014',
  name: '로비 파티 채팅 보낸 뒤 줄 색 읽기 시 파티 채팅 색이 #7FD7FF 로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  elements: ['state:파티=있음'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 전체탭 = defineCase({
  tcId: 'BRMO-FN-CHAT-021',
  name: '로비 "전체" 탭 진입 시 전체 · 파티 · 알림 줄이 모두 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 파티탭 = defineCase({
  tcId: 'BRMO-FN-CHAT-022',
  name: '로비 "파티" 탭 진입 시 파티 채널과 알림 줄만 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 길드탭 = defineCase({
  tcId: 'BRMO-FN-CHAT-023',
  name: '로비 "길드" 탭 진입 시 길드 채널과 알림 줄만 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 같은 길드 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 봇전체 = defineCase({
  tcId: 'BRMO-FN-CHAT-003',
  name: '로비 봇이 전체 채팅 보내기 시 채팅 창에 봇이 보낸 전체 채팅이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 봇파티 = defineCase({
  tcId: 'BRMO-FN-CHAT-004',
  name: '로비 봇이 파티 채팅 보내기 시 채팅 창 파티 탭에 봇이 보낸 파티 채팅이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 봇길드 = defineCase({
  tcId: 'BRMO-FN-CHAT-005',
  name: '로비 봇이 길드 채팅 보내기 시 채팅 창 길드 탭에 봇이 보낸 길드 채팅이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 같은 길드 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 봇백일자 = defineCase({
  tcId: 'BRMO-FN-CHAT-009',
  name: '로비 봇이 101자 전체 채팅 보내기 시 채팅 창에 봇 채팅이 100자로 잘려 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: z.object({
    봇글: z.string().length(101).describe('봇이 보낼 채팅 — 101자 · 앞뒤 공백 없이').default(`QA9${'하나둘셋넷다섯여섯일곱'.repeat(8)}여덟아홉열하나둘셋넷`),
  }),
  expected: null,
});

const 파티없이파티채팅 = defineCase({
  tcId: 'BRMO-FN-CHAT-017',
  name: '로비 파티 탭에서 채팅 보내기 시 "파티에 들어가 있지 않습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['파티 없음 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 삼십줄 = defineCase({
  tcId: 'BRMO-FN-CHAT-019',
  name: '로비 봇이 전체 채팅 31줄 보내기 시 채팅 창에 30줄이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-083',
  name: '채팅 — 로비에서 다른 플레이어와 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [파티색, 전체탭, 파티탭, 길드탭, 봇전체, 봇파티, 봇길드, 봇백일자, 파티없이파티채팅, 삼십줄],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 파티맞추기 = async (): Promise<string | null> => {
    await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
    await 봇과파티(game, admin, 둘째.아이디, 일반.아이디, '봇');
    const 창 = await 친구파티새로열기(game);
    return (await 창.파티원줄찾기(둘째.아이디))?.글 ?? null;
  };

  const 길드맞추기 = async (): Promise<string | null> => {
    await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
    await 길드만들어두기(game, `QA83-${String(Date.now()).slice(-6)}`);
    await 봇길드원두기(game, admin, 둘째.아이디, 일반.아이디);
    const 길드 = await 길드새로열기(game);
    return (await 길드.길드원줄찾기(둘째.아이디))?.글 ?? null;
  };

  const 봇접속맞추기 = async (): Promise<string> => {
    await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
    return 봇접속상태(admin, 둘째.아이디);
  };

  await test.case(파티색, async () => {
    await test.step('파티 채팅 보낸 뒤 줄 색 읽기', async () => {
      await verify('두 번째 플레이어와 파티 상태', await 파티맞추기(), 둘째.아이디, { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('파티');
      await 채팅.보내기('QA 파티 083');
      await 채팅.줄기다리기('QA 파티 083');
      const 원문 = (await 채팅.줄원문들()).find((줄) => 줄.includes('QA 파티 083'));
      await verify('파티 채팅 색이 #7FD7FF 로 표시된다', 글색(원문), '#7FD7FF');
    });
  });

  await test.case(전체탭, async () => {
    await test.step('"전체" 탭 진입', async () => {
      await verify('두 번째 플레이어와 파티 상태', await 파티맞추기(), 둘째.아이디, { blocker: true });
      await GM상태(game);
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('파티');
      await 채팅.보내기('QA 파티 021');
      await 채팅.줄기다리기('QA 파티 021');
      await 채팅.탭('전체');
      await 채팅.보내기('QA 전체 021');
      await 채팅.줄기다리기('QA 전체 021');
      await 채팅.탭('파티');
      await 채팅.탭('전체');
      await 채팅.줄기다리기('QA 전체 021');
      await verify('전체 · 파티 · 알림 줄이 모두 표시된다', 줄종류들(await 채팅.줄들()), '전체 · 파티 · 알림');
    });
  });

  await test.case(파티탭, async () => {
    await test.step('"파티" 탭 진입', async () => {
      await verify('두 번째 플레이어와 파티 상태', await 파티맞추기(), 둘째.아이디, { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      await 채팅.보내기('QA 전체 022');
      await 채팅.줄기다리기('QA 전체 022');
      await 채팅.탭('파티');
      await 채팅.줄기다리기('[파티]');
      await verify('파티 채널과 알림 줄만 표시된다', 줄종류들(await 채팅.줄들()), '파티 · 알림');
    });
  });

  await test.case(길드탭, async () => {
    await test.step('"길드" 탭 진입', async () => {
      await verify('두 번째 플레이어와 같은 길드 상태', await 길드맞추기(), 둘째.아이디, { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('길드');
      await 채팅.보내기('QA 길드 023');
      await 채팅.줄기다리기('QA 길드 023');
      await 채팅.탭('전체');
      await 채팅.탭('길드');
      await 채팅.줄기다리기('QA 길드 023');
      await verify('길드 채널과 알림 줄만 표시된다', 줄종류들(await 채팅.줄들()), '길드 · 알림');
    });
  });

  await test.case(봇전체, async () => {
    await test.step('봇이 전체 채팅 보내기', async () => {
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속맞추기(), '로비 접속', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      await 봇시키기(admin, 둘째.아이디, 'say:QA 봇 전체 083');
      await verify('채팅 창에 봇이 보낸 전체 채팅이 표시된다', 채팅본문(await 채팅.줄기다리기('QA 봇 전체 083')), 'QA 봇 전체 083');
    });
  });

  await test.case(봇파티, async () => {
    await test.step('봇이 파티 채팅 보내기', async () => {
      await verify('두 번째 플레이어와 파티 상태', await 파티맞추기(), 둘째.아이디, { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('파티');
      await 봇시키기(admin, 둘째.아이디, 'psay:QA 봇 파티 083');
      await verify('채팅 창 파티 탭에 봇이 보낸 파티 채팅이 표시된다', 채팅본문(await 채팅.줄기다리기('QA 봇 파티 083')), 'QA 봇 파티 083');
    });
  });

  await test.case(봇길드, async () => {
    await test.step('봇이 길드 채팅 보내기', async () => {
      await verify('두 번째 플레이어와 같은 길드 상태', await 길드맞추기(), 둘째.아이디, { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('길드');
      await 봇시키기(admin, 둘째.아이디, 'gsay:QA 봇 길드 083');
      await verify('채팅 창 길드 탭에 봇이 보낸 길드 채팅이 표시된다', 채팅본문(await 채팅.줄기다리기('QA 봇 길드 083')), 'QA 봇 길드 083');
    });
  });

  await test.case(봇백일자, async ({ params }) => {
    await test.step('봇이 101자 전체 채팅 보내기', async () => {
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속맞추기(), '로비 접속', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      await 봇시키기(admin, 둘째.아이디, `say:${params.봇글}`);
      const 줄 = await 채팅.줄기다리기(params.봇글.slice(0, 20));
      await verify('채팅 창에 봇 채팅이 100자로 잘려 표시된다', 채팅본문(줄), params.봇글.slice(0, 100));
    });
  });

  await test.case(파티없이파티채팅, async () => {
    await test.step('파티 탭에서 채팅 보내기', async () => {
      await verify('파티 없음 상태', await 파티나와두기(game), '파티 없음', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('파티');
      const 앞알림 = await new HUD알림(game).알림글들();
      await 채팅.보내기('QA 파티 017');
      await verify('"파티에 들어가 있지 않습니다" 오류 알림이 노출된다', await 새알림기다리기(game, 앞알림, '파티에 들어가 있지 않습니다'), '파티에 들어가 있지 않습니다');
    });
  });

  await test.case(삼십줄, async () => {
    await test.step('봇이 전체 채팅 31줄 보내기', async () => {
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속맞추기(), '로비 접속', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      for (let 번 = 1; 번 <= 31; 번 += 1) await 봇시키기(admin, 둘째.아이디, `say:QA31-${String(번).padStart(2, '0')}`);
      await 채팅.줄기다리기('QA31-31');
      const 남은줄 = (await 채팅.줄들()).map((줄) => 채팅본문(줄)).join(',');
      await verify('채팅 창에 30줄이 표시된다', 남은줄, Array.from({ length: 30 }, (_, 번) => `QA31-${String(번 + 2).padStart(2, '0')}`).join(','));
    });
  });
});
