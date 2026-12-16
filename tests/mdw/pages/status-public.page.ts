import type { Locator, Page } from '@playwright/test';

import { 창, 펼침메뉴 } from '../components/nav.component.js';
import { 글카드, 글목록 } from '../components/status.component.js';

export class 글보기화면 {
  static readonly 주소 = '/@minjun_dev';

  readonly 본문: Locator;
  readonly 돌아가기: Locator;
  readonly 글들: 글목록;
  readonly 답장: Locator;
  readonly 자세히: Locator;
  readonly 번역: Locator;
  readonly 그냥보기: Locator;
  readonly 메뉴목록: 펼침메뉴;
  readonly 뜬창: 창;
  readonly 부스트: Locator;
  readonly 좋아요: Locator;
  readonly 북마크: Locator;
  readonly 더보기: Locator;
  readonly 고정글모두보기: Locator;
  readonly 알림띠: Locator;
  readonly 부스트안내: Locator;
  readonly 결과보기: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.돌아가기 = this.본문.getByRole('button', { name: '돌아가기' }).first();
    this.글들 = new 글목록(page, this.본문);
    this.답장 = this.본문.getByRole('button', { name: '답장' }).first();
    this.자세히 = this.본문.getByRole('button', { name: '자세히' }).first();
    this.번역 = this.본문.getByRole('button', { name: /번역/ }).first();
    this.그냥보기 = this.본문.getByRole('button', { name: '그냥 보기' }).first();
    this.메뉴목록 = new 펼침메뉴(page);
    this.뜬창 = new 창(page);
    this.부스트 = this.본문.getByRole('button', { name: /부스트/ }).first();
    this.좋아요 = this.본문.getByRole('button', { name: /좋아요|즐겨찾기/ }).first();
    this.북마크 = this.본문.getByRole('button', { name: /북마크/ }).first();
    this.더보기 = this.본문.getByRole('button', { name: '더 보기' }).first();
    this.고정글모두보기 = this.본문.getByRole('link', { name: '고정된 게시물 모두 보기' }).or(this.본문.getByRole('button', { name: '고정된 게시물 모두 보기' })).first();
    this.알림띠 = page.getByRole('status').first();
    this.부스트안내 = page.getByRole('tooltip').first();
    this.결과보기 = this.본문.getByRole('button', { name: '결과 보기' }).first();
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(글주소: string): Promise<void> {
    await this.page.goto(new URL(글주소).pathname);
    await this.돌아가기.waitFor();
    await this.답장.waitFor();
  }

  async 그려질때까지(): Promise<void> {
    await this.돌아가기.waitFor();
    await this.답장.waitFor();
  }

  문구정규(글: RegExp): Locator {
    return this.본문.getByText(글).first();
  }

  첫카드(): 글카드 {
    return new 글카드(this.글들.모두.first());
  }

  필터창검색칸(): Locator {
    return this.뜬창.상자.getByRole('searchbox', { name: '검색 또는 생성' });
  }

  필터항목(이름: string): Locator {
    return this.뜬창.상자.getByRole('button', { name: new RegExp(`^${이름}`) }).first();
  }

  필터생성항목(이름: string): Locator {
    return this.뜬창.상자.getByRole('button', { name: new RegExp(이름) }).first();
  }

  필터항목문구(이름: string, 글: string): Locator {
    return this.필터항목(이름).getByText(글).first();
  }

  async 필터창열기(카드: 글카드): Promise<void> {
    await this.카드메뉴열기(카드);
    await this.정확한메뉴항목('이 게시물을 필터').click();
    await this.필터창검색칸().waitFor();
  }

  async 필터창검색(이름: string): Promise<void> {
    await this.필터창검색칸().fill(이름);
  }

  async 위치(대상: Locator): Promise<number> {
    await 대상.scrollIntoViewIfNeeded();
    return (await 대상.boundingBox())?.y ?? -1;
  }

  메뉴항목(이름: string | RegExp): Locator {
    return this.메뉴목록.항목(이름);
  }

  정확한메뉴항목(이름: string): Locator {
    return this.메뉴목록.상자.getByRole('button', { name: 이름, exact: true }).first();
  }

  메뉴문구(글: string): Locator {
    return this.메뉴목록.상자.getByText(글).first();
  }

  화면문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 부스트됨인가(): Promise<boolean> {
    return this.부스트.evaluate((버튼) => 버튼.classList.contains('active') || 버튼.getAttribute('aria-pressed') === 'true');
  }

