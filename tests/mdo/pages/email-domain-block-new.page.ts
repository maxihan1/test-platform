import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 새이메일도메인차단화면 {
  static readonly 주소 = '/admin/email_domain_blocks/new';

  readonly 틀: 관리틀;
  readonly 도메인칸: Locator;
  readonly 승인을통한가입허용: Locator;
  readonly 도메인검사: Locator;
  readonly 도메인추가하기: Locator;
  readonly MX체크박스들: Locator;
  readonly 제공자경고: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.도메인칸 = this.틀.본문.getByRole('textbox', { name: '도메인', exact: true });
    this.승인을통한가입허용 = this.틀.본문.getByRole('checkbox', { name: '승인을 통한 가입 허용' });
    this.도메인검사 = this.틀.본문.getByRole('button', { name: '도메인 검사', exact: true });
    this.도메인추가하기 = this.틀.본문.getByRole('button', { name: '도메인 추가하기', exact: true });
    this.MX체크박스들 = this.틀.본문.getByRole('checkbox', { name: /^(?!승인을 통한 가입 허용$)/ });
    this.제공자경고 = this.틀.본문.getByText('주요 이메일 제공자를 차단하지 않도록 조심하세요.');
  }

  async 열기(): Promise<void> {
    await this.page.goto(새이메일도메인차단화면.주소);
    await this.도메인검사.waitFor();
  }

  async 검사하기(도메인: string, 승인허용 = false): Promise<void> {
    await this.도메인칸.fill(도메인);
    if (승인허용) await this.승인을통한가입허용.check();
    await Promise.all([this.page.waitForEvent('load'), this.도메인검사.click()]);
    await this.틀.제목.waitFor();
  }

  async 추가하기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.도메인추가하기.click()]);
    await this.틀.제목.waitFor();
  }

  async 추가두번누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.도메인추가하기.dblclick()]);
    await this.틀.제목.waitFor();
  }

  async 추가후새로고침(): Promise<void> {
    const 다뜸 = this.page.waitForEvent('load');
    await this.도메인추가하기.click();
    await 다뜸;
    await this.page.reload();
    await this.틀.제목.waitFor();
  }

  async 추가후뒤로가기(): Promise<void> {
    await this.추가하기();
    await this.page.goBack();
    await this.틀.제목.waitFor();
  }

  오류문구(글: string): Locator {
    return this.틀.본문.getByText(글).first();
  }

  async 그려질때까지(): Promise<void> {
    await this.도메인검사.waitFor();
  }
}
