import type { Locator, Page } from '@playwright/test';

import { 작성상자 } from '../components/compose.component.js';
import { 내비게이션, 창, 펼침메뉴 } from '../components/nav.component.js';
import { type 글카드, 글목록 } from '../components/status.component.js';

export class 계정확인웹화면 {
  readonly 메뉴: 내비게이션;
  readonly 본문: Locator;
  readonly 글들: 글목록;
  readonly 작성: 작성상자;
  readonly 펼침: 펼침메뉴;
  readonly 확인창: 창;
  readonly 팔로우버튼: Locator;
  readonly 프로필카드들: Locator;

  constructor(private readonly page: Page) {
    this.메뉴 = new 내비게이션(page);
    this.본문 = page.getByRole('main');
    this.글들 = new 글목록(page, this.본문);
    this.작성 = new 작성상자(page);
    this.펼침 = new 펼침메뉴(page);
    this.확인창 = new 창(page);
    this.팔로우버튼 = this.본문.getByRole('button', { name: /^(팔로우|요청 취소|언팔로우|팔로잉|팔로우 취소|요청됨)/ }).first();
    this.프로필카드들 = this.본문.getByRole('link', { name: /@/ });
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  프로필카드(사용자명: string): Locator {
    return this.본문.getByRole('link', { name: new RegExp(`@${사용자명}$`) }).first();
  }

  async 홈열기(): Promise<void> {
    await this.page.goto('/home');
    await this.메뉴.그려질때까지();
    await this.작성.그려질때까지();
  }

  async 실시간피드열기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/timelines/public');
    await this.page.goto('/public/local');
    await 응답;
    await this.글들.첫글그려질때까지();
  }

  async 홈글기다리며열기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/timelines/home');
    await this.page.goto('/home');
    await 응답;
    await this.메뉴.그려질때까지();
  }

  async 글열기(주소: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => /^\/api\/v1\/statuses\/\d+(\/context)?$/.test(new URL(r.url()).pathname));
    await this.page.goto(new URL(주소).pathname);
    await 응답;
    await this.본문.getByRole('button', { name: '답장' }).first().waitFor();
  }

  async 검색(낱말: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v2/search');
    await this.page.goto(`/search?q=${encodeURIComponent(낱말)}`);
    await 응답;
    await this.본문.getByRole('heading', { level: 1 }).waitFor();
  }

  async 게시물만보기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v2/search');
    await this.본문.getByRole('button', { name: '게시물' }).click();
    await 응답;
  }

  async 프로필책자열기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/directory');
    await this.page.goto('/directory');
    await 응답;
    await this.프로필카드들.first().waitFor();
  }

  async 프로필열기(사용자명: string): Promise<void> {
    await this.page.goto(`/@${사용자명}`);
    await this.팔로우버튼.waitFor();
  }

  async 팔로우누르기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/accounts\/\d+\/follow$/.test(new URL(r.url()).pathname));
    await this.팔로우버튼.click();
    await 응답;
  }

  async 더보기열기(): Promise<void> {
    await this.메뉴.더보기.click();
    await this.펼침.상자.waitFor();
  }

  async 글메뉴열기(글: 글카드): Promise<void> {
    await 글.끌어오기();
    await 글.자세히.click();
    await this.펼침.상자.waitFor();
  }

  async 글삭제누르기(글: 글카드): Promise<void> {
    await this.글메뉴열기(글);
    const 지움 = this.page.waitForResponse((r) => r.request().method() === 'DELETE' && /\/api\/v1\/statuses\/\d+$/.test(new URL(r.url()).pathname));
    await this.펼침.항목('삭제').click();
    await Promise.race([지움, this.확인창.상자.waitFor()]);
  }

  버튼(이름: string | RegExp): Locator {
    return this.본문.getByRole('button', { name: 이름 }).first();
  }

  미디어숨기기(): Locator {
    return this.본문.getByRole('button', { name: '숨기기', exact: true }).first();
  }

  내용경고더보기(): Locator {
    return this.본문.getByRole('button', { name: '더 보기', exact: true }).first();
  }

  내용경고접기(): Locator {
    return this.본문.getByRole('button', { name: '게시물 숨기기', exact: true }).first();
  }

  async 공개범위글(): Promise<string> {
    return (await this.작성.공개범위.innerText()).trim();
  }

  async 공개범위창열기(): Promise<void> {
    await this.작성.공개범위.click();
    await this.확인창.버튼('저장').waitFor();
  }

  async 공개범위바꾸기(이름: string): Promise<void> {
    await this.공개범위창열기();
    await this.확인창.버튼(/^공개 범위/).click();
    await this.page.getByRole('option', { name: new RegExp(`^${이름} `) }).click();
    await this.확인창.버튼('저장').click();
    await this.확인창.상자.waitFor({ state: 'hidden' });
  }

  async 인용정책읽기(): Promise<string> {
    await this.공개범위창열기();
    const 글 = (await this.확인창.버튼(/^인용할 수 있는 사람/).innerText()).trim();
    await this.확인창.버튼('취소').click();
    await this.확인창.상자.waitFor({ state: 'hidden' });
    return 글;
  }

  async 그림붙여게시(파일: { name: string; mimeType: string; buffer: Buffer }, 글: string): Promise<boolean> {
    await this.작성.쓰기(글);
    const 고르기 = this.page.waitForEvent('filechooser');
    const 올림 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /^\/api\/v[12]\/media$/.test(new URL(r.url()).pathname));
    await this.작성.미디어추가.click();
    await (await 고르기).setFiles(파일);
    await 올림;
    const 게시됨 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/statuses', { timeout: 10_000 }).then((r) => r.ok(), () => false);
    await this.작성.게시.click();
    return 게시됨;
  }

  async 글사라질때까지(글: 글카드): Promise<boolean> {
    return 글.상자.waitFor({ state: 'detached', timeout: 10_000 }).then(() => true, () => false);
  }

  async 홈에서글기다리기(글자: string, 최대: number): Promise<boolean> {
    let 회 = 0;
    do {
      회 += 1;
      await this.홈글기다리며열기();
      const 보임 = await this.글들.글(글자).상자.waitFor({ timeout: 3_000 }).then(() => true, () => false);
      if (보임) return true;
    } while (회 < 최대);
    return false;
  }

  async 실시간피드글기다리기(글자: string): Promise<boolean> {
    return this.글들.글(글자).상자.waitFor({ timeout: 10_000 }).then(() => true, () => false);
  }

  async 미디어숨기기보임(): Promise<boolean> {
    await this.본문.getByRole('button', { name: '답장' }).first().waitFor();
    return this.미디어숨기기().isVisible();
  }

  async 내용경고접기보임(): Promise<boolean> {
    await this.본문.getByRole('button', { name: '답장' }).first().waitFor();
    return this.내용경고접기().isVisible();
  }

  async 문구보임(글: string): Promise<boolean> {
    await this.작성.입력칸.waitFor();
    return this.문구(글).isVisible();
  }

  async 검색결과에글보임(글자: string): Promise<boolean> {
    await this.본문.getByRole('heading', { level: 1 }).waitFor();
    return this.글들.글(글자).상자.isVisible();
  }

  알림띠(글: string): Locator {
    return this.page.getByRole('status').filter({ hasText: 글 }).first();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 실시간피드열고기다리기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/timelines/public');
    await this.page.goto('/public/local');
    await 응답;
    await this.글들.모두.first().waitFor();
  }
}
