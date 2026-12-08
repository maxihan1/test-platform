import type { AppDriver } from '@platform/kit/app';
import { 길게누르기, 뜰때까지 } from '@platform/kit/parts';

import { 꾸러미, 누르기 } from '../helpers/app.helper.js';
import { 부모안글자들 } from '../helpers/locator.helper.js';
import { 사진선택기떴나, 파일선택기떴나, 파일선택기에서고르기 } from '../helpers/picker.helper.js';

const 첨부안 = (자식: string): string =>
  `android=new UiSelector().resourceId("${꾸러미}:id/attachments").childSelector(${자식})`;
const 첨부칸 = (이름: string, 번호?: number): string =>
  첨부안(`new UiSelector().resourceId("${꾸러미}:id/${이름}")${번호 === undefined ? '' : `.instance(${String(번호 - 1)})`}`);

export class 글쓰기첨부 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/새 게시물';
  static readonly 미디어추가 = '~미디어 추가';
  static readonly 제거들 = 첨부칸('delete');
  static readonly 재시도 = 첨부칸('edit');

  constructor(private readonly driver: AppDriver) {}

  async 사진선택기열기(): Promise<void> {
    await 누르기(this.driver, 글쓰기첨부.미디어추가);
    if (!(await 사진선택기떴나(this.driver))) throw new Error('[미디어 추가]를 눌렀지만 시스템 사진 선택기가 안 떴다');
  }

  async 파일선택기열기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 글쓰기첨부.미디어추가, 10_000))) throw new Error('[미디어 추가] 버튼이 안 보인다');
    await 길게누르기(this.driver, 글쓰기첨부.미디어추가);
    if (!(await 파일선택기떴나(this.driver))) throw new Error('[미디어 추가]를 길게 눌렀지만 파일 선택기가 안 떴다');
  }

  async 파일로첨부(이름: string): Promise<void> {
    await this.파일선택기열기();
    await 파일선택기에서고르기(this.driver, 이름);
  }

  private async 키보드내리기(): Promise<void> {
    if (await this.driver.isKeyboardShown()) await this.driver.hideKeyboard();
  }

  async 조각수(): Promise<number> {
    return (await this.제목들읽기()).length;
  }

  async 조각기다리기(개수: number, 시간 = 30_000): Promise<boolean> {
    return 뜰때까지(this.driver, 첨부칸('title', 개수), 시간);
  }

  async 제목들읽기(): Promise<string[]> {
    return 부모안글자들(this.driver, 'attachments', `new UiSelector().resourceId("${꾸러미}:id/title")`);
  }

  async 부제들읽기(): Promise<string[]> {
    await this.키보드내리기();
    return 부모안글자들(this.driver, 'attachments', `new UiSelector().resourceId("${꾸러미}:id/subtitle")`);
  }

  async 제거보이나(): Promise<boolean> {
    await this.키보드내리기();
    return 뜰때까지(this.driver, 글쓰기첨부.제거들, 10_000);
  }

  async 제거누르기(번호 = 1): Promise<void> {
    await 누르기(this.driver, 첨부칸('delete', 번호));
  }

  async 대체텍스트추가누르기(번호 = 1): Promise<void> {
    await this.키보드내리기();
    await 누르기(this.driver, 첨부칸('edit', 번호));
  }

  async 재시도보이나(시간 = 5_000): Promise<boolean> {
    await this.키보드내리기();
    if (!(await this.제목들읽기()).includes('업로드 실패')) return false;
    return 뜰때까지(this.driver, 글쓰기첨부.재시도, 시간);
  }
}
