import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 연합화면 {
  static readonly 주소 = '/admin/instances';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 도메인차단추가하기: Locator;
  readonly 내보내기: Locator;
  readonly 불러오기: Locator;
  readonly 중재모두: Locator;
  readonly 중재제한: Locator;
  readonly 가용성전체: Locator;
  readonly 가용성실패중: Locator;
  readonly 가용성사용불가: Locator;
  readonly 도메인칸: Locator;
  readonly 검색버튼: Locator;
  readonly 초기화: Locator;
  readonly 없음문구: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.도메인차단추가하기 = this.틀.본문.getByRole('link', { name: '도메인 차단 추가하기', exact: true });
    this.내보내기 = this.틀.본문.getByRole('link', { name: '내보내기', exact: true });
    this.불러오기 = this.틀.본문.getByRole('link', { name: '불러오기', exact: true });
    this.중재모두 = this.틀.본문.getByRole('link', { name: '모두', exact: true });
    this.중재제한 = this.틀.본문.getByRole('link', { name: '제한', exact: true });
    this.가용성전체 = this.틀.본문.getByRole('link', { name: '전체', exact: true });
    this.가용성실패중 = this.틀.본문.getByRole('link', { name: '실패중', exact: true });
    this.가용성사용불가 = this.틀.본문.getByRole('link', { name: '사용불가', exact: true });
    this.도메인칸 = this.틀.본문.getByRole('textbox', { name: '도메인', exact: true });
    this.검색버튼 = this.틀.본문.getByRole('button', { name: '검색', exact: true });
    this.초기화 = this.틀.본문.getByRole('link', { name: '초기화', exact: true });
    this.없음문구 = this.틀.본문.getByText('도메인이 하나도 없습니다.', { exact: true });
  }

  async 열기(조건 = '?limited=1'): Promise<number> {
    const 응답 = await this.page.goto(`${연합화면.주소}${조건}`);
    await this.틀.제목.waitFor();
    return 응답?.status() ?? 0;
  }

  서버줄(도메인: string): Locator {
    return this.틀.본문.getByRole('link').filter({ has: this.page.getByRole('heading', { name: new RegExp(`^${도메인.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} `) }) });
  }

  async 검색(도메인: string): Promise<void> {
    await this.도메인칸.fill(도메인);
    await Promise.all([this.page.waitForURL((u) => u.searchParams.get('by_domain') === 도메인), this.검색버튼.click()]);
    await this.틀.제목.waitFor();
  }

  async 서버줄선택(도메인: string): Promise<void> {
    await Promise.all([this.page.waitForURL((u) => u.pathname.startsWith('/admin/instances/')), this.서버줄(도메인).click()]);
    await this.틀.제목.waitFor();
  }

  async 내보내기받기(): Promise<string> {
    const [응답] = await Promise.all([this.page.waitForResponse((받음) => 받음.url().includes('/export_domain_blocks/export.csv')), this.내보내기.click({ noWaitAfter: true })]);
    const 첨부 = 응답.headers()['content-disposition'] ?? '';
    return /attachment;.*filename="([^"]+)"/.exec(첨부)?.[1] ?? '';
  }

  async 불러오기열기(): Promise<void> {
    await Promise.all([this.page.waitForURL(/export_domain_blocks\/new/), this.불러오기.click()]);
    await this.틀.제목.waitFor();
  }

  async 도메인차단추가하기누르기(): Promise<void> {
    await Promise.all([this.page.waitForURL(/\/admin\/domain_blocks\/new/), this.도메인차단추가하기.click()]);
  }
}
