import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 서버규칙화면 {
  static readonly 주소 = '/admin/rules';

  readonly 틀: 관리틀;
  readonly 규칙추가: Locator;
  readonly 없음문구: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.규칙추가 = this.틀.본문.getByRole('link', { name: '규칙 추가', exact: true });
    this.없음문구 = this.틀.본문.getByText('아직 정의된 서버 규칙이 없습니다.', { exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(서버규칙화면.주소);
    await this.규칙추가.waitFor();
  }

  async 만들기(글: string): Promise<void> {
    await this.page.goto(`${서버규칙화면.주소}/new`);
    await this.틀.본문.getByRole('textbox', { name: '규칙', exact: true }).fill(글);
    await Promise.all([this.page.waitForEvent('load'), this.틀.본문.getByRole('button', { name: '규칙 추가', exact: true }).click()]);
    await this.규칙추가.waitFor();
  }

  async 지우기(글: string): Promise<void> {
    await this.열기();
    const 규칙링크 = this.틀.본문.getByRole('link', { name: new RegExp(`${글.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) });
    while ((await 규칙링크.count()) > 0) {
      this.page.once('dialog', (창) => void 창.accept());
      await Promise.all([
        this.page.waitForEvent('load'),
        규칙링크.first().evaluate((링크) => {
          let 칸: Element = 링크;
          while (칸.parentElement !== null && ![...칸.getElementsByTagName('a')].some((a) => a.getAttribute('data-method') === 'delete')) 칸 = 칸.parentElement;
          const 삭제 = [...칸.getElementsByTagName('a')].find((a) => a.getAttribute('data-method') === 'delete');
          if (삭제 === undefined) throw new Error('규칙 삭제 링크를 못 찾았다');
          삭제.click();
        }),
      ]);
      await this.규칙추가.waitFor();
    }
  }

  규칙글(글: string): Locator {
    return this.틀.본문.getByText(글);
  }
}
