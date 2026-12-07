import type { Locator, Page, Response } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';
import { 확인창답하기 } from '../helpers/page-setup.helper.js';

export class 경고프리셋화면 {
  static readonly 주소 = '/admin/warning_presets';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 제목칸: Locator;
  readonly 텍스트칸: Locator;
  readonly 새로추가버튼: Locator;
  readonly 삭제들: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.제목칸 = this.틀.본문.getByRole('textbox', { name: '제목', exact: true });
    this.텍스트칸 = this.틀.본문.getByRole('textbox', { name: '프리셋 텍스트', exact: true });
    this.새로추가버튼 = this.틀.본문.getByRole('button', { name: '새로 추가', exact: true });
    this.삭제들 = this.틀.본문.getByRole('link', { name: '삭제', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(경고프리셋화면.주소);
    await this.틀.제목.waitFor();
  }

  프리셋링크(제목: string): Locator {
    return this.틀.본문.getByRole('link', { name: 제목, exact: true });
  }

  async 입력(제목: string, 글: string): Promise<void> {
    await this.제목칸.fill(제목);
    await this.텍스트칸.fill(글);
  }

  async 오류칸인가(칸: Locator): Promise<boolean> {
    if ((await 칸.count()) === 0) return false;
    return (await 칸.getAttribute('aria-invalid')) === 'true';
  }

  async 제출(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.새로추가버튼.click()]);
    await this.틀.제목.waitFor();
  }

  async 프리셋만들기(제목: string, 글: string): Promise<void> {
    await this.열기();
    await this.입력(제목, 글);
    await this.제출();
    await this.프리셋링크(제목).waitFor();
  }

  async 프리셋열기(제목: string): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.프리셋링크(제목).click()]);
    await this.틀.제목.waitFor();
  }

  async 두번눌러제출(): Promise<void> {
    const 응답들: Promise<Response | null>[] = [];
    const 듣기 = (요청: { method: () => string; response: () => Promise<Response | null> }): void => {
      if (요청.method() === 'POST') 응답들.push(요청.response());
    };
    this.page.on('request', 듣기);
    try {
      await this.새로추가버튼.dblclick();
      await this.page.waitForEvent('load');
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

  async 프리셋지우기(제목: string): Promise<void> {
    await this.열기();
    while ((await this.프리셋링크(제목).count()) > 0) {
      const 주소 = ((await this.프리셋링크(제목).first().getAttribute('href')) ?? '').replace(/\/edit$/, '');
      const 주소들 = await this.삭제들.evaluateAll((링크들) => 링크들.map((링크) => 링크.getAttribute('href') ?? ''));
      const 자리 = 주소들.indexOf(주소);
      if (자리 < 0) throw new Error(`경고 프리셋 ${제목} 의 [삭제] 를 못 찾았다`);
      await 확인창답하기(this.page, true);
      await Promise.all([this.page.waitForEvent('load'), this.삭제들.nth(자리).click()]);
      await this.틀.제목.waitFor();
    }
  }
}
