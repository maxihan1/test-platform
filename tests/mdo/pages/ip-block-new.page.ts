import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 새IP규칙화면 {
  static readonly 주소 = '/admin/ip_blocks/new';

  readonly 틀: 관리틀;
  readonly IP칸: Locator;
  readonly 잠금안내: Locator;
  readonly 만기: Locator;
  readonly 주석: Locator;
  readonly 규칙만들기: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.IP칸 = this.틀.본문.getByRole('textbox', { name: 'IP', exact: true });
    this.잠금안내 = this.틀.본문.getByText(/자기 자신을 잠가버리지 않도록 주의하세요!/).first();
    this.만기 = this.틀.본문.getByRole('combobox', { name: '만기' });
    this.주석 = this.틀.본문.getByRole('textbox', { name: '주석' });
    this.규칙만들기 = this.틀.본문.getByRole('button', { name: '규칙 만들기', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(새IP규칙화면.주소);
    await this.규칙만들기.waitFor();
  }

  규칙(이름: string): Locator {
    return this.틀.본문.getByRole('radio', { name: new RegExp(`^${이름} `) });
  }

  async 만기선택지들(): Promise<string> {
    return (await this.만기.getByRole('option').allInnerTexts()).map((글) => 글.trim()).join(', ');
  }

  async 선택된만기(): Promise<string> {
    return this.만기.evaluate((칸) => (칸 as HTMLSelectElement).selectedOptions[0]?.textContent?.trim() ?? '');
  }

  async 채우기(주소: string, 규칙?: string): Promise<void> {
    await this.IP칸.fill(주소);
    if (규칙 !== undefined) await this.규칙(규칙).check();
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
