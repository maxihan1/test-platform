import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 서버상세화면 {
  static readonly 주소 = '/admin/instances/:도메인';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 보관된계정: Locator;
  readonly 팔로워: Locator;
  readonly 팔로우: Locator;
  readonly 보관된게시물: Locator;
  readonly 미디어: Locator;
  readonly 신고: Locator;
  readonly 기록없음안내: Locator;
  readonly 콘텐츠정책제목: Locator;
  readonly 정책표: Locator;
  readonly 내부참고사항: Locator;
  readonly 공개적인사유: Locator;
  readonly 정책: Locator;
  readonly 도메인차단수정: Locator;
  readonly 도메인차단취소: Locator;
  readonly 최근감사기록제목: Locator;
  readonly 차단기록: Locator;
  readonly 감사기록전체보기: Locator;
  readonly 중재참고사항칸: Locator;
  readonly 중재참고사항추가: Locator;
  readonly 가용성제목: Locator;
  readonly 전달중지: Locator;
  readonly 퍼지: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.보관된계정 = this.틀.본문.getByRole('link', { name: /보관된 계정/ });
    this.팔로워 = this.틀.본문.getByText('우리를 팔로우 하는 저쪽의 팔로워 수').first();
    this.팔로우 = this.틀.본문.getByText('저쪽을 팔로우 하는 우리의 팔로워 수').first();
    this.보관된게시물 = this.틀.본문.getByText('보관된 게시물').first();
    this.미디어 = this.틀.본문.getByText('보관된 미디어 첨부파일').first();
    this.신고 = this.틀.본문.getByRole('link', { name: /이들에 대한 신고/ });
    this.기록없음안내 = this.틀.본문.getByText('현재 이 서버에서 해당 도메인에 대한 기록은 없습니다.', { exact: true });
    this.콘텐츠정책제목 = this.틀.본문.getByRole('heading', { name: '콘텐츠 정책', exact: true });
    this.정책표 = this.틀.본문.getByRole('table').filter({ has: page.getByRole('columnheader', { name: '내부 참고사항' }) });
    this.내부참고사항 = this.정책표.getByRole('columnheader', { name: '내부 참고사항', exact: true });
    this.공개적인사유 = this.정책표.getByRole('columnheader', { name: '공개적인 사유', exact: true });
    this.정책 = this.정책표.getByRole('rowheader', { name: '정책', exact: true });
    this.도메인차단수정 = this.틀.본문.getByRole('link', { name: '도메인 차단 수정', exact: true });
    this.도메인차단취소 = this.틀.본문.getByRole('link', { name: '도메인 차단 취소', exact: true });
    this.최근감사기록제목 = this.틀.본문.getByRole('heading', { name: '최근 감사 기록', exact: true });
    this.차단기록 = this.틀.본문.getByText('를 차단했습니다').first();
    this.감사기록전체보기 = this.틀.본문.getByRole('link', { name: '감사 기록 전체 보기', exact: true });
    this.중재참고사항칸 = this.틀.본문.getByRole('textbox', { name: /이 인스턴스에 대한 정보/ });
    this.중재참고사항추가 = this.틀.본문.getByRole('button', { name: '중재 참고사항 추가', exact: true });
    this.가용성제목 = this.틀.본문.getByRole('heading', { name: '가용성', exact: true });
    this.전달중지 = this.틀.본문.getByRole('link', { name: '전달 중지', exact: true });
    this.퍼지 = this.틀.본문.getByRole('link', { name: '퍼지', exact: true });
  }

  async 열기(도메인: string): Promise<number> {
    const 응답 = await this.page.goto(서버상세화면.주소.replace(':도메인', 도메인));
    await this.틀.제목.waitFor();
    return 응답?.status() ?? 0;
  }

  async 통계까지열기(도메인: string): Promise<void> {
    await this.열기(도메인);
    await this.보관된계정.waitFor();
  }

  async 차단취소(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.도메인차단취소.click()]);
    await this.틀.제목.waitFor();
  }
}