  async 부스트하고응답(한도: number): Promise<boolean> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/statuses\/\d+\/reblog$/.test(new URL(r.url()).pathname), { timeout: 한도 }).then(
      () => true,
      () => false,
    );
    await this.부스트.click();
    return 응답;
  }

  async 부스트시프트하고응답(한도: number): Promise<boolean> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/statuses\/\d+\/reblog$/.test(new URL(r.url()).pathname), { timeout: 한도 }).then(
      () => true,
      () => false,
    );
    await this.부스트.click({ modifiers: ['Shift'] });
    return 응답;
  }

  async 메뉴부스트하고응답(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/statuses\/\d+\/reblog$/.test(new URL(r.url()).pathname));
    await this.정확한메뉴항목('부스트').click();
    await 응답;
  }

  async 첫메뉴항목글(): Promise<string> {
    return (await this.메뉴목록.상자.getByRole('button').first().innerText()).trim();
  }

  async 고정글모두보기누르기(): Promise<void> {
    await this.고정글모두보기.click();
  }

  async 부스트억지로누르기(): Promise<void> {
    await this.부스트.click({ force: true });
    await this.page.evaluate(() => new Promise<void>((끝) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => 끝())))));
  }

  async 부스트설명(): Promise<string> {
    return (await this.부스트.getAttribute('title')) ?? '';
  }

  창제목(글: string): Locator {
    return this.page.getByRole('dialog').getByRole('heading', { name: 글 }).first();
  }

  async 창버튼누르기(이름: string): Promise<void> {
    await this.뜬창.버튼(이름).click();
  }

  창문구(글: string): Locator {
    return this.뜬창.상자.getByText(글).first();
  }

  알림(글: string): Locator {
    return this.page.getByRole('status').getByText(글).first();
  }

  카드표시이름(카드: 글카드): Locator {
    return 카드.상자.getByRole('link').filter({ hasText: '@' }).first().getByRole('strong').first();
  }

  카드핸들(카드: 글카드): Locator {
    return 카드.상자.getByRole('link').filter({ hasText: '@' }).first().getByText(/^@/).first();
  }

  카드시각(카드: 글카드): Locator {
    return 카드.상자.getByRole('time').first();
  }

  카드공개범위(카드: 글카드): Locator {
    return 카드.상자.getByRole('img', { name: /^(공개|조용한 공개|팔로워|개인 멘션)$/ }).first();
  }

  카드문구(카드: 글카드, 글: string): Locator {
    return 카드.상자.getByText(글).first();
  }

  카드버튼(카드: 글카드, 이름: string | RegExp): Locator {
    return 카드.상자.getByRole('button', { name: 이름 }).first();
  }

  카드버튼들(카드: 글카드, 이름: string): Locator {
    return 카드.상자.getByRole('button', { name: 이름, exact: true });
  }

  async 본문다보이나(카드: 글카드): Promise<boolean> {
    return 카드.본문.evaluate((본문) => 본문.scrollHeight > 0 && 본문.scrollHeight <= 본문.clientHeight + 1);
  }

  카드그림(카드: 글카드, 이름: string): Locator {
    return 카드.상자.getByRole('img', { name: 이름 }).first();
  }

  async 카드투표하기(카드: 글카드, 항목: string): Promise<void> {
    await this.카드선택지(카드, 항목).check();
    await 카드.상자.getByRole('button', { name: '투표', exact: true }).click();
  }

  async 결과보기누르기(): Promise<void> {
    await this.결과보기.click();
  }

  카드체크(카드: 글카드): Locator {
    return 카드.상자.getByRole('checkbox');
  }

  카드선택지(카드: 글카드, 이름: string): Locator {
    return 카드.상자.getByRole('radio', { name: 이름 }).or(카드.상자.getByRole('checkbox', { name: 이름 })).first();
  }

  카드그림들(카드: 글카드): Locator {
    return 카드.상자.getByRole('img').filter({ hasNot: this.page.getByRole('link') });
  }

  async 프로필열기(사용자명: string): Promise<void> {
    await this.page.goto(`/@${사용자명}`);
    await this.돌아가기.waitFor();
    await this.글들.첫글그려질때까지();
  }

  async 글열기(경로: string): Promise<void> {
    await this.page.goto(경로);
    await this.돌아가기.waitFor();
    await this.답장.waitFor();
  }

  async 카드메뉴열기(카드: 글카드): Promise<void> {
    await 카드.끌어오기();
    await 카드.자세히.click();
    await this.메뉴목록.상자.waitFor();
  }

  async 카드부스트메뉴열기(카드: 글카드): Promise<void> {
    await 카드.끌어오기();
    await 카드.부스트.click();
    await this.메뉴목록.상자.waitFor();
  }

  async 메뉴열기(): Promise<void> {
    await this.자세히.click();
    await this.메뉴목록.상자.waitFor();
  }

  async 부스트메뉴열기(): Promise<void> {
    await this.부스트.click();
    await this.메뉴목록.상자.waitFor();
  }

  async 메뉴닫기(): Promise<void> {
    await this.page.keyboard.press('Escape');
    await this.메뉴목록.상자.waitFor({ state: 'detached' });
  }

  async 메뉴닫힐때까지(): Promise<void> {
    await this.메뉴목록.상자.waitFor({ state: 'detached' });
    await this.page.evaluate(() => new Promise<void>((끝) => requestAnimationFrame(() => requestAnimationFrame(() => 끝()))));
  }

  async 메뉴항목선택(이름: string): Promise<void> {
    await this.정확한메뉴항목(이름).click();
  }

  async 답장누르기(): Promise<void> {
    await this.답장.click();
  }

  async 더보기누르기(): Promise<void> {
    await this.더보기.click();
  }

  async 좋아요누르기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/statuses\/\d+\/(un)?favourite$/.test(new URL(r.url()).pathname));
    await this.좋아요.click();
    await 응답;
  }

  async 북마크누르기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/statuses\/\d+\/(un)?bookmark$/.test(new URL(r.url()).pathname));
    await this.북마크.click();
    await 응답;
  }

  async 부스트누르기(): Promise<void> {
    await this.부스트.click();
  }

  async 부스트시프트누르기(): Promise<void> {
    await this.부스트.click({ modifiers: ['Shift'] });
  }

  async 부스트올리기(): Promise<void> {
    await this.부스트.hover({ force: true });
  }
}
