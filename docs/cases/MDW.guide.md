<!-- guide-version: 1 -->
# MDW 서비스 가이드 요약

## 서비스
Mastodon v4.7.5 웹(우리 포크 qa 브랜치)을 https://mastodon.maxihan.com 에 띄운 단독 서버다. 다른 서버와 연합하지 않는다.
글 쓰기 · 부스트 · 좋아요 · 팔로우 · 알림 · 검색 · 리스트 · 설정을 브라우저에서 쓴다.

## 테스트할 때 지킬 것
- 로그인 아이디는 이메일(<아이디>@maxihan.com)이다
- 실서비스 데이터가 없는 시험 서버다. 서버 메일(가입 확인 · 암호 재설정)은 바깥으로 안 나가고 Mailpit 에만 쌓여 메일 링크를 따라가는 흐름은 막힌다
- 같은 서버를 웹 · 앱 · 운영툴 · API 테스트가 같이 쓴다. 케이스가 만든 글 · 미디어 · 리스트 · 필터는 케이스 끝에서 지운다
- 계정 상태를 바꾸는 일(정지 · 침묵 · 역할 변경 · 삭제)은 두 번째 사용자(qa_user2)에게만 하고 끝에서 되돌린다. qa_admin · qa_mod · qa_user1 은 건드리지 않는다
- 시드는 이름(계정 이름 · 글 내용 · 리스트 이름)으로 찾는다. 글 번호 · 계정 번호 같은 숫자 ID 는 케이스에 넣지 않는다(준비 때 다시 만든 글은 번호가 바뀐다)
- 개수는 "n개 이상"으로 확인한다. 같은 실행의 다른 케이스가 글 · 알림 · 리스트를 더한다
- 시드는 바꾸지 않는다(신고 해결 · 승인 · 정지 · 삭제). 바꾸는 요구는 같은 꼴의 데이터를 케이스가 만들고 끝에서 지운다. 예외: mute_jang 뮤트 · 해제. 팔로우 요청 승인 · 거절과 걸러진 알림 수락 · 무시는 시드 요청(req_yoon · filt_hong)을 쓰지 않는다. 준비가 실행 전에 한 번 만든 요청이라 같은 실행의 3회 반복이나 다른 케이스가 처리하면 없어진다. 케이스가 요청을 직접 만들고 끝에서 정리한다(`tpx-cases` `5-data.md` 차례 1 · 본보기 `tests/mdi/MDI-FN-ACCT-058.spec.ts` · 2026-12-20)
- 일회용 계정 하나는 케이스 하나만 쓰고 끝(finally)에서 바꾼 것을 되돌린다(암호는 원래 값, 이메일 변경은 대기 취소, 2단계 인증은 끈다). 계정 삭제 · 이동은 마지막 확인 직전까지만 하고 취소한다
- 가입 케이스는 사용자명을 tc_signup 으로 시작하게 쓴다. 준비 때 tc_signup 으로 시작하는 계정을 모두 지운다
- 유행 글은 몇 시간이 지나면 식어 준비 때 다시 만든다. 유행 글 번호는 실행마다 바뀐다

