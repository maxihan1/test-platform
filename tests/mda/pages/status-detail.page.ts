import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 요소안에서밀기 } from '@platform/kit/parts';

import { 글읽기, 꾸러미, 누르기, 목록안글자, 앱id } from '../helpers/app.helper.js';
import { 부모안글자들 } from '../helpers/locator.helper.js';
import { 글카드요소 } from '../helpers/timeline.helper.js';
import { 글쓰기화면 } from './compose.page.js';

export type 푸터칸 = '시간' | '날짜' | '앱이름' | '부스트' | '인용' | '좋아요';

const 푸터id: Record<푸터칸, string> = {
  시간: 'time',
  날짜: 'date',
  앱이름: 'app_name',
  부스트: 'reblogs',
  인용: 'quotes',
  좋아요: 'favorites',
};

const 목록안 = (자식: string): string => `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(${자식})`;

export class 글상세화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/Display name_t 님의 게시물';
  static readonly 답장막대 = 앱id('reply_button');
  static readonly 답장막대글 = 앱id('reply_btn_text');
  static readonly 목록 = 앱id('list');
  static readonly 제목 = `android=new UiSelector().resourceId("${꾸러미}:id/toolbar").childSelector(new UiSelector().className("android.widget.TextView"))`;
  static readonly 본문들 = 목록안(`new UiSelector().resourceId("${꾸러미}:id/text")`);
  static readonly 메뉴항목들 = 'id=android:id/title';
  static readonly 시트항목들 = 목록안(`new UiSelector().resourceId("${꾸러미}:id/title")`);
  static readonly 투표버튼 = 앱id('vote_btn');
  static readonly 재생버튼 = 목록안(`new UiSelector().resourceId("${꾸러미}:id/play_pause_btn")`);
  static readonly 사전시트확인 = 앱id('btn_got_it');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 글상세화면.답장막대, 시간);
  }

  async 제목읽기(): Promise<string> {
    return 글읽기(this.driver, 글상세화면.제목);
  }

  async 본문들읽기(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 글상세화면.본문들, 15_000))) return [];
    return 부모안글자들(this.driver, 'list', `new UiSelector().resourceId("${꾸러미}:id/text")`);
  }

  async 추가옵션누르기(글자: string): Promise<void> {
    await (await 글카드요소(this.driver, 글자, 'more', '위')).click();
    if (!(await 뜰때까지(this.driver, 글상세화면.메뉴항목들, 10_000))) throw new Error(`"${글자}" 글 [추가 옵션] 메뉴가 안 떴다`);
  }

  async 메뉴항목들읽기(): Promise<string[]> {
    return 글자들(this.driver, 글상세화면.메뉴항목들);
  }

  async 메뉴항목누르기(이름: string): Promise<void> {
    await 누르기(this.driver, `android=new UiSelector().className("android.widget.TextView").text(${JSON.stringify(이름)})`);
  }

  async 수정열기(글자: string): Promise<void> {
    await this.추가옵션누르기(글자);
    await this.메뉴항목누르기('수정');
    if (!(await new 글쓰기화면(this.driver).떴나())) throw new Error('[수정]을 눌렀지만 [게시물 편집] 화면이 안 떴다');
  }

  async 부스트누르기(글자: string): Promise<void> {
    await (await 글카드요소(this.driver, 글자, 'boost_btn', '아래')).click();
  }

  async 부스트켜졌나(글자: string): Promise<boolean> {
    return (await (await 글카드요소(this.driver, 글자, 'boost_btn', '아래')).getAttribute('enabled')) === 'true';
  }

  async 부스트시트항목들읽기(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 글상세화면.시트항목들, 10_000))) return [];
    return 부모안글자들(this.driver, 'list', `new UiSelector().resourceId("${꾸러미}:id/title")`);
  }

  async 인용하기누르기(): Promise<void> {
    await 누르기(this.driver, 목록안글자('인용하기'));
  }

  async 인용열기(글자: string): Promise<void> {
    await this.부스트누르기(글자);
    await this.인용하기누르기();
    if (!(await new 글쓰기화면(this.driver).떴나())) throw new Error('[인용하기]를 눌렀지만 [새 게시물] 화면이 안 떴다');
  }

  async 답장누르기(글자: string): Promise<void> {
    await (await 글카드요소(this.driver, 글자, 'reply_btn', '아래')).click();
  }

  async 답장사전시트넘기기(시간 = 3_000): Promise<void> {
    if (await 뜰때까지(this.driver, 글상세화면.사전시트확인, 시간)) await 누르기(this.driver, 글상세화면.사전시트확인);
  }

  async 답장막대글읽기(): Promise<string> {
    return 글읽기(this.driver, 글상세화면.답장막대글);
  }

  async 답장막대누르기(): Promise<void> {
    await 누르기(this.driver, 글상세화면.답장막대);
  }

  async 푸터읽기(칸: 푸터칸): Promise<string> {
    return 글읽기(this.driver, 앱id(푸터id[칸]));
  }

  async 푸터누르기(칸: '부스트' | '인용' | '좋아요'): Promise<void> {
    await 누르기(this.driver, 앱id(푸터id[칸]));
  }

  async 당겨새로고침(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 글상세화면.목록, 10_000))) throw new Error('글 상세 목록이 안 보인다');
    await 요소안에서밀기(this.driver, 글상세화면.목록, '아래');
  }

  async 사진누르기(설명: string): Promise<void> {
    await 누르기(this.driver, `~${설명}`);
    if (!(await 뜰때까지(this.driver, 앱id('photo_viewer_overlay'), 15_000))) throw new Error(`"${설명}" 사진을 눌렀지만 미디어 뷰어가 안 떴다`);
  }

  private 투표옵션(번호: number): string {
    return 목록안(`new UiSelector().resourceId("${꾸러미}:id/button").instance(${String(번호 - 1)})`);
  }

  async 투표옵션누르기(번호: number): Promise<void> {
    await 누르기(this.driver, this.투표옵션(번호));
  }

  async 투표옵션선택됐나(번호: number): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, this.투표옵션(번호), 10_000))) return false;
    const 칸 = this.driver.$(this.투표옵션(번호));
    return (await 칸.getAttribute('selected')) === 'true' || (await 칸.getAttribute('checked')) === 'true';
  }

  async 투표버튼켜졌나(): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, 글상세화면.투표버튼, 10_000))) throw new Error(`버튼 · 스위치가 안 보여 켜짐을 읽을 수 없다 — ${글상세화면.투표버튼}`);
    return (await this.driver.$(글상세화면.투표버튼).getAttribute('enabled')) === 'true';
  }

  async 재생버튼누르기(): Promise<void> {
    await 누르기(this.driver, 글상세화면.재생버튼);
  }
}
