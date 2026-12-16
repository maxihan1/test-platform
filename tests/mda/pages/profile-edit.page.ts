import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 목록안글자포함, 누르기, 글읽기 } from '../helpers/app.helper.js';

const 줄제목 = (순서: number): string =>
  `android=new UiSelector().resourceId("org.joinmastodon.android:id/list").childSelector(new UiSelector().resourceId("org.joinmastodon.android:id/title").instance(${String(순서)}))`;
const 줄부제 = (순서: number): string =>
  `android=new UiSelector().resourceId("org.joinmastodon.android:id/list").childSelector(new UiSelector().resourceId("org.joinmastodon.android:id/subtitle").instance(${String(순서)}))`;

export class 프로필편집화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/프로필 편집';
  static readonly 제목 = 목록안글자('프로필 편집', 'toolbar');
  static readonly 헤더이미지 = '~헤더 이미지';
  static readonly 아바타 = '~프로필 이미지';
  static readonly 표시이름줄 = 목록안글자('Display name');
  static readonly 표시이름 = 줄부제(0);
  static readonly 자기소개줄 = 줄제목(1);
  static readonly 항목줄 = 목록안글자포함('Custom fields');
  static readonly 해시태그줄 = 목록안글자포함('Featured hashtags');
  static readonly 탭설정줄 = 목록안글자('Profile tab settings');
  static readonly 입력칸 = 앱id('edit');
  static readonly 위로 = '~상위 메뉴로 이동';
  static readonly 확인창제목 = 'android=new UiSelector().resourceId("android:id/topPanel").childSelector(new UiSelector().resourceId("org.joinmastodon.android:id/title"))';
  static readonly 확인창취소 = 'id=android:id/button2';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필편집화면.제목, 시간);
  }

  async 헤더이미지누르기(): Promise<void> {
    await 누르기(this.driver, 프로필편집화면.헤더이미지);
  }

  async 아바타누르기(): Promise<void> {
    await 누르기(this.driver, 프로필편집화면.아바타);
  }

  async 표시이름읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필편집화면.표시이름);
  }

  async 자기소개줄제목읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필편집화면.자기소개줄);
  }

  async 항목줄제목읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필편집화면.항목줄);
  }

  async 해시태그줄제목읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필편집화면.해시태그줄);
  }

  async 표시이름줄누르기(): Promise<void> {
    await 누르기(this.driver, 프로필편집화면.표시이름줄);
    if (!(await 뜰때까지(this.driver, 목록안글자('Edit display name', 'toolbar'), 10_000))) throw new Error('[Display name] 줄을 눌렀지만 표시 이름 편집 화면이 안 떴다');
  }

  async 자기소개줄누르기(): Promise<void> {
    await 누르기(this.driver, 프로필편집화면.자기소개줄);
    if (!(await 뜰때까지(this.driver, 프로필편집화면.입력칸, 10_000))) throw new Error('자기소개 줄을 눌렀지만 입력칸이 안 떴다');
  }

  async 항목줄누르기(): Promise<void> {
    await 누르기(this.driver, 프로필편집화면.항목줄);
    if (!(await 뜰때까지(this.driver, 목록안글자('Custom fields', 'toolbar'), 10_000))) throw new Error('[Custom fields] 줄을 눌렀지만 프로필 항목 화면이 안 떴다');
  }

  async 해시태그줄누르기(): Promise<void> {
    await 누르기(this.driver, 프로필편집화면.해시태그줄);
    if (!(await 뜰때까지(this.driver, 목록안글자('Featured hashtags', 'toolbar'), 10_000))) throw new Error('[Featured hashtags] 줄을 눌렀지만 소개 해시태그 화면이 안 떴다');
  }

  async 탭설정줄누르기(): Promise<void> {
    await 누르기(this.driver, 프로필편집화면.탭설정줄);
    if (!(await 뜰때까지(this.driver, 목록안글자('Profile tab settings', 'toolbar'), 10_000))) throw new Error('[Profile tab settings] 줄을 눌렀지만 탭 설정 화면이 안 떴다');
  }

  async 닫기(): Promise<void> {
    await 누르기(this.driver, 프로필편집화면.위로);
  }

  async 확인창제목읽기(시간 = 10_000): Promise<string> {
    return 글읽기(this.driver, 프로필편집화면.확인창제목, 시간);
  }

  async 확인창취소누르기(): Promise<void> {
    await 누르기(this.driver, 프로필편집화면.확인창취소);
  }
}
