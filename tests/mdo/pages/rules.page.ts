import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';
import { 확인창답하기 } from '../helpers/page-setup.helper.js';

function 글무늬(글: string): string {
  return 글.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class 서버규칙화면 {
  static readonly 주소 = '/admin/rules';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 규칙추가: Locator;
  readonly 비어있음: Locator;
  readonly 규칙제목들: Locator;
  readonly 위로이동들: Locator;
  readonly 삭제들: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.규칙추가 = this.틀.본문.getByRole('link', { name: '규칙 추가', exact: true });
    this.비어있음 = this.틀.본문.getByText('아직 정의된 서버 규칙이 없습니다.', { exact: true });
    this.규칙제목들 = this.틀.본문.getByRole('link', { name: /^\d+\./ });
    this.위로이동들 = this.틀.본문.getByRole('link', { name: '위로 이동', exact: true });
    this.삭제들 = this.틀.본문.getByRole('link', { name: '삭제', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(서버규칙화면.주소);
    await this.틀.제목.waitFor();
  }

  규칙링크(글: string): Locator {
    const 앞 = 글.trim().slice(0, 24);
    return this.틀.본문.getByRole('link', { name: new RegExp(`^\\d+\\. ${글무늬(앞)}${앞.length < 글.trim().length ? '' : '$'}`) });
  }

  async 규칙번호(글: string): Promise<string | null> {
    if ((await this.규칙링크(글).count()) === 0) return null;
    const 주소 = (await this.규칙링크(글).first().getAttribute('href')) ?? '';
    return /\/admin\/rules\/(\d+)\/edit/.exec(주소)?.[1] ?? null;
  }

  async 규칙글차례(): Promise<string[]> {
    return (await this.규칙제목들.allInnerTexts()).map((글) => 글.replace(/^\d+\.\s*/, '').trim());
  }

  async 첫줄글(): Promise<string> {
    return this.규칙제목들.first().evaluate((링크) => (링크.parentElement?.innerText ?? '').replace(/\s+/g, ' '));
  }

  async 마지막줄글(): Promise<string> {
    return this.규칙제목들.last().evaluate((링크) => (링크.parentElement?.innerText ?? '').replace(/\s+/g, ' '));
  }

  async 빈규칙수(): Promise<number> {
    return this.규칙제목들.evaluateAll((링크들) => 링크들.filter((링크) => /^\d+\.\s*$/.test((링크 as HTMLElement).innerText.trim())).length);
  }

  private async 줄동작(동작들: Locator, 주소: string): Promise<void> {
    const 주소들 = await 동작들.evaluateAll((링크들) => 링크들.map((링크) => 링크.getAttribute('href') ?? ''));
    const 자리 = 주소들.indexOf(주소);
    if (자리 < 0) throw new Error(`서버 규칙 화면에 ${주소} 동작이 없다`);
    await Promise.all([this.page.waitForEvent('load'), 동작들.nth(자리).click()]);
    await this.틀.제목.waitFor();
  }

  async 위로이동(글: string): Promise<void> {
    const 번호 = await this.규칙번호(글);
    await this.줄동작(this.위로이동들, `/admin/rules/${번호}/move_up`);
  }

  async 규칙지우기(글: string): Promise<void> {
    await this.열기();
    let 번호 = await this.규칙번호(글);
    while (번호 !== null) {
      await 확인창답하기(this.page, true);
      await this.줄동작(this.삭제들, `/admin/rules/${번호}`);
      번호 = await this.규칙번호(글);
    }
  }

  async 빈규칙지우기(): Promise<void> {
    await this.열기();
    for (const 주소 of await this.규칙제목들.evaluateAll((링크들) => 링크들.filter((링크) => /^\d+\.\s*$/.test((링크 as HTMLElement).innerText.trim())).map((링크) => 링크.getAttribute('href') ?? ''))) {
      const 번호 = /\/admin\/rules\/(\d+)\/edit/.exec(주소)?.[1];
      if (번호 === undefined) continue;
      await 확인창답하기(this.page, true);
      await this.줄동작(this.삭제들, `/admin/rules/${번호}`);
    }
  }
}
