import type { Locator, Page } from '@playwright/test';

import { 창, 펼침메뉴 } from '../components/nav.component.js';
import { 글목록 } from '../components/status.component.js';

export class 프로필동작화면 {
  static readonly 주소 = '/@hana_photo';

  readonly 본문: Locator;
  readonly 이름: Locator;
  readonly 팔로우: Locator;
  readonly 팔로우요청: Locator;
  readonly 요청취소: Locator;
  readonly 메뉴: Locator;
  readonly 메뉴목록: 펼침메뉴;
  readonly 뜬창: 창;
  readonly 팔로워수: Locator;
  readonly 오류알림: Locator;
  readonly 머리: Locator;
  readonly 핸들: Locator;
  readonly 핸들복사: Locator;
  readonly 핸들도움말: Locator;
  readonly 아바타: Locator;
  readonly 확대아바타: Locator;
  readonly 프로필편집: Locator;
  readonly 링크복사: Locator;
  readonly 알림벨: Locator;
  readonly 알림벨켜짐: Locator;
  readonly 언팔로우: Locator;
  readonly 맞팔로우: Locator;
  readonly 차단해제: Locator;
  readonly 뮤트해제: Locator;
  readonly 팔로우버튼들: Locator;
  readonly 고정글: Locator;
  readonly 메모제목: Locator;
  readonly 메모구획: Locator;
  readonly 메모편집: Locator;
  readonly 메모칸: Locator;
  readonly 그래도보기: Locator;
  readonly 글들: 글목록;
  readonly 빈글안내: Locator;
  readonly 로그인안내창: Locator;
  readonly 새컬렉션: Locator;
  readonly 알림숨기기: Locator;
  readonly 알림띠: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.이름 = this.본문.getByRole('heading', { level: 1 }).first();
    this.팔로우 = this.본문.getByRole('button', { name: '팔로우', exact: true }).first();
    this.팔로우요청 = this.본문.getByRole('button', { name: '팔로우 요청', exact: true }).first();
    this.요청취소 = this.본문.getByRole('button', { name: /요청 취소|팔로우 요청 취소|대기 중/ }).first();
    this.메뉴 = this.본문.getByRole('button', { name: 'Menu', exact: true }).first();
    this.메뉴목록 = new 펼침메뉴(page);
    this.뜬창 = new 창(page);
    this.팔로워수 = this.본문.getByRole('listitem').filter({ hasText: '팔로워' }).getByRole('link').first();
    this.오류알림 = page.getByRole('alert').first();
    this.머리 = this.본문.getByRole('region').first();
    this.핸들 = this.본문.getByRole('button', { name: /이것은 무엇을 의미하나요/ }).first();
    this.핸들복사 = this.본문.getByRole('button', { name: '핸들 복사' }).first();
    this.핸들도움말 = page.getByRole('heading', { name: '핸들은 이메일과 비슷합니다' }).first();
    this.아바타 = this.머리.getByRole('link').first();
    this.확대아바타 = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: '닫기' }) }).filter({ hasNot: page.getByRole('heading') }).first();
    this.프로필편집 = this.본문.getByRole('link', { name: '프로필 편집' }).first();
    this.링크복사 = this.본문.getByRole('button', { name: '프로필 링크 복사' }).first();
    this.알림벨 = this.본문.getByRole('button', { name: /게시물 알림 (켜기|끄기)/ }).first();
    this.알림벨켜짐 = this.본문.getByRole('button', { name: /게시물 알림 끄기/ }).first();
    this.언팔로우 = this.본문.getByRole('button', { name: '언팔로우', exact: true }).first();
    this.맞팔로우 = this.본문.getByRole('button', { name: '맞팔로우', exact: true }).first();
    this.차단해제 = this.본문.getByRole('button', { name: '차단 해제', exact: true }).first();
    this.뮤트해제 = this.본문.getByRole('button', { name: '뮤트 해제', exact: true }).first();
    this.팔로우버튼들 = this.머리.getByRole('button', { name: /^(팔로우|팔로우 요청|맞팔로우|언팔로우|요청 취소)$/ });
    this.고정글 = this.본문.getByRole('article').filter({ hasText: '고정됨' }).first();
    this.메모제목 = this.본문.getByRole('heading', { name: '개인 메모 (나에게만 보입니다)' }).first();
    this.메모구획 = this.본문.getByRole('complementary').filter({ has: page.getByRole('heading', { name: '개인 메모 (나에게만 보입니다)' }) }).first();
    this.메모편집 = this.메모구획.getByRole('button', { name: '편집' }).first();
    this.메모칸 = page.getByRole('dialog').getByRole('textbox', { name: '개인 노트' });
    this.그래도보기 = this.본문.getByRole('button', { name: '그래도 프로필 보기' }).first();
    this.글들 = new 글목록(page, this.본문);
    this.빈글안내 = this.본문.getByText('이곳에는 게시물이 없습니다!').first();
    this.로그인안내창 = page.getByRole('dialog').filter({ hasText: /로그인|가입/ }).first();
    this.새컬렉션 = this.본문.getByRole('link', { name: '새 컬렉션' }).first();
    this.알림띠 = page.getByRole('status').filter({ hasText: /\S/ }).first();
    this.알림숨기기 = page.getByRole('dialog').getByLabel('알림에서 숨기기');
  }

  주소경로(): string {
    return decodeURIComponent(new URL(this.page.url()).pathname);
  }

  async 열기(사용자명: string): Promise<void> {
    await this.page.goto(`/@${사용자명}`);
    await this.이름.waitFor();
    await this.메뉴.waitFor();
  }

  async 그려질때까지(): Promise<void> {
    await this.이름.waitFor();
    await this.메뉴.waitFor();
  }

  async 메뉴항목선택(이름: string | RegExp): Promise<void> {
    await this.메뉴.click();
    await this.메뉴목록.항목(이름).click();
  }

  배지(글: string): Locator {
    return this.머리.getByText(글, { exact: true }).first();
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  숫자(이름: string): Locator {
    return this.머리.getByRole('listitem').filter({ hasText: 이름 }).first();
  }

  탭(이름: string): Locator {
    return this.본문.getByRole('link', { name: 이름, exact: true }).first();
  }

  메뉴항목(이름: string | RegExp): Locator {
    return this.메뉴목록.항목(이름);
  }

  메모글(글: string): Locator {
    return this.메모구획.getByText(글).first();
  }

  뮤트옵션(글: string): Locator {
    return this.page.getByRole('dialog').getByText(글, { exact: true }).first();
  }

  글공개범위(글자: string, 이름: string): Locator {
    return this.본문.getByRole('article').filter({ hasText: 글자 }).first().getByRole('img', { name: 이름, exact: true }).first();
  }

  async 추천탭열기(): Promise<void> {
    await this.탭('추천').click();
    await this.새컬렉션.waitFor();
  }

  async 뮤트옵션보기(): Promise<void> {
    await this.뜬창.버튼('옵션 보기').click();
    await this.뮤트옵션('6 시간').waitFor();
  }

  async 뮤트기간선택(글: string): Promise<void> {
    await this.뮤트옵션(글).click();
  }

  소개링크(이름: string): Locator {
    return this.머리.getByRole('paragraph').getByRole('link', { name: 이름 }).first();
  }

  async 필드링크주소(): Promise<string | null> {
    await this.머리.getByRole('term').first().waitFor({ timeout: 10_000 }).catch(() => undefined);
    const 링크 = this.머리.getByRole('definition').getByRole('link').first();
    return (await 링크.count()) > 0 ? 링크.getAttribute('href') : null;
  }

  글(글자: string): Locator {
    return this.본문.getByRole('article').filter({ hasText: 글자 }).first();
  }

  async 열어보기(사용자명: string): Promise<void> {
    await this.page.goto(`/@${사용자명}`);
    await this.핸들.or(this.이름).first().waitFor();
  }

  async 관계까지열기(사용자명: string): Promise<void> {
    const 관계 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/accounts/relationships', { timeout: 10_000 });
    await this.page.goto(`/@${사용자명}`);
    await 관계.catch((오류: unknown) => {
      throw new Error(`@${사용자명} 프로필의 관계 응답을 10초 안에 받지 못했다`, { cause: 오류 });
    });
    await this.핸들.or(this.이름).first().waitFor();
  }

  async 가입일(): Promise<string> {
    const 항목 = this.숫자('가입');
    const 글 = (await 항목.getAttribute('aria-label')) ?? (await 항목.getAttribute('title')) ?? (await 항목.getByRole('button').first().getAttribute('title')) ?? (await 항목.getByRole('time').first().getAttribute('title')) ?? '';
    const 찾음 = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(글);
    return 찾음 ? `${찾음[1] ?? ''}-${Number(찾음[2])}-${Number(찾음[3])}` : '';
  }

  async 숫자값(이름: string): Promise<number> {
    return Number((await this.숫자(이름).innerText()).replace(/\D/g, ''));
  }

  async 멘션링크찾아누르기(이름: string): Promise<void> {
    const 링크 = this.본문.getByRole('link', { name: 이름, exact: true }).first();
    for (let 번 = 0; 번 < 10 && (await 링크.count()) === 0; 번 += 1) {
      await this.page.mouse.wheel(0, 1200);
      await 링크.waitFor({ timeout: 1500 }).catch(() => undefined);
    }
    await 링크.click();
  }

  async 새로고침(): Promise<void> {
    await this.page.reload();
    await this.핸들.waitFor();
  }

  async 내프로필열기(사용자명: string): Promise<void> {
    await this.page.goto(`/@${사용자명}`);
    await this.프로필편집.waitFor();
  }

  async 글그려질때까지(): Promise<void> {
    await this.글들.모두.first().or(this.빈글안내).waitFor();
  }

  async 누르기(대상: Locator): Promise<void> {
    await 대상.click();
  }

  async 메뉴열기(): Promise<void> {
    await this.메뉴.click();
    await this.메뉴목록.상자.waitFor();
  }

  async 메뉴있으면열기(): Promise<void> {
    if ((await this.메뉴.count()) > 0) await this.메뉴열기();
  }

  async 관계버튼누르기(버튼: Locator): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /^\/api\/v1\/accounts\/\d+\/\w+$/.test(new URL(r.url()).pathname));
    await 버튼.click();
    await 응답;
  }

  async 확인하고관계바꾸기(버튼: Locator, 확인: string | RegExp): Promise<void> {
    await 버튼.click();
    await this.뜬창.버튼(확인).waitFor();
    await this.관계버튼누르기(this.뜬창.버튼(확인));
  }

  async 메뉴로확인창열기(항목: string | RegExp): Promise<void> {
    await this.메뉴열기();
    await this.메뉴목록.항목(항목).waitFor();
    await this.메뉴목록.항목(항목).press('Enter');
    await this.뜬창.상자.waitFor();
  }

  async 공개범위글있나(이름: string): Promise<boolean> {
    await this.글그려질때까지();
    for (let 번 = 0; 번 < 6; 번 += 1) {
      if (await this.공개범위글(이름).isVisible()) return true;
      await this.page.mouse.wheel(0, 900);
      await this.공개범위글(이름).waitFor({ timeout: 1_000 }).catch(() => undefined);
    }
    return this.공개범위글(이름).isVisible();
  }

  공개범위글(이름: string): Locator {
    return this.본문.getByRole('article').filter({ has: this.page.getByRole('img', { name: 이름, exact: true }) }).first();
  }

  async 글메뉴열기(글자: string): Promise<void> {
    await this.글(글자).getByRole('button', { name: '자세히' }).first().click();
    await this.메뉴목록.상자.waitFor();
  }

  async 메모창열기(): Promise<void> {
    await this.메뉴열기();
    await this.메뉴목록.항목(/개인 메모 (추가|편집)/).click();
    await this.메모칸.waitFor();
  }

  async 메모입력(글: string): Promise<void> {
    await this.메모칸.fill(글);
  }

  async 창문구글(글: string): Promise<string | null> {
    return (await this.뜬창.글(글).allInnerTexts()).join(' ') || null;
  }

  async 알림띠글(): Promise<string | null> {
    return (await this.알림띠.allInnerTexts()).join(' ') || null;
  }

  async 메모저장(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/note$/.test(new URL(r.url()).pathname));
    await this.뜬창.버튼('저장').click();
    await 응답;
  }

  async 메모빠르게두번저장(): Promise<void> {
    await this.뜬창.버튼('저장').dblclick();
  }

  핸들이(사용자명: string): Locator {
    return this.본문.getByRole('button', { name: new RegExp(`^@${사용자명}@`) }).first();
  }
}
