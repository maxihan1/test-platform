import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 두번누르기, 보이나, 사라질때까지, 칸비우기, 칸에적기 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 목록안글자포함, 누르기, 글읽기 } from '../helpers/app.helper.js';
import { 부모안id, 부모안클래스 } from '../helpers/locator.helper.js';

export class 목록편집화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap';
  static readonly 화면제목 = 부모안클래스('toolbar', 'android.widget.TextView', 0);
  static readonly 단계글 = 부모안클래스('toolbar', 'android.widget.TextView', 1);
  static readonly 이름칸 = 앱id('edit');
  static readonly 답장선택 = 앱id('spinner');
  static readonly 답장선택글 = 부모안id('spinner', 'android:id/text1');
  static readonly 숨기기스위치 = 부모안클래스('list', 'android.widget.Switch', 0);
  static readonly 만들기버튼 = 앱id('btn_next');
  static readonly 답장대상항목 = 'android=new UiSelector().resourceId("android:id/text1").clickable(true)';
  static readonly 구성원줄 = 목록안글자('리스트 구성원');
  static readonly 옵션더보기 = '~옵션 더보기';
  static readonly 위로 = '~상위 메뉴로 이동';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록편집화면.답장선택, 시간);
  }

  async 화면제목읽기(): Promise<string> {
    return 글읽기(this.driver, 목록편집화면.화면제목);
  }

  async 단계읽기(): Promise<string> {
    return 글읽기(this.driver, 목록편집화면.단계글);
  }

  async 이름칸보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록편집화면.이름칸, 시간);
  }

  async 이름넣기(값: string): Promise<void> {
    await 칸에적기(await this.driver.$(목록편집화면.이름칸).getElement(), 값);
  }

  async 이름비우기(): Promise<void> {
    await 칸비우기(await this.driver.$(목록편집화면.이름칸).getElement());
  }

  async 이름읽기(): Promise<string> {
    return 글읽기(this.driver, 목록편집화면.이름칸);
  }

  async 답장선택보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록편집화면.답장선택, 시간);
  }

  async 답장선택읽기(): Promise<string> {
    return 글읽기(this.driver, 목록편집화면.답장선택글);
  }

  async 답장선택누르기(): Promise<void> {
    await 누르기(this.driver, 목록편집화면.답장선택);
  }

  async 숨기기스위치보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록편집화면.숨기기스위치, 시간);
  }

  async 만들기보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록편집화면.만들기버튼, 시간);
  }

  async 만들기누르기(): Promise<void> {
    await 누르기(this.driver, 목록편집화면.만들기버튼);
  }

  async 만들기두번누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 목록편집화면.만들기버튼, 10_000))) throw new Error('목록 만들기 [만들기] 버튼이 안 보인다');
    await 두번누르기(await this.driver.$(목록편집화면.만들기버튼).getElement());
  }

  async 안내보이나(글자: string, 시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 목록안글자포함(글자), 시간) : 보이나(this.driver, 목록안글자포함(글자));
  }

  async 답장대상들(시간 = 5_000): Promise<string[]> {
    await 뜰때까지(this.driver, 목록편집화면.답장대상항목, 시간);
    return 글자들(this.driver, 목록편집화면.답장대상항목);
  }

  async 답장대상고르기(글자: string): Promise<void> {
    await 누르기(this.driver, `android=new UiSelector().resourceId("android:id/text1").clickable(true).text(${JSON.stringify(글자)})`);
    await 사라질때까지(this.driver, 목록편집화면.답장대상항목, 5_000);
  }

  async 구성원줄보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록편집화면.구성원줄, 시간);
  }

  async 구성원줄누르기(): Promise<void> {
    await 누르기(this.driver, 목록편집화면.구성원줄);
    if (!(await 뜰때까지(this.driver, 목록안글자('리스트 구성원', 'toolbar'), 10_000))) throw new Error('[리스트 구성원] 줄을 눌렀지만 구성원 화면이 안 떴다');
  }

  async 옵션더보기누르기(): Promise<void> {
    await 누르기(this.driver, 목록편집화면.옵션더보기);
  }

  async 위뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 목록편집화면.위로);
  }
}
