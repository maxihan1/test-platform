import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';
import { 확인창답하기 } from '../helpers/page-setup.helper.js';

export class 공지사항화면 {
  static readonly 주소 = '/admin/announcements';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 새공지사항: Locator;
  readonly 모두: Locator;
  readonly 진행중: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.새공지사항 = this.틀.본문.getByRole('link', { name: '새 공지사항', exact: true });
    this.모두 = this.틀.본문.getByRole('link', { name: '모두', exact: true });
    this.진행중 = this.틀.본문.getByRole('link', { name: /^진행 중 \(\d+\)$/ });
  }

  async 열기(): Promise<void> {
    await this.page.goto(공지사항화면.주소);
    await this.틀.제목.waitFor();
  }

  공지링크(글: string): Locator {
    return this.틀.본문.getByRole('link', { name: 글, exact: true });
  }

  async 공지번호(글: string): Promise<string | null> {
    if ((await this.공지링크(글).count()) === 0) return null;
    return /\/admin\/announcements\/(\d+)\/edit/.exec((await this.공지링크(글).first().getAttribute('href')) ?? '')?.[1] ?? null;
  }

  async 줄글(글: string): Promise<string> {
    return this.공지링크(글).first().evaluate((링크) => (링크.parentElement?.innerText ?? '').replace(/\s+/g, ' '));
  }

  줄동작링크(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true });
  }

  async 줄동작(이름: string, 주소: string): Promise<void> {
    const 동작들 = this.줄동작링크(이름);
    const 주소들 = await 동작들.evaluateAll((링크들) => 링크들.map((링크) => 링크.getAttribute('href') ?? ''));
    const 자리 = 주소들.indexOf(주소);
    if (자리 < 0) throw new Error(`공지사항 화면에 ${주소} [${이름}] 이 없다`);
    await Promise.all([this.page.waitForEvent('load'), 동작들.nth(자리).click()]);
    await this.틀.제목.waitFor();
  }

  async 게시취소(번호: string): Promise<void> {
    await this.줄동작('게시 취소', `/admin/announcements/${번호}/unpublish`);
  }

  async 지우기(번호: string): Promise<void> {
    await this.줄동작('삭제', `/admin/announcements/${번호}`);
  }

  async 사용자들에게알리기(번호: string): Promise<void> {
    await this.줄동작('사용자들에게 알리기', `/admin/announcements/${번호}/preview`);
  }

  async 공지지우기(글: string): Promise<void> {
    await this.열기();
    let 번호 = await this.공지번호(글);
    while (번호 !== null) {
      await 확인창답하기(this.page, true);
      await this.지우기(번호);
      번호 = await this.공지번호(글);
    }
  }
}
