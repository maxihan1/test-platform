import type { Locator, Page } from '@playwright/test';

export class 글카드 {
  readonly 본문: Locator;
  readonly 작성자링크: Locator;
  readonly 시각링크: Locator;
  readonly 답장: Locator;
  readonly 부스트: Locator;
  readonly 좋아요: Locator;
  readonly 북마크: Locator;
  readonly 자세히: Locator;

  constructor(readonly 상자: Locator) {
    this.본문 = 상자.locator('.status__content').first();
    this.작성자링크 = 상자.locator('.status__display-name').first();
    this.시각링크 = 상자.locator('a.status__relative-time').first();
    this.답장 = 상자.getByRole('button', { name: '답장' }).first();
    this.부스트 = 상자.getByRole('button', { name: /부스트/ }).first();
    this.좋아요 = 상자.getByRole('button', { name: /좋아요|즐겨찾기/ }).first();
    this.북마크 = 상자.getByRole('button', { name: /북마크/ }).first();
    this.자세히 = 상자.getByRole('button', { name: '자세히' }).first();
  }

  버튼(이름: string | RegExp): Locator {
    return this.상자.getByRole('button', { name: 이름 }).first();
  }

  async 끌어오기(): Promise<void> {
    await this.상자.scrollIntoViewIfNeeded();
    await this.답장.waitFor();
  }
}

export class 글목록 {
  readonly 모두: Locator;

  constructor(page: Page, 영역?: Locator) {
    this.모두 = (영역 ?? page.locator('body')).getByRole('article');
  }

  글(글자: string | RegExp): 글카드 {
    return new 글카드(this.모두.filter({ hasText: 글자 }).first());
  }

  async 첫글그려질때까지(): Promise<void> {
    await this.모두.first().getByRole('button', { name: '답장' }).waitFor();
  }
}
