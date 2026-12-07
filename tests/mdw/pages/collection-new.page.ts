import type { Locator, Page } from '@playwright/test';

import { 창 } from '../components/nav.component.js';
import { 끊긴이동만넘기기 } from '../helpers/wait.helper.js';

export class 컬렉션만들기화면 {
  static readonly 주소 = '/collections/new';

  readonly 뜬창: 창;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 단계: Locator;
  readonly 질문: Locator;
  readonly 검색칸: Locator;
  readonly 후보창: Locator;
  readonly 계속: Locator;
  readonly 개수: Locator;
  readonly 이름칸: Locator;
  readonly 설명칸: Locator;
  readonly 만들기: Locator;
  readonly 오류알림: Locator;

  constructor(private readonly page: Page) {
    this.뜬창 = new 창(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '새 컬렉션', level: 1 });
    this.단계 = this.본문.getByText(/^\d\/2 단계$/).first();
    this.질문 = this.본문.getByRole('heading', { name: '누구를 이 컬렉션에서 추천할까요?' });
    this.검색칸 = this.본문.getByRole('combobox', { name: '추가할 계정 검색' });
    this.후보창 = page.getByRole('listbox').first();
    this.계속 = this.본문.getByRole('button', { name: '계속' });
    this.개수 = this.본문.getByText(/^계정 \d+\/25개$/).first();
    this.이름칸 = this.본문.getByRole('textbox', { name: '이름' });
    this.설명칸 = this.본문.getByRole('textbox', { name: '설명 (선택사항)' });
    this.만들기 = this.본문.getByRole('button', { name: '컬렉션 만들기' });
    this.오류알림 = page.getByRole('alert').first();
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  후보(사용자명: string): Locator {
    return this.후보창.getByRole('option', { name: new RegExp(`@${사용자명}@`) }).first();
  }

  후보묶음(제목: string): Locator {
    return this.후보창.getByRole('group').filter({ has: this.page.getByRole('heading', { name: 제목 }) }).first();
  }

  묶음안후보(제목: string, 사용자명: string): Locator {
    return this.후보묶음(제목).getByRole('option', { name: new RegExp(`@${사용자명}@`) }).first();
  }

  추가된계정(사용자명: string): Locator {
    return this.본문.getByText(new RegExp(`^@${사용자명}(@|$)`)).first();
  }

  async 후보창닫기(): Promise<void> {
    await this.검색칸.press('Escape');
    await this.후보창.waitFor({ state: 'hidden' });
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 후보눌러보기(사용자명: string): Promise<void> {
    await this.후보(사용자명).click({ force: true });
    await this.page.evaluate(() => new Promise<void>((끝) => requestAnimationFrame(() => requestAnimationFrame(() => 끝()))));
  }

  async 만들기눌러보기(): Promise<void> {
    await this.만들기.click({ force: true });
    await this.page.evaluate(() => new Promise<void>((끝) => requestAnimationFrame(() => requestAnimationFrame(() => 끝()))));
  }

  async 열기(): Promise<void> {
    await this.page.goto(컬렉션만들기화면.주소);
    await this.제목.waitFor();
    await this.검색칸.or(this.본문.getByText(/최대 개수/).first()).first().waitFor();
  }

  async 계정검색(글: string, 사용자명: string): Promise<void> {
    await this.검색칸.fill(글);
    await this.후보(사용자명).waitFor();
  }

  async 계정추가(글: string, 사용자명: string): Promise<void> {
    await this.계정검색(글, 사용자명);
    await this.후보(사용자명).click();
    await this.계속.waitFor();
  }

  async 다음단계로(): Promise<void> {
    await this.계속.click();
    await this.이름칸.waitFor();
  }

  async 칸채우기(칸: Locator, 글: string): Promise<void> {
    await 칸.fill(글);
  }

  async 칸길이(칸: Locator): Promise<number> {
    return (await 칸.inputValue()).length;
  }

  async 만들기누르기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/collections');
    await this.만들기.click();
    await 응답;
  }

  async 만들기만누르기(): Promise<void> {
    const 요청 = this.page.waitForRequest((r) => r.method() === 'POST' && new URL(r.url()).pathname === '/api/v1/collections');
    await this.만들기.click();
    await 요청;
  }

  async 빠르게두번만들기(): Promise<void> {
    await this.만들기.dblclick();
  }

  async 새로고침(): Promise<void> {
    await this.page.reload({ waitUntil: 'commit' }).catch(끊긴이동만넘기기);
  }

  async 뒤로가기(): Promise<void> {
    await this.page.goBack({ waitUntil: 'commit' }).catch(끊긴이동만넘기기);
  }
}
