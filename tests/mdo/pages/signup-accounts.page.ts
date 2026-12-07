import type { Locator, Page } from '@playwright/test';

export class 가입화면계정 {
  static readonly 주소 = '/auth/sign_up';

  readonly 수락: Locator;
  readonly 사용자명: Locator;
  readonly 이메일: Locator;
  readonly 암호: Locator;
  readonly 암호확인: Locator;
  readonly 가입이유: Locator;
  readonly 동의: Locator;
  readonly 제출: Locator;
  readonly 확인안내: Locator;

  constructor(private readonly page: Page) {
    this.수락 = page.getByRole('button', { name: '수락', exact: true });
    this.사용자명 = page.getByRole('textbox', { name: '사용자명', exact: true });
    this.이메일 = page.getByRole('textbox', { name: '이메일 주소', exact: true });
    this.암호 = page.getByRole('textbox', { name: '암호', exact: true });
    this.암호확인 = page.getByRole('textbox', { name: '암호 다시 입력', exact: true });
    this.가입이유 = page.getByRole('textbox', { name: '가입하려는 이유가 무엇인가요?', exact: true });
    this.동의 = page.getByRole('checkbox', { name: '개인정보처리방침을 읽었고 동의합니다', exact: true });
    this.제출 = page.getByRole('button', { name: /^(등록하기|가입 요청하기)$/ });
    this.확인안내 = page.getByRole('heading', { name: '수신함 확인하기', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(가입화면계정.주소);
    await this.수락.or(this.사용자명).first().waitFor();
    if (await this.수락.isVisible()) {
      await this.수락.click();
      await this.사용자명.waitFor();
    }
  }

  async 가입하기(아이디: string, 이메일: string, 암호: string, 가입이유?: string): Promise<void> {
    const 연시각 = Date.now();
    await this.사용자명.fill(아이디);
    await this.이메일.fill(이메일);
    await this.암호.fill(암호);
    await this.암호확인.fill(암호);
    if (가입이유 !== undefined) await this.가입이유.fill(가입이유);
    await this.동의.check();
    while (Date.now() - 연시각 < 3500) await new Promise((끝) => setTimeout(끝, 250));
    await Promise.all([this.page.waitForEvent('load'), this.제출.click()]);
  }
}
