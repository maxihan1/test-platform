import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 가입설정화면계정 {
  static readonly 주소 = '/admin/settings/registrations';

  readonly 틀: 관리틀;
  readonly 가입방식: Locator;
  readonly 이유필수: Locator;
  readonly 저장: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.가입방식 = this.틀.본문.getByRole('combobox', { name: '누가 가입할 수 있는지', exact: true });
    this.이유필수 = this.틀.본문.getByRole('checkbox', { name: '가입 하는 이유를 필수로 입력하게 하기', exact: true });
    this.저장 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(가입설정화면계정.주소);
    await this.틀.제목.waitFor();
  }

  async 선택된방식(): Promise<string> {
    return this.가입방식.evaluate((e) => ((e as HTMLSelectElement).selectedOptions[0]?.textContent ?? '').trim());
  }

  async 바꾸기(방식: string, 이유필수: boolean): Promise<void> {
    await this.열기();
    if (await this.이유필수.isEnabled()) await this.이유필수.setChecked(이유필수);
    await this.가입방식.selectOption({ label: 방식 });
    if (await this.이유필수.isEnabled()) await this.이유필수.setChecked(이유필수);
    await Promise.all([this.page.waitForEvent('load'), this.저장.click()]);
    await this.틀.제목.waitFor();
  }
}
