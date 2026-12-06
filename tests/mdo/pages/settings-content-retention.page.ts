import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 서버설정보존기한화면 {
  static readonly 주소 = '/admin/settings/content_retention';

  readonly 틀: 관리틀;
  readonly 미디어캐시칸: Locator;
  readonly 최소14일안내: Locator;
  readonly 아카이브칸: Locator;
  readonly 위험한영역: Locator;
  readonly 리모트보유칸: Locator;
  readonly 저장버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.미디어캐시칸 = this.틀.본문.getByRole('textbox', { name: '미디어 캐시 유지 기한', exact: true });
    this.최소14일안내 = this.틀.본문.getByText(/최소 14일로 설정하는 것이 좋으며/);
    this.아카이브칸 = this.틀.본문.getByRole('textbox', { name: '사용자 아카이브 유지 기한', exact: true });
    this.위험한영역 = this.틀.본문.getByRole('heading', { name: '위험한 영역', exact: true });
    this.리모트보유칸 = this.틀.본문.getByRole('textbox', { name: /^리모트 콘텐츠 보유 기간/ });
    this.저장버튼 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(서버설정보존기한화면.주소);
    await this.틀.제목.waitFor();
  }

  async 넣기(칸: Locator, 값: string): Promise<void> {
    await 칸.fill(값);
  }

  async 오류칸인가(칸: Locator): Promise<boolean> {
    if ((await 칸.count()) === 0) return false;
    return (await 칸.getAttribute('aria-invalid')) === 'true';
  }

  async 저장(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.저장버튼.click()]);
    await this.틀.알림.모두.first().waitFor();
  }
}
