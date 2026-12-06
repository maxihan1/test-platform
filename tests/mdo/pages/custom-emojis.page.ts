import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 일괄표 } from '../components/batch-table.component.js';
import { 오류화면 } from '../components/error-page.component.js';
import { 확인창답하기 } from '../helpers/page-setup.helper.js';

export class 커스텀에모지화면 {
  static readonly 주소 = '/admin/custom_emojis';

  readonly 틀: 관리틀;
  readonly 표: 일괄표;
  readonly 오류: 오류화면;
  readonly 업로드: Locator;
  readonly 전체: Locator;
  readonly 로컬: Locator;
  readonly 리모트: Locator;
  readonly 짧은코드칸: Locator;
  readonly 도메인칸: Locator;
  readonly 검색버튼: Locator;
  readonly 초기화: Locator;
  readonly 분류선택: Locator;
  readonly 분류생성칸: Locator;
  readonly 비어있음: Locator;
  readonly 권한없음: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.표 = new 일괄표(page);
    this.오류 = new 오류화면(page);
    this.업로드 = this.틀.본문.getByRole('link', { name: '업로드', exact: true });
    this.전체 = this.틀.본문.getByRole('link', { name: '전체', exact: true });
    this.로컬 = this.틀.본문.getByRole('link', { name: '로컬', exact: true });
    this.리모트 = this.틀.본문.getByRole('link', { name: '리모트', exact: true });
    this.짧은코드칸 = this.틀.본문.getByRole('textbox', { name: '짧은 코드', exact: true });
    this.도메인칸 = this.틀.본문.getByRole('textbox', { name: '도메인', exact: true });
    this.검색버튼 = this.틀.본문.getByRole('button', { name: '검색', exact: true });
    this.초기화 = this.틀.본문.getByRole('link', { name: '초기화', exact: true });
    this.분류선택 = this.틀.본문.getByRole('combobox').filter({ has: page.getByRole('option', { name: '분류 지정', exact: true }) });
    this.분류생성칸 = this.틀.본문.getByRole('textbox', { name: '분류 생성', exact: true });
    this.비어있음 = this.틀.본문.getByText('아무 것도 없습니다!', { exact: true });
    this.권한없음 = this.틀.알림.글('이 작업을 수행할 권한이 없습니다').or(this.오류.문구('이 작업을 수행할 권한이 없습니다')).first();
  }

  async 열기(조건 = ''): Promise<void> {
    await this.page.goto(`${커스텀에모지화면.주소}${조건}`);
    await this.틀.제목.waitFor();
  }

  async 로컬열기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.로컬.click()]);
    await this.틀.제목.waitFor();
  }

  async 짧은코드검색(코드: string): Promise<void> {
    await this.짧은코드칸.fill(코드);
    await Promise.all([this.page.waitForEvent('load'), this.검색버튼.click()]);
    await this.틀.제목.waitFor();
  }

  에모지줄(코드: string): Locator {
    return this.표.줄(`:${코드}:`);
  }

  async 에모지줄글(코드: string): Promise<string> {
    return (await this.에모지줄(코드).innerText()).replace(/\s+/g, ' ').trim();
  }

  async 에모지열기(코드: string, 로컬만 = true): Promise<void> {
    await this.열기(`?${로컬만 ? 'local=1&' : ''}shortcode=${encodeURIComponent(코드)}`);
  }

  async 체크하고누르기(코드: string, 버튼이름: string): Promise<void> {
    await this.표.줄체크(`:${코드}:`).check();
    await 확인창답하기(this.page, true);
    await this.표.버튼누르기(버튼이름);
    await this.틀.제목.waitFor();
  }

  async 아무것도선택안하고누르기(버튼이름: string): Promise<void> {
    await 확인창답하기(this.page, true);
    await this.표.버튼누르기(버튼이름);
    await this.틀.제목.waitFor();
  }

  async 에모지지우기(코드: string): Promise<void> {
    await this.에모지열기(코드);
    if ((await this.에모지줄(코드).count()) === 0) return;
    await this.체크하고누르기(코드, '삭제');
  }
}
