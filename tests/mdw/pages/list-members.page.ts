import type { Locator, Page } from '@playwright/test';

import { 창 } from '../components/nav.component.js';

export class 리스트구성원화면 {
  static readonly 주소 = '/lists/1/members';

  readonly 뜬창: 창;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 구역: Locator;
  readonly 검색칸: Locator;
  readonly 구성원들: Locator;
  readonly 완료: Locator;

  constructor(private readonly page: Page) {
    this.뜬창 = new 창(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '리스트 구성원 관리', level: 1 });
    this.구역 = this.본문.getByRole('region', { name: '리스트 구성원 관리' });
    this.검색칸 = this.구역.getByRole('searchbox', { name: '검색' });
    this.구성원들 = this.구역.getByRole('article');
    this.완료 = this.구역.getByRole('link', { name: '완료' });
  }

  구성원(사용자명: string): Locator {
    return this.구성원들.filter({ hasText: `@${사용자명}` }).first();
  }

  구성원버튼(사용자명: string, 이름: string): Locator {
    return this.구성원(사용자명).getByRole('button', { name: 이름, exact: true });
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(`/lists/${번호}/members`);
    await this.검색칸.waitFor();
  }

  async 검색(글: string, 사용자명: string): Promise<void> {
    await this.검색칸.fill(글);
    await this.구성원(사용자명).waitFor();
  }

  async 추가누르기(사용자명: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /^\/api\/v1\/lists\/\d+\/accounts$/.test(new URL(r.url()).pathname));
    await this.구성원버튼(사용자명, '추가').click();
    await 응답;
  }

  async 추가만누르기(사용자명: string): Promise<void> {
    await this.구성원버튼(사용자명, '추가').click();
    await this.뜬창.상자.waitFor();
  }
}
