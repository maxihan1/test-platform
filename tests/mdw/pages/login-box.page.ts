import type { Locator, Page } from '@playwright/test';

export class 로그인안내창 {
  static readonly 주소 = '/@hana_photo';

  readonly 상자: Locator;
  readonly 제목: Locator;
  readonly 서버주소칸: Locator;
  readonly 이동: Locator;
  readonly 계정생성: Locator;
  readonly 이서버에서: Locator;
  readonly 다른서버에: Locator;

  constructor(private readonly page: Page) {
    this.상자 = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: '로그인해서 계속하기' }) });
    this.제목 = this.상자.getByRole('heading', { name: '로그인해서 계속하기', level: 1 });
    this.서버주소칸 = this.상자.getByRole('textbox');
    this.이동 = this.상자.getByRole('button', { name: '이동', exact: true });
    this.계정생성 = this.상자.getByRole('link', { name: '계정 생성', exact: true });
    this.이서버에서 = this.상자.getByText('이 서버에서', { exact: true });
    this.다른서버에 = this.상자.getByText('다른 서버에', { exact: true });
  }

  문구(글: string): Locator {
    return this.상자.getByText(글).first();
  }

  async 서버로이동(서버: string): Promise<void> {
    await this.서버주소칸.fill(서버);
    await this.이동.click();
    await this.page.waitForURL((u) => u.hostname !== new URL(process.env.PLATFORM_BASE_URL ?? '').hostname);
  }

  지금주소(): string {
    const 주소 = new URL(this.page.url());
    return `${주소.origin}${주소.pathname}`;
  }

  async 계정생성선택(): Promise<void> {
    await this.계정생성.click();
  }
}
