import type { AppDriver } from '@platform/kit/app';
import { 두번누르기, 뜰때까지, 보이나, 칸비우기, 칸에적기, 토스트글 } from '@platform/kit/parts';

import { 글읽기, 꾸러미, 누르기, 앱id } from '../helpers/app.helper.js';
import { 부모안글자들 } from '../helpers/locator.helper.js';
import { 글쓰기첨부 } from './compose-media.page.js';
import { 글쓰기투표 } from './compose-poll.page.js';

export type 도구버튼 = '미디어 추가' | '투표 추가' | '에모지' | '열람 주의' | '언어';

const 아래 = (부모: string, 자식: string): string =>
  `android=new UiSelector().resourceId("${꾸러미}:id/${부모}").childSelector(${자식})`;

export class 글쓰기화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/새 게시물';
  static readonly 본문칸 = 앱id('toot_text');
  static readonly 경고칸 = 앱id('content_warning');
  static readonly 남은글자 = 앱id('char_counter');
  static readonly 게시버튼 = 앱id('publish');
  static readonly 닫기버튼 = '~뒤로 가기';
  static readonly 제목 = 아래('toolbar', 'new UiSelector().className("android.widget.TextView")');
  static readonly 공개범위버튼 = 앱id('btn_visibility');
  static readonly 공개범위글 = 앱id('visibility_text1');
  static readonly 공개범위글2 = 앱id('visibility_text2');
  static readonly 아바타 = 앱id('avatar');
  static readonly 표시이름 = 앱id('name');
  static readonly 계정주소 = 앱id('username');
  static readonly 창제목 = 'android=new UiSelector().resourceId("android:id/topPanel").childSelector(new UiSelector().resourceId("org.joinmastodon.android:id/title"))';
  static readonly 창문구 = 'id=android:id/message';
  static readonly 창버튼들 = 'android=new UiSelector().resourceId("android:id/buttonPanel").childSelector(new UiSelector().className("android.widget.Button"))';
  static readonly 자동완성줄 = 아래('bottom_bar', 'new UiSelector().className("androidx.recyclerview.widget.RecyclerView")');
  static readonly 인용카드 = 앱id('quoted_post_wrap');
  static readonly 인용취소 = '~인용 취소';
  static readonly 답장머리 = 앱id('header');
  static readonly 원문요약 = 아래('reply_wrap', `new UiSelector().resourceId("${꾸러미}:id/text")`);

  readonly 투표: 글쓰기투표;
  readonly 첨부: 글쓰기첨부;

  constructor(private readonly driver: AppDriver) {
    this.투표 = new 글쓰기투표(driver);
    this.첨부 = new 글쓰기첨부(driver);
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 글쓰기화면.본문칸, 시간);
  }

  async 홈에서열기(): Promise<void> {
    await 누르기(this.driver, 앱id('fab'));
    if (!(await this.떴나())) throw new Error('홈 [새 게시물] 버튼을 눌렀지만 [새 게시물] 화면 본문 입력칸이 안 떴다');
  }

  async 닫기누르기(): Promise<void> {
    await 누르기(this.driver, 글쓰기화면.닫기버튼);
  }

  async 닫기보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 글쓰기화면.닫기버튼, 10_000);
  }

  async 뒤로가기(): Promise<void> {
    if (await this.driver.isKeyboardShown()) await this.driver.hideKeyboard();
    await this.driver.back();
  }

  async 제목읽기(): Promise<string> {
    return 글읽기(this.driver, 글쓰기화면.제목);
  }

  async 본문넣기(글: string): Promise<void> {
    await 칸에적기(await this.driver.$(글쓰기화면.본문칸).getElement(), 글);
  }

  async 본문비우기(): Promise<void> {
    await 칸비우기(await this.driver.$(글쓰기화면.본문칸).getElement());
  }

  async 본문읽기(): Promise<string> {
    return 글읽기(this.driver, 글쓰기화면.본문칸);
  }

  async 본문힌트읽기(): Promise<string> {
    if (!(await this.떴나(10_000))) return '';
    return (await this.driver.$(글쓰기화면.본문칸).getAttribute('hint')) ?? '';
  }

  async 남은글자읽기(): Promise<string> {
    return 글읽기(this.driver, 글쓰기화면.남은글자);
  }

  async 게시보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 글쓰기화면.게시버튼, 10_000);
  }

  async 게시버튼이름읽기(): Promise<string> {
    if (!(await this.게시보이나())) return '';
    return (await this.driver.$(글쓰기화면.게시버튼).getAttribute('content-desc')) ?? '';
  }

  async 게시켜졌나(): Promise<boolean> {
    if (!(await this.게시보이나())) return false;
    return (await this.driver.$(글쓰기화면.게시버튼).getAttribute('enabled')) === 'true';
  }

  async 게시누르기(): Promise<void> {
    await 누르기(this.driver, 글쓰기화면.게시버튼);
  }

  async 게시두번누르기(): Promise<void> {
    if (!(await this.게시보이나())) throw new Error('[게시] 버튼이 안 보인다');
    await 두번누르기(await this.driver.$(글쓰기화면.게시버튼).getElement());
  }

  async 아바타보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 글쓰기화면.아바타, 10_000);
  }

  async 표시이름읽기(): Promise<string> {
    return 글읽기(this.driver, 글쓰기화면.표시이름);
  }

  async 계정주소읽기(): Promise<string> {
    return 글읽기(this.driver, 글쓰기화면.계정주소);
  }

  async 도구버튼보이나(이름: 도구버튼): Promise<boolean> {
    return 뜰때까지(this.driver, `~${이름}`, 10_000);
  }

  async 도구버튼켜졌나(이름: 도구버튼): Promise<boolean> {
    if (!(await this.도구버튼보이나(이름))) return false;
    return (await this.driver.$(`~${이름}`).getAttribute('enabled')) === 'true';
  }

  async 도구버튼누르기(이름: 도구버튼): Promise<void> {
    await 누르기(this.driver, `~${이름}`);
  }

  async 공개범위보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 글쓰기화면.공개범위버튼, 10_000);
  }

  async 공개범위읽기(): Promise<string> {
    if (!(await this.공개범위보이나())) return '';
    for (const 주소 of [글쓰기화면.공개범위글, 글쓰기화면.공개범위글2]) if (await 보이나(this.driver, 주소)) return this.driver.$(주소).getText();
    return '';
  }

  async 공개범위누르기(): Promise<void> {
    await 누르기(this.driver, 글쓰기화면.공개범위버튼);
  }

  async 열람주의켜기(): Promise<void> {
    await this.도구버튼누르기('열람 주의');
    if (!(await 뜰때까지(this.driver, 글쓰기화면.경고칸, 10_000))) throw new Error('[열람 주의]를 눌렀지만 경고 입력칸이 안 떴다');
  }

  async 경고넣기(글: string): Promise<void> {
    await 칸에적기(await this.driver.$(글쓰기화면.경고칸).getElement(), 글);
  }

  async 경고힌트읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 글쓰기화면.경고칸, 10_000))) return '';
    return (await this.driver.$(글쓰기화면.경고칸).getAttribute('hint')) ?? '';
  }

  async 창떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 글쓰기화면.창버튼들, 시간);
  }

  async 창제목읽기(시간 = 15_000): Promise<string> {
    return 글읽기(this.driver, 글쓰기화면.창제목, 시간);
  }

  async 창문구읽기(): Promise<string> {
    return 글읽기(this.driver, 글쓰기화면.창문구);
  }

  async 창버튼들읽기(): Promise<string[]> {
    if (!(await this.창떴나(10_000))) return [];
    return 부모안글자들(this.driver, 'android:id/buttonPanel', 'new UiSelector().className("android.widget.Button")');
  }

  async 창버튼누르기(글: string): Promise<void> {
    await 누르기(this.driver, `android=new UiSelector().resourceId("android:id/buttonPanel").childSelector(new UiSelector().text(${JSON.stringify(글)}))`);
  }

  async 토스트읽기(시간 = 15_000): Promise<string> {
    return 토스트글(this.driver, '//android.widget.Toast', 시간);
  }

  async 자동완성보이나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 글쓰기화면.자동완성줄, 시간);
  }

  async 자동완성글들읽기(시간 = 10_000): Promise<string[]> {
    if (!(await this.자동완성보이나(시간))) return [];
    return 부모안글자들(this.driver, 'bottom_bar', 'new UiSelector().className("android.widget.TextView")');
  }

  async 인용카드보이나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 글쓰기화면.인용카드, 시간);
  }

  async 인용취소보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 글쓰기화면.인용취소, 10_000);
  }

  async 인용취소누르기(): Promise<void> {
    await 누르기(this.driver, 글쓰기화면.인용취소);
  }

  async 답장머리읽기(): Promise<string> {
    return 글읽기(this.driver, 글쓰기화면.답장머리);
  }

  async 원문요약읽기(): Promise<string> {
    return 글읽기(this.driver, 글쓰기화면.원문요약);
  }
}
