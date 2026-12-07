import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 계정설정화면 {
  static readonly 주소 = '/auth/edit';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 이메일: Locator;
  readonly 현재암호: Locator;
  readonly 새암호: Locator;
  readonly 암호확인: Locator;
  readonly 저장: Locator;
  readonly 세션표: Locator;
  readonly 세션삭제들: Locator;
  readonly 중재기록: Locator;
  readonly 계정삭제링크: Locator;
  readonly 리디렉트취소: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '계정 설정', level: 1 });
    this.이메일 = this.본문.getByRole('textbox', { name: '이메일 주소' });
    this.현재암호 = this.본문.getByRole('textbox', { name: '현재 암호 입력' });
    this.새암호 = this.본문.getByRole('textbox', { name: '새로운 암호 입력' });
    this.암호확인 = this.본문.getByRole('textbox', { name: '암호 다시 입력' });
    this.저장 = this.본문.getByRole('button', { name: '변경 사항을 저장' });
    this.세션표 = this.본문.getByRole('table');
    this.세션삭제들 = this.세션표.getByRole('link', { name: '삭제' });
    this.중재기록 = this.본문.getByRole('link', { name: '내 계정에 대한 과거 중재 기록 보기' });
    this.계정삭제링크 = this.본문.getByRole('link', { name: '여기서' });
    this.리디렉트취소 = this.본문.getByRole('link', { name: '리디렉트 취소하기' }).or(this.본문.getByRole('button', { name: '리디렉트 취소하기' })).first();
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(계정설정화면.주소);
    await this.제목.waitFor();
  }

  async 그려질때까지(): Promise<void> {
    await this.제목.waitFor();
  }

  async 칸오류있음(칸: Locator): Promise<boolean> {
    return 칸.evaluate((el) => el.getAttribute('aria-invalid') === 'true' || !(el as HTMLInputElement).validity.valid);
  }

  async 저장하고결과기다리기(): Promise<void> {
    await 화면바뀔때까지(this.page, async () => {
      await this.저장.click();
    });
    await this.제목.waitFor();
  }

  async 암호채우기(현재: string, 새암호: string, 확인: string): Promise<void> {
    await this.현재암호.fill(현재);
    await this.새암호.fill(새암호);
    await this.암호확인.fill(확인);
  }

  async 암호바꾸기(현재: string, 새암호: string): Promise<void> {
    await this.암호채우기(현재, 새암호, 새암호);
    await this.저장하고결과기다리기();
  }

  async 다른세션삭제(): Promise<void> {
    this.page.once('dialog', (창) => void 창.accept());
    await 화면바뀔때까지(this.page, async () => {
      await this.세션삭제들.first().click();
    });
    await this.제목.waitFor();
  }

  async 계정삭제링크누르기(): Promise<void> {
    await this.계정삭제링크.click();
    await this.page.getByRole('button', { name: '계정 삭제' }).waitFor();
  }

  async 리디렉트취소누르기(): Promise<void> {
    this.page.once('dialog', (창) => void 창.accept());
    await 화면바뀔때까지(this.page, async () => {
      await this.리디렉트취소.click();
    });
    await this.본문.waitFor();
  }

  상단오류(): Locator {
    return this.본문.getByText(/^오류가 발생했습니다/).first();
  }

  새암호힌트(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  계정상태(): Locator {
    return this.본문.getByRole('heading', { name: '계정 상태', level: 2 });
  }

  알림(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 칸아래오류있음(칸: Locator): Promise<boolean> {
    return 칸.evaluate((el) => el.getAttribute('aria-invalid') === 'true' || el.closest('.field_with_errors') !== null || !(el as HTMLInputElement).validity.valid);
  }

  async 이메일바꾸기(새이메일: string, 현재: string): Promise<void> {
    await this.이메일.fill(새이메일);
    await this.현재암호.fill(현재);
    await this.저장하고결과기다리기();
  }

  async 새로고침(): Promise<void> {
    await 화면바뀔때까지(this.page, async () => {
      await this.page.reload();
    });
  }

  async 저장시도(): Promise<void> {
    const 문서 = this.page
      .waitForResponse((r) => r.request().resourceType() === 'document' && r.request().frame() === this.page.mainFrame(), { timeout: 5_000 })
      .then(() => true, () => false);
    await this.저장.click();
    if (await 문서) {
      await this.page.waitForLoadState('load');
      await this.제목.waitFor();
    }
  }
}
