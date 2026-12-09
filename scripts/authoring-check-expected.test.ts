// 기대 결과 근거 검사 — 지어낸 문구 · 숫자 · 비교 기준은 막고 기획서 빈칸 채우기 · 시드 · 같은 실행 비교는 넘긴다
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { API응답표만들기, 가이드근거글, type 근거, 근거없는것들, 근거표읽기, 기대결과근거, 기대결과근거결과, 기준표글읽기, 기획서다시쓰기읽기 } from './authoring-check-expected.js';

const 머리 = '| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |\n|---|---|---|---|---|---|---|---|---|';
const 표 = (...줄들: string[]) => `## 요구사항\n\n${머리}\n${줄들.join('\n')}\n`;
const 줄 = (전제: string, 조작: string, 결과: string, 출처: string, tcId: string) => `| 1 | 정상 | N1 | ${전제} | ${조작} | ${결과} | ${출처} | ${tcId} | 2026-12-09 |`;
const 확정 = (글: string): 근거 => ({ 글, 확인필요: false });

describe('근거없는것들', () => {
  it('비교 기준을 지어내면 막고 같은 실행 안 비교는 넘긴다 (CAT-FN-CHAR-008)', () => {
    const 근거글 = '기절한 악마는 추가 피해를 받는다';
    expect(근거없는것들('악마 체력이 공격력보다 많이 줄어든다', 근거글, '폭탄 맞아 기절한 악마 앞 기절한 악마에 Z 키 1회 입력').없음).toEqual(['비교 대상 "공격력"']);
    expect(근거없는것들('기절한 악마 체력이 기절 안 한 악마보다 더 줄어든다', 근거글, '기절한 악마 1마리 · 기절 안 한 악마 1마리').없음).toEqual([]);
    expect(근거없는것들('내 프로필 [게시물] 수가 게시 전보다 1 크게 표시된다', '게시하면 게시물 수가 늘어난다', '').없음).toEqual([]);
    expect(근거없는것들('체력이 많이 줄어든다', 근거글, '').없음).toEqual(['비교 "많이"(기준 없음)']);
    expect(근거없는것들('한 번 더 누르면 강화가 한 번 더 된다', 근거글, '').없음).toEqual([]);
  });

  it('기획서에 없는 화면 문구는 막는다 (MDA-FN-COMPOSE-024)', () => {
    expect(근거없는것들('"게시물 작성 실패" 창이 노출된다', '서버는 서로 같은 항목이 있는 투표를 받지 않는다', '투표 옵션 1과 옵션 2에 같은 "사과" 입력 상태').없음).toEqual(['문구 "게시물 작성 실패"']);
  });

  it('기획서 빈칸 틀을 채운 문구는 넘긴다', () => {
    const 근거글 = '“n 인용함”은 0이어도 표시한다 · “열람 주의 추가함/수정함/삭제함” · “A, B, 및 C” · “<#태그> 님을 언팔로우 할까요?”';
    for (const 결과 of ['"0 인용함" 문구가 노출된다', '"열람 주의 수정함" 요약이 표시된다', '범위가 "홈 & 리스트, 알림, 및 공개 타임라인"으로 표시된다', '"#카페 님을 언팔로우 할까요?" 문구가 노출된다']) {
      expect(근거없는것들(결과, 근거글, '').없음).toEqual([]);
    }
    expect(근거없는것들('"열람 주의 바꿈" 요약이 표시된다', 근거글, '').없음).toEqual(['문구 "열람 주의 바꿈"']);
  });

  it('빈칸 형태 {이름} · 앞이 빈 틀도 빈칸으로 본다', () => {
    expect(근거없는것들('"qa_user2 님이 부스트했습니다" 글이 표시된다', '“{이름} 님이 부스트했습니다”', '').없음).toEqual([]);
    expect(근거없는것들('"qa_p2 님은 이미 파티에 있습니다" 알림이 노출된다', '알림 “ 님은 이미 파티에 있습니다”', '').없음).toEqual([]);
  });

  it('같은 앱 다른 항목에만 있는 문구는 경고로 나눈다', () => {
    const r = 근거없는것들('"게시물 작성 실패" 창이 노출된다', '서버는 서로 같은 항목이 있는 투표를 받지 않는다', '', { 앱글: '서버가 글을 거절하면 “게시물 작성 실패” 창이 뜬다' });
    expect(r).toEqual({ 없음: [], 옆항목: ['문구 "게시물 작성 실패"'] });
  });

  it('응답 코드 · 오류 코드는 기획서 · API 줄 문장 · API 문서에 있는 것만 넘긴다', () => {
    const API표 = API응답표만들기({ paths: { '/api/v1/statuses/{id}/bookmark': { post: { responses: { '200': {}, '404': {} } } } } });
    expect(근거없는것들('POST /api/v1/statuses/{id}/bookmark 를 없는 번호로 부른 응답 코드가 404 다', '글을 북마크한다', '', { API표 }).없음).toEqual([]);
    expect(근거없는것들('POST /api/v1/statuses/9/bookmark 를 토큰 없이 부른 응답 코드가 401 이다', '글을 북마크한다', '', { API표 }).없음).toEqual(['응답 코드 401(API 문서 · 기획서에 없음)']);
    expect(근거없는것들('비회원이 장바구니를 부르면 401 로 응답한다', '장바구니는 로그인한 회원만 쓴다', '').없음).toEqual(['응답 코드 401(API 문서 · 기획서에 없음)']);
    expect(근거없는것들('토큰 없이 부르면 응답 코드가 401 이다', 'GET /v1/x 가 401 로 응답한다', '').없음).toEqual([]);
    expect(근거없는것들('수량 100 이면 400 INVALID 다', '수량은 99 까지다 · 400 으로 거절한다', '').없음).toEqual(['오류 코드 INVALID(API 문서 · 기획서에 없음)']);
    expect(근거없는것들('수량 100 이면 400 INVALID 다', '수량은 99 까지다 · 400 으로 거절한다', '', { API글: '{"code":"INVALID"}' }).없음).toEqual([]);
    expect(근거없는것들('수량 100 이면 400 INVALID 다', '수량은 99 까지다 · 400 으로 거절한다', '', { 자료글: '오류 코드 INVALID' }).없음).toEqual(['오류 코드 INVALID(API 문서 · 기획서에 없음)']);
    expect(근거없는것들('보스 체력이 200 이다', '보스 체력은 200 이다', '').없음).toEqual([]);
    expect(근거없는것들('GM stat 의 MAX_HP 가 오른다', '레벨이 오르면 최대 체력이 오른다', '').없음).toEqual(['식별자 MAX_HP(API 문서 · 기획서에 없음)']);
  });

  it('빈칸뿐인 틀은 아무 문구나 넘기지 않는다', () => {
    expect(근거없는것들('"아무 문구" 가 노출된다', '버튼 "A" 를 누르면 저장된다', '').없음).toEqual(['문구 "아무 문구"']);
  });

  it('기존 · 직후 · "적용전" 은 같은 실행 안 기준이고, "평소" 는 아니다', () => {
    expect(근거없는것들('목록이 기존보다 1건 늘어난다', '게시물을 작성하면 목록에 추가된다', '').없음).toEqual([]);
    expect(근거없는것들('값이 적용전보다 크다', '적용하면 값이 오른다', '').없음).toEqual([]);
    expect(근거없는것들('평소보다 큰 피해를 받는다', '기절하면 추가 피해를 받는다', '').없음).toEqual(['비교 대상 "평소"']);
  });

  it('API 문서가 있어도 근거 숫자로 계산되는 값은 숫자로 넘긴다', () => {
    const API표 = API응답표만들기({ paths: { '/v1/x': { get: { responses: { '200': {} } } } } });
    expect(근거없는것들('잔액이 250 이 된다', '기본 200 포인트, 보너스 50', '', { API표 }).없음).toEqual([]);
    expect(근거없는것들('지급하면 403 이다', '지급한다', '', { API표 }).없음).toEqual(['응답 코드 403(API 문서 · 기획서에 없음)']);
  });

  it('입력값 · 시드 · 가이드의 이름과 계정 주소는 넘긴다', () => {
    expect(근거없는것들('"#qa열한번째"가 추가되지 않는다', '소개 해시태그는 10개까지다', '열한 번째 해시태그 "qa열한번째" 추가').없음).toEqual([]);
    expect(근거없는것들('자동 완성 줄에 "minjun_dev" 계정이 표시된다', '@ 를 치면 계정을 제안한다', '', { 자료글: '시드 계정 minjun_dev' }).없음).toEqual([]);
    expect(근거없는것들('"@qa_user1@mastodon.maxihan.com" 계정 줄이 노출된다', '계정 줄을 보인다', '', { 자료글: '일반 회원 qa_user1 · 서버 https://mastodon.maxihan.com' }).없음).toEqual([]);
    // 가이드는 숫자 근거가 아니다
    expect(근거없는것들('목록이 7건 표시된다', '목록을 보인다', '', { 자료글: '시드 글 7건' }).없음).toEqual(['숫자 7']);
  });

  it('근거 숫자끼리 계산한 값 · 기본값 · 이름 속 숫자는 넘기고 지어낸 숫자는 막는다', () => {
    const 근거글 = '글쓰기 남은 글자 수는 500에서 줄어든다';
    expect(근거없는것들('남은 글자 수가 495로 표시된다', 근거글, '본문 입력칸에 "가나다라마" 입력').없음).toEqual([]);
    expect(근거없는것들('남은 글자 수가 495로 표시된다', 근거글, '본문 "가나다" 입력 상태; 경고 입력칸에 "스포" 입력').없음).toEqual([]);
    expect(근거없는것들('토스트가 10초 안에 사라진다', '토스트가 잠깐 뜬다', '').없음).toEqual([]);
    expect(근거없는것들('qa_user1 프로필 화면이 노출된다', '프로필 탭은 내 프로필을 연다', '').없음).toEqual([]);
    expect(근거없는것들('토스트가 3초 뒤 사라진다', '토스트가 잠깐 뜬다', '').없음).toEqual(['숫자 3']);
  });
});

