import { defineCase, test, verify } from '@platform/kit';

import { 본문읽기, 줄목록 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-TL-022',
  name: "승인된 인기 링크를 url 로 GET /api/v1/timelines/link 호출 시 그 링크를 공유한 글이 1건 이상 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "인기 링크로 승인된 Mastodon 4.7 소개 글 주소 존재"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("승인된 인기 링크를 url 로 GET /api/v1/timelines/link 호출", async () => {
    const 링크 = 'https://blog.joinmastodon.org/2026/08/mastodon-4.7/';
    const 응답 = await request.get(`/api/v1/timelines/link?url=${encodeURIComponent(링크)}`);
    await verify('응답 코드가 200 으로 반환된다', 응답.status(), 200, { blocker: true });
    const 글들 = 줄목록(await 본문읽기(응답));
    await verify('돌아온 글의 링크 카드 주소가 모두 요청한 url 로 반환된다', 글들.every((글) => (글.card as { url?: string } | null)?.url === 링크), true);
    await verify("그 링크를 공유한 글이 1건 이상 반환된다", 글들.length >= 1, true);
  });
});
