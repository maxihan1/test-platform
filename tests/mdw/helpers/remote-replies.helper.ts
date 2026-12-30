import type { Page, Route } from '@playwright/test';

import type { 다른서버글 } from './remote-post.helper.js';

export async function 다른서버답글찾기모킹(page: Page, 글: 다른서버글, 결과: '답글있음' | '실패'): Promise<() => Promise<void>> {
  const 답글 = (꼬리: string, 내용: string): unknown => ({ ...글.원문, id: `${글.번호}${꼬리}`, in_reply_to_id: 글.번호, content: `<p>${내용}</p>`, media_attachments: [], card: null });
  const 있던답글 = 답글('1', '이 서버에 있던 답글');
  const 새답글 = 답글('2', '다른 서버에서 찾은 답글');
  let 찾기끝남 = false;
  const 처리 = async (route: Route): Promise<void> => {
    const 경로 = new URL(route.request().url()).pathname;
    if (경로 === '/api/v1_alpha/async_refreshes/mdw-mock') {
      찾기끝남 = true;
      await route.fulfill({ json: { async_refresh: { id: 'mdw-mock', status: 'finished', result_count: 1 } } });
      return;
    }
    if (경로 !== `/api/v1/statuses/${글.번호}/context`) {
      await route.fallback();
      return;
    }
    if (!찾기끝남) {
      await route.fulfill({ headers: { 'mastodon-async-refresh': 'id="mdw-mock", retry=3' }, json: { ancestors: [], descendants: [있던답글] } });
      return;
    }
    if (결과 === '실패') await route.fulfill({ status: 500, json: { error: 'mock' } });
    else await route.fulfill({ json: { ancestors: [], descendants: [있던답글, 새답글] } });
  };
  await page.context().route('**/api/**', 처리);
  return async () => {
    await page.context().unroute('**/api/**', 처리);
  };
}
