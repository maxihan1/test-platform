import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가방에든개수 } from './helpers/entry.helper.js';
import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 우편지급, 제목으로지급찾기, 지급회수 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 우편함창 } from './pages/mail.page.js';

const 회수전제목 = '[QA] TP137 안 받은 물약';
const 회수후제목 = '[QA] TP137 받은 물약';

const 안받은회수 = defineCase({
  tcId: 'BRMO-FN-OPS-001',
  name: '안 받은 "체력 물약" 첨부 우편 1통 상태에서 운영툴로 회수한 뒤 우편함 다시 열기 시 그 우편 첨부가 "첨부 없음" 으로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(우편함 창에 회수 대상 우편 줄이 없다)',
  precondition: ['안 받은 "체력 물약" 첨부 우편 1통 상태'],
  params: null,
  expected: null,
});

const 받은회수 = defineCase({
  tcId: 'BRMO-FN-OPS-002',
  name: '"체력 물약" 첨부 우편 받은 상태에서 받은 뒤 운영툴로 회수 시 가방 "체력 물약" 개수가 그대로 표시된다',
  platforms: ['android'],
  precondition: ['"체력 물약" 첨부 우편 받은 상태'],
  params: z.object({
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-137',
  name: '운영툴 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [받은회수, 안받은회수],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 지급상태 = async (제목: string): Promise<string> => (await 제목으로지급찾기(admin, 제목)).mails.map((m) => m.status).join(' · ');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어를 기준 상태로 되돌린다(골드 · 가방 · 우편함)', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('두 번째 플레이어로 로비 진입', async () => {
    await 로그인화면으로(game);
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(받은회수, async () => {
    await test.step('운영툴로 "체력 물약" 첨부 우편을 보내 받기', async () => {
      await 우편지급(admin, 둘째.아이디, 회수후제목, [{ itemName: '체력 물약', quantity: 1 }]);
      const 우편함 = await 우편함창.열기(game);
      await 바뀔때까지읽기(async () => 우편함.우편제목들(), (들) => 들.includes(회수후제목), 15);
      await 우편함.받기(회수후제목);
      await 우편함.닫기();
      const 상태 = await 바뀔때까지읽기(async () => 지급상태(회수후제목), (값) => 값 === 'TAKEN', 15);
      await verify('"체력 물약" 첨부 우편 받은 상태', 상태, 'TAKEN', { blocker: true });
    });
    await test.step('받은 뒤 운영툴로 회수', async () => {
      const 앞 = await 가방에든개수(game, '체력 물약');
      await 지급회수(admin, (await 제목으로지급찾기(admin, 회수후제목)).id);
      await verify('가방 "체력 물약" 개수가 그대로 표시된다', await 가방에든개수(game, '체력 물약'), 앞);
    });
  });

  await test.case(안받은회수, async () => {
    await test.step('운영툴로 "체력 물약" 첨부 우편 보내기', async () => {
      await 우편지급(admin, 둘째.아이디, 회수전제목, [{ itemName: '체력 물약', quantity: 1 }]);
      await verify('안 받은 "체력 물약" 첨부 우편 1통 상태', await 지급상태(회수전제목), 'SENT', { blocker: true });
    });
    await test.step('운영툴로 회수한 뒤 우편함 다시 열기', async () => {
      const 우편함 = await 우편함창.열기(game);
      await 바뀔때까지읽기(async () => 우편함.우편제목들(), (들) => 들.includes(회수전제목), 15);
      await 지급회수(admin, (await 제목으로지급찾기(admin, 회수전제목)).id);
      await 우편함.닫기();
      const 다시 = await 우편함창.열기(game);
      await verify('그 우편 첨부가 "첨부 없음" 으로 표시된다', (await 다시.줄글(회수전제목)).첨부, '첨부 없음');
      await 다시.닫기();
    });
  });
});
