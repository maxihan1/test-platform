import type { Cookie, Locator, Page } from '@playwright/test';

export class 로그인화면 {
  static readonly 주소 = '/login';

  readonly 제목: Locator;
  readonly 안내: Locator;
  readonly 아이디칸: Locator;
  readonly 비밀번호칸: Locator;
  readonly 로그인버튼: Locator;
  readonly 오류줄: Locator;
  readonly 제출버튼: Locator;

  constructor(private readonly page: Page) {
    this.제목 = page.getByRole('heading', { name: 'Boss Room 게임 운영', level: 1 });
    this.안내 = page.getByText('운영자 계정으로 로그인하세요. 게임 계정으로는 들어올 수 없습니다.', { exact: true });
    this.아이디칸 = page.getByLabel('아이디', { exact: true });
    this.비밀번호칸 = page.getByLabel('비밀번호', { exact: true });
    this.로그인버튼 = page.getByRole('button', { name: '로그인', exact: true });
    this.오류줄 = page.getByRole('alert');
    this.제출버튼 = page.getByRole('main').getByRole('button');
  }

  async 열기(다음?: string): Promise<void> {
    await this.page.goto(다음 === undefined ? 로그인화면.주소 : `${로그인화면.주소}?next=${encodeURIComponent(다음)}`);
    await this.아이디칸.waitFor();
  }

  async 입력(아이디: string, 비밀번호: string): Promise<void> {
    await this.아이디칸.fill(아이디);
    await this.비밀번호칸.fill(비밀번호);
  }

  async 로그인누르기(): Promise<void> {
    await this.로그인버튼.click();
  }

  async 로그인하고떠날때까지(아이디: string, 비밀번호: string): Promise<void> {
    await this.page.context().clearCookies();
    await this.열기();
    await this.입력(아이디, 비밀번호);
    await this.로그인누르기();
    await this.page.waitForURL((u) => !u.pathname.startsWith(로그인화면.주소));
  }

  async 탭제목(): Promise<string> {
    return this.page.title();
  }

  async 비밀번호칸종류(): Promise<string | null> {
    return this.비밀번호칸.getAttribute('type');
  }

  async 열고뜨나(): Promise<boolean> {
    await this.page.goto(로그인화면.주소);
    return this.아이디칸.waitFor({ timeout: 10_000 }).then(() => true, () => false);
  }

  async 로그아웃상태로열기(다음?: string): Promise<void> {
    await this.page.context().clearCookies();
    await this.열기(다음);
  }

  async 로그인없이주소열기(경로: string): Promise<string> {
    await this.page.context().clearCookies();
    await this.page.goto(경로);
    await this.아이디칸.waitFor();
    const 주소 = new URL(this.page.url());
    return `${주소.pathname}${주소.search}`;
  }

  async 무효쿠키로주소열기(경로: string, 쿠키값: string): Promise<string> {
    await this.로그아웃상태로열기();
    await this.page.context().addCookies([{ name: 'anyrpg_ops', value: 쿠키값, url: new URL(this.page.url()).origin }]);
    await this.page.goto(경로);
    await this.아이디칸.waitFor();
    const 주소 = new URL(this.page.url());
    return `${주소.pathname}${주소.search}`;
  }

  async 엔터로로그인(): Promise<void> {
    await this.비밀번호칸.press('Enter');
  }

  async 오류뜨나(문구: string): Promise<boolean> {
    return this.오류줄.filter({ hasText: 문구 }).waitFor({ timeout: 10_000 }).then(() => true, () => false);
  }

  async 로그인응답까지누르기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.url().endsWith('/api/login') && r.request().method() === 'POST');
    await this.로그인누르기();
    await 응답;
  }

  async 떠난주소(): Promise<string> {
    const 처음 = new URL(this.page.url()).origin;
    await this.page.waitForURL((u) => !u.pathname.startsWith(로그인화면.주소), { timeout: 10_000 }).then(() => true, () => false);
    const 지금 = new URL(this.page.url());
    return 지금.origin === 처음 ? 지금.pathname : 지금.href;
  }

  async 운영자쿠키(): Promise<Cookie | undefined> {
    return (await this.page.context().cookies()).find((c) => c.name === 'anyrpg_ops');
  }
}
