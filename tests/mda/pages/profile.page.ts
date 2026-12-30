import type { AppDriver } from '@platform/kit/app';
import { 될때까지, 뜰때까지, 먼저뜨는것, 보이나, 요소안에서밀기, 줄찾기, type 앱요소 } from '@platform/kit/parts';

import { 하단탭 } from '../components/tabbar.component.js';
import { 앱id, 목록안글자, 목록안글자포함, 누르기, 글읽기, 밀며보일때까지 } from '../helpers/app.helper.js';
import { 메뉴항목, 부모안id } from '../helpers/locator.helper.js';

export type 프로필탭 = '타임라인' | '미디어' | '추천';

const 숫자로 = (글: string): number => Number(글.replace(/[^0-9]/g, ''));

export class 프로필화면 {
  static readonly 주소 = 'app:.MainActivity/타임라인';
  static readonly 머리 = 앱id('profile_header');
  static readonly 헤더이미지 = '~헤더 이미지';
  static readonly 아바타 = '~프로필 이미지';
  static readonly 표시이름 = 부모안id('profile_header', 'name');
  static readonly 계정이름 = 앱id('username');
  static readonly 팔로워버튼 = 앱id('followers_btn');
  static readonly 팔로워수 = 앱id('followers_count');
  static readonly 팔로잉버튼 = 앱id('following_btn');
  static readonly 팔로잉수 = 앱id('following_count');
  static readonly 게시물수 = 앱id('posts_count');
  static readonly 가입일 = 앱id('join_date');
  static readonly 동작버튼 = 앱id('profile_action_btn');
  static readonly 알림종 = 앱id('notifications_btn');
  static readonly 추가옵션 = 앱id('options_btn');
  static readonly 아는팔로워 = 앱id('familiar_followers');
  static readonly 아는팔로워글 = 앱id('familiar_followers_label');
  static readonly 자기소개 = 앱id('bio');
  static readonly 항목들 = 앱id('fields');
  static readonly 항목더보기 = 앱id('value_ellipsis');
  static readonly 스크롤 = 앱id('scroller');
  static readonly 필터머리 = 앱id('filter_title');
  static readonly 필터버튼 = 앱id('filter_button');
  static readonly 고정배지 = 앱id('badge');
  static readonly 배지줄 = 앱id('badges');
  static readonly 뒤로 = '~뒤로 가기';

  readonly 탭바: 하단탭;

