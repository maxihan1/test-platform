<!-- guide-version: 1 -->
# MDO 서비스 가이드 요약

## 서비스
Mastodon v4.7.5 의 운영 화면(/admin, 사이드바 "중재" · "관리")이다. 주소는 https://mastodon.maxihan.com/admin 이고 웹(MTW)과 같은 서버를 쓴다.
신고 처리 · 계정 관리(정지 · 제한 · 역할) · 서버 규칙 · 공지 · 차단 도메인 · 대시보드를 웹에서 한다.

## 테스트할 때 지킬 것
- 계정 — 주 계정 qa_admin(Owner, 모든 권한) · 중재자 qa_mod(Moderator, 신고 · 계정 처리만) · 사용자 qa_user1(운영 화면이 막혀야 하는 쪽)
- 시연 · 시험용 서버라 실서비스 데이터가 없고 계정은 모두 테스트 계정이다
- 서버 메일(가입 확인 · 암호 재설정)은 서버 안 Mailpit 에만 쌓인다. 메일 링크를 눌러야 하는 흐름은 막힐 수 있다
- 테스트가 만든 글 · 미디어 · 목록 · 필터는 케이스 끝에서 지운다. 웹 · 앱 · 운영툴 · API 테스트가 같은 서버를 쓴다
- 계정 상태를 바꾸는 일(정지 · 제한 · 역할 변경 · 삭제)은 qa_user2 에게만 하고 끝에서 되돌린다. qa_admin · qa_mod · qa_user1 은 건드리지 않는다
- 서버 설정(사이트 이름 · 가입 방식 · 규칙)을 바꾼 케이스는 끝에서 원래 값으로 되돌린다. 가입은 열어 둔 상태가 기본이다
- 이 앱에는 일회용 계정이 없다

