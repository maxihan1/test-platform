import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';

import { API, 계정번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 리스트수 } from './helpers/list-data.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 리스트구성원화면 } from './pages/list-members.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIST-006',
  name: '"팔로우할까요?" 창과 [팔로우하고 리스트에 추가] 버튼이 노출된다',
  precondition: ['리스트가 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

const 대상 = 'cafe_moon';

async function 팔로우안한상태로(page: Page, 사용자명: string): Promise<void> {
  const 번호 = await 계정번호(page, 사용자명);
  const 관계 = (await API(page, 'GET', `/api/v1/accounts/relationships?id[]=${번호}`)) as { following: boolean; requested: boolean }[];
  if (관계[0]?.following || 관계[0]?.requested) await 관계바꾸기(page, 사용자명, 'unfollow');
}

test(spec, async ({ page, params }) => {
  const 구성원 = new 리스트구성원화면(page);

  await test.step('일반 회원 로그인 후 리스트 [구성원 관리] 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 팔로우안한상태로(page, 대상);
    await verify('리스트가 1개 이상 있다', (await 리스트수(page, '')) > 0, true, { blocker: true });
    const 리스트들 = (await API(page, 'GET', '/api/v1/lists')) as { id: string }[];
    await 구성원.열기(리스트들[0]?.id ?? '');
  });

  await test.step('리스트 [구성원 관리]에서 팔로우하지 않은 cafe_moon 검색 후 [추가] 선택', async () => {
    await 구성원.검색(대상, 대상);
    await 구성원.추가만누르기(대상);
    const 창 = await verify('"팔로우할까요?" 창이 노출된다', await 나타났나(구성원.뜬창.글('팔로우할까요?')), true);
    const 버튼 = await verify('[팔로우하고 리스트에 추가] 버튼이 노출된다', await 구성원.뜬창.버튼('팔로우하고 리스트에 추가').isVisible(), true);
    await verify('"팔로우할까요?" 창과 [팔로우하고 리스트에 추가] 버튼이 노출된다', 창 && 버튼, true);
  });
});
