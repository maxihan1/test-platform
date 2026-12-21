// Fail 한 순간의 화면 파일 읽기 검사 — 앱 화면 구조와 게임 오브젝트 목록의 글, 같은 글 · 비슷한 글 나누기, Fail 줄 밑에 붙는 말
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { 게임화면글, 글찾기, 빈값인가, 앱화면글, 웹화면글, 찾을글, 화면글말 } from './authoring-screen-text.js';

describe('앱화면글 · 게임화면글', () => {
  it('앱은 요소의 글 · 설명 · 안내 글을 풀어서 읽고 빈 글과 비밀번호 입력칸은 뺀다', () => {
    const xml = [
      '<android.widget.TextView index="0" text="저장 &amp; 닫기&#10;지금" content-desc="" password="false" />',
      '<android.widget.ImageView content-desc="북마크" text="" />',
      '<android.widget.EditText text="비밀1234" hint="비밀번호" password="true" />',
      '<android.widget.EditText text="" hint="사용자명" password="false" />',
    ].join('\n');
    expect(앱화면글(xml).map((x) => x.글)).toEqual(['저장 & 닫기 지금', '북마크', '사용자명']);
  });

  it('게임은 글자가 있는 오브젝트 줄에서 경로와 글을 읽고 글꼴 표시를 뗀다', () => {
    const 목록 = ['장면 Lobby', '/Canvas/Shop/Row (1)/Name "녹슨 단검 <font-weight="600">+1"', '/Canvas/Shop/Buy "구매" 잠김', '/Canvas/Shop/Icon', '/Canvas/Shop/Desc "\\"전투\\" 망치"'].join('\n');
    // 큰따옴표가 풀리지 않은 줄(글꼴 표시 안의 따옴표)은 글자 줄이 아니다
    expect(게임화면글(목록)).toEqual([{ 글: '구매', 경로: '/Canvas/Shop/Buy' }, { 글: '"전투" 망치', 경로: '/Canvas/Shop/Desc' }]);
    expect(게임화면글('/Canvas/Name "녹슨 단검 <font-weight=\\"600\\">+1"')).toEqual([{ 글: '녹슨 단검 +1', 경로: '/Canvas/Name' }]);
  });
});

describe('웹화면글', () => {
  it('웹은 접근성 트리 줄의 이름(따옴표 안)과 글(콜론 뒤)을 읽고 주소 줄은 뺀다', () => {
    const 구조 = [
      '- banner:',
      '  - link "Mastodon":',
      '    - /url: /home',
      '- main:',
      '  - heading "프로필 \\"설정\\"" [level=1]',
      '  - textbox "표시 이름": Alice',
      '  - textbox "검색":',
      '    - /placeholder: 검색어를 입력하세요',
      '  - text: "Note: 저장했습니다"',
      "  - 'button \"닫기: 알림\"'",
      '  - paragraph: 계정 정보를  변경했습니다',
      '  - img',
    ].join('\n');
    expect(웹화면글(구조).map((x) => x.글)).toEqual(['Mastodon', '프로필 "설정"', '표시 이름', 'Alice', '검색', '검색어를 입력하세요', 'Note: 저장했습니다', '닫기: 알림', '계정 정보를 변경했습니다']);
  });
});

describe('글찾기', () => {
  const 화면 = (...글들: string[]) => 글들.map((글) => ({ 글 }));

  it('띄어쓰기 · 구두점만 다르면 있음, 긴 글 안에 있으면 다른 글 안, 글자 대부분이 같으면 비슷한 글, 아니면 없음이다', () => {
    expect(글찾기('새 게시물', 화면('홈', '새  게시물.')).상태).toBe('있음');
    expect(글찾기('1분 전', 화면('고양이 · 1분 전 · 공개'))).toEqual({ 상태: '다른 글 안', 들: [{ 글: '고양이 · 1분 전 · 공개' }] });
    // MDA #16848 의 실제 두 글
    expect(글찾기('이 사용자명은 이미 사용 중입니다', 화면('홈', '이 사용자 이름은 이미 사용 중입니다'))).toEqual({ 상태: '비슷한 글', 들: [{ 글: '이 사용자 이름은 이미 사용 중입니다' }] });
    expect(글찾기('계정 삭제', 화면('알림', '프로필 수정'))).toEqual({ 상태: '없음', 들: [] });
  });
});