## 테스트 데이터
- 시드는 이름(계정 이름 · 글 내용 · 목록 이름)으로 찾는다. 글 번호 · 계정 번호 같은 숫자 ID 는 케이스에 넣지 않는다
- 개수는 "n개 이상"으로 확인한다. 같은 실행의 다른 케이스가 글 · 알림 · 목록을 더한다
- 시드는 바꾸지 않는다(신고 해결 · 승인 · 정지 · 삭제). 바꾸는 요구는 같은 꼴의 데이터를 케이스가 직접 만들어 확인하고 끝에서 지운다
- 시드 · 대시보드 — 대기 중인 신고 · 승인 대기 사용자 · 검토 대기 해시태그(#가을) · 이의제기가 하나 이상씩 있다
- 시드 · 계정 — promo_lee 제한(silence) · scam_park 정지(suspend) · newbie_wait 승인 대기(가입 이유 있음) · spam_shop 참고사항 · troll_kim 이전 처벌 기록
- 시드 · 신고 — 미해결 3건은 모두 spam_shop 건이라 한 카드에 묶인다(1건은 qa_mod 배정 · 참고사항). 해결된 신고 3건(경고 · 제한 · 정지)
- 시드 · 이의제기 — troll_kim 1건 대기
- 시드 · 유행 검토 — 글(승인 2 · 대기 1, 대기 글은 jiho_cafe 의 #가을 글) · 해시태그(승인 2 · 대기 #가을) · 링크(승인 1)
- 시드 · 공지 2(게시 1 · 초안 1) · 커스텀 에모지 :seed_coffee: · :seed_heart: · :seed_mastodon: · 경고 프리셋 2 · 초대 1 · 감사 로그
- 시드 · 계정 이름 — hana_photo · minjun_dev · seoyeon_books · jiho_cafe · yuna_locked · news_bot · noisy_cho · troll_kim · spam_shop · promo_lee · scam_park · newbie_wait · blocker_baek · fan_ryu · qa_blank · daily_woo · cafe_moon · dn_len20 · dn_len21 · req_yoon · mute_jang · filt_hong · qa_edit · qa_fresh
- 시드 · 비워 둔 것 — 서버 규칙 · 이용 약관 · 도메인 차단 · 이메일 도메인 차단 · IP 규칙 · 사용자명 규칙 · 릴레이 · 웹훅 · 연합 서버
- 가입 방식은 "누구나 가입"이다. 새로 가입한 계정은 승인 대기가 되지 않는다
- 시드(신고 · 이의제기 · newbie_wait · 유행 대기 · 공지)를 처리하는 케이스는 시드 대신 직접 만든 데이터로 쓴다
- 이메일 도메인 차단을 가입으로 확인하는 케이스는 mastodon.maxihan.com 도메인을 차단해 쓴다(지어낸 도메인은 MX · A 레코드가 없어 차단 전에 다른 오류가 난다). maxihan.com 은 차단하지 않는다. 만든 차단과 가입한 계정은 끝에서 지운다
- 유행 검토 대기 글은 실행 시작 때 준비가 다시 만든다. "대기 중 유행 게시물이 있다" 전제는 이 시드로 채운다

## 배운 것
- 요령 · 기다리기 — 테스트 실행기가 브라우저 언어를 영어로 정해 두어 헤더 설정만으로는 영어 화면이 뜬다. 한국어로보기 도우미가 요청마다 accept-language 를 ko-KR 로 바꿔 넣는다(로그인하기가 부른다)
- 요령 · 데이터 — 관리 API 는 Owner 로그인 상태에서 POST /api/v1/apps 로 앱을 만들고 GET /oauth/authorize 의 [승인] 뒤 주소의 code 로 POST /oauth/token 을 불러 admin:read admin:write 토큰을 받는다(관리토큰받기)
- 요령 · 데이터 — 신고는 POST /api/v1/reports 로 만들고(글을 담을 때는 GET /api/v1/accounts/:id/statuses 로 최근 글 번호를 읽는다) 끝에서 POST /api/v1/admin/reports/:id/resolve 로 해결한다. 계정 번호는 GET /api/v1/admin/accounts?username=아이디 로 찾고, 조치 해제 · 승인 · 거부는 POST /api/v1/admin/accounts/:id/:action(unsilence · unsuspend · approve · reject …)이다
- 요령 · 데이터 — 도메인 차단 · 이메일 도메인 차단 · IP 규칙은 /api/v1/admin/domain_blocks · /api/v1/admin/email_domain_blocks · /api/v1/admin/ip_blocks 에 POST 로 만들고 DELETE /api/v1/admin/domain_blocks/:id · /api/v1/admin/email_domain_blocks/:id · /api/v1/admin/ip_blocks/:id 로 지운다
- 요령 · 데이터 — 신규 로컬 계정은 별도 요청 창으로 GET /auth/sign_up 의 폼 토큰을 읽고 3.5초 뒤 POST /auth 로 가입한다(3초 안에 보내면 "너무 빠르게 양식이 제출되었습니다"). 이메일은 @maxihan.com 이고(이메일 도메인 차단 케이스가 mastodon.maxihan.com 을 막아도 가입이 된다) 확인 전 상태로 생긴다
- 요령 · 데이터 — 승인 대기 계정은 /admin/settings/registrations 에서 "가입하려면 승인이 필요함"으로 바꿔 가입시킨 뒤 "누구나 가입 할 수 있음"으로 되돌린다. 가입 방식은 서버에 하나라 PC · 휴대폰이 겹치면 계정이 다른 상태로 생겨, 로컬계정만들기가 만든 뒤 GET /api/v1/admin/accounts/:id 의 approved 를 읽어 맞춘다. "누구나 가입" 일 때 [신원 확인]하면 서버가 승인하므로 이메일 확인은 되돌리기 전에 한다(확인된승인대기계정만들기)
- 요령 · 되돌리기 — 만든 계정은 승인 대기면 POST /api/v1/admin/accounts/:id/reject, 아니면 정지(POST /api/v1/admin/accounts/:id/action type=suspend) 뒤 DELETE /api/v1/admin/accounts/:id 로 지운다. 거부 · 삭제는 비동기라 목록에서 바로 사라지지 않고 정지된 줄로 잠시 남는다
- 요령 · 기다리기 — 승인 대기 [거부] 같은 일괄 버튼과 위험 버튼은 브라우저 확인 창을 띄운다. 누르기 전에 확인창답하기(page, true) 를 부른다. 안 부르면 창이 닫혀 아무 일도 안 일어난다
- 요령 · 기다리기 — 사이드바는 지금 화면의 묶음만 펼쳐진다. 다른 묶음의 메뉴는 묶음 이름을 먼저 눌러 펼친 뒤 고른다(사이드바.묶음메뉴선택). 휴대폰은 [토글 메뉴]를 먼저 연다
- 요령 · 데이터 — 새로 가입한 계정은 [로그인 상태] "확인 중"이라 로그인이 안 된다. 로그인 · 글쓰기 · 이의제기가 필요하면 확인된계정만들기(상세 [신원 확인])로 만든 뒤 새창로그인 창에서 한다
- 요령 · 데이터 — 사용자 글은 새창로그인 창의 토큰으로 POST /api/v1/statuses(그림은 먼저 POST /api/v2/media), 지울 때 DELETE /api/v1/statuses/:id, 프로필 항목 · 아바타는 PATCH /api/v1/accounts/update_credentials 로 만든다
- 요령 · 데이터 — 이의제기는 계정조치하기(silence)로 처벌을 남긴 뒤 그 계정 창의 /disputes/strikes 에서 [이의 제출]을 보낸다(이의낸계정만들기)
- 요령 · 공용 서버 — 서버 규칙이 있으면 가입 화면 앞에 규칙 수락(POST /auth/acceptance)이 붙는다. 로컬계정만들기가 수락 폼을 보내고 가입한다
- 요령 · 기다리기 — 관리 화면 폼 제출 · data-method 링크(삭제 · 이동)는 화면 전체를 다시 읽는다. 누르기와 load 이벤트를 같이 기다린다. 제출 직후 새로고침은 POST 응답을 받은 뒤에 한다
- 요령 · 공용 서버 — /api/v2/instance(/about 서버 규칙 · 신고 카테고리 규칙 선택지) · /api/v1/custom_emojis 응답은 서버 캐시(max-age=300)라 방금 만든 규칙 · 에모지가 몇 분 안 보인다. 30초 한도 안에서는 못 맞춘다
- 요령 · 되돌리기 — 서버 설정 케이스는 PC · 휴대폰이 같은 설정을 동시에 바꾼다. 읽은 값이 막 바꿀 값과 같으면 기본값으로 되돌린다. 추천 계정 칸은 자기 아이디만 빼고 저장한다
- 요령 · 데이터 — 역할 변경 화면 주소는 계정 번호가 아니라 사용자 번호(/admin/users/:id/role)라 계정 상세 [역할 변경] 링크에서 읽는다. [기본 권한]을 바꾼 케이스는 finally 에서 되돌린다
- 요령 · 기다리기 — 대시보드 숫자 타일은 따로 늦게 채워진다. 판정하는 타일마다 채워질 때까지 기다린다
- 요령 · 기다리기 — 폼 제출 직후 관리 API 도우미를 부르면 토큰 받기가 화면을 옮겨 완료 알림이 사라진다. 알림을 먼저 읽고 API 를 부른다
- 요령 · 공용 서버 — 시드 자료(spam_shop 미해결 신고 · 대기 중 유행 태그 #가을)와 이용 약관 초안은 다른 실행이 바꾼다. 목록 · 카드를 보는 케이스는 신고만들기로 자기 신고를 만들고 끝에 신고해결로 정리한다
