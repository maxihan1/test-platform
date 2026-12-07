import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 신고상세화면 {
  static readonly 주소 = '/admin/reports/:번호';

  readonly 틀: 관리틀;
  readonly 나에게할당하기: Locator;
  readonly 오류: 오류화면;
  readonly 해결로표시: Locator;
  readonly 조치해결로표시: Locator;
  readonly 미해결로표시: Locator;
  readonly 할당해제: Locator;
  readonly 카테고리제목: Locator;
  readonly 게시물묶음: Locator;
  readonly 게시물체크박스: Locator;
  readonly 신고에더추가하기: Locator;
  readonly 신고에서제거: Locator;
  readonly 신고된컨텐츠제목: Locator;
  readonly 작업으로건너뛰기: Locator;
  readonly 컨텐츠삭제: Locator;
  readonly 제한: Locator;
  readonly 정지: Locator;
  readonly 사용자지정: Locator;
  readonly 민감함으로설정: Locator;
  readonly 감사로그제목: Locator;
  readonly 참고사항칸: Locator;
  readonly 참고사항추가: Locator;
  readonly 참고사항기재및종결: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.나에게할당하기 = this.틀.본문.getByRole('link', { name: '나에게 할당하기', exact: true });
    this.오류 = new 오류화면(page);
    this.해결로표시 = this.틀.본문.getByRole('link', { name: '해결로 표시', exact: true }).first();
    this.조치해결로표시 = this.틀.본문.getByRole('link', { name: '해결로 표시', exact: true }).last();
    this.미해결로표시 = this.틀.본문.getByRole('link', { name: '미해결로 표시', exact: true });
    this.할당해제 = this.틀.본문.getByRole('link', { name: '할당 해제', exact: true });
    this.카테고리제목 = this.틀.본문.getByRole('heading', { name: '카테고리', exact: true });
    this.게시물묶음 = this.틀.본문.getByRole('group').filter({ hasText: /^\s*게시물 \(/ });
    this.게시물체크박스 = this.게시물묶음.getByRole('checkbox');
    this.신고에더추가하기 = this.게시물묶음.getByRole('link', { name: '신고에 더 추가하기' });
    this.신고에서제거 = this.게시물묶음.getByRole('button', { name: '신고에서 제거' });
    this.신고된컨텐츠제목 = this.틀.본문.getByRole('heading', { name: /신고된 컨텐츠/ });
    this.작업으로건너뛰기 = this.신고된컨텐츠제목.getByRole('link', { name: '작업으로 건너뛰기' });
    this.컨텐츠삭제 = this.틀.본문.getByRole('button', { name: '컨텐츠 삭제', exact: true });
    this.제한 = this.틀.본문.getByRole('button', { name: '제한', exact: true });
    this.정지 = this.틀.본문.getByRole('button', { name: '정지', exact: true });
    this.사용자지정 = this.틀.본문.getByRole('link', { name: '사용자 지정', exact: true });
    this.민감함으로설정 = this.틀.본문.getByRole('button', { name: '민감함으로 설정', exact: true });
    this.감사로그제목 = this.틀.본문.getByRole('heading', { name: '감사 로그', exact: true });
    this.참고사항칸 = this.틀.본문.getByRole('textbox', { name: '어떤 대응을 했는지 설명 또는 그 밖의 관련된 갱신 사항들' });
    this.참고사항추가 = this.틀.본문.getByRole('button', { name: '참고사항 추가', exact: true });
    this.참고사항기재및종결 = this.틀.본문.getByRole('button', { name: '참고사항 기재 및 종결', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(신고상세화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  async 서버정보까지열기(번호: string): Promise<void> {
    const 서버정보 = this.page.waitForResponse((응답) => 응답.url().includes('/api/v2/instance'));
    await this.page.goto(신고상세화면.주소.replace(':번호', 번호));
    await 서버정보;
    await this.틀.제목.waitFor();
    await this.카테고리('기타').waitFor();
  }

  async 카테고리꺼짐(이름: string): Promise<boolean> {
    return this.카테고리(이름).evaluate((칸) => 칸.classList.contains('disabled') || 칸.getAttribute('aria-disabled') === 'true');
  }

  async 열기상태(번호: string): Promise<number> {
    const 응답 = await this.page.goto(신고상세화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
    return 응답?.status() ?? 0;
  }

  글자(글: string): Locator {
    return this.틀.본문.getByText(글).first();
  }

  항목이름(이름: string): Locator {
    return this.틀.본문.getByText(이름, { exact: true });
  }

  async 항목값(이름: string): Promise<string> {
    return this.항목이름(이름).first().evaluate((글자) => {
      const 칸 = 글자.parentElement?.parentElement ?? 글자;
      return (칸.textContent ?? '').replace(글자.textContent ?? '', '').replace(/\s+/g, ' ').trim();
    });
  }

  카테고리(이름: string): Locator {
    return this.틀.본문.getByRole('button', { name: new RegExp(`^${이름}`) }).first();
  }

  규칙체크박스(글: string): Locator {
    return this.틀.본문.getByRole('button', { name: 글, exact: true });
  }

  참고사항삭제링크들(): Locator {
    return this.틀.본문.getByRole('link', { name: '삭제', exact: true });
  }

  참고사항글(글: string): Locator {
    return this.틀.본문.getByRole('paragraph').filter({ hasText: 글 });
  }

  감사로그글(글: string): Locator {
    return this.틀.본문.getByText(글).first();
  }

  async 누르고이동(대상: Locator): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), 대상.click()]);
    await this.틀.제목.waitFor();
  }

  async 나에게할당(): Promise<void> {
    await this.누르고이동(this.나에게할당하기);
    await this.할당해제.waitFor();
  }

  async 참고사항쓰기(글: string): Promise<void> {
    await this.참고사항칸.fill(글);
  }

  async 참고사항추가누르기(): Promise<void> {
    await this.누르고이동(this.참고사항추가);
  }

  async 참고사항두번누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.참고사항추가.dblclick()]);
    await this.틀.제목.waitFor();
  }

  async 참고사항추가후새로고침(): Promise<void> {
    const 다뜸 = this.page.waitForEvent('load');
    await this.참고사항추가.click();
    await 다뜸;
    await this.page.reload();
    await this.틀.제목.waitFor();
  }

  async 참고사항추가후뒤로가기(): Promise<void> {
    await this.누르고이동(this.참고사항추가);
    await this.page.goBack();
    await this.틀.제목.waitFor();
  }

  async 카테고리선택(이름: string): Promise<void> {
    const 칸 = await this.카테고리(이름).elementHandle();
    for (let 번째 = 0; 번째 < 3; 번째 += 1) {
      await 칸?.click();
      const 골라짐 = await this.page.waitForFunction((대상) => 대상?.classList.contains('selected') === true, 칸, { timeout: 3000 }).then(
        () => true,
        () => false,
      );
      if (골라짐) return;
    }
    throw new Error(`신고 상세 카테고리 [${이름}] 를 세 번 눌러도 선택되지 않았다`);
  }

  async 할당해제뜸(): Promise<boolean> {
    return this.할당해제.waitFor({ timeout: 10_000 }).then(
      () => true,
      () => false,
    );
  }

  async 나에게할당하기누르기(): Promise<void> {
    await this.누르고이동(this.나에게할당하기);
  }

  async 신고에더추가하기누르기(): Promise<void> {
    if (!(await this.신고에더추가하기.isVisible())) await this.게시물묶음.getByText(/^\s*게시물 \(\d+\)\s*$/).click();
    await Promise.all([this.page.waitForURL(/\/admin\/accounts\/\d+\/statuses/), this.신고에더추가하기.click()]);
    await this.틀.제목.waitFor();
  }

  async 작업으로건너뛰기누르기(): Promise<void> {
    await this.작업으로건너뛰기.click();
    await this.page.waitForFunction(() => window.location.hash === '#actions', undefined, { timeout: 5_000 }).catch(() => undefined);
  }

  해시(): string {
    return new URL(this.page.url()).hash;
  }

  async 조치영역보임(): Promise<boolean> {
    if (!(await this.제한.isVisible())) return false;
    return this.제한.evaluate((칸) => {
      const 자리 = 칸.getBoundingClientRect();
      return 자리.bottom > 0 && 자리.top < window.innerHeight;
    });
  }

  첫참고사항삭제링크(): Locator {
    return this.참고사항삭제링크들().first();
  }

  async 참고사항뜰때까지(글: string): Promise<void> {
    await this.참고사항글(글).waitFor();
  }
}
