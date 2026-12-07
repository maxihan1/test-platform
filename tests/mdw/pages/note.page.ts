import type { Locator, Page } from '@playwright/test';

export class 개인메모창 {
  static readonly 주소 = '/@hana_photo';

  readonly 상자: Locator;
  readonly 메모칸: Locator;
  readonly 저장: Locator;
  readonly 취소: Locator;

  constructor(private readonly page: Page) {
    this.상자 = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: /개인 메모/ }) });
    this.메모칸 = this.상자.getByRole('textbox', { name: '개인 노트' });
    this.저장 = this.상자.getByRole('button', { name: '저장', exact: true });
    this.취소 = this.상자.getByRole('button', { name: '취소', exact: true });
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 프로필에서열기(사용자명: string): Promise<void> {
    const 본문 = this.page.getByRole('main');
    await this.page.goto(`/@${사용자명}`);
    await 본문.getByRole('heading', { level: 1 }).first().waitFor();
    await 본문.getByRole('button', { name: 'Menu', exact: true }).first().click();
    await this.page.getByRole('button', { name: /개인 메모/ }).first().click();
    await this.메모칸.waitFor();
  }

  async 메모입력(글: string): Promise<void> {
    await this.메모칸.fill(글);
  }

  async 저장선택(): Promise<void> {
    await this.저장.click();
  }
}