  constructor(private readonly driver: AppDriver) {
    this.탭바 = new 하단탭(driver);
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필화면.머리, 시간);
  }

  async 내프로필열기(): Promise<void> {
    await this.탭바.누르기('프로필');
    if (await this.떴나(5_000)) return;
    if ((await 뜰때까지(this.driver, 프로필화면.스크롤, 10_000)) && (await 밀며보일때까지(this.driver, 'scroller', 프로필화면.머리, 10, '아래'))) return;
    throw new Error('하단 [프로필] 탭을 누르고 맨 위로 밀었지만 프로필 머리가 안 보인다');
  }

  async 헤더이미지보이나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필화면.헤더이미지, 시간);
  }

  async 아바타보이나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필화면.아바타, 시간);
  }

  async 표시이름읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필화면.표시이름);
  }

  async 계정이름읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필화면.계정이름);
  }

  async 머리에글자보이나(글자: string, 시간 = 5_000): Promise<boolean> {
    const 후보 = { 머리: 목록안글자포함(글자, 'profile_header'), 배지: 목록안글자포함(글자, 'badges') };
    if (시간 > 0) return (await 먼저뜨는것(this.driver, 후보, 시간)) !== undefined;
    return (await 보이나(this.driver, 후보.머리)) || (await 보이나(this.driver, 후보.배지));
  }

  async 팔로워수읽기(): Promise<number> {
    return 숫자로(await 글읽기(this.driver, 프로필화면.팔로워수));
  }

  async 팔로잉수읽기(): Promise<number> {
    return 숫자로(await 글읽기(this.driver, 프로필화면.팔로잉수));
  }

  async 게시물수읽기(): Promise<number> {
    return 숫자로(await 글읽기(this.driver, 프로필화면.게시물수));
  }

  async 숫자칸보이나(칸: '팔로워' | '팔로잉' | '게시물', 시간 = 10_000): Promise<boolean> {
    const 주소 = { 팔로워: 프로필화면.팔로워수, 팔로잉: 프로필화면.팔로잉수, 게시물: 프로필화면.게시물수 }[칸];
    return 뜰때까지(this.driver, 주소, 시간);
  }

  async 가입일읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필화면.가입일);
  }

  async 팔로워누르기(): Promise<void> {
    await 누르기(this.driver, 프로필화면.팔로워버튼);
  }

  async 팔로잉누르기(): Promise<void> {
    await 누르기(this.driver, 프로필화면.팔로잉버튼);
  }

  async 동작버튼글읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필화면.동작버튼);
  }

  async 동작버튼켜졌나(): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, 프로필화면.동작버튼, 10_000))) throw new Error(`버튼 · 스위치가 안 보여 켜짐을 읽을 수 없다 — ${프로필화면.동작버튼}`);
    return (await this.driver.$(프로필화면.동작버튼).getAttribute('enabled')) === 'true';
  }

  async 동작버튼누르기(): Promise<void> {
    await 누르기(this.driver, 프로필화면.동작버튼);
  }

  async 동작버튼글바뀔때까지(이전: string, 시간 = 10_000): Promise<string> {
    let 글 = 이전;
    await 될때까지(
      this.driver,
      async () => {
        글 = (await 보이나(this.driver, 프로필화면.동작버튼)) ? await this.driver.$(프로필화면.동작버튼).getText() : '';
        return 글 !== '' && 글 !== 이전;
      },
      시간,
    );
    return 글;
  }

  async 알림종보이나(시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 프로필화면.알림종, 시간) : 보이나(this.driver, 프로필화면.알림종);
  }

  async 알림종설명읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 프로필화면.알림종, 10_000))) return '';
    return (await this.driver.$(프로필화면.알림종).getAttribute('content-desc')) ?? '';
  }

  async 알림종누르기(): Promise<void> {
    await 누르기(this.driver, 프로필화면.알림종);
  }

  async 추가옵션누르기(): Promise<void> {
    await 누르기(this.driver, 프로필화면.추가옵션);
    if (!(await 뜰때까지(this.driver, 메뉴항목('공유'), 10_000))) throw new Error('프로필 [추가 옵션]을 눌렀지만 메뉴가 안 떴다');
  }

  async 아는팔로워글읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필화면.아는팔로워글);
  }

  async 아는팔로워누르기(): Promise<void> {
    await 누르기(this.driver, 프로필화면.아는팔로워);
  }

  async 자기소개읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필화면.자기소개);
  }

  async 항목칸보이나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필화면.항목들, 시간);
  }

  async 항목누르기(제목: string): Promise<void> {
    const 제목주소 = 목록안글자(제목, 'fields');
    if (!(await 뜰때까지(this.driver, 제목주소, 15_000))) throw new Error(`프로필 항목 "${제목}" 이 15000ms 안에 안 보인다`);
    const 제목칸 = await this.driver.$(제목주소).getElement();
    const 자리 = await 제목칸.getLocation();
    for (const 더보기 of await this.driver.$$(프로필화면.항목더보기).getElements()) {
      const 그자리 = await 더보기.getLocation();
      if (그자리.y >= 자리.y && 그자리.y - 자리.y < 150 && 그자리.x >= 자리.x) {
        await 더보기.click();
        return;
      }
    }
    await 제목칸.click();
  }

  async 탭보이나(탭: 프로필탭, 시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, `~${탭}`, 시간) : 보이나(this.driver, `~${탭}`);
  }

  async 탭누르기(탭: 프로필탭): Promise<void> {
    await 누르기(this.driver, `~${탭}`);
  }

  async 탭선택됐나(탭: 프로필탭): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, `~${탭}`, 10_000))) return false;
    return (await this.driver.$(`~${탭}`).getAttribute('selected')) === 'true';
  }

  async 필터머리까지굴리기(): Promise<void> {
    if (await 밀며보일때까지(this.driver, 'scroller', 프로필화면.필터머리, 4)) return;
    if (await 밀며보일때까지(this.driver, 'list', 프로필화면.필터머리, 6, '아래')) return;
    throw new Error('프로필 타임라인 머리(filter_title)까지 굴렸지만 안 보인다');
  }

  async 필터머리읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필화면.필터머리);
  }

  async 필터버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필화면.필터버튼, 시간);
  }

  async 필터버튼누르기(): Promise<void> {
    await 누르기(this.driver, 프로필화면.필터버튼);
  }

  async 해시태그칩누르기(태그: string): Promise<void> {
    await 누르기(this.driver, 목록안글자(태그, 'hashtags'));
  }

  async 글줄찾기(글자: string): Promise<앱요소> {
    return 줄찾기(this.driver, 글자, { 목록: 'list' });
  }

  async 고정배지읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필화면.고정배지);
  }

  async 당겨새로고침(): Promise<void> {
    if (!(await 밀며보일때까지(this.driver, 'scroller', 앱id('profile_header'), 10, '아래'))) throw new Error('프로필을 맨 위로 밀었지만 머리(profile_header)가 안 보인다');
    await 요소안에서밀기(this.driver, 프로필화면.스크롤, '아래');
    if (!(await this.떴나())) throw new Error('프로필을 당겨 새로고침한 뒤 머리가 안 보인다');
  }

  async 뒤로가기(): Promise<void> {
    await 누르기(this.driver, 프로필화면.뒤로);
  }
}
