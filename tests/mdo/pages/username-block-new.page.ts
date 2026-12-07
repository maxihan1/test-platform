import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 새유저네임규칙화면 {
  static readonly 주소 = '/admin/username_blocks/new';

  readonly 틀: 관리틀;
  readonly 단어칸: Locator;
  readonly 비교방식: Locator;
  readonly 승인을통한가입허용: Locator;
  readonly 규칙만들기: Locator;
  readonly 대소문자설명: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.단어칸 = this.틀.본문.getByRole('textbox', { name: '일치할 단어' });
    this.비교방식 = this.틀.본문.getByRole('combobox', { name: '비교 방식' });
    this.승인을통한가입허용 = this.틀.본문.getByRole('checkbox', { name: '승인을 통한 가입 허용' });
    this.규칙만들기 = this.틀.본문.getByRole('button', { name: '규칙 만들기', exact: true });
    this.대소문자설명 = this.틀.본문.getByText(/대소문자와 관계 없고/).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(새유저네임규칙화면.주소);
    await this.규칙만들기.waitFor();
  }

  비교방식선택지(이름: string): Locator {
    return this.비교방식.getByRole('option', { name: 이름, exact: true });
  }

  async 채우기(단어: string, 방식?: string): Promise<void> {
    await this.단어칸.fill(단어);
    if (방식 !== undefined) await this.비교방식.selectOption({ label: 방식 });
  }

  async 만들기누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.규칙만들기.click()]);
    await this.틀.제목.waitFor();
  }

  async 두번누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.규칙만들기.dblclick()]);
    await this.틀.제목.waitFor();
  }

  async 누른뒤새로고침(): Promise<void> {
    const 다뜸 = this.page.waitForEvent('load');
    await this.규칙만들기.click();
    await 다뜸;
    await this.page.reload();
    await this.틀.제목.waitFor();
  }

  async 누른뒤뒤로가기(): Promise<void> {
    await this.만들기누르기();
    await this.page.goBack();
    await this.틀.제목.waitFor();
  }

  오류문구(글: string): Locator {
    return this.틀.본문.getByText(글).first();
  }
}
