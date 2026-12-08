import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 보이나 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 누르기, 글읽기 } from '../helpers/app.helper.js';
import { 부모안id } from '../helpers/locator.helper.js';

export type 결과탭 = '게시물' | '해시태그' | '사람';

export class 검색결과화면 {
  static readonly 주소 = 'app:.MainActivity/게시물';
  static readonly 탭줄 = 앱id('search_tabbar');
  static readonly 검색어 = 앱id('search_text');
  static readonly 빈안내 = 부모안id('search_fragment', 'empty_text');
  static readonly 사람결과 = 앱id('username');
  static readonly 프로필머리 = 앱id('profile_header');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 검색결과화면.탭줄, 시간);
  }

  async 검색어읽기(): Promise<string> {
    return 글읽기(this.driver, 검색결과화면.검색어);
  }

  async 탭보이나(탭: 결과탭, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, `~${탭}`, 시간);
  }

  async 탭누르기(탭: 결과탭): Promise<void> {
    await 누르기(this.driver, `~${탭}`);
  }

  async 탭선택됐나(탭: 결과탭): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, `~${탭}`, 10_000))) return false;
    return (await this.driver.$(`~${탭}`).getAttribute('selected')) === 'true';
  }

  async 빈안내보이나(시간 = 10_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 검색결과화면.빈안내, 시간) : 보이나(this.driver, 검색결과화면.빈안내);
  }

  async 빈안내읽기(): Promise<string> {
    return 글읽기(this.driver, 검색결과화면.빈안내);
  }

  async 사람결과들(시간 = 10_000): Promise<string[]> {
    await 뜰때까지(this.driver, 검색결과화면.사람결과, 시간);
    return 글자들(this.driver, 검색결과화면.사람결과);
  }

  async 결과줄보이나(글자: string, 시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록안글자(글자), 시간);
  }

  async 사람누르기(아이디: string): Promise<void> {
    await 누르기(this.driver, 목록안글자(`@${아이디}`));
    if (!(await 뜰때까지(this.driver, 검색결과화면.프로필머리, 15_000))) throw new Error(`사람 결과 "@${아이디}"를 눌렀지만 프로필이 안 떴다`);
  }
}
