import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 대시보드화면 {
  static readonly 주소 = '/admin/dashboard';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 기간: Locator;
  readonly 서버규칙경고: Locator;
  readonly 서버규칙관리: Locator;
  readonly 업데이트경고: Locator;
  readonly 업데이트보기: Locator;
  readonly 데이터베이스경고: Locator;
  readonly 사이드킥경고: Locator;
  readonly 대기신고바로가기: Locator;
  readonly 대기이의제기바로가기: Locator;
  readonly 대기사용자바로가기: Locator;
  readonly 대기해시태그바로가기: Locator;
  readonly 유지율제목: Locator;
  readonly 유행제목: Locator;
  readonly 유행태그들: Locator;
  readonly 유행게시물: Locator;
  readonly 유행링크: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.기간 = this.틀.본문.getByText(/\d{4}-\d{2}-\d{2} - \d{4}-\d{2}-\d{2}/);
    this.서버규칙경고 = this.틀.본문.getByText('아직 서버 규칙을 정하지 않았습니다.');
    this.서버규칙관리 = this.틀.본문.getByRole('link', { name: '서버 규칙 관리', exact: true });
    this.업데이트경고 = this.틀.본문.getByText(/마스토돈 업데이트/);
    this.업데이트보기 = this.틀.본문.getByRole('link', { name: '사용 가능한 업데이트 보기', exact: true });
    this.데이터베이스경고 = this.틀.본문.getByText(/데이터베이스/);
    this.사이드킥경고 = this.틀.본문.getByText(/Sidekiq/);
    this.대기신고바로가기 = this.틀.본문.getByRole('link', { name: /^\d[\d,]*건의 대기 중인 신고$/ });
    this.대기이의제기바로가기 = this.틀.본문.getByRole('link', { name: /^\d[\d,]*개의 대기 중인 이의 제기$/ });
    this.대기사용자바로가기 = this.틀.본문.getByRole('link', { name: /^\d[\d,]*명의 대기 중인 사용자$/ });
    this.대기해시태그바로가기 = this.틀.본문.getByRole('link', { name: /^\d[\d,]*개의 대기 중인 해시태그$/ });
    this.유지율제목 = this.틀.본문.getByRole('heading', { name: '가입 후 월별 사용자 유지율', exact: true });
    this.유행제목 = this.틀.본문.getByRole('heading', { name: '지금 유행 중', exact: true });
    this.유행태그들 = this.틀.본문.getByRole('link', { name: /^#/ });
    this.유행게시물 = this.틀.본문.getByRole('heading', { name: '유행하는 게시물', exact: true });
    this.유행링크 = this.틀.본문.getByRole('heading', { name: '유행하는 링크', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(대시보드화면.주소);
    await this.틀.제목.waitFor();
  }

  async 응답만열기(): Promise<void> {
    await this.page.goto(대시보드화면.주소);
  }

  글자(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 메뉴선택(이름: string): Promise<void> {
    await this.틀.사이드바.펼치기();
    await Promise.all([this.page.waitForURL((u) => u.pathname !== 대시보드화면.주소), this.틀.사이드바.메뉴(이름).click()]);
  }

  async 메뉴눌러간주소(이름: string): Promise<string> {
    await this.틀.사이드바.펼치기();
    const [요청] = await Promise.all([
      this.page.waitForRequest((r) => r.isNavigationRequest() && r.frame() === this.page.mainFrame()),
      this.틀.사이드바.메뉴(이름).click(),
    ]);
    await this.page.waitForLoadState();
    return new URL(요청.url()).pathname;
  }

  async 다그려질때까지(): Promise<void> {
    await this.표제목('디스크 사용량').waitFor();
    await this.타일('상호 작용').waitFor();
  }

  타일링크(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: new RegExp(`%? ${이름}$`) });
  }

  타일(이름: string): Locator {
    return this.틀.본문.getByText(new RegExp(`\\d%\\s*${이름}$`)).first();
  }

  async 타일보임(이름: string): Promise<boolean> {
    return this.타일(이름).waitFor({ timeout: 10_000 }).then(
      () => true,
      () => false,
    );
  }

  async 타일선택(이름: string): Promise<void> {
    await this.타일링크(이름).click();
    await this.page.waitForURL((u) => u.pathname !== 대시보드화면.주소);
    await this.틀.제목.waitFor();
  }

  async 바로가기선택(바로가기: Locator): Promise<void> {
    await 바로가기.click();
    await this.page.waitForURL((u) => u.pathname !== 대시보드화면.주소);
    await this.틀.제목.waitFor();
  }

  현재주소(): string {
    const 지금 = new URL(this.page.url());
    return `${지금.pathname}${지금.search}`;
  }

  표제목(이름: string): Locator {
    return this.틀.본문.getByRole('heading', { name: 이름, exact: true });
  }

  async 표항목수(이름: string): Promise<number> {
    const 끝 = Date.now() + 15_000;
    for (;;) {
      const 표 = await this.표제목(이름).evaluate((제목) => {
        const 줄들 = [...(제목.parentElement?.getElementsByTagName('tr') ?? [])];
        return { 수: 줄들.length, 채워짐: 줄들.every((줄) => 줄.cells[0]?.querySelector('[title]') !== null) };
      });
      if (표.채워짐) return 표.수;
      if (Date.now() > 끝) throw new Error(`[${이름}] 표가 15초 안에 채워지지 않았다`);
      await new Promise((다음) => setTimeout(다음, 300));
    }
  }

  async 표항목이름들(이름: string, 먼저보일항목: string): Promise<string[]> {
    const 끝 = Date.now() + 10_000;
    for (;;) {
      const 이름들 = await this.표제목(이름).evaluate((제목) =>
        [...(제목.parentElement?.getElementsByTagName('tr') ?? [])].map((줄) => 줄.cells[0]?.textContent?.trim() ?? ''),
      );
      if (이름들.includes(먼저보일항목) || Date.now() > 끝) return 이름들;
      await new Promise((다음) => setTimeout(다음, 300));
    }
  }

  async 기간일수(): Promise<number> {
    const 글 = (await this.기간.innerText()).trim();
    const [처음, 끝] = 글.split(' - ').map((날) => Date.parse(`${날}T00:00:00Z`));
    return Math.round(((끝 ?? 0) - (처음 ?? 0)) / 86_400_000) + 1;
  }

  async 사이드바메뉴이름들(): Promise<string[]> {
    await this.틀.사이드바.펼치기();
    return this.틀.사이드바.메뉴판.getByRole('link').allInnerTexts().then((이름들) => 이름들.map((이름) => 이름.trim()));
  }

  async 사이드바메뉴보임(이름: string): Promise<boolean> {
    await this.틀.사이드바.펼치기();
    return this.틀.사이드바.메뉴(이름).isVisible();
  }

  async 묶음메뉴이름들(묶음이름: string): Promise<string[]> {
    await this.틀.사이드바.펼치기();
    if ((await this.틀.사이드바.묶음(묶음이름).getByRole('list').count()) === 0) {
      await this.틀.사이드바.메뉴(묶음이름).click();
      await this.page.waitForURL((u) => u.pathname !== 대시보드화면.주소);
      await this.틀.제목.waitFor();
      await this.틀.사이드바.펼치기();
    }
    return this.틀.사이드바.묶음(묶음이름).getByRole('list').getByRole('link').allInnerTexts().then((이름들) => 이름들.map((이름) => 이름.trim()));
  }

  async 다른화면메뉴선택(묶음이름: string, 이름: string): Promise<void> {
    await this.틀.사이드바.펼치기();
    if ((await this.틀.사이드바.묶음메뉴(묶음이름, 이름).count()) === 0) {
      await this.틀.사이드바.메뉴(묶음이름).click();
      await this.틀.사이드바.펼치기();
    }
    await this.틀.사이드바.묶음메뉴(묶음이름, 이름).click();
    await this.page.waitForURL((u) => u.pathname !== 대시보드화면.주소);
    await this.틀.제목.waitFor();
  }
}