describe('가이드근거글', () => {
  it('테스트 데이터 절은 통째로, 그 밖 절은 식별자형 값만 남긴다', () => {
    const 가이드 = ['## 서비스', '서버는 https://mastodon.maxihan.com 이고 저장하면 "저장 완료" 안내가 뜬다', '## 테스트할 때 지킬 것', '- 계정: 일반 회원 = qa_user1 · #카페 팔로우', '## 테스트 데이터', '- 시드 · qa_user1 — 리스트 "개발 소식"', '## 배운 것', '- 오류 창 "게시 실패" 가 뜬다'].join('\n');
    const 글 = 가이드근거글(가이드);
    expect(글).toContain('개발 소식');
    for (const 값 of ['https://mastodon.maxihan.com', 'qa_user1', '#카페']) expect(글).toContain(값);
    expect(가이드근거글('## 배운 것\n- 레벨은 /gm stat 으로 읽는다')).toContain('/gm stat');
    expect(글).not.toContain('저장 완료');
    expect(글).not.toContain('게시 실패');
  });
});

describe('기대결과근거', () => {
  const 근거표 = new Map<string, 근거>([
    ['MDA-REQ-242', 확정('서버는 서로 같은 항목이 있는 투표를 받지 않는다')],
    ['MDA-REQ-300', { 글: '앱이 보여 주는 오류 창', 확인필요: true }],
  ]);
  const 지어낸 = 줄('같은 "사과" 입력 상태', '[게시] 버튼 선택', '"게시물 작성 실패" 창이 노출된다', 'MDA-REQ-242', 'MDA-FN-COMPOSE-024');

  it('이번 작성 줄은 막고 기준 표에 같은 결과로 있던 줄은 경고만 한다', () => {
    expect(기대결과근거(표(지어낸), 근거표, null).막음).toEqual([expect.stringContaining('MDA-FN-COMPOSE-024 문구 "게시물 작성 실패" 가 출처 항목 문장')]);
    expect(기대결과근거(표(지어낸), 근거표, 표(지어낸))).toEqual({ 막음: [], 경고: [expect.stringContaining('MDA-FN-COMPOSE-024')] });
  });

  it('기획서대로 다시 쓸 케이스의 줄은 기준 표에 같은 결과 칸이 있어도 막는다', () => {
    expect(기대결과근거(표(지어낸), 근거표, 표(지어낸), {}, ['MDA-FN-COMPOSE-024']).막음).toEqual([expect.stringContaining('MDA-FN-COMPOSE-024')]);
    expect(기대결과근거(표(지어낸), 근거표, 표(지어낸), {}, ['MDA-FN-OTHER-001'])).toEqual({ 막음: [], 경고: [expect.stringContaining('MDA-FN-COMPOSE-024')] });
  });

  it('확인 필요 항목 · 오류 추정 · 화면 검사 줄과 케이스가 없는 줄은 안 본다', () => {
    const 줄들 = [
      줄('', '', '"알 수 없는 오류" 창이 노출된다', 'MDA-REQ-300', 'MDA-FN-X-001'),
      줄('', '', '"다시 시도" 창이 노출된다', 'MDA-REQ-242 · 오류 추정 — 빈 값', 'MDA-FN-X-002'),
      줄('', '', '"5 분 전" 이 노출된다', 'MDA-REQ-242 · 화면 검사 — 앱 문구 "5 분 전"', 'MDA-FN-X-003'),
      줄('', '', '500 오류 화면이 노출된다', 'MDA-REQ-242 · 모킹 — 저장 500', 'MDA-FN-X-005'),
      줄('', '', '"게시물 작성 실패" 창이 노출된다', 'MDA-REQ-242 · 보류 — 3번 Fail', '제거함(MDA-FN-X-004)'),
    ];
    expect(기대결과근거(표(...줄들), 근거표, null)).toEqual({ 막음: [], 경고: [] });
  });
});