describe('찾을글 · 빈값인가', () => {
  it('기대가 글이면 그 글, 참 · 거짓만 남았으면 문장의 가장 긴 화면 글이다. 화면 이름 · 한 글자는 안 찾는다', () => {
    expect(찾을글({ statement: '안내가 뜬다', expected: '저장했습니다', actual: null })).toBe('저장했습니다');
    expect(찾을글({ statement: '"확인" 과 "계정을 삭제하시겠습니까?" 문구가 노출된다', expected: true, actual: false })).toBe('계정을 삭제하시겠습니까?');
    expect(찾을글({ statement: '[프로필] 화면에 [저장하기] 버튼이 노출된다', expected: true, actual: false })).toBe('저장하기');
    expect(찾을글({ statement: '[프로필] 화면이 열린다', expected: true, actual: false })).toBeNull();
    expect(찾을글({ statement: '"X" 가 노출된다', expected: true, actual: false })).toBeNull();
    expect(찾을글({ statement: '"5" 건이다', expected: 5, actual: 4 })).toBeNull();
  });

  it('없거나 빈 값만 빈값이다. 0 과 false 는 읽은 값이다', () => {
    expect([null, undefined, '', '  ', []].map(빈값인가)).toEqual([true, true, true, true, true]);
    expect([0, false, '-', ['']].map(빈값인가)).toEqual([false, false, false, false]);
  });
});

describe('화면글말 — Fail 줄 밑에 붙는 화면 글', () => {
  let 폴더 = '';
  beforeEach(() => void (폴더 = mkdtempSync(join(tmpdir(), 'screen-text-'))));
  afterEach(() => rmSync(폴더, { recursive: true, force: true }));
  const 사진 = () => join(폴더, '3.png');

  it('앱은 참 · 거짓만 남은 확인의 글이 그 순간 화면에 있었는지 적는다', () => {
    writeFileSync(join(폴더, 'app-screen-A-1.xml'), '<a text="새 게시물"/><a text="mastodon.example.com"/>');
    const 참거짓 = (문장: string) => ({ statement: 문장, expected: true, actual: false });
    expect(화면글말('앱', 참거짓('"새 게시물" 문구가 노출된다'), 사진(), 'A-1')).toBe('화면 글 2건에 "새 게시물" 있음');
    expect(화면글말('앱', 참거짓('"https://mastodon.example.com" 이 노출된다'), 사진(), 'A-1')).toBe('화면 글 2건에 비슷한 글 (기대 "https://mastodon.example.com" · 화면 "mastodon.example.com")');
    expect(화면글말('앱', 참거짓('"알림 끄기" 문구가 노출된다'), 사진(), 'A-1')).toBe('화면 글 2건에 "알림 끄기" 없음');
    // 프로시저가 아닌 파일은 화면 파일 이름에 tcId 가 없다
    expect(화면글말('앱', 참거짓('"새 게시물" 문구가 노출된다'), 사진(), null)).toBeNull();
  });

  it('웹은 사진 옆 web-screen.txt 에서 찾는다. 웹은 프로시저가 없어 케이스 이름 없는 파일 하나다', () => {
    writeFileSync(join(폴더, 'web-screen.txt'), '- heading "프로필 설정" [level=1]\n- alert: 저장했습니다');
    expect(화면글말('웹', { statement: '"저장했습니다" 알림이 보인다', expected: true, actual: false }, 사진(), null)).toBe('화면 글 2건에 "저장했습니다" 있음');
    expect(화면글말('웹', { statement: '"알림 끄기" 버튼이 보인다', expected: true, actual: false }, 사진(), null)).toBe('화면 글 2건에 "알림 끄기" 없음');
  });

  it('다른 값을 읽은 확인은 기대 글이 다른 자리에 있을 때만 적는다', () => {
    writeFileSync(join(폴더, 'app-screen-A-1.xml'), '<a text="공개"/><a text="비공개"/>');
    expect(화면글말('앱', { statement: '범위가 보인다', expected: '공개', actual: '비공개' }, 사진(), 'A-1')).toBe('화면 글 2건에 "공개" 있음');
    expect(화면글말('앱', { statement: '범위가 보인다', expected: '팔로워만', actual: '비공개' }, 사진(), 'A-1')).toBeNull();
    expect(화면글말('앱', undefined, 사진(), 'A-1')).toBeNull();
  });

  it('게임은 가까운 글을 오브젝트 경로와 같이 세 줄까지 적는다', () => {
    writeFileSync(join(폴더, 'game-tree-G-1.txt'), ['/Shop/A/Name "전투 망치"', '/Bag/B/Name "전투 망치 +1"', '/Tip/Text "전투 망치 설명"', '/Tip/More "전투 망치 획득"', '/Hud/Gold "100"'].join('\n'));
    expect(화면글말('게임', { statement: '말풍선에 "전투 망치" 가 보인다', expected: true, actual: false }, 사진(), 'G-1')).toBe(
      ['화면 글 5건에 "전투 망치" 있음', '    화면에 있던 가까운 글: /Shop/A/Name "전투 망치"', '    화면에 있던 가까운 글: /Bag/B/Name "전투 망치 +1"', '    화면에 있던 가까운 글: /Tip/Text "전투 망치 설명"'].join('\n'),
    );
  });
});
