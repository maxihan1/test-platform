import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 보이나, 요소안에서밀기 } from '@platform/kit/parts';

import { 하단탭 } from '../components/tabbar.component.js';
import { 앱id, 누르기, 글읽기 } from '../helpers/app.helper.js';
import { 부모안id, 부모안클래스 } from '../helpers/locator.helper.js';

export type 둘러보기탭 = '게시물' | '해시태그' | '소식' | '추천';

export class 둘러보기화면 {
  static readonly 주소 = 'app:.MainActivity/게시물';
  static readonly 탭자리 = 부모안id('discover_content', 'pager');
  static readonly 검색창 = 앱id('search_text');
  static readonly QR버튼 = 앱id('search_scan_qr');
  static readonly 안내글 = 앱id('banner_text');
  static readonly 빈안내 = 앱id('empty_text');
  static readonly 검색입력칸 = 부모안클래스('toolbar', 'android.widget.EditText', 0);

  readonly 탭바: 하단탭;

  constructor(private readonly driver: AppDriver) {
    this.탭바 = new 하단탭(driver);
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 둘러보기화면.탭자리, 시간);
  }

  async 열기(): Promise<void> {
    await this.탭바.누르기('검색');
    if (!(await this.떴나())) throw new Error('하단 [둘러보기] 탭을 눌렀지만 둘러보기 화면이 안 떴다');
  }

  async 검색창보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 둘러보기화면.검색창, 시간);
  }

  async 검색창글읽기(): Promise<string> {
    return 글읽기(this.driver, 둘러보기화면.검색창);
  }

  async 검색창누르기(): Promise<void> {
    await 누르기(this.driver, 둘러보기화면.검색창);
    if (!(await 뜰때까지(this.driver, 둘러보기화면.검색입력칸, 10_000))) throw new Error('검색창을 눌렀지만 검색 입력칸이 안 떴다');
  }

  async QR보이나(시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 둘러보기화면.QR버튼, 시간) : 보이나(this.driver, 둘러보기화면.QR버튼);
  }

  async QR누르기(): Promise<void> {
    await 누르기(this.driver, 둘러보기화면.QR버튼);
  }

  async 탭보이나(탭: 둘러보기탭, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, `~${탭}`, 시간);
  }

  async 탭누르기(탭: 둘러보기탭): Promise<void> {
    await 누르기(this.driver, `~${탭}`);
  }

  async 탭선택됐나(탭: 둘러보기탭): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, `~${탭}`, 10_000))) return false;
    return (await this.driver.$(`~${탭}`).getAttribute('selected')) === 'true';
  }

  async 안내글들(시간 = 10_000): Promise<string[]> {
    await 뜰때까지(this.driver, 둘러보기화면.안내글, 시간);
    return 글자들(this.driver, 둘러보기화면.안내글);
  }

  async 빈안내들(시간 = 10_000): Promise<string[]> {
    await 뜰때까지(this.driver, 둘러보기화면.빈안내, 시간);
    return 글자들(this.driver, 둘러보기화면.빈안내);
  }

  async 안내글보이나(): Promise<boolean> {
    return 보이나(this.driver, 둘러보기화면.안내글);
  }

  async 게시물목록굴려안내숨기기(최대 = 5): Promise<boolean> {
    const 목록 = 부모안id('discover_posts', 'list');
    for (let i = 0; i < 최대; i++) {
      if (!(await this.안내글보이나())) return true;
      await 요소안에서밀기(this.driver, (await 보이나(this.driver, 목록)) ? 목록 : 둘러보기화면.탭자리, '위');
    }
    return !(await this.안내글보이나());
  }

  async 목록아래로굴리기(): Promise<void> {
    await 요소안에서밀기(this.driver, 둘러보기화면.탭자리, '위');
  }
}
