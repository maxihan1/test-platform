import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 감사로그화면 {
  static readonly 주소 = '/admin/action_logs';

  readonly 틀: 관리틀;
  readonly 동작선택: Locator;
  readonly 사용자선택: Locator;
  readonly 없음문구: Locator;
  readonly 수정삭제: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    const 공지생성 = page.getByRole('option', { name: '공지사항 생성', exact: true });
    this.동작선택 = this.틀.본문.getByRole('combobox').filter({ has: 공지생성 });
    this.사용자선택 = this.틀.본문.getByRole('combobox').filter({ hasNot: 공지생성 });
    this.없음문구 = this.틀.본문.getByText('로그를 찾을 수 없습니다');
    this.수정삭제 = this.틀.본문
      .getByRole('button', { name: /^(수정|삭제)$/ })
      .or(this.틀.본문.getByRole('link', { name: /^(수정|삭제)$/ }));
  }

  async 열기(조건 = ''): Promise<void> {
    await this.page.goto(`${감사로그화면.주소}${조건}`);
    await this.틀.제목.waitFor();
  }

  async 주소열기(): Promise<number> {
    const 응답 = await this.page.goto(감사로그화면.주소);
    await this.틀.본문.waitFor();
    return 응답?.status() ?? 0;
  }

  기록(글: RegExp): Locator {
    return this.틀.본문.getByText(글);
  }

  async 기록시각글(글: RegExp): Promise<string> {
    return this.기록(글).first().evaluate((문장) => {
      for (let 묶음 = 문장.parentElement; 묶음 !== null; 묶음 = 묶음.parentElement) {
        const 시각 = 묶음.getElementsByTagName('time')[0];
        if (시각 !== undefined) return ((시각 as HTMLElement).innerText || 시각.getAttribute('datetime') || '').trim();
      }
      return '';
    });
  }

  async 선택지들(선택: Locator): Promise<string[]> {
    return (await 선택.getByRole('option').allInnerTexts()).map((t) => t.trim());
  }

  async 고르기(선택: Locator, 이름: string): Promise<void> {
    const 지금 = this.page.url();
    await 선택.selectOption({ label: 이름 });
    await this.page.waitForURL((u) => u.toString() !== 지금);
    await this.틀.제목.waitFor();
  }

  대상번호(): string {
    return new URL(this.page.url()).searchParams.get('target_account_id') ?? '';
  }
}
