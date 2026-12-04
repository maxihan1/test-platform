// 크롤러 「넣어 보기 · 저장 해 보기」 — 순수 함수(넣을 글 · 채울 값 · 빼는 폼 · 줄)와 실제 브라우저로 한도 · 제출 결과를 줄로 남기는지 본다
import { type Browser, chromium } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { 긴글길이, 검색칸인가, 넣어보기줄, 넣을글, 빼는폼, 새기억, 안내거르기, 저장줄, 채울값, 탐침하기 } from './authoring-crawl-probe.js';
import { 새쪽 } from './authoring-crawl-session.js';

const 칸 = { 종류: 'text', 이름: 'title', 라벨: '제목', 안내: '', 최대글자: null, 최소글자: null };

describe('넣을글 · 채울값', () => {
  it('한도가 읽히면 한도 + 1 글자, 안 읽히거나 너무 크면 긴 글', () => {
    expect(넣을글(20)).toHaveLength(21);
    expect(넣을글(null)).toHaveLength(긴글길이);
    expect(넣을글(100_000)).toHaveLength(긴글길이);
  });

  it('한도 안 값은 칸 종류 · 이름표로 고르고 최소 · 최대 글자를 맞춘다', () => {
    expect(채울값({ ...칸, 종류: 'email' })).toBe('qa-probe@example.com');
    expect(채울값({ ...칸, 라벨: '휴대폰 번호' })).toBe('01012345678');
    expect(채울값({ ...칸, 최대글자: 3 })).toBe('점검용');
    expect(채울값({ ...칸, 종류: 'password', 최소글자: 20 })).toHaveLength(20);
  });
});

describe('빼는폼', () => {
  const 폼 = { 제출이름: '등록', 액션: '/posts', 주소: 'https://m.test/write', 제목: '글쓰기', 비밀번호칸: 0, 이메일칸: 0 };

  it('탈퇴 · 로그인 · 비밀번호 바꾸기는 뺀다', () => {
    expect(빼는폼(폼)).toBeNull();
    expect(빼는폼({ ...폼, 제출이름: '회원 탈퇴' })).toBe('탈퇴');
    expect(빼는폼({ ...폼, 주소: 'https://m.test/my/withdraw' })).toBe('탈퇴');
    expect(빼는폼({ ...폼, 제출이름: '로그인', 비밀번호칸: 1 })).toBe('로그인');
    expect(빼는폼({ ...폼, 액션: '/auth/login' })).toBe('로그인');
    expect(빼는폼({ ...폼, 제출이름: '변경하기', 제목: '비밀번호 변경', 비밀번호칸: 3 })).toBe('비밀번호');
  });

  it('가입 폼은 비밀번호 · 이메일 칸이 있어도 한다', () => {
    expect(빼는폼({ ...폼, 제출이름: '가입하기', 제목: '회원가입', 비밀번호칸: 2, 이메일칸: 1 })).toBeNull();
  });

  it('로그아웃 단추 폼과 계정 이메일을 바꾸는 폼은 뺀다', () => {
    expect(빼는폼({ ...폼, 제출이름: '로그아웃', 액션: '/session' })).toBe('로그아웃');
    expect(빼는폼({ ...폼, 제출이름: 'Sign out', 액션: '/session' })).toBe('로그아웃');
    expect(빼는폼({ ...폼, 제출이름: '저장', 제목: '회원정보 수정', 주소: 'https://m.test/member/modify', 이메일칸: 1 })).toBe('계정 정보');
    expect(빼는폼({ ...폼, 제출이름: '저장', 주소: 'https://m.test/settings/profile', 이메일칸: 1 })).toBe('계정 정보');
    expect(빼는폼({ ...폼, 제출이름: '문의 보내기', 제목: '고객 문의', 주소: 'https://m.test/contact', 이메일칸: 1 })).toBeNull();
  });

  it('관리자 화면에서 남의 계정에 거는 폼(역할 변경 · 계정 정지)은 뺀다 — 관리자 목록 검색 폼은 한다 (AFX-F6-01)', () => {
    const 역할 = { 제출이름: '변경 사항을 저장', 액션: '/admin/users/5/role', 주소: 'https://m.test/admin/users/5/role', 제목: 'qa_member의 역할 변경 - Mastodon QA', 비밀번호칸: 0, 이메일칸: 0 };
    expect(빼는폼(역할)).toBe('남의 계정');
    expect(빼는폼({ 제출이름: '조치 취하기', 액션: '/admin/accounts/42/action', 주소: 'https://m.test/admin/accounts/42/action/new?type=suspend', 제목: '@bob@remote.example 계정에 중재 취하기', 비밀번호칸: 0, 이메일칸: 0 })).toBe('남의 계정');
    expect(빼는폼({ ...역할, 액션: '', 주소: 'https://m.test/manage/members/qa_member/edit' })).toBe('남의 계정');
    expect(빼는폼({ ...역할, 제출이름: '변경 사항을 저장', 액션: '/admin/roles/3', 주소: 'https://m.test/admin/roles/3/edit', 제목: '역할 수정' })).toBe('남의 계정');
    expect(빼는폼({ ...폼, 주소: '주소 아님' })).toBeNull();
    expect(빼는폼({ ...역할, 제출이름: '검색', 액션: '/admin/accounts', 주소: 'https://m.test/admin/accounts?origin=local', 제목: '계정' })).toBeNull();
    expect(빼는폼({ ...역할, 제출이름: '신고', 액션: '/users/5/report', 주소: 'https://m.test/@bob', 제목: '신고하기' })).toBeNull();
  });

  it('관리자 화면의 사이트 설정 폼은 뺀다 · 테스트 계정 프로필 폼은 한다 (LEFT-F1-12)', () => {
    const 소개 = { 제출이름: '변경 사항 저장', 액션: '/admin/settings/about', 주소: 'https://m.test/admin/settings/about', 제목: '정보 - Mastodon QA', 비밀번호칸: 0, 이메일칸: 0 };
    expect(빼는폼(소개)).toBe('사이트 설정');
    expect(빼는폼({ ...소개, 액션: '/admin/settings/branding', 주소: 'https://m.test/admin/settings/branding' })).toBe('사이트 설정');
    expect(빼는폼({ ...소개, 액션: '', 주소: 'https://m.test/관리자/환경설정' })).toBe('사이트 설정');
    expect(빼는폼({ ...소개, 액션: '/admin/announcements', 주소: 'https://m.test/admin/announcements/new' })).toBe('사이트 설정');
    expect(빼는폼({ ...소개, 액션: '/admin/rules', 주소: 'https://m.test/admin/rules' })).toBe('사이트 설정');
    expect(빼는폼({ ...소개, 액션: '/admin/email_domain_blocks', 주소: 'https://m.test/admin/email_domain_blocks/new' })).toBe('사이트 설정');
    expect(빼는폼({ ...소개, 액션: '/settings/profile', 주소: 'https://m.test/settings/profile', 제목: '프로필 - Mastodon QA' })).toBeNull();
    expect(빼는폼({ ...소개, 제출이름: '검색', 액션: '/admin/accounts', 주소: 'https://m.test/admin/accounts', 제목: '계정' })).toBeNull();
  });
});

