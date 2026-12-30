import type { AppDriver } from '@platform/kit/app';
import { 글자들, 길게누르기, 뜰때까지, 보이나, 사라질때까지, 요소안에서밀기, 줄찾기, 토스트글, type 앱요소 } from '@platform/kit/parts';

import { 하단탭 } from '../components/tabbar.component.js';
import { 굴려서찾았나, 글읽기, 꾸러미, 끌며보일때까지, 누르기, 목록안글자포함, 못찾음인가, 앱id, 찾기오류다시던지기 } from '../helpers/app.helper.js';

export type 카드버튼 = '답장' | '부스트' | '좋아요' | '공유';
export type 카드머리 = '아바타' | '표시이름' | '계정' | '추가 옵션';

const 버튼id: Record<카드버튼, string> = { 답장: 'reply_btn', 부스트: 'boost_btn', 좋아요: 'favorite_btn', 공유: 'share_btn' };
const 수id: Record<카드버튼, string> = { 답장: 'reply', 부스트: 'boost', 좋아요: 'favorite', 공유: 'share' };
const 머리id: Record<카드머리, string> = { 아바타: 'clickable_thing', 표시이름: 'name', 계정: 'time_and_username', '추가 옵션': 'more' };

const 아래 = (부모: string, 자식: string): string =>
  `android=new UiSelector().resourceId("${꾸러미}:id/${부모}").childSelector(${자식})`;

