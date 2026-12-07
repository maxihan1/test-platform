import type { Locator, Page, Response } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 새웹훅화면 {
  static readonly 주소 = '/admin/webhooks/new';

  readonly 틀: 관리틀;
  readonly 주소칸: Locator;
  readonly 템플릿칸: Locator;
  readonly 추가버튼: Locator;
  readonly 올바른URL아님오류: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.주소칸 = this.틀.본문.getByRole('textbox', { name: '엔드포인트 URL', exact: true });
    this.템플릿칸 = this.틀.본문.getByRole('textbox', { name: '페이로드 템플릿', exact: true });
    this.추가버튼 = this.틀.본문.getByRole('button', { name: '엔드포인트 추가', exact: true });
    this.올바른URL아님오류 = this.틀.본문.getByText('올바른 URL이 아닙니다');
  }

  async 열기(): Promise<void> {
    await this.page.goto(새웹훅화면.주소);
    await this.주소칸.waitFor();
  }

  이벤트(이름: string): Locator {
    return this.틀.본문.getByRole('checkbox', { name: 이름, exact: true });
  }

  async 입력(주소: string, 이벤트이름?: string): Promise<void> {
    await this.주소칸.fill(주소);
    if (이벤트이름 !== undefined) await this.이벤트(이벤트이름).check();
  }

  async 넣기(칸: Locator, 값: string): Promise<void> {
    await 칸.fill(값);
  }

  async 이벤트체크(이름들: string[]): Promise<void> {
    for (const 이름 of 이름들) await this.이벤트(이름).check();
  }

  async 오류칸인가(칸: Locator): Promise<boolean> {
    if ((await 칸.count()) === 0) return false;
    return (await 칸.getAttribute('aria-invalid')) === 'true';
  }

  async 제출(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.추가버튼.click()]);
    await this.틀.제목.waitFor();
  }

  async 웹훅만들기(주소: string, 이벤트이름: string): Promise<void> {
    await this.열기();
    await this.입력(주소, 이벤트이름);
    await this.제출();
  }

  async 두번눌러제출(): Promise<void> {
    const 응답들: Promise<Response | null>[] = [];
    const 듣기 = (요청: { method: () => string; response: () => Promise<Response | null> }): void => {
      if (요청.method() === 'POST') 응답들.push(요청.response());
    };
    this.page.on('request', 듣기);
    try {
      await this.추가버튼.dblclick();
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