describe('근거표읽기 · 기준표글읽기', () => {
  let 폴더 = '';
  afterEach(() => rmSync(폴더, { recursive: true, force: true }));

  it('현재 버전 · 옮기기 결과 · 원장 사본을 번호마다 모으고 기준 표 글을 읽는다', () => {
    폴더 = mkdtempSync(join(tmpdir(), 'check-expected-'));
    mkdirSync(join(폴더, 'out'));
    writeFileSync(join(폴더, 'prd-current.json'), JSON.stringify({ items: [{ reqId: 'MDA-REQ-001', text: '하단 탭 “홈”', status: 'CONFIRMED', basis: [{ quote: '1 “홈” 기본 선택 탭' }] }] }));
    writeFileSync(join(폴더, 'out', 'prd.json'), JSON.stringify({ items: [{ reqId: 'MDA-NEW-001', text: '새 규칙', status: 'NEEDS_CHECK', basis: [], observed: { text: '본 값 7' } }] }));
    writeFileSync(join(폴더, 'ledger.json'), JSON.stringify({ 원장: { 항목: [{ 번호: 'MDA-REQ-001', 문장: '하단 탭 “홈”' }, { 번호: 'MDA-NEW-001', 문장: '새 규칙', 확인필요: true }] } }));
    writeFileSync(join(폴더, 'ledger-base.json'), JSON.stringify({ 기준표: { 표글: '## 요구사항' } }));
    const 표 = 근거표읽기(join(폴더, 'ledger.json'));
    expect(표.get('MDA-REQ-001')?.글).toContain('기본 선택 탭');
    expect(표.get('MDA-REQ-001')?.확인필요).toBe(false);
    expect(표.get('MDA-NEW-001')).toEqual({ 글: expect.stringContaining('본 값 7'), 확인필요: true });
    expect(기준표글읽기(join(폴더, 'ledger.json'))).toBe('## 요구사항');
    expect(기획서다시쓰기읽기(join(폴더, 'ledger.json'))).toEqual([]);
    writeFileSync(join(폴더, 'ledger-base.json'), JSON.stringify({ 기준표: { 표글: '## 요구사항', 기획서다시쓰기: ['MDA-FN-COMPOSE-024'] } }));
    expect(기획서다시쓰기읽기(join(폴더, 'ledger.json'))).toEqual(['MDA-FN-COMPOSE-024']);
  });

  it('빠른 검사 결과 줄 — 이번 작성 줄은 막고 원장 사본이 없으면 안 낸다', () => {
    폴더 = mkdtempSync(join(tmpdir(), 'check-expected-'));
    mkdirSync(join(폴더, 'docs', 'cases'), { recursive: true });
    writeFileSync(join(폴더, 'docs', 'cases', 'MDA.md'), 표(줄('', '[게시] 버튼 선택', '"게시물 작성 실패" 창이 노출된다', 'MDA-REQ-242', 'MDA-FN-COMPOSE-024')));
    writeFileSync(join(폴더, 'prd-current.json'), JSON.stringify({ items: [{ reqId: 'MDA-REQ-242', text: '서버는 같은 항목 투표를 받지 않는다', status: 'CONFIRMED', basis: [] }] }));
    writeFileSync(join(폴더, 'ledger.json'), '{}');
    const 줄들 = 기대결과근거결과(폴더, join(폴더, 'ledger.json'), 'MDA');
    expect(줄들).toEqual([{ 이름: '기대 결과 근거', ok: false, 줄들: [expect.stringContaining('고치는 법'), expect.stringContaining('MDA-FN-COMPOSE-024')] }]);
    expect(기대결과근거결과(폴더, '없음', 'MDA')).toEqual([]);
    mkdirSync(join(폴더, 'out'));
    writeFileSync(join(폴더, 'out', 'prd.json'), '{ "items": [ ');
    expect(기대결과근거결과(폴더, join(폴더, 'ledger.json'), 'MDA')).toEqual([{ 이름: '기대 결과 근거', ok: false, 줄들: [expect.stringContaining('JSON 을 못 읽었다')] }]);
  });
});