## 테스트 데이터
- 시드 · hana_photo — 사진가. 팔로워가 가장 많다. 사진 3장 글 · 대체 텍스트 없는 사진 글 · 민감한 미디어와 내용 경고가 붙은 글 · 고정 글 2 · 추천 해시태그
- 시드 · minjun_dev — 투표 글(진행 중 단일 선택 · 다중 선택 · 마감) · 500자에 가까운 긴 글 · 수정된 글 · qa_user1 멘션
- 시드 · seoyeon_books — 내용 경고 글 · 글타래 3개(첫 글 수정됨) · 조용한 공개 글 · 인용 불가 글. qa_user1 에게 팔로우 요청을 보낸 상태
- 시드 · jiho_cafe — 커스텀 에모지 글 · 답글 · qa_user1 글 인용
- 시드 · yuna_locked — 잠긴 계정. 팔로워만 공개 글. qa_user2 는 승인됨, qa_user1 은 팔로우 요청 대기
- 시드 · news_bot — 봇 계정. 링크 카드가 붙은 글. qa_user1 이 새 글 알림(벨)을 켜고 팔로우했다
- 시드 · noisy_cho — qa_user1 이 뮤트한 계정
- 시드 · troll_kim — qa_user1 이 차단한 계정
- 시드 · spam_shop · promo_lee — qa_user1 의 걸러진 알림에 뜨는 계정(promo_lee 는 제한된 계정)
- 시드 · blocker_baek — qa_user1 을 차단한 계정. 이 프로필을 열면 차단당한 화면이고 팔로우가 안 된다
- 시드 · fan_ryu — qa_user1 을 팔로우한다. qa_user1 은 팔로우하지 않는다
- 시드 · daily_woo — qa_user1 이 팔로우한다. 글 28건이 20일 전부터 한 시간 간격으로 있다. 홈 첫 화면에는 안 보인다
- 시드 · cafe_moon — qa_user1 이 팔로우하지 않는다. #카페 공개 글 1건이 해시태그 팔로우로 홈에 들어온다
- 시드 · dn_len20 · dn_len21 — 표시 이름이 정확히 20자 · 21자다
- 시드 · req_yoon — qa_user1 에게 팔로우 요청을 보낸 상태
- 시드 · mute_jang — qa_user1 이 팔로우하고 글이 2건 있다
- 시드 · filt_hong — qa_user1 에게 보낸 개인 멘션이 걸러진 알림 요청으로 와 있다
- 시드 · qa_blank — 팔로우 · 글 · 해시태그 팔로우가 없는 빈 계정(로그인 정보 없음)
- 시드 · qa_edit — 프로필을 고쳐도 되는 계정(로그인 정보 없음)
- 시드 · qa_fresh — 가입 직후 상태의 활성 계정(로그인 정보 없음)
- 시드 · qa_user1 로 보이는 것 — 홈(부스트 · 답글 · 인용 · 투표 · 사진 · 내용 경고 · 링크 카드, 공지 1), 알림 여러 종류, 걸러진 알림(spam_shop · promo_lee), 팔로우 요청 seoyeon_books · req_yoon, 북마크 · 좋아요 · 고정 글, 리스트 "개발 소식"(minjun_dev · news_bot) · "친구"(hana_photo · jiho_cafe · qa_user2, 홈에서 숨김), 팔로우한 해시태그 #오늘의사진 · #카페, 컬렉션 "좋아하는 사진가", 개인 멘션(hana_photo · qa_user2), 뮤트 noisy_cho · 차단 troll_kim · 도메인 차단 spam.example, 필터 "스포일러"(경고) · "광고"(숨기기), minjun_dev 개인 메모
- 시드 · qa_user1 홈 맨 위 글 — minjun_dev 영어 글 · hana_photo 의 "스포" 답글 · minjun_dev 인용 "승인 필요" 글 · jiho_cafe 재인용 · hana_photo 승인 대기 인용 · jiho_cafe 오디오 글 · hana_photo 영상 글
- 시드 · qa_user2 로 보이는 것 — yuna_locked 팔로워만 글, 리스트 "사진", #가을 팔로우, spam_shop 7일 뮤트, 북마크
- 시드 · 유행 중 — 글 2(hana_photo 야경 · minjun_dev) · 해시태그 #마스토돈 · #오늘의사진 · 소식 1(Mastodon 4.7 블로그). 실시간 피드 이 서버 공개 글 40개 이상. 프로필 책자에 발견 가능 계정
- 일회용 · 암호 변경 — 암호 변경
- 일회용 · 이메일 변경 — 이메일 주소 변경
- 일회용 · 2단계 인증 — 2단계 인증 켜기
- 일회용 · 계정 삭제 — 계정 삭제(마지막 확인 직전까지)
- 일회용 · 계정 이동 — 다른 계정으로 이동(마지막 확인 직전까지)
- 일회용 · 계정 이동 대상 — 이동을 받는 쪽. 일회용 · 계정 이동을 별칭으로 등록해 두었다
- 일회용 · 이메일 확인 대기 — 이메일 확인 대기 화면 · 확인 메일 다시 보내기

