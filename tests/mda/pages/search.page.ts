import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 보이나, 칸비우기, 칸에적기, 키보드완료 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 목록안글자포함, 누르기, 글읽기 } from '../helpers/app.helper.js';
import { 부모안클래스 } from '../helpers/locator.helper.js';

export class 검색입력화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap';
  static readonly 입력칸 = 부모안클래스('toolbar', 'android.widget.EditText', 0);
  static readonly 모두지우기 = '~모두 지우기';
  static readonly 제안줄 = 앱id('title');
  static readonly 사람결과 = 앱id('username');
  static readonly 결과탭줄 = 앱id('search_tabbar');
  static readonly 프로필머리 = 앱id('profile_header');
  static readonly 위로 = '~상위 메뉴로 이동';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 검색입력화면.입력칸, 시간);
  }

  async 입력칸글읽기(): Promise<string> {
    return 글읽기(this.driver, 검색입력화면.입력칸);
  }

  async 검색어넣기(글: string): Promise<void> {
    await 칸에적기(await this.driver.$(검색입력화면.입력칸).getElement(), 글);
  }

  async 검색어비우기(): Promise<void> {
    await 칸비우기(await this.driver.$(검색입력화면.입력칸).getElement());
  }

  async 완료키누르기(): Promise<void> {
    await 키보드완료(this.driver);
    if (!(await 뜰때까지(this.driver, 검색입력화면.결과탭줄, 15_000))) throw new Error('검색어를 넣고 완료 키를 눌렀지만 검색 결과 화면이 안 떴다');
  }

  async 모두지우기보이나(시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 검색입력화면.모두지우기, 시간) : 보이나(this.driver, 검색입력화면.모두지우기);
  }

  async 제안줄들(시간 = 10_000): Promise<string[]> {
    await 뜰때까지(this.driver, 검색입력화면.제안줄, 시간);
    return 글자들(this.driver, 검색입력화면.제안줄);
  }

  async 제안줄보이나(글자: string, 시간 = 10_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 목록안글자포함(글자), 시간) : 보이나(this.driver, 목록안글자포함(글자));
  }

  async 제안줄누르기(글자: string): Promise<void> {
    await 누르기(this.driver, 목록안글자포함(글자));
  }

  async 사람결과들(시간 = 10_000): Promise<string[]> {
    await 뜰때까지(this.driver, 검색입력화면.사람결과, 시간);
    return 글자들(this.driver, 검색입력화면.사람결과);
  }

  async 사람결과누르기(아이디: string): Promise<void> {
    await 누르기(this.driver, 목록안글자(`@${아이디}`));
    if (!(await 뜰때까지(this.driver, 검색입력화면.프로필머리, 15_000))) throw new Error(`사람 결과 "@${아이디}"를 눌렀지만 프로필이 안 떴다`);
  }

  async 안내보이나(글자: string, 시간 = 10_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 목록안글자포함(글자, 'content_wrap'), 시간) : 보이나(this.driver, 목록안글자포함(글자, 'content_wrap'));
  }

  async 위뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 검색입력화면.위로);
  }
}
