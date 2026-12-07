import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할수정화면 } from './pages/role-edit.page.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-009',
  name: '[기본 권한] 수정에서 안전하지 않은 권한 체크 후 저장 시 "기본 역할로 사용하기에 안전하지 않은 권한을 포함하고 있습니다" 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    오류문구: z.string().describe('기본 역할 권한 오류 문구').default('기본 역할로 사용하기에 안전하지 않은 권한을 포함하고 있습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 목록 = new 역할목록화면(page);
  const 화면 = new 역할수정화면(page);
  const 권한 = '심사 없이 사용자 초대';
  let 바꿈 = false;

  try {
    await test.step('[기본 권한] 수정 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 목록.열기();
      await 목록.수정열기('기본 권한');
      await verify('[기본 권한] 수정 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '기본 권한 역할 수정', { blocker: true });
    });

    await test.step('[기본 권한] 수정에서 안전하지 않은 권한 체크 후 저장', async () => {
      await 화면.권한(권한).check();
      바꿈 = true;
      await 화면.저장();
      const 오류보임 = await 화면.글자(expected.오류문구).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"기본 역할로 사용하기에 안전하지 않은 권한을 포함하고 있습니다" 오류가 노출된다', 오류보임, true);
    });
  } finally {
    if (바꿈) {
      await 목록.열기();
      await 목록.수정열기('기본 권한');
      if (await 화면.권한(권한).isChecked()) {
        await 화면.권한(권한).uncheck();
        await 화면.저장();
      }
    }
  }
});
