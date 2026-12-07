import type { Locator, Page, Response } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 새공지사항화면 {
  static readonly 주소 = '/admin/announcements/new';

  readonly 틀: 관리틀;
  readonly 이벤트시작칸: Locator;
  readonly 이벤트종료칸: Locator;
  readonly 종일일정체크: Locator;
  readonly 공지칸: Locator;
  readonly 발행일정칸: Locator;
  readonly 생성버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.이벤트시작칸 = this.틀.본문.getByRole('textbox', { name: '이벤트 시작', exact: true });
    this.이벤트종료칸 = this.틀.본문.getByRole('textbox', { name: '이벤트 종료', exact: true });
    this.종일일정체크 = this.틀.본문.getByRole('checkbox', { name: '종일 일정', exact: true });
    this.공지칸 = this.틀.본문.getByRole('textbox', { name: '공지사항', exact: true });
    this.발행일정칸 = this.틀.본문.getByRole('textbox', { name: '발행 일정', exact: true });
    this.생성버튼 = this.틀.본문.getByRole('button', { name: '공지사항 생성', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(새공지사항화면.주소);
    await this.공지칸.waitFor();
  }

  async 넣기(칸: Locator, 값: string): Promise<void> {
    await 칸.fill(값);
  }

  async 제출(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.생성버튼.click()]);
    await this.틀.제목.waitFor();
  }

  async 막힌칸있나(): Promise<boolean> {
    return this.틀.본문.getByRole('textbox').evaluateAll((칸들) => 칸들.some((칸) => !(칸 as HTMLInputElement).validity.valid));
  }

  async 제출시도(): Promise<void> {
    const 이동 = this.page.waitForEvent('load');
    await this.생성버튼.click();
    if (await this.막힌칸있나()) return;
    await 이동;
    await this.틀.제목.waitFor();
  }

  async 막힌칸이름들(): Promise<string[]> {
    return this.틀.본문.getByRole('textbox').evaluateAll((칸들) =>
      칸들
        .filter((칸) => !(칸 as HTMLInputElement).validity.valid || 칸.getAttribute('aria-invalid') === 'true' || 칸.closest('.field_with_errors') !== null)
        .map((칸) => ((칸 as HTMLInputElement).labels?.[0]?.textContent ?? '').replace(/\s+/g, ' ').trim()),
    );
  }

  async 필수표시인가(칸: Locator): Promise<boolean> {
    return 칸.evaluate((e) => (e as HTMLInputElement).required && (e as HTMLInputElement).validity.valueMissing);
  }

  async 오류보임(): Promise<boolean> {
    return (await this.막힌칸있나()) || (await this.틀.알림.오류.isVisible());
  }

  async 공지만들기(글: string): Promise<void> {
    await this.열기();
    await this.공지칸.fill(글);
    await this.제출();
    await this.틀.알림.성공.waitFor();
  }

  async 두번눌러제출(): Promise<void> {
    const 응답들: Promise<Response | null>[] = [];
    const 듣기 = (요청: { method: () => string; response: () => Promise<Response | null> }): void => {
      if (요청.method() === 'POST') 응답들.push(요청.response());
    };
    this.page.on('request', 듣기);
    try {
      await this.생성버튼.dblclick();
      await this.page.waitForEvent('load');
      await this.틀.제목.waitFor();
      await Promise.all(응답들);
    } finally {
      this.page.off('request', 듣기);
    }
  }

  async 제출후새로고침(): Promise<void> {
    await this.제출();
    await this.page.reload();
    await this.틀.제목.waitFor();
  }

  async 제출후뒤로가기(): Promise<void> {
    await this.제출();
    await this.page.goBack();
    await this.틀.제목.waitFor();
  }
}
