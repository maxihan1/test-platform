import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 자동삭제화면 {
  static readonly 주소 = '/statuses_cleanup';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 사용: Locator;
  readonly 기한: Locator;
  readonly 좋아요유지: Locator;
  readonly 저장: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.사용 = this.본문.getByRole('checkbox', { name: '오래된 게시물 자동 삭제' });
    this.기한 = this.본문.getByRole('combobox', { name: '기한' });
    this.좋아요유지 = this.본문.getByRole('spinbutton', { name: '해당 횟수 이상 좋아요된 게시물 유지' });
    this.저장 = this.본문.getByRole('button', { name: '변경 사항을 저장' }).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(자동삭제화면.주소);
    await this.사용.waitFor();
  }

  async 기한선택지(): Promise<string[]> {
    return this.기한.evaluate((el) => [...(el as HTMLSelectElement).options].map((선택지) => (선택지.textContent ?? '').trim()));
  }

  async 좋아요유지비우고저장(): Promise<void> {
    await this.사용.check();
    await this.좋아요유지.fill('');
    await 화면바뀔때까지(this.page, async () => {
      await this.저장.click();
    });
    await this.사용.waitFor();
  }

  알림(글: string): Locator {
    return this.page.getByText(글).first();
  }
}
