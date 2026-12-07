import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기, 캐릭터번호 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-USER-003',
  name: '상세 패널 버튼 반응',
  platforms: ['desktop'],
  precondition: ['qa_player2 계정 정지 적용 중', 'qa_player2 계정 채팅 금지 적용 중', '정지 해제 확인 창 열림', 'qa_player2 상세 패널 열림'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('qa_player2 제재 해제', async () => {
    await 제재모두풀기(page, await 계정번호(page, 'qa_player2'));
  });
  const 표시 = Date.now().toString(36);
  const 사유 = `[QA] BRO-UI-USER-003 ${표시}`;
  let 계정 = 0;
  await test.step('qa_player2 계정 정지 · 채팅 금지 등록 후 상세 패널 진입', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    await 제재걸기(page, 계정, 'SUSPEND', `${사유} 정지`);
    await 제재걸기(page, 계정, 'CHAT_MUTE', `${사유} 채팅 금지`);
    await 화면.열기({ q: 'qa_player2', id: 계정 });
    await verify('상세 패널 제재 이력 정지 줄에 [해제] 버튼이 노출된다', await 화면.이력해제버튼(`${사유} 정지`).isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 상세 패널 제재 이력 정지 줄 [해제] 선택', async () => {
    await 화면.누르기(화면.이력해제버튼(`${사유} 정지`));
    const 창 = await verify('"qa_player2 의 정지를 해제할까요?" 확인 창이 노출된다', await 화면.보일때까지(화면.확인창글('qa_player2 의 정지를 해제할까요?')), true);
    const 계속 = await verify('[계속] 버튼이 노출된다', await 화면.창.버튼('계속').isVisible(), true);
    const 닫기 = await verify('[닫기] 버튼이 노출된다', await 화면.창.버튼('닫기').isVisible(), true);
    await verify('"qa_player2 의 정지를 해제할까요?" 확인 창이 [계속] · [닫기] 버튼과 함께 노출된다', 창 && 계속 && 닫기, true);
  });
  await test.step('[계속] 선택', async () => {
    await 화면.확인창버튼누르기('계속');
    const 창 = await verify('[정지 해제] 사유 창이 노출된다', await 화면.보일때까지(화면.제재창('정지 해제')), true);
    if (창) await 화면.창닫고다시그려질때까지();
  });
  await test.step('qa_player2 상세 패널 제재 이력 채팅 금지 줄 [해제] 선택', async () => {
    await 화면.누르기(화면.이력해제버튼(`${사유} 채팅 금지`));
    const 창 = await verify('"채팅 금지를 해제할까요?" 문구가 든 확인 창이 노출된다', await 화면.보일때까지(화면.확인창글('채팅 금지를 해제할까요?')), true);
    if (창) await 화면.창닫기();
  });
  await test.step('상세 패널 [닫기] 선택', async () => {
    await 화면.상세닫기누르기();
    await verify('상세 패널이 닫힌다', await 화면.사라질때까지(화면.상세제목), true);
  });
  await test.step('캐릭터 줄 [지급] 링크 선택', async () => {
    const 캐릭터 = await 캐릭터번호(page, 'qa_player2');
    await 화면.열기({ q: 'qa_player2', id: 계정 });
    await 화면.누르기(화면.캐릭터지급링크('qa_player2'));
    const 칩 = await verify('받는 캐릭터에 그 캐릭터 칩이 표시된다', await 화면.보일때까지(화면.지급칩('qa_player2')), true);
    const 이동 = await verify('/grants?to=<캐릭터 번호>로 이동한다', 화면.주소글(), `/grants?to=${String(캐릭터)}`);
    await verify('/grants?to=<캐릭터 번호>로 이동하고 받는 캐릭터에 그 캐릭터 칩이 표시된다', 이동 && 칩, true);
  });
});
