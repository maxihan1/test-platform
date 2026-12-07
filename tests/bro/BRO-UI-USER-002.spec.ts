import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-USER-002',
  name: '유저 제재 버튼 반응',
  platforms: ['desktop'],
  precondition: ['운영자 로그인 상태', '유저 표 2쪽', 'qa_player2 계정 정지 적용 중', 'qa_player2 계정 채팅 금지 적용 중'],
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
  let 계정 = 0;
  await test.step('qa_player2 계정 정지 · 채팅 금지 등록 후 유저 · 제재 화면 진입', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    await 제재걸기(page, 계정, 'SUSPEND', '[QA] BRO-UI-USER-002 정지');
    await 제재걸기(page, 계정, 'CHAT_MUTE', '[QA] BRO-UI-USER-002 채팅 금지');
    await 화면.열기();
    await verify('유저 표가 노출된다', await 화면.유저표.isVisible(), true, { blocker: true });
  });
  await test.step('[다음] 버튼 선택', async () => {
    await 화면.다음누르기();
    await verify('쪽 표시가 "2 / N"으로 변경된다', /^2 \/ \d+$/.test(await 화면.쪽.쪽표시.innerText()), true);
  });
  await test.step('[이전] 버튼 선택', async () => {
    await 화면.이전누르기();
    await verify('쪽 표시가 "1 / N"으로 변경된다', /^1 \/ \d+$/.test(await 화면.쪽.쪽표시.innerText()), true);
  });
  await test.step('표의 아이디 선택', async () => {
    await 화면.열기({ q: 'qa_player2' });
    await 화면.상세누르기(화면.아이디버튼('qa_player2'));
    await verify('표 아래 상세 패널이 노출된다', await 화면.상세제목.isVisible(), true);
  });
  await test.step('qa_player2 줄 [정지 해제] 버튼 선택', async () => {
    await 화면.열기({ q: 'qa_player2' });
    await 화면.누르기(화면.줄버튼('qa_player2', '정지 해제'));
    const 창 = await verify('[정지 해제] 창이 표시된다', await 화면.보일때까지(화면.제재창('정지 해제')), true);
    const 확인창 = await verify('확인 창이 노출되지 않는다', await 화면.확인창.isVisible(), false);
    const 닫기 = await verify('[닫기] 버튼이 노출된다', await 화면.창.버튼('닫기').isVisible(), true);
    const 확인 = await verify('[확인] 버튼이 노출된다', await 화면.창.버튼('확인').isVisible(), true);
    await verify('[정지 해제] 사유 창이 확인 창 없이 [닫기] · [확인] 버튼과 함께 노출된다', 창 && 확인창 && 닫기 && 확인, true);
    if (창) await 화면.창닫고다시그려질때까지();
  });
  await test.step('qa_player2 줄 [채팅 금지 해제] 버튼 선택', async () => {
    await 화면.누르기(화면.줄버튼('qa_player2', '채팅 금지 해제'));
    const 창 = await verify('[채팅 금지 해제] 사유 창이 노출된다', await 화면.보일때까지(화면.제재창('채팅 금지 해제')), true);
    const 확인창 = await verify('확인 창이 노출되지 않는다', await 화면.확인창.isVisible(), false);
    await verify('[채팅 금지 해제] 사유 창이 확인 창 없이 노출된다', 창 && 확인창, true);
    if (창) await 화면.창닫고다시그려질때까지();
  });
  await test.step('qa_player2 줄 [상세] 버튼 선택', async () => {
    await 화면.열기({ q: 'qa_player2' });
    await 화면.상세누르기(화면.줄버튼('qa_player2', '상세'));
    const 패널 = await verify('상세 패널이 노출된다', await 화면.상세제목.isVisible(), true);
    const 주소 = await verify('주소에 ?id=<qa_player2 계정 번호>가 붙는다', 화면.주소값('id'), String(계정));
    await verify('상세 패널이 노출되고 주소에 ?id=<qa_player2 계정 번호>가 붙는다', 패널 && 주소, true);
  });
});
