import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관계바꾸기 } from './helpers/account.helper.js';
import { 고유이름, 관계조회, 글쓰기, 글지우기, 리스트만들기, 리스트지우기, 내계정 } from './helpers/api.helper.js';
import { 리스트구성원넣기, 홈에글나올때까지 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-TL-003',
  name: "구성원을 홈에서 숨기는 리스트를 만든 뒤 GET /api/v1/timelines/home 호출 시 리스트 구성원의 글이 홈 타임라인에 반환되지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 리스트 = '';
  let 구성원글 = '';
  let 내글 = '';
  let 구성원 = '';
  let 원래팔로우 = true;
  try {
    await test.step('구성원을 홈에서 숨기는 리스트 작성', async () => {
      리스트 = (await 리스트만들기(request, params.user1Password, { title: 고유이름('list'), exclusive: true })).id;
      await verify('구성원을 홈에서 숨기는 리스트가 작성된다', 리스트 !== '', true, { blocker: true });
      구성원 = (await 내계정(request, params.user2Password)).id;
      원래팔로우 = (await 관계조회(request, params.user1Password, 구성원)).body.following === true;
      if (!원래팔로우) await 관계바꾸기(request, params.user1Password, 구성원, 'follow');
      await verify('두 번째 사용자를 팔로우한 상태로 조회된다', (await 관계조회(request, params.user1Password, 구성원)).body.following, true, { blocker: true });
      await verify('두 번째 사용자가 리스트 구성원으로 추가된다', await 리스트구성원넣기(request, params.user1Password, 리스트, 구성원), 200, { blocker: true });
    });
    await test.step('리스트 구성원 글과 내 글 작성', async () => {
      구성원글 = (await 글쓰기(request, params.user2Password, { status: 고유이름('member'), visibility: 'unlisted' })).id;
      내글 = (await 글쓰기(request, params.user1Password, { status: 고유이름('home'), visibility: 'unlisted' })).id;
      await verify('리스트 구성원 글과 내 글이 작성된다', 구성원글 !== '' && 내글 !== '', true, { blocker: true });
    });
    await test.step('구성원을 홈에서 숨기는 리스트를 만든 뒤 GET /api/v1/timelines/home 호출', async () => {
      const 글들 = await 홈에글나올때까지(request, params.user1Password, 내글);
      await verify('내 글이 홈 타임라인에 반환된다', 글들.some((g) => g.id === 내글), true, { blocker: true });
      await verify('리스트 구성원의 글이 홈 타임라인에 반환되지 않는다', 글들.some((g) => g.id === 구성원글), false);
    });
  } finally {
    await 글지우기(request, params.user2Password, 구성원글);
    await 글지우기(request, params.user1Password, 내글);
    await 리스트지우기(request, params.user1Password, 리스트);
    if (!원래팔로우 && 구성원 !== '') await 관계바꾸기(request, params.user1Password, 구성원, 'unfollow');
  }
});
