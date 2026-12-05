import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 요청없이끝났나, 화면바뀔때까지 } from '../helpers/wait.helper.js';

export interface 가입입력 {
  사용자명?: string;
  이메일?: string;
  암호?: string;
  암호확인?: string;
  동의?: boolean;
}

export class 가입화면 {
  static readonly 주소 = '/auth/sign_up';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 단계목록: Locator;
  readonly 사용자명: Locator;
  readonly 이메일: Locator;
  readonly 암호: Locator;
  readonly 암호확인: Locator;
  readonly 동의: Locator;
  readonly 등록하기: Locator;
  readonly 로고: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { level: 1 });
    this.단계목록 = this.본문.getByRole('list', { name: '가입 절차' });
    this.사용자명 = this.본문.getByRole('textbox', { name: '사용자명' });
    this.이메일 = this.본문.getByRole('textbox', { name: '이메일 주소' });
    this.암호 = this.본문.getByRole('textbox', { name: '암호', exact: true });
    this.암호확인 = this.본문.getByRole('textbox', { name: '암호 다시 입력' });
    this.동의 = this.본문.getByRole('checkbox');
    this.등록하기 = this.본문.getByRole('button', { name: '등록하기' });
    this.로고 = page.getByRole('banner').getByRole('link', { name: 'Mastodon' });
  }

  단계(이름: string): Locator {
    return this.단계목록.getByRole('listitem').filter({ hasText: 이름 });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(가입화면.주소);
    await this.등록하기.waitFor();
  }

  async 채우기(입력: 가입입력): Promise<void> {
    if (입력.사용자명 !== undefined) await this.사용자명.fill(입력.사용자명);
    if (입력.이메일 !== undefined) await this.이메일.fill(입력.이메일);
    if (입력.암호 !== undefined) await this.암호.fill(입력.암호);
    if (입력.암호확인 !== undefined) await this.암호확인.fill(입력.암호확인);
    if (입력.동의) await this.동의.check();
  }

  async 남은길이(칸: Locator): Promise<number> {
    return 칸.evaluate((el) => (el as HTMLInputElement).value.length);
  }

  async 칸오류있음(칸: Locator): Promise<boolean> {
    return 칸.evaluate((el) => el.getAttribute('aria-invalid') === 'true' || !(el as HTMLInputElement).validity.valid);
  }

  async 제출할수있을때까지(): Promise<void> {
    await this.page.waitForFunction(() => performance.now() > 3500);
  }

  async 브라우저검사끄기(): Promise<void> {
    await this.등록하기.evaluate((단추) => {
      const 양식 = (단추 as HTMLButtonElement).form;
      if (양식) 양식.noValidate = true;
    });
  }

  async 등록하고결과기다리기(): Promise<void> {
    await 화면바뀔때까지(this.page, async () => {
      await this.등록하기.click();
    });
  }

  async 등록하고요청없었나(): Promise<boolean> {
    return 요청없이끝났나(this.page, /^\/auth$/, async () => {
      await this.등록하기.click();
    });
  }

  async 로고누르기(): Promise<void> {
    await this.로고.click();
    await this.page.waitForURL((u) => u.pathname !== 가입화면.주소);
    await this.page.getByRole('navigation', { name: '메인' }).waitFor();
  }

  상단오류(): Locator {
    return this.본문.getByText(/^오류가 발생했습니다/).first();
  }

  async 칸아래오류있음(칸: Locator): Promise<boolean> {
    return 칸.evaluate((el) => el.getAttribute('aria-invalid') === 'true' || el.closest('.field_with_errors') !== null || !(el as HTMLInputElement).validity.valid);
  }

  async 바로등록(입력: 가입입력): Promise<void> {
    await this.채우기(입력);
    await this.등록하고결과기다리기();
  }

  async 기다렸다등록(입력: 가입입력): Promise<void> {
    await this.채우기(입력);
    await this.제출할수있을때까지();
    await this.등록하고결과기다리기();
  }

  async 기다렸다검사없이등록(입력: 가입입력): Promise<void> {
    await this.채우기(입력);
    await this.브라우저검사끄기();
    await this.제출할수있을때까지();
    await this.등록하고결과기다리기();
  }

  async 기다렸다등록하고요청없었나(입력: 가입입력): Promise<boolean> {
    await this.채우기(입력);
    await this.제출할수있을때까지();
    return this.등록하고요청없었나();
  }
}
