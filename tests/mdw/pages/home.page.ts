import type { Locator, Page } from '@playwright/test';

import { 작성상자 } from '../components/compose.component.js';
import { 내비게이션, 창, 펼침메뉴 } from '../components/nav.component.js';
import { 글목록 } from '../components/status.component.js';

export class 홈화면 {
  static readonly 주소 = '/home';

  readonly 메뉴: 내비게이션;
  readonly 글들: 글목록;
  readonly 작성: 작성상자;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 목록: Locator;
  readonly 설정버튼: Locator;
  readonly 부스트표시: Locator;
  readonly 답글표시: Locator;
  readonly 인용보기: Locator;
  readonly 공지보기: Locator;
  readonly 공지숨기기: Locator;
  readonly 공지: Locator;
  readonly 프로필카드: Locator;
  readonly 하단새게시물: Locator;
  readonly 하단검색: Locator;
  readonly 불러오는중: Locator;
  readonly 빈홈안내: Locator;
  readonly 홈준비중: Locator;
  readonly 팔로우추천: Locator;
  readonly 다시보지않기: Locator;
  readonly 유행상자: Locator;
  readonly 오류알림: Locator;
  readonly 더보기메뉴: 펼침메뉴;
  readonly 확인창: 창;
  readonly 팔로우해시태그펼침: Locator;
  readonly 로그인전: Locator;
  readonly 하단탭새게시물: Locator;

  constructor(private readonly page: Page) {
    this.메뉴 = new 내비게이션(page);
    this.본문 = page.getByRole('main');
    this.목록 = this.본문.getByRole('region', { name: '홈' });
    this.글들 = new 글목록(page, this.목록);
    this.작성 = new 작성상자(page);
    this.제목 = this.본문.getByRole('heading', { name: '홈', level: 1 });
    this.설정버튼 = this.본문.getByRole('button', { name: /^설정 (보이기|숨기기)$/ });
    this.부스트표시 = this.본문.getByRole('checkbox', { name: '부스트 표시' });
    this.답글표시 = this.본문.getByRole('checkbox', { name: '답글 표시' });
    this.인용보기 = this.본문.getByRole('checkbox', { name: '인용 보기' });
    this.공지보기 = this.본문.getByRole('button', { name: /^공지사항 보기/ });
    this.공지숨기기 = this.본문.getByRole('button', { name: '공지사항 숨기기' });
    this.공지 = this.본문.getByRole('group').filter({ hasText: '공지사항' }).first();
    this.프로필카드 = page.getByRole('region', { name: '새 게시물' }).getByRole('link').filter({ hasText: '@' }).first();
    this.하단새게시물 = page.getByRole('link', { name: '새 게시물', exact: true }).filter({ visible: true }).first();
    this.하단검색 = page.getByRole('link', { name: '검색', exact: true }).filter({ visible: true }).first();
    this.불러오는중 = this.본문.getByText('불러오는 중…').first();
    this.빈홈안내 = this.본문.getByText('당신의 홈 타임라인은 비어있습니다! 더 많은 사람을 팔로우하여 채워보세요.').first();
    this.홈준비중 = this.본문.getByText('홈 피드를 준비 중입니다…').first();
    this.팔로우추천 = this.본문.getByRole('region', { name: '팔로우할 만한 사람' }).or(this.본문.getByText('팔로우할 만한 사람', { exact: true })).first();
    this.다시보지않기 = this.본문.getByRole('button', { name: '다시 보지 않기' }).first();
    this.유행상자 = page.getByText('지금 유행 중', { exact: true }).first();
    this.오류알림 = page.getByRole('alert').first();
    this.더보기메뉴 = new 펼침메뉴(page);
    this.확인창 = new 창(page);
    this.팔로우해시태그펼침 = this.메뉴.메인.getByRole('button', { name: '팔로우 중인 해시태그 메뉴 펼치기' });
    this.하단탭새게시물 = page.getByRole('link', { name: '새 게시물', exact: true }).last();
    this.로그인전 = page.getByRole('button', { name: '로그인', exact: true }).or(this.메뉴.메뉴('로그인')).first();
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  화면제목(이름: string): Locator {
    return this.본문.getByRole('heading', { name: 이름, level: 1 }).first();
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(홈화면.주소);
    await this.메뉴.그려질때까지();
    await this.제목.waitFor();
  }

  async 목록그려질때까지(): Promise<void> {
    await this.글들.모두.first().or(this.빈홈안내).or(this.홈준비중).waitFor();
  }

  async 메뉴선택(이름: string): Promise<void> {
    await this.메뉴.메뉴(이름).click();
  }

  async 더보기열기(): Promise<void> {
    await this.메뉴.더보기.click();
    await this.더보기메뉴.상자.waitFor();
  }

  async 더보기항목선택(이름: string): Promise<void> {
    await this.더보기열기();
    await this.더보기메뉴.항목(이름).click();
  }

  async 로그아웃확인(): Promise<void> {
    await this.확인창.버튼('로그아웃').click();
    await this.메뉴.메뉴('로그인').waitFor();
  }

  async 프로필카드선택(): Promise<void> {
    await this.프로필카드.click();
  }

  async 하단새게시물선택(): Promise<void> {
    await this.하단탭새게시물.click();
    await this.page.getByRole('textbox', { name: /무슨 생각/ }).filter({ visible: true }).first().waitFor();
  }

  async 하단검색선택(): Promise<void> {
    await this.하단검색.click();
  }

  async 공지보기선택(): Promise<void> {
    await this.공지보기.click();
  }

  async 다시보지않기선택(): Promise<void> {
    const 저장 = this.page.waitForResponse((r) => r.request().method() === 'PUT' && new URL(r.url()).pathname === '/api/web/settings');
    await this.다시보지않기.click();
    await this.팔로우추천.waitFor({ state: 'detached' });
    await 저장;
  }

  async 키입력(키: string): Promise<void> {
    await this.page.keyboard.press(키);
  }

  async 팔로우해시태그펼치기(): Promise<void> {
    await this.팔로우해시태그펼침.click();
  }

  팔로우해시태그(태그: string): Locator {
    return this.메뉴.메인.getByRole('link', { name: `#${태그}`, exact: true });
  }

  async 열고유행응답기다리기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/trends/tags');
    await this.열기();
    await 응답;
  }

  async 첫글글자(): Promise<string> {
    return this.글들.모두.first().innerText();
  }

  async 목록열기(): Promise<void> {
    await this.page.goto(홈화면.주소);
    await this.메뉴.그려질때까지();
  }

  async 설정열기(): Promise<void> {
    await this.설정버튼.click();
    await this.부스트표시.waitFor();
  }
}