## 배운 것
- 요령 · 데이터 — 신규 가입 계정은 신규계정로그인 도우미로 만든다. 가입 양식 GET /auth/sign_up 을 받은 뒤 3초가 지나야 POST /auth 가 받아들여지고, 관리자 창에서 GET /admin/accounts 로 찾아 POST /admin/accounts/{id}/confirmation 로 이메일을 확인한다. 준비 때 지워져 정리하지 않는다
- 요령 · 데이터 — 케이스가 쓸 글은 글올리기(POST /api/v1/statuses)로 만들고 finally 에서 글지우기(DELETE /api/v1/statuses/{id})로 지운다. 첫 단계에서 내글지우기(GET /api/v1/accounts/verify_credentials · GET /api/v1/accounts/{id}/statuses)로 지난 실행이 남긴 같은 머리글의 글을 지운다. 토큰은 로그인한 창의 홈 HTML 시작 상태에서 읽는다
- 요령 · 데이터 — 시드 계정 · 글은 계정번호(GET /api/v1/accounts/lookup) · 계정글찾기로 이름 · 내용으로 찾는다. 숫자 번호를 케이스에 적지 않는다
- 요령 · 기다리기 — 실행 브라우저 언어가 영어로 고정돼 있어 비로그인 화면은 영어로 뜬다. 화면을 열기 전에 한국어화면 도우미(모든 요청에 한국어 헤더)를 건다. 로그인 도우미는 스스로 건다
- 요령 · 공용 서버 — qa_user2 를 관리자 정지 · 제한하면 세션 토큰이 끊기고 알림이 걸러지며 공개 글이 타임라인에서 빠진다. 정지 · 제한 표시는 응답 모킹으로 보고 실제 조치는 끝에서 꼭 되돌린다
- 요령 · 공용 서버 — 일회용 역할 하나를 여러 케이스가 같이 쓰면(2단계 인증 · 암호 변경 · 계정 이동) 동시에 돌 때 서로 깨뜨린다. 한 판 빨강이 이 까닭이면 하나씩 다시 돌려 가른다. 2단계 인증은 같은 30초 칸 코드를 두 번 받지 않아 이단계인증활성화 도우미가 다음 칸까지 기다렸다 다시 넣는다
- 요령 · 되돌리기 — 암호 변경 케이스는 저장을 눌렀으면 finally 에서 늘 원래 암호로 되돌린다. 2단계 인증 정리는 관리자 화면 [2단계 인증을 비활성화]로, 리디렉트 취소는 /settings/migration 에서 한다
- 요령 · 되돌리기 — /relationships 일괄 해제 · 일부 삭제 확인은 브라우저 confirm 이라 dialog 이벤트로 받는다
- 요령 · 데이터 — 유행 끔 · 피드 끔 · 느린 모드는 문서 응답의 initial-state meta(trends_enabled · local_live_feed_access · use_pending_items)를 바꿔 만든다. 피드 끔 문구는 목록이 비어야 떠 GET /api/v1/timelines/public 도 [] 로 준다
- 요령 · 데이터 — 만기 같은 화면 양식에 없는 필터 값은 POST /api/v2/filters(expires_in)로 만든다. 글을 필터에 붙이는 것은 글 메뉴 [이 게시물을 필터] 창으로 한다
- 요령 · 데이터 — 프로필 저장 결과는 응답 본문이 아니라 저장 뒤 GET /api/v1/profile 로 읽는다. 프로필 편집 창은 열린 직후 다시 그려져 글자 수 표시가 붙은 뒤 채운다
- 요령 · 데이터 — 자기가 만든 앱은 승인 화면을 건너뛴다. 승인 · 거부 화면은 신규 계정이 만든 앱 키로 연다
- 요령 · 기다리기 — 신규 가입 계정 케이스는 30초가 빠듯하다. 로그인 뒤 홈을 열지 말고 다음 화면으로 바로 간다. 그 계정에 오는 알림은 [알림]을 다시 열며 12초 안쪽으로 기다린다
- 요령 · 기다리기 — 오류 알림 막대는 role=status 이고 제목이 상태 코드, 응답 JSON 의 error 가 문장이다
- 요령 · 기다리기 — [확인 링크 다시 보내기]는 누른 뒤 카운트다운 동안 꺼진다. 화면을 열기 전에 page.clock 을 걸고 runFor 로 넘긴다
- 요령 · 데이터 — 준비 API(글): POST /api/v1/statuses · PUT /api/v1/statuses/{id} · GET /api/v1/statuses/{id} · POST /api/v1/statuses/{id}/favourite · POST /api/v1/statuses/{id}/pin · POST /api/v1/statuses/{id}/reblog · POST /api/v1/statuses/{id}/unreblog · POST /api/v1/polls/{id}/votes · POST /api/v2/media · GET /api/v1/media/{id} · GET /api/v1/timelines/public · GET /api/v1/tags/{id} · GET /api/v1/notifications · PATCH /api/v2/notifications/policy
- 요령 · 데이터 — 준비 API(계정 · 목록): GET /api/v1/accounts/verify_credentials · GET /api/v1/accounts/relationships · GET /api/v1/accounts/{id}/following · POST /api/v1/accounts/{id}/{id}(follow · unfollow · block · mute 등) · POST /api/v1/accounts/{id}/note · PATCH /api/v1/accounts/update_credentials · GET /api/v1/profile · PATCH /api/v1/profile · POST /api/v1/featured_tags · GET /api/v1/lists · POST /api/v1/lists · DELETE /api/v1/lists/{id} · POST /api/v1/lists/{id}/accounts · GET /api/v1/accounts/{id}/collections · POST /api/v1/collections · DELETE /api/v1/collections/{id} · GET /api/v2/filters · POST /api/v2/filters · DELETE /api/v2/filters/{id}
- 요령 · 데이터 — 준비 관리 화면(관리자 창): /admin/accounts · /admin/accounts/{id} · /admin/accounts/{id}/action · /admin/accounts/{id}/action/new · /admin/accounts/{id}/confirmation · /admin/email_domain_blocks · /admin/email_domain_blocks/new · /admin/email_domain_blocks/batch · /admin/tags/{id}
- 요령 · 데이터 — 시드에서 qa_user1 과 hana_photo 는 서로 팔로우한다. req_yoon 팔로우 요청은 준비가 실행 전마다 다시 만든다(2026-12-20). qa_user1 의 추천 계정(GET /api/v2/suggestions)은 비어 있다. RELATION 차단 케이스가 qa_user1 → qa_user2 팔로우를 풀어 두니, 팔로우가 필요한 케이스는 준비에서 POST /api/v1/accounts/{id}/follow 로 만든다
- 요령 · 기다리기 — 글 상세 [마지막으로 편집됨] 펼침 메뉴는 머리("N 번 수정됨")를 먼저 그리고 수정 기록 항목은 불러온 뒤 그린다. 항목은 waitFor 로 기다린 뒤 본다
