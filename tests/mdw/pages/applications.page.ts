import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 내앱화면 {
  static readonly 주소 = '/settings/applications';
  static readonly 새주소 = '/settings/applications/new';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 이름칸: Locator;
  readonly 제출: Locator;
  readonly 클라이언트키: Locator;
  readonly 클라이언트비밀키: Locator;
  readonly 액세스토큰: Locator;
  readonly 토큰재생성: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.이름칸 = this.본문.getByRole('textbox', { name: '애플리케이션 이름' });
    this.제출 = this.본문.getByRole('button', { name: '제출' });
    this.클라이언트키 = this.본문.getByRole('rowheader', { name: '클라이언트 키' });
    this.클라이언트비밀키 = this.본문.getByRole('rowheader', { name: '클라이언트 비밀키' });
    this.액세스토큰 = this.본문.getByRole('rowheader', { name: '액세스 토큰' });
    this.토큰재생성 = this.본문.getByRole('link', { name: '토큰 재생성' });
  }

  앱(이름: string): Locator {
    return this.본문.getByRole('link', { name: 이름, exact: true });
  }

  async 새로만들기열기(): Promise<void> {
    await this.page.goto(내앱화면.새주소);
    await this.제출.waitFor();
  }

  async 만들고상세열기(이름: string): Promise<void> {
    await this.새로만들기열기();
    await this.이름칸.fill(이름);
    await 화면바뀔때까지(this.page, async () => {
      await this.제출.click();
    });
    await this.앱(이름).click();
    await this.클라이언트키.waitFor();
  }

  async 클라이언트키값(): Promise<string> {
    return (await this.본문.getByRole('row', { name: /클라이언트 키/ }).getByRole('code').innerText()).trim();
  }
}