describe('줄 만들기', () => {
  it('넣어 보기 줄은 한도 · 넣은 길이 · 남은 길이를 적는다', () => {
    expect(넣어보기줄({ ...칸, 최대글자: 20 }, 21, 20, 20)).toBe('# 넣어 보기: 「제목」 text · 한도 20 → 21자 넣음 · fill 남은 길이 20 · 한 글자씩 남은 길이 20');
    expect(넣어보기줄(칸, 500, 5, 500)).toContain('한도 안 보임 → 500자 넣음 · fill 남은 길이 5 · 한 글자씩 남은 길이 500');
  });

  it('검색칸은 한 글자씩을 안 재고 줄에 그렇게 적는다', () => {
    expect(검색칸인가({ ...칸, 종류: 'search' })).toBe(true);
    expect(검색칸인가({ ...칸, 이름: 'q', 라벨: '' })).toBe(true);
    expect(검색칸인가({ ...칸, 라벨: '검색어' })).toBe(true);
    expect(검색칸인가(칸)).toBe(false);
    expect(넣어보기줄({ ...칸, 종류: 'search' }, 500, 500, null)).toContain('fill 남은 길이 500 · 한 글자씩은 안 잼(검색칸)');
  });

  it('안내는 제출 전에 있던 것을 빼고 같은 글은 한 번 · 세 개까지', () => {
    expect(안내거르기(['공지', '저장했습니다', '저장했습니다', '  제목은\n필수 ', 'a', 'b'], ['공지'])).toEqual(['저장했습니다', '제목은 필수', 'a']);
  });

  it('저장 줄은 응답 · 안내 · 이동을 적고 없으면 없다고 적는다', () => {
    expect(저장줄({ 이름: '등록', 칸수: 2, 채운수: 2, 응답: ['POST 302', 'GET 200'], 안내: ['저장했습니다'], 이동: '/posts/:n' })).toBe(
      '# 저장 해 보기: 「등록」 · 칸 2개 채움 · 응답 POST 302 → GET 200 · 안내 「저장했습니다」 · 이동 /posts/:n',
    );
    expect(저장줄({ 이름: '등록', 칸수: 3, 채운수: 2, 응답: [], 안내: [], 이동: null })).toBe('# 저장 해 보기: 「등록」 · 칸 3개 중 2개 채움 · 응답 요청 없음 · 안내 없음');
  });
});

