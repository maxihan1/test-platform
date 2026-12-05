import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export interface 필터입력 {
  제목: string;
  키워드?: string;
  컨텍스트?: string[];
  동작?: '경고와 함께 숨기기' | '경고와 함께 미디어 숨기기' | '완전히 숨기기';
  전체매칭?: boolean;
}

export class 필터편집화면 {
  static readonly 주소 = '/filters/new';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 제목칸: Locator;
  readonly 만기: Locator;
  readonly 키워드표: Locator;
  readonly 키워드칸들: Locator;
  readonly 전체매칭들: Locator;
  readonly 키워드추가: Locator;
  readonly 저장: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { level: 1 });
    this.제목칸 = this.본문.getByRole('textbox', { name: '제목' });
    this.만기 = this.본문.getByRole('combobox', { name: '만기' });
    this.키워드표 = this.본문.getByRole('table');
    this.키워드칸들 = this.키워드표.getByRole('textbox');
    this.전체매칭들 = this.키워드표.getByRole('checkbox');
    this.키워드추가 = this.키워드표.getByRole('link', { name: '키워드 추가' });
    this.저장 = this.본문.getByRole('button', { name: /^(새 필터 저장|변경 사항을 저장)$/ });
  }

  컨텍스트(이름: string): Locator {
    return this.본문.getByRole('checkbox', { name: 이름, exact: true });
  }

  동작(이름: string): Locator {
    return this.본문.getByRole('radio', { name: new RegExp(`^${이름} `) });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(필터편집화면.주소);
    await this.저장.waitFor();
  }

  async 주소열기(주소: string): Promise<void> {
    await this.page.goto(주소);
    await this.page.getByRole('main').waitFor();
  }

  async 채우기(입력: 필터입력): Promise<void> {
    await this.제목칸.fill(입력.제목);
    for (const 이름 of 입력.컨텍스트 ?? []) await this.컨텍스트(이름).check();
    if (입력.동작) await this.동작(입력.동작).check();
    if (입력.키워드 !== undefined) await this.키워드칸들.first().fill(입력.키워드);
    if (입력.전체매칭 !== undefined) await this.전체매칭들.first().setChecked(입력.전체매칭);
  }

  async 만기초넣기(초: number): Promise<void> {
    await this.만기.evaluate((el, 값) => {
      const 상자 = el as HTMLSelectElement;
      상자.add(new Option(String(값), String(값)));
      상자.value = String(값);
    }, 초);
  }

  async 만기선택값(): Promise<string> {
    return this.만기.evaluate((el) => (el as HTMLSelectElement).selectedOptions[0]?.textContent?.trim() ?? '');
  }

  async 칸오류있음(칸: Locator): Promise<boolean> {
    return 칸.evaluate((el) => el.getAttribute('aria-invalid') === 'true' || !(el as HTMLInputElement).validity.valid);
  }

  async 저장하고결과기다리기(): Promise<void> {
    await 화면바뀔때까지(this.page, async () => {
      await this.저장.click();
    });
    await this.page.getByRole('main').getByRole('heading', { level: 1 }).waitFor();
  }

  async 만들기(입력: 필터입력): Promise<void> {
    await this.열기();
    await this.채우기(입력);
    await this.저장하고결과기다리기();
  }

  async 키워드추가누르기(): Promise<void> {
    const 전 = await this.키워드칸들.count();
    await this.키워드추가.click();
    await this.키워드칸들.nth(전).waitFor();
  }

  async 저장두번누르기(): Promise<void> {
    const 문서 = this.page.waitForResponse((r) => r.request().resourceType() === 'document' && r.request().method() === 'GET');
    await this.저장.dblclick();
    await 문서;
    await this.page.waitForLoadState('load');
  }

  async 저장직후새로고침(): Promise<void> {
    const 보냄 = this.page.waitForRequest((r) => r.method() === 'POST' && new URL(r.url()).pathname === '/filters');
    await this.저장.click();
    await 보냄;
    await this.page.reload();
    await this.page.getByRole('main').waitFor();
  }

  async 저장직후뒤로가기(): Promise<void> {
    const 문서 = this.page.waitForResponse((r) => r.request().resourceType() === 'document' && r.request().method() === 'GET' && new URL(r.url()).pathname === '/filters');
    await this.저장.click();
    await 문서;
    await this.page.goBack();
    await this.page.getByRole('main').waitFor();
  }

  안내제목(): Locator {
    return this.page.getByRole('heading').first();
  }

  async 제목값(): Promise<string> {
    if (!(await this.제목칸.isVisible())) return '';
    return this.제목칸.inputValue();
  }

  async 만기선택지(): Promise<string[]> {
    return this.만기.evaluate((el) => [...(el as HTMLSelectElement).options].map((선택지) => (선택지.textContent ?? '').trim()));
  }

  async 저장만누르기(): Promise<void> {
    await 화면바뀔때까지(this.page, async () => {
      await this.저장.click();
    });
  }

  async 주소로열고그려질때까지(주소: string): Promise<number> {
    const 응답 = await this.page.goto(주소);
    await this.page.waitForLoadState('load');
    return 응답?.status() ?? 0;
  }

  async 저장두번누르고끝까지(): Promise<void> {
    await this.저장.dblclick();
    await this.page.waitForResponse((r) => r.request().resourceType() === 'document' && r.request().method() === 'GET');
    await this.page.waitForLoadState('load');
    await this.page.getByRole('main').getByRole('heading', { level: 1 }).waitFor();
    await this.page.evaluate(() => new Promise<void>((끝) => requestAnimationFrame(() => requestAnimationFrame(() => 끝()))));
    await this.page.waitForLoadState('load');
  }
}
