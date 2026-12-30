import type { Locator, Page } from '@playwright/test';

import { 이단계인증화면 } from './two-factor.page.js';

export class 보안키화면 {
  static readonly 주소 = '/settings/security_keys/new';
  static readonly 목록주소 = '/settings/security_keys';

  readonly 인증: 이단계인증화면;
  readonly 본문: Locator;
  readonly 별명칸: Locator;
  readonly 추가: Locator;

  constructor(private readonly page: Page) {
    this.인증 = new 이단계인증화면(page);
    this.본문 = page.getByRole('main');
    this.별명칸 = this.본문.getByRole('textbox', { name: '별명' });
    this.추가 = this.본문.getByRole('button', { name: '보안 키 추가' });
  }

  줄(별명: string): Locator {
    return this.본문.getByRole('row').filter({ hasText: 별명 });
  }

  async 추가화면열기(암호: string | undefined): Promise<void> {
    await this.page.goto(보안키화면.주소);
    await this.별명칸.or(this.인증.보안확인칸).first().waitFor();
    await this.인증.보안확인(암호);
    await this.별명칸.waitFor();
  }

  async 목록열기(암호: string | undefined): Promise<void> {
    await this.page.goto(보안키화면.목록주소);
    await this.인증.본문.getByRole('heading', { level: 1 }).or(this.인증.보안확인칸).first().waitFor();
    await this.인증.보안확인(암호);
  }

  async 별명넣고추가(별명: string): Promise<void> {
    await this.별명칸.fill(별명);
    await this.추가.click();
    await this.page.waitForURL((u) => u.pathname === 이단계인증화면.방법주소);
  }

  async 알림글(): Promise<string | null> {
    return (await this.page.getByText('보안 키가 성공적으로').allInnerTexts()).join(' ') || null;
  }

  async 삭제누르고창글(별명: string): Promise<string> {
    const 창 = this.page.waitForEvent('dialog');
    const 누름 = this.줄(별명).getByRole('link', { name: '삭제' }).click();
    const 확인 = await 창;
    const 글 = 확인.message();
    await 확인.dismiss();
    await 누름;
    return 글;
  }
}
