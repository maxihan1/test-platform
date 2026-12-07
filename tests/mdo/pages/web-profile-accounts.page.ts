import type { Locator, Page } from '@playwright/test';

export class 웹프로필화면계정 {
  static readonly 주소 = '/@:아이디';

  readonly 팔로우: Locator;
  readonly 언팔로우: Locator;
  readonly 요청취소: Locator;

  constructor(private readonly page: Page) {
    const 머리 = page.getByRole('main');
    this.팔로우 = 머리.getByRole('button', { name: '팔로우', exact: true });
    this.언팔로우 = 머리.getByRole('button', { name: '언팔로우', exact: true });
    this.요청취소 = 머리.getByRole('button', { name: '요청 취소', exact: true });
  }

  async 열기(아이디: string): Promise<void> {
    await this.page.goto(웹프로필화면계정.주소.replace(':아이디', 아이디));
    await this.팔로우.or(this.언팔로우).or(this.요청취소).first().waitFor();
  }

  async 팔로우누르기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => /\/api\/v1\/accounts\/\d+\/follow$/.test(new URL(r.url()).pathname));
    await this.팔로우.click();
    await 응답;
    await this.언팔로우.or(this.요청취소).first().waitFor();
  }
}
