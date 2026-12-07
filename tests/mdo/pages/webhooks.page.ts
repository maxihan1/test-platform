import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';
import { 확인창답하기 } from '../helpers/page-setup.helper.js';

export class 웹훅화면 {
  static readonly 주소 = '/admin/webhooks';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 엔드포인트추가: Locator;
  readonly 비어있음: Locator;
  readonly 삭제들: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.엔드포인트추가 = this.틀.본문.getByRole('link', { name: '엔드포인트 추가', exact: true });
    this.비어있음 = this.틀.본문.getByText('아직 설정한 웹훅 엔드포인트가 없습니다.', { exact: true });
    this.삭제들 = this.틀.본문.getByRole('link', { name: '삭제', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(웹훅화면.주소);
    await this.틀.제목.waitFor();
  }

  웹훅링크(주소: string): Locator {
    return this.틀.본문.getByRole('link', { name: 주소, exact: true });
  }

  async 웹훅번호(주소: string): Promise<string | null> {
    if ((await this.웹훅링크(주소).count()) === 0) return null;
    return /\/admin\/webhooks\/(\d+)/.exec((await this.웹훅링크(주소).first().getAttribute('href')) ?? '')?.[1] ?? null;
  }

  async 줄글(주소: string): Promise<string> {
    return this.웹훅링크(주소).first().evaluate((링크) => (링크.parentElement?.innerText ?? '').replace(/\s+/g, ' '));
  }

  async 웹훅열기(주소: string): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.웹훅링크(주소).first().click()]);
    await this.틀.제목.waitFor();
  }

  async 웹훅지우기(주소: string): Promise<void> {
    await this.열기();
    let 번호 = await this.웹훅번호(주소);
    while (번호 !== null) {
      const 주소들 = await this.삭제들.evaluateAll((링크들) => 링크들.map((링크) => 링크.getAttribute('href') ?? ''));
      const 자리 = 주소들.indexOf(`/admin/webhooks/${번호}`);
      if (자리 < 0) throw new Error(`웹훅 ${주소} 의 [삭제] 를 못 찾았다`);
      await 확인창답하기(this.page, true);
      await Promise.all([this.page.waitForEvent('load'), this.삭제들.nth(자리).click()]);
      await this.틀.제목.waitFor();
      번호 = await this.웹훅번호(주소);
    }
  }
}