export class 홈화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/홈';
  static readonly 목록 = 'list';
  static readonly 목록주소 = 앱id('list');
  static readonly 새글버튼 = 앱id('fab');
  static readonly 빈틈줄 = 목록안글자포함('놓친 게시물 불러오기');
  static readonly 제목 = 아래('toolbar', 'new UiSelector().className("android.widget.Spinner").childSelector(new UiSelector().className("android.widget.TextView"))');
  static readonly 제목버튼 = 아래('toolbar', 'new UiSelector().className("android.widget.Spinner")');
  static readonly 설정버튼 = '~설정';
  static readonly 옵션더보기 = '~옵션 더보기';
  static readonly 새게시물버튼 = 앱id('new_posts_btn');
  static readonly 빈안내 = 앱id('empty_text');
  static readonly 오류문구 = 앱id('error_text');
  static readonly 다시시도 = 앱id('error_retry');
  static readonly 배너 = 앱id('banner_text');
  static readonly 알림배지 = 앱id('notifications_badge');
  static readonly 프로필탭아바타 = 앱id('tab_profile_ava');
  static readonly 본문들 = 앱id('text');
  static readonly 드롭다운항목들 = 'android=new UiSelector().className("android.widget.TextView")';
  static readonly 투표버튼 = 앱id('vote_btn');

  readonly 탭: 하단탭;

  constructor(private readonly driver: AppDriver) {
    this.탭 = new 하단탭(driver);
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 홈화면.새글버튼, 시간);
  }

  async 열기(): Promise<void> {
    await this.탭.누르기('홈');
    if (!(await this.떴나())) throw new Error('하단 [홈] 탭을 눌렀지만 홈 [새 게시물] 버튼(fab)이 안 떴다');
  }

  async 뒤로가며첫화면으로(시간 = 15_000): Promise<void> {
    const 홈탭 = this.탭.주소('홈');
    for (let 번 = 0; 번 < 8; 번 += 1) {
      if (!(await this.driver.getCurrentPackage()).includes(꾸러미)) {
        await this.driver.activateApp(꾸러미);
        await 뜰때까지(this.driver, 홈탭, 10_000);
      }
      if (await 뜰때까지(this.driver, 홈화면.제목버튼, 2_000)) return;
      if ((await 보이나(this.driver, 홈탭)) && (await this.driver.$(홈탭).getAttribute('selected')) !== 'true') await this.driver.$(홈탭).click();
      else await this.driver.back();
    }
    if (!(await 뜰때까지(this.driver, 홈화면.제목버튼, 시간))) throw new Error('뒤로 가기와 하단 [홈] 탭으로도 [홈] 화면 상단 제목이 안 보인다');
  }

  async 제목읽기(): Promise<string> {
    return 글읽기(this.driver, 홈화면.제목);
  }

  async 드롭다운열기(): Promise<void> {
    await 누르기(this.driver, 홈화면.제목버튼);
    if (!(await 뜰때까지(this.driver, 홈화면.드롭다운항목('목록'), 10_000))) throw new Error('상단 제목을 눌렀지만 드롭다운 [목록] 항목이 안 떴다');
  }

  static 드롭다운항목(글자: string): string {
    return `android=new UiSelector().className("android.widget.TextView").text(${JSON.stringify(글자)})`;
  }

  async 드롭다운글자들(): Promise<string[]> {
    return 글자들(this.driver, 홈화면.드롭다운항목들);
  }

  async 드롭다운항목보이나(글자: string, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 홈화면.드롭다운항목(글자), 시간);
  }

  async 드롭다운항목누르기(글자: string): Promise<void> {
    await 누르기(this.driver, 홈화면.드롭다운항목(글자), 10_000);
  }

  async 옵션더보기누르기(): Promise<void> {
    await 누르기(this.driver, 홈화면.옵션더보기);
  }

  async 새게시물버튼보이나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 홈화면.새게시물버튼, 시간);
  }

  async 새게시물버튼누르기(): Promise<void> {
    await 누르기(this.driver, 홈화면.새게시물버튼);
    await 사라질때까지(this.driver, 홈화면.새게시물버튼, 10_000);
  }

  async 빈안내읽기(시간 = 15_000): Promise<string> {
    return 글읽기(this.driver, 홈화면.빈안내, 시간);
  }

  async 오류문구읽기(시간 = 15_000): Promise<string> {
    return 글읽기(this.driver, 홈화면.오류문구, 시간);
  }

  async 배너읽기(시간 = 15_000): Promise<string> {
    return 글읽기(this.driver, 홈화면.배너, 시간);
  }

  async 알림배지읽기(시간 = 5_000): Promise<string> {
    return 글읽기(this.driver, 홈화면.알림배지, 시간);
  }

  async 프로필탭아바타보이나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 홈화면.프로필탭아바타, 시간);
  }

  async 당겨서새로고침(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 홈화면.목록주소, 15_000))) throw new Error('홈 글 목록이 안 보여 당겨서 새로고침을 못 한다');
    await 요소안에서밀기(this.driver, 홈화면.목록주소, '아래');
  }

  async 빈틈줄누르기(): Promise<void> {
    await 누르기(this.driver, 홈화면.빈틈줄);
  }

  async 빈틈줄굴려찾기(): Promise<boolean> {
    if (!(await 끌며보일때까지(this.driver, 홈화면.목록주소, 홈화면.빈틈줄, '아래', 25))) return false;
    await this.driver.swipe({ direction: 'down', percent: 0.2, duration: 1_000, scrollableElement: this.driver.$(홈화면.목록주소) });
    return 보이나(this.driver, 홈화면.빈틈줄);
  }

  async 빈틈줄읽기(): Promise<string> {
    return 글읽기(this.driver, 홈화면.빈틈줄);
  }

  async 아래로굴리기(): Promise<void> {
    await 요소안에서밀기(this.driver, 홈화면.목록주소, '위');
  }

  async 맨위로굴리기(횟수 = 3): Promise<void> {
    for (let 번 = 0; 번 < 횟수; 번 += 1) await 요소안에서밀기(this.driver, 홈화면.목록주소, '아래');
  }

  async 보이는본문들(): Promise<string[]> {
    return 글자들(this.driver, 홈화면.본문들);
  }

  async 글뜰때까지(글자: string, 최대 = 10): Promise<boolean> {
    return 굴려서찾았나(this.driver, 글자, { 목록: 홈화면.목록, 최대 });
  }

  async 토스트읽기(시간 = 10_000): Promise<string> {
    return 토스트글(this.driver, '//android.widget.Toast', 시간);
  }

  private async 카드요소(글자: string, 이름: string, 쪽: '위' | '아래', 순서 = 0): Promise<앱요소> {
    for (let 번 = 0; 번 < 2; 번 += 1) {
      const 줄 = await 줄찾기(this.driver, 글자, { 목록: 홈화면.목록 });
      const 안 = await 줄.$$(앱id(이름)).getElements();
      if (안.length > 순서) return 안[순서]!;
      const 기준 = (await 줄.getLocation()).y;
      const 후보: { 요소: 앱요소; y: number }[] = [];
      for (const 요소 of await this.driver.$$(앱id(이름)).getElements()) {
        const y = (await 요소.getLocation()).y;
        if (쪽 === '아래' ? y > 기준 : y < 기준) 후보.push({ 요소, y });
      }
      후보.sort((가, 나) => (쪽 === '아래' ? 가.y - 나.y : 나.y - 가.y));
      const 고른 = 후보[순서];
      if (고른 !== undefined) return 고른.요소;
      await 요소안에서밀기(this.driver, 홈화면.목록주소, 쪽 === '아래' ? '위' : '아래');
    }
    throw new Error(`"${글자}" 글 카드의 ${이름} 을(를) 찾지 못했다`);
  }

  async 본문누르기(글자: string): Promise<void> {
    const 줄 = await 줄찾기(this.driver, 글자, { 목록: 홈화면.목록 });
    const 본문 = await 줄.$$(앱id('text')).getElements();
    await (본문[0] ?? 줄).click();
  }

  async 머리누르기(글자: string, 대상: 카드머리): Promise<void> {
    await (await this.카드요소(글자, 머리id[대상], '위')).click();
  }

  async 추가옵션누르기(글자: string): Promise<void> {
    await this.머리누르기(글자, '추가 옵션');
    if (!(await 뜰때까지(this.driver, 'id=android:id/title', 10_000))) throw new Error(`"${글자}" 글 [추가 옵션]을 눌렀지만 메뉴가 안 떴다`);
  }

  async 머리보이나(글자: string, 대상: 카드머리): Promise<boolean> {
    try {
      return await (await this.카드요소(글자, 머리id[대상], '위')).isDisplayed();
    } catch (err) {
      if (못찾음인가(err)) return false;
      return 찾기오류다시던지기(err, '화면 요소 찾기');
    }
  }

  async 머리글읽기(글자: string, 대상: '표시이름' | '계정'): Promise<string> {
    return (await this.카드요소(글자, 머리id[대상], '위')).getText();
  }

  async 버튼누르기(글자: string, 버튼: 카드버튼): Promise<void> {
    await (await this.카드요소(글자, 버튼id[버튼], '아래')).click();
  }

  async 버튼길게누르기(글자: string, 버튼: 카드버튼): Promise<void> {
    const 요소 = await this.카드요소(글자, 버튼id[버튼], '아래');
    let 번째 = -1;
    let 센것 = 0;
    for (const 하나 of await this.driver.$$(앱id(버튼id[버튼])).getElements()) {
      if (하나.elementId === 요소.elementId) 번째 = 센것;
      센것 += 1;
    }
    if (번째 < 0) throw new Error(`"${글자}" 글 [${버튼}] 버튼을 화면에서 다시 찾지 못했다`);
    await 길게누르기(this.driver, `android=new UiSelector().resourceId("${꾸러미}:id/${버튼id[버튼]}").instance(${String(번째)})`, 1200);
    if (!(await 뜰때까지(this.driver, 'id=android:id/title', 10_000))) throw new Error(`"${글자}" 글 [${버튼}] 버튼을 길게 눌렀지만 메뉴가 안 떴다`);
  }

  async 버튼보이나(글자: string, 버튼: 카드버튼): Promise<boolean> {
    try {
      return await (await this.카드요소(글자, 버튼id[버튼], '아래')).isDisplayed();
    } catch (err) {
      if (못찾음인가(err)) return false;
      return 찾기오류다시던지기(err, '화면 요소 찾기');
    }
  }

  async 버튼선택됐나(글자: string, 버튼: 카드버튼): Promise<boolean> {
    return (await (await this.카드요소(글자, 버튼id[버튼], '아래')).getAttribute('selected')) === 'true';
  }

  async 버튼켜졌나(글자: string, 버튼: 카드버튼): Promise<boolean> {
    return (await (await this.카드요소(글자, 버튼id[버튼], '아래')).getAttribute('enabled')) === 'true';
  }

  async 반응수읽기(글자: string, 버튼: Exclude<카드버튼, '공유'>): Promise<string> {
    return (await this.카드요소(글자, 수id[버튼], '아래')).getText();
  }

  async 투표옵션누르기(글자: string, 순서: number): Promise<void> {
    await (await this.카드요소(글자, 'button', '아래', 순서)).click();
  }

  async 투표옵션선택됐나(글자: string, 순서: number): Promise<boolean> {
    const 옵션 = await this.카드요소(글자, 'button', '아래', 순서);
    return (await 옵션.getAttribute('selected')) === 'true' || (await 옵션.getAttribute('checked')) === 'true';
  }

  async 투표버튼켜졌나(글자: string): Promise<boolean> {
    return (await (await this.카드요소(글자, 'vote_btn', '아래')).getAttribute('enabled')) === 'true';
  }

  async 글보이나(글자: string): Promise<boolean> {
    return 보이나(this.driver, `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().textContains(${JSON.stringify(글자)}))`);
  }
}
