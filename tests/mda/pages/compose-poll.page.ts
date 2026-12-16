import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 칸에적기 } from '@platform/kit/parts';

import { 글읽기, 길게눌러끌어놓기, 꾸러미, 누르기, 앱id } from '../helpers/app.helper.js';
import { 부모안글자들, 부모안순서 } from '../helpers/locator.helper.js';

const 옵션칸자식 = 'new UiSelector().className("android.widget.EditText")';
const 설문항목자식 = 'new UiSelector().className("android.widget.CheckedTextView")';

const 아래 = (부모: string, 자식: string): string =>
  `android=new UiSelector().resourceId("${꾸러미}:id/${부모}").childSelector(${자식})`;

export class 글쓰기투표 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/새 게시물';
  static readonly 투표추가 = '~투표 추가';
  static readonly 옵션추가 = '~투표 옵션 추가';
  static readonly 설문길이 = 앱id('poll_duration');
  static readonly 설문길이이름 = 아래('poll_duration', 'new UiSelector().className("android.widget.TextView").instance(0)');
  static readonly 설문길이값 = 앱id('poll_duration_value');
  static readonly 스타일 = 앱id('poll_style');
  static readonly 스타일이름 = 아래('poll_style', 'new UiSelector().className("android.widget.TextView").instance(0)');
  static readonly 설문길이항목들 = 'android=new UiSelector().resourceId("android:id/select_dialog_listview").childSelector(new UiSelector().className("android.widget.CheckedTextView"))';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 글쓰기투표.옵션추가, 시간);
  }

  async 켜기(): Promise<void> {
    await 누르기(this.driver, 글쓰기투표.투표추가);
    if (!(await this.떴나())) throw new Error('[투표 추가]를 눌렀지만 투표 옵션 입력칸이 안 떴다');
  }

  private 옵션칸(번호: number): string {
    return 아래('poll_options', `new UiSelector().className("android.widget.EditText").instance(${String(번호 - 1)})`);
  }

  private 손잡이(번호: number): string {
    return 아래('poll_options', `new UiSelector().resourceId("${꾸러미}:id/dragger_thingy").instance(${String(번호 - 1)})`);
  }

  async 옵션수(): Promise<number> {
    return (await 부모안글자들(this.driver, 'poll_options', 옵션칸자식)).length;
  }

  async 옵션넣기(번호: number, 글: string): Promise<void> {
    if (!(await 뜰때까지(this.driver, this.옵션칸(번호), 10_000))) throw new Error(`투표 옵션 ${String(번호)} 입력칸이 안 보인다`);
    await 칸에적기(await this.driver.$(this.옵션칸(번호)).getElement(), 글);
  }

  async 옵션읽기(번호: number): Promise<string> {
    return 글읽기(this.driver, this.옵션칸(번호));
  }

  async 옵션힌트읽기(번호: number): Promise<string> {
    if (!(await 뜰때까지(this.driver, this.옵션칸(번호), 10_000))) return '';
    return (await this.driver.$(this.옵션칸(번호)).getAttribute('hint')) ?? '';
  }

  async 옵션끌기(집을번호: number, 놓을번호: number): Promise<void> {
    if (!(await 뜰때까지(this.driver, this.손잡이(집을번호), 10_000))) throw new Error(`투표 옵션 ${String(집을번호)} 손잡이가 안 보인다`);
    await 길게눌러끌어놓기(this.driver, this.손잡이(집을번호), this.손잡이(놓을번호));
  }

  async 옵션추가보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 글쓰기투표.옵션추가, 10_000);
  }

  async 옵션추가누르기(): Promise<void> {
    await 누르기(this.driver, 글쓰기투표.옵션추가);
  }

  async 설문길이이름읽기(): Promise<string> {
    return 글읽기(this.driver, 글쓰기투표.설문길이이름);
  }

  async 설문길이값읽기(): Promise<string> {
    return 글읽기(this.driver, 글쓰기투표.설문길이값);
  }

  async 스타일이름읽기(): Promise<string> {
    return 글읽기(this.driver, 글쓰기투표.스타일이름);
  }

  async 설문길이메뉴열기(): Promise<void> {
    await 누르기(this.driver, 글쓰기투표.설문길이);
    if (!(await 뜰때까지(this.driver, 글쓰기투표.설문길이항목들, 10_000))) throw new Error('[설문 길이] 메뉴가 안 떴다');
  }

  async 설문길이항목들읽기(): Promise<string[]> {
    return 부모안글자들(this.driver, 'android:id/select_dialog_listview', 설문항목자식);
  }

  async 설문길이선택된항목읽기(): Promise<string> {
    for (let 번 = 0; 번 < 20; 번 += 1) {
      const 항목 = this.driver.$(부모안순서('android:id/select_dialog_listview', 설문항목자식, 번));
      if (!(await 항목.isExisting())) return '';
      if ((await 항목.getAttribute('checked')) === 'true') return 항목.getText();
    }
    return '';
  }

  async 스타일메뉴열기(): Promise<void> {
    await 누르기(this.driver, 글쓰기투표.스타일);
    if (!(await 뜰때까지(this.driver, 앱id('single_choice'), 10_000))) throw new Error('[스타일] 메뉴가 안 떴다');
  }

  async 스타일항목들읽기(): Promise<string[]> {
    const 항목 = (이름: string): string => 아래(이름, 'new UiSelector().className("android.widget.TextView")');
    return [await 글읽기(this.driver, 항목('single_choice')), await 글읽기(this.driver, 항목('multiple_choice'))];
  }
}