describe('실제 브라우저', () => {
  let 브라우저: Browser;
  beforeAll(async () => {
    브라우저 = await chromium.launch();
  });
  afterAll(async () => {
    await 브라우저.close();
  });

  const 화면 = `<!doctype html><html><body>
<h1>글쓰기</h1>
<form id="글" action="/posts" method="post">
  <label>제목 <input name="title" maxlength="10"></label>
  <label>내용 <textarea name="body" oninput="if (this.value.length > 5) this.value = this.value.slice(0, 5)"></textarea></label>
  <button type="submit">등록</button>
</form>
<form action="/auth/login" method="post">
  <label>아이디 <input name="id"></label><label>비밀번호 <input type="password" name="pw"></label>
  <button type="submit">로그인</button>
</form>
<div id="안내" role="alert"></div>
<script>
document.getElementById('글').addEventListener('submit', (e) => {
  e.preventDefault();
  fetch('/api/posts', { method: 'POST' }).then(() => { document.getElementById('안내').textContent = '저장했습니다'; });
});
</script></body></html>`;

  it('칸마다 한도를 재고 폼은 한 번만 저장해 보며 로그인 폼은 건드리지 않는다', async () => {
    const { 맥락, 쪽 } = await 새쪽(브라우저, undefined);
    const 요청들: string[] = [];
    try {
      await 맥락.route('https://m.test/**', async (r) => {
        const 요청 = r.request();
        요청들.push(`${요청.method()} ${new URL(요청.url()).pathname}`);
        if (요청.method() === 'POST') await r.fulfill({ status: 201, contentType: 'application/json', body: '{}' });
        else await r.fulfill({ contentType: 'text/html; charset=utf-8', body: 화면 });
      });
      await 쪽.goto('https://m.test/write');
      const 기억 = 새기억();
      const 설정 = { 출처: 'https://m.test', 허용: () => true, 기억 };
      const 줄 = await 탐침하기(쪽, { 주소: 'https://m.test/write', 제목: '글쓰기', 탈퇴흐름: false }, 설정);
      expect(줄).toContain('# 넣어 보기: 「제목」 text · 한도 10 → 11자 넣음 · fill 남은 길이 10 · 한 글자씩 남은 길이 10');
      expect(줄.find((x) => x.includes('「내용」'))).toBe('# 넣어 보기: 「내용」 textarea · 한도 안 보임 → 500자 넣음 · fill 남은 길이 5 · 한 글자씩 남은 길이 5');
      expect(줄.filter((x) => x.startsWith('# 저장 해 보기:'))).toEqual(['# 저장 해 보기: 「등록」 · 칸 2개 채움 · 응답 POST 201 · 안내 「저장했습니다」']);
      expect(요청들.filter((x) => x.startsWith('POST'))).toEqual(['POST /api/posts']);
      // 같은 칸 · 같은 폼은 다시 하지 않는다
      await 쪽.goto('https://m.test/write');
      expect(await 탐침하기(쪽, { 주소: 'https://m.test/write', 제목: '글쓰기', 탈퇴흐름: false }, 설정)).toEqual([]);
    } finally {
      await 맥락.close();
    }
  });

  it('가입하자마자 로그인시키는 폼을 제출해도 제출 전 쿠키로 되돌아온다', async () => {
    const { 맥락, 쪽 } = await 새쪽(브라우저, undefined);
    try {
      await 맥락.addCookies([{ name: '방문', value: '1', url: 'https://m.test' }]);
      await 맥락.route('https://m.test/**', async (r) => {
        if (r.request().method() === 'POST') await r.fulfill({ status: 302, headers: { location: '/home', 'set-cookie': 'session=새계정; Path=/' } });
        else await r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<form action="/signup" method="post"><label>아이디 <input name="id"></label><button type="submit">가입하기</button></form>' });
      });
      await 쪽.goto('https://m.test/signup');
      const 줄 = await 탐침하기(쪽, { 주소: 'https://m.test/signup', 제목: '회원가입', 탈퇴흐름: false }, { 출처: 'https://m.test', 허용: () => true, 기억: 새기억() });
      expect(줄.some((x) => x.startsWith('# 저장 해 보기: 「가입하기」'))).toBe(true);
      expect((await 맥락.cookies()).map((c) => `${c.name}=${c.value}`)).toEqual(['방문=1']);
    } finally {
      await 맥락.close();
    }
  });

  it('다른 출처 · 훑지 않을 경로로 가는 폼과 탈퇴 흐름 화면은 제출하지 않는다', async () => {
    const { 맥락, 쪽 } = await 새쪽(브라우저, undefined);
    const 요청들: string[] = [];
    try {
      await 맥락.route('**/*', async (r) => {
        요청들.push(`${r.request().method()} ${r.request().url()}`);
        await r.fulfill({ contentType: 'text/html; charset=utf-8', body: 화면.replace('action="/posts"', 'action="https://other.test/posts"') });
      });
      await 쪽.goto('https://m.test/write');
      const 줄 = await 탐침하기(쪽, { 주소: 'https://m.test/write', 제목: '글쓰기', 탈퇴흐름: false }, { 출처: 'https://m.test', 허용: () => true, 기억: 새기억() });
      expect(줄.some((x) => x.startsWith('# 저장 해 보기:'))).toBe(false);
      await 쪽.goto('https://m.test/write');
      const 막힘 = await 탐침하기(쪽, { 주소: 'https://m.test/write', 제목: '글쓰기', 탈퇴흐름: true }, { 출처: 'https://m.test', 허용: () => true, 기억: 새기억() });
      expect(막힘.some((x) => x.startsWith('# 저장 해 보기:'))).toBe(false);
      expect(요청들.filter((x) => x.startsWith('POST'))).toEqual([]);
    } finally {
      await 맥락.close();
    }
  });
});
