import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 계정상세화면 {
  static readonly 주소 = '/admin/accounts/:번호';

  readonly 틀: 관리틀;
  readonly 처벌문구: Locator;
  readonly 로그인상태: Locator;
  readonly 처벌기록줄들: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.처벌문구 = this.틀.본문.getByRole('paragraph').filter({ hasText: /번의 처벌이 있었습니다/ });
    this.로그인상태 = this.틀.본문.getByRole('row').filter({ hasText: '로그인 상태' });
    this.처벌기록줄들 = this.틀.본문.getByRole('link', { name: /^\S+ 님이 / });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(계정상세화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  async 처벌횟수(): Promise<number> {
    if ((await this.처벌문구.count()) === 0) return 0;
    return Number((/(\d+)\s*번의 처벌/.exec(await this.처벌문구.innerText()) ?? ['', '0'])[1]);
  }

  async 처벌기록없음(): Promise<boolean> {
    return (await this.처벌문구.count()) === 0 && (await this.처벌기록줄들.count()) === 0;
  }

  카운터(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: new RegExp(`\\s${이름}$`) });
  }

  async 카운터값(이름: string): Promise<string> {
    const 글 = await this.카운터(이름).innerText();
    return 글.replace(new RegExp(`${이름}\\s*$`), '').trim();
  }
}
