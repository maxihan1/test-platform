import type { Locator, Page } from '@playwright/test';

import { 창, 펼침메뉴 } from '../components/nav.component.js';
import { 글목록 } from '../components/status.component.js';

export class 글상세화면 {
  readonly 본문: Locator;
  readonly 돌아가기: Locator;
  readonly 답장: Locator;
  readonly 글들: 글목록;
  readonly 중심글: Locator;
  readonly 게시일시: Locator;
  readonly 공개범위: Locator;
  readonly 수정이력: Locator;
  readonly 수정함항목: Locator;
  readonly 메뉴목록: 펼침메뉴;
  readonly 뜬창: 창;
  readonly 모두펼치기: Locator;
  readonly 모두접기: Locator;
  readonly 더보기: Locator;
  readonly 제목: Locator;
  readonly 없음안내: Locator;
  readonly 답글불러오는중: Locator;
  readonly 답글알림: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.돌아가기 = this.본문.getByRole('button', { name: '돌아가기' }).first();
    this.답장 = this.본문.getByRole('button', { name: '답장' }).first();
    this.글들 = new 글목록(page, this.본문);
    this.중심글 = this.본문.getByRole('region').filter({ has: page.getByRole('link', { name: /\d{4}년 \d{2}월 \d{2}일/ }) }).first();
    this.게시일시 = this.중심글.getByRole('link', { name: /\d{4}년 \d{2}월 \d{2}일 (오전|오후) \d{2}:\d{2}/ }).first();
    this.공개범위 = this.중심글.getByRole('img', { name: /^(공개|조용한 공개|팔로워|개인 멘션)$/ }).first();
    this.수정이력 = this.중심글.getByRole('button', { name: /마지막으로 편집됨/ }).first();
    this.메뉴목록 = new 펼침메뉴(page);
    this.수정함항목 = this.메뉴목록.상자.getByRole('button', { name: /수정함$/ }).first();
    this.뜬창 = new 창(page);
    this.모두펼치기 = this.본문.getByRole('button', { name: '모두 펼치기' }).first();
    this.모두접기 = this.본문.getByRole('button', { name: '모두 접기' }).first();
    this.더보기 = this.중심글.getByRole('button', { name: '더 보기' }).first();
    this.제목 = this.본문.getByRole('heading', { level: 1 }).first();
    this.답글불러오는중 = this.본문.getByLabel('더 많은 답글 불러오는 중');
    this.답글알림 = this.본문.getByRole('status');
    this.없음안내 = page.getByText(/찾을 수 없|존재하지 않/).first();
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  중심글문구(글: string): Locator {
    return this.중심글.getByText(글).first();
  }

  반응수(글: string): Locator {
    return this.중심글.getByRole('link', { name: 글, exact: true }).first();
  }

  메뉴문구(글: string | RegExp): Locator {
    return this.메뉴목록.상자.getByText(글).first();
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 부스트한사람열기(글주소: string): Promise<void> {
    await this.page.goto(`${new URL(글주소).pathname}/reblogs`);
    await this.돌아가기.waitFor();
  }

  async 열기(글주소: string): Promise<void> {
    await this.page.goto(new URL(글주소).pathname);
    await this.돌아가기.waitFor();
    await this.답장.waitFor();
  }

  async 번호로열기(계정: string, 번호: string): Promise<void> {
    await this.page.goto(`/@${계정}/${번호}`);
    await this.돌아가기.waitFor();
  }

  답글알림버튼(이름: string): Locator {
    return this.답글알림.getByRole('button', { name: 이름, exact: true, includeHidden: true });
  }

  async 열어보기(경로: string): Promise<number> {
    const 응답 = await this.page.goto(경로);
    await this.답장.or(this.제목).first().waitFor();
    return 응답?.status() ?? 0;
  }

  async 본문또는없음기다리기(글자: string): Promise<void> {
    await this.문구(글자).or(this.없음안내).first().waitFor({ timeout: 15_000 });
  }

  async 수정이력열기(): Promise<void> {
    await this.수정이력.click();
    await this.메뉴목록.상자.waitFor();
  }

  async 수정함누르기(): Promise<void> {
    await this.수정함항목.click();
  }

  async 모두펼치기누르기(): Promise<void> {
    await this.모두펼치기.click();
  }

  async 위치(대상: Locator): Promise<number> {
    await 대상.scrollIntoViewIfNeeded();
    return (await 대상.boundingBox())?.y ?? -1;
  }
}
