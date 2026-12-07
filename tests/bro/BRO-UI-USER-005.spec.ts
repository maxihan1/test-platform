import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-USER-005',
  name: '[캐릭터 N] 표 열 [번호] · [이름] · [레벨] · [직업] · [종족] · [위치] · [재화] · [소지 아이템] · [마지막 저장]과 [지급] 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  let 계정 = 0;
  await test.step('qa_player1 상세 패널 진입', async () => {
    계정 = await 계정번호(page, 'qa_player1');
    await 화면.열기({ id: 계정 });
    await verify('상세 패널이 노출된다', await 화면.상세제목.isVisible(), true, { blocker: true });

    const 제목 = await verify('[캐릭터 N] 제목이 노출된다', await 화면.캐릭터제목.isVisible(), true);
    const 열 = await verify('표 열 [번호] · [이름] · [레벨] · [직업] · [종족] · [위치] · [재화] · [소지 아이템] · [마지막 저장]이 노출된다', await 화면.열이름글(화면.캐릭터열이름들), '번호, 이름, 레벨, 직업, 종족, 위치, 재화, 소지 아이템, 마지막 저장');
    const 지급 = await verify('[지급] 링크가 노출된다', await 화면.지급링크.isVisible(), true);
    await verify('[캐릭터 N] 표 열 [번호] · [이름] · [레벨] · [직업] · [종족] · [위치] · [재화] · [소지 아이템] · [마지막 저장]과 [지급] 링크가 노출된다', 제목 && 열 && 지급, true);
  });
});
