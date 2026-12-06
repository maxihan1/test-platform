import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 일괄표 } from '../components/batch-table.component.js';

export class 유행해시태그화면 {
  static readonly 주소 = '/admin/trends/tags';

  readonly 틀: 관리틀;
  readonly 표: 일괄표;
  readonly 모두: Locator;
  readonly 승인됨: Locator;
  readonly 거부됨: Locator;
  readonly 대기중: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.표 = new 일괄표(page);
    this.모두 = this.틀.본문.getByRole('link', { name: '모두', exact: true });
    this.승인됨 = this.틀.본문.getByRole('link', { name: '승인됨', exact: true });
    this.거부됨 = this.틀.본문.getByRole('link', { name: '거부됨', exact: true });
    this.대기중 = this.틀.본문.getByRole('link', { name: /^대기 중 \(\d+\)$/ });
  }

  async 열기(조건 = ''): Promise<void> {
    await this.page.goto(`${유행해시태그화면.주소}${조건}`);
    await this.틀.제목.waitFor();
  }

  async 대기목록열기(): Promise<void> {
    await this.열기('?status=pending_review');
  }

  버튼(이름: string): Locator {
    return this.틀.본문.getByRole('button', { name: 이름, exact: true });
  }

  태그줄(이름: string): Locator {
    return this.표.줄(이름);
  }

  async 줄체크하기(이름: string): Promise<void> {
    await this.표.줄체크(이름).check();
  }

  async 아무것도선택안하고누르기(이름: string): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.버튼(이름).click()]);
  }

  async 모두체크해제(): Promise<void> {
    for (const 칸 of await this.틀.본문.getByRole('checkbox').all()) await 칸.setChecked(false);
  }

  async 누르고확인창취소(이름: string): Promise<string> {
    if ((await this.버튼(이름).getAttribute('data-confirm')) === null) throw new Error(`[${이름}] 에 확인 창이 없어 누르면 바로 반영된다 — 누르지 않는다`);
    let 창글 = '';
    const 창이떴다 = new Promise<void>((끝) => {
      this.page.once('dialog', (창) => {
        창글 = 창.message();
        void 창.dismiss().then(() => 끝());
      });
    });
    await this.버튼(이름).click();
    await Promise.race([창이떴다, this.page.waitForEvent('load')]);
    return 창글;
  }
}
