import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 팔로우추천화면 {
  static readonly 주소 = '/admin/follow_recommendations';

  readonly 틀: 관리틀;
  readonly 언어필터: Locator;
  readonly 활성: Locator;
  readonly 숨겨짐: Locator;
  readonly 숨기기버튼: Locator;
  readonly 복원버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.언어필터 = this.틀.본문.getByRole('combobox');
    this.활성 = this.틀.본문.getByRole('link', { name: '활성', exact: true });
    this.숨겨짐 = this.틀.본문.getByRole('link', { name: '숨겨짐', exact: true });
    this.숨기기버튼 = this.틀.본문.getByRole('button', { name: '팔로우 추천 숨기기', exact: true });
    this.복원버튼 = this.틀.본문.getByRole('button', { name: '팔로우 추천 복원', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(팔로우추천화면.주소);
    await this.틀.제목.waitFor();
  }

  계정줄(아이디: string): Locator {
    return this.틀.본문.getByRole('link', { name: new RegExp(`@${아이디}$`) });
  }
}
