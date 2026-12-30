**덮는 범위** — 원장: 요구 1650 → 케이스 1201 · 제외 449(환경 한계 15 · 테스트 가치 없음 2 · 만들 수 없는 응답 432) · 빠짐 0 · 번호 가족 MDI-NEW 557 · API 1093

## 요구사항

| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |
|------|----|------|------|------|------|------|------|----------|
| 1 | 정상 | N1 | 토큰 없음 | client_name · redirect_uris 를 담아 POST /api/v1/apps 호출 | 응답에 client_id 와 client_secret 이 반환된다 | MDI-REQ-001 · API POST /api/v1/apps 200 | MDI-FN-OAUTH-001 | 2026-12-07 |
| 2 | 경계 | B1 | 토큰 없음 | client_name 60자로 POST /api/v1/apps 호출 | 앱이 등록되어 응답 코드가 200 으로 반환된다 | MDI-REQ-002 | MDI-FN-OAUTH-002 | 2026-12-07 |
| 494 | 경계 | B2 | 토큰 없음 | client_name 61자로 POST /api/v1/apps 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-002 | MDI-FN-OAUTH-003 | 2026-12-07 |
| 3 | 예외 | E1 | 토큰 없음 | client_name 을 비워 POST /api/v1/apps 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-003 · API POST /api/v1/apps 422 | MDI-FN-OAUTH-004 | 2026-12-07 |
| 4 | 예외 | E1 | 토큰 없음 | redirect_uris 없이 POST /api/v1/apps 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-004 | MDI-FN-OAUTH-005 | 2026-12-07 |
| 5 | 경계 | B1 | 토큰 없음 | redirect_uris 전체 2,000자로 POST /api/v1/apps 호출 | 앱이 등록되어 응답 코드가 200 으로 반환된다 | MDI-REQ-005 | MDI-FN-OAUTH-006 | 2026-12-07 |
| 495 | 경계 | B2 | 토큰 없음 | redirect_uris 전체 2,001자로 POST /api/v1/apps 호출 | 앱이 등록되지 않는다 | MDI-REQ-005 | MDI-FN-OAUTH-007 | 2026-12-07 |
| 6 | 정상 | N1 | 토큰 없음 | scopes 없이 POST /api/v1/apps 호출 | 등록된 앱의 scopes 가 read 하나로 반환된다 | MDI-REQ-006 | MDI-FN-OAUTH-008 | 2026-12-07 |
| 7 | 예외 | E1 | 토큰 없음 | 모르는 범위 qa_unknown 을 담아 POST /api/v1/apps 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-007 | MDI-FN-OAUTH-009 | 2026-12-07 |
| 8 | 예외 | E1 | 토큰 없음 | website 를 not-a-url 로 담아 POST /api/v1/apps 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-008 | MDI-FN-OAUTH-010 | 2026-12-07 |
| 9 | 경계 | B1 | 토큰 없음 | website 2,000자 URL 로 POST /api/v1/apps 호출 | 앱이 등록되어 응답 코드가 200 으로 반환된다 | MDI-REQ-009 | MDI-FN-OAUTH-011 | 2026-12-07 |
| 496 | 경계 | B2 | 토큰 없음 | website 2,001자 URL 로 POST /api/v1/apps 호출 | 앱이 등록되지 않는다 | MDI-REQ-009 | MDI-FN-OAUTH-012 | 2026-12-07 |
| 956 | 경계 | B1 | 토큰 없음 · 다른 케이스와 겹치지 않는 요청 IP | 같은 IP 로 client_name 이 없는 POST /api/v1/apps 를 10분 안에 5번 호출 | 5번째 호출까지 응답 코드가 422 로 반환된다 | MDI-REQ-010 | MDI-FN-OAUTH-042 | 2026-12-30 |
| 957 | 경계 | B2 | 토큰 없음 · 다른 케이스와 겹치지 않는 요청 IP | 같은 IP 로 POST /api/v1/apps 6번째 호출 | 6번째 응답 코드가 429 로 반환된다 | MDI-REQ-010 | MDI-FN-OAUTH-042 | 2026-12-30 |
| 10 | 정상 | N1 | 앱 토큰 보유 | 앱 토큰으로 GET /api/v1/apps/verify_credentials 호출 | 응답의 name 에 앱 이름이 반환된다 | MDI-REQ-011 · API GET /api/v1/apps/verify_credentials 200 | MDI-FN-OAUTH-013 | 2026-12-07 |
| 497 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/apps/verify_credentials 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-011 · API GET /api/v1/apps/verify_credentials 401 | MDI-FN-OAUTH-014 | 2026-12-07 |
| 11 | 정상 | N1 | 토큰 없음 | 로그인하지 않은 상태로 GET /oauth/authorize 호출 | 응답 코드가 302 이고 Location 이 /auth/sign_in 으로 반환된다 | MDI-REQ-012 | MDI-FN-OAUTH-015 | 2026-12-07 |
| 985 | 정상 | N1 | 웹 로그인 계정으로 로그인한 세션 보유 · 새로 등록한 앱 보유 | response_type=code 와 앱의 client_id · redirect_uri 로 GET /oauth/authorize 호출 | 응답 코드가 200 이고 앱 승인 양식이 반환된다 | MDI-REQ-013 · API GET /oauth/authorize 200 | MDI-FN-OAUTH-046 | 2026-12-30 |
| 986 | 정상 | N1 | 웹 로그인 계정으로 로그인한 세션 보유 · 새로 등록한 앱 보유 | 인가 화면에서 승인 | 등록한 redirect_uri 로 돌아가는 주소에 code 가 반환된다 | MDI-REQ-013 | MDI-FN-OAUTH-046 | 2026-12-30 |
| 992 | 예외 | E1 | 웹 로그인 계정으로 로그인한 세션 보유 | 등록하지 않은 client_id 로 GET /oauth/authorize 호출 | 응답 코드가 401 이고 승인 양식이 없는 오류 화면이 반환된다 | MDI-REQ-013 · API GET /oauth/authorize 401 | MDI-FN-OAUTH-049 | 2026-12-30 |
| 12 | 정상 | N1 | 새로 등록한 앱 보유 | grant_type=client_credentials 와 client_id · client_secret 으로 POST /oauth/token 호출 | 응답에 access_token 이 반환된다 | MDI-REQ-014 · API POST /oauth/token 200 | MDI-FN-OAUTH-016 | 2026-12-07 |
| 987 | 정상 | N1 | 웹 로그인 계정으로 로그인한 세션 보유 · 새로 등록한 앱 보유 | grant_type=authorization_code 와 받은 code 로 POST /oauth/token 호출 | 응답에 access_token 이 반환된다 | MDI-REQ-015 | MDI-FN-OAUTH-046 | 2026-12-30 |
| 988 | 정상 | N1 | 웹 로그인 계정으로 로그인한 세션 보유 · 새로 등록한 앱 보유 | 받은 토큰으로 GET /api/v1/accounts/verify_credentials 호출 | 로그인한 사용자의 계정이 200 으로 반환된다 | MDI-REQ-015 | MDI-FN-OAUTH-046 | 2026-12-30 |
| 13 | 예외 | E1 | 토큰 없음 | 틀린 client_id · client_secret 으로 POST /oauth/token 호출 | 응답의 error 가 invalid_client 이고 응답 코드가 401 로 반환된다 | MDI-REQ-016 · API POST /oauth/token 401 | MDI-FN-OAUTH-017 | 2026-12-07 |
| 14 | 예외 | E1 | 새로 등록한 앱 보유 | grant_type=authorization_code 와 틀린 code 로 POST /oauth/token 호출 | 응답의 error 가 invalid_grant 이고 응답 코드가 400 으로 반환된다 | MDI-REQ-017 · API POST /oauth/token 400 | MDI-FN-OAUTH-018 | 2026-12-07 |
| 15 | 예외 | E1 | read 범위로 등록한 앱 보유 | scope=write 로 client_credentials 토큰을 POST /oauth/token 에 요청 | 응답의 error 가 invalid_scope 이고 응답 코드가 400 으로 반환된다 | MDI-REQ-018 | MDI-FN-OAUTH-019 | 2026-12-07 |
| 989 | 예외 | E1 | 웹 로그인 계정 보유 · 새로 등록한 앱 보유 | grant_type=password 와 맞는 아이디 · 암호로 POST /oauth/token 호출 | 응답 코드가 4xx 이고 access_token 이 반환되지 않는다 | MDI-REQ-019 | MDI-FN-OAUTH-047 | 2026-12-30 |
| 990 | 예외 | E1 | 웹 로그인 계정으로 로그인한 세션 보유 · 새로 등록한 앱 보유 | code_challenge_method=plain 으로 GET /oauth/authorize 호출 | 응답 코드가 400 이고 승인 양식이 없는 오류 화면이 반환된다 | MDI-REQ-020 · API GET /oauth/authorize 400 | MDI-FN-OAUTH-048 | 2026-12-30 |
| 991 | 정상 | N1 | 웹 로그인 계정으로 로그인한 세션 보유 · 새로 등록한 앱 보유 | code_challenge_method=S256 으로 GET /oauth/authorize 호출 | S256 요청의 응답 코드가 200 이고 앱 승인 양식이 반환된다 | MDI-REQ-020 | MDI-FN-OAUTH-048 | 2026-12-30 |
| 17 | 정상 | N1 | 새로 등록한 앱 보유 | client_credentials 토큰 발급 요청 | 토큰 응답에 expires_in 이 반환되지 않는다 | MDI-REQ-021 | MDI-FN-OAUTH-021 | 2026-12-07 |
| 18 | 정상 | N1 | 새로 등록한 앱 보유 | 같은 앱 · 범위로 client_credentials 토큰 두 번 발급 요청 | 두 응답의 access_token 이 같은 값으로 반환된다 | MDI-REQ-022 | MDI-FN-OAUTH-022 | 2026-12-07 |
| 19 | 정상 | N1 | 새로 받은 앱 토큰 보유 | 그 토큰을 POST /oauth/revoke 로 폐기 후 GET /api/v1/apps/verify_credentials 호출 | 폐기한 토큰의 응답 코드가 401 로 반환된다 | MDI-REQ-024 · API POST /oauth/revoke 200 | MDI-FN-OAUTH-023 | 2026-12-07 |
| 993 | 정상 | N1 | 웹 로그인 계정으로 로그인한 세션 보유 · 푸시 구독이 있는 새 사용자 토큰 보유 | 그 토큰을 POST /oauth/revoke 로 폐기 후 GET /api/v1/push/subscription 호출 | 폐기 전 200 이던 푸시 구독 조회가 폐기 후 401 로 반환된다 | MDI-REQ-025 · API POST /oauth/revoke 200 | MDI-FN-OAUTH-050 | 2026-12-30 |
| 994 | 정상 | N1 | 웹 로그인 계정으로 로그인한 세션 보유 · 푸시 구독이 있는 새 사용자 토큰 보유 | 같은 앱과 사용자로 다시 받은 토큰으로 GET /api/v1/push/subscription 호출 | 다시 받은 토큰의 푸시 구독 조회 응답 코드가 404 로 반환된다 | MDI-REQ-025 | MDI-FN-OAUTH-050 | 2026-12-30 |
| 20 | 정상 | N1 | profile 범위 토큰 보유 | profile 범위 토큰으로 GET /oauth/userinfo 호출 | 응답의 preferred_username 이 일반 회원 계정 이름으로 반환된다 | MDI-REQ-026 · API GET /oauth/userinfo 200 | MDI-FN-OAUTH-024 | 2026-12-07 |
| 498 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /oauth/userinfo 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-026 · API GET /oauth/userinfo 401 | MDI-FN-OAUTH-025 | 2026-12-07 |
| 21 | 정상 | N1 | profile 범위 토큰 보유 | profile 범위 토큰으로 POST /oauth/userinfo 호출 | 응답의 preferred_username 이 일반 회원 계정 이름으로 반환된다 | MDI-REQ-027 | MDI-FN-OAUTH-026 | 2026-12-07 |
| 499 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /oauth/userinfo 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-027 | MDI-FN-OAUTH-027 | 2026-12-07 |
| 22 | 정상 | N1 | 토큰 없음 | 토큰 없이 GET /.well-known/oauth-authorization-server 호출 | 응답에 scopes_supported 목록이 반환된다 | MDI-REQ-028 · API GET /.well-known/oauth-authorization-server 200 | MDI-FN-OAUTH-028 | 2026-12-07 |
| 23 | 정상 | N1 | 토큰 없음 | 토큰 없이 GET /.well-known/oauth-authorization-server 호출 | Cache-Control 헤더가 max-age=0, private, must-revalidate 로 반환된다 | MDI-REQ-029 | MDI-FN-OAUTH-029 | 2026-12-07 |
| 24 | 정상 | N1 | read 범위 앱 토큰 보유 | read 범위 앱 토큰으로 GET /api/v1/timelines/public 호출 | read:statuses 가 필요한 API 의 응답 코드가 200 으로 반환된다 | MDI-REQ-030 | MDI-FN-OAUTH-030 | 2026-12-07 |
| 25 | 정상 | N1 | profile 범위 토큰 보유 | profile 범위 토큰으로 GET /api/v1/accounts/verify_credentials 호출 | 내 계정 응답 코드가 200 으로 반환된다 | MDI-REQ-031 | MDI-FN-OAUTH-031 | 2026-12-07 |
| 500 | 예외 | E1 | profile 범위 토큰 보유 | profile 범위 토큰으로 GET /api/v1/blocks 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-031 | MDI-FN-OAUTH-032 | 2026-12-07 |
| 26 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/timelines/home 호출 | 응답의 error 가 "액세스 토큰이 잘못되었습니다." 로 반환된다 | MDI-REQ-032 | MDI-FN-OAUTH-033 | 2026-12-07 |
| 501 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/statuses 호출 | GET /api/v1/statuses 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/statuses 401 | MDI-FN-OAUTH-034 | 2026-12-07 |
| 502 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/polls/{id} 호출 | GET /api/v1/polls/{id} 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/polls/{id} 401 | MDI-FN-OAUTH-034 | 2026-12-07 |
| 503 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/statuses/{id} 호출 | GET /api/v1/statuses/{id} 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/statuses/{id} 401 | MDI-FN-OAUTH-034 | 2026-12-07 |
| 504 | 예외 | E2 | 잘못된 토큰 보유 | 유행 링크가 없을 때 잘못된 토큰으로 GET /api/v1/timelines/link 호출 | GET /api/v1/timelines/link 응답 코드가 404 로 반환된다 | MDI-REQ-032 · API GET /api/v1/timelines/link 401 | MDI-FN-OAUTH-034 | 2026-12-07 |
| 505 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 acct=hana_photo 를 붙여 GET /api/v1/accounts/lookup 호출 | GET /api/v1/accounts/lookup 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/accounts/lookup 401 | MDI-FN-OAUTH-034 | 2026-12-07 |
| 506 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰과 없는 번호로 GET /api/v1/collections/{id} 호출 | GET /api/v1/collections/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-032 · API GET /api/v1/collections/{id} 401 | MDI-FN-OAUTH-034 | 2026-12-07 |
| 507 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/timelines/public 호출 | GET /api/v1/timelines/public 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/timelines/public 401 | MDI-FN-OAUTH-034 | 2026-12-07 |
| 508 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 POST /api/v1/accounts/{id}/endorse 호출 | POST /api/v1/accounts/{id}/endorse 응답 코드가 401 로 반환된다 | MDI-REQ-032 · API POST /api/v1/accounts/{id}/endorse 401 | MDI-FN-OAUTH-034 | 2026-12-07 |
| 509 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/statuses/{id}/context 호출 | GET /api/v1/statuses/{id}/context 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/statuses/{id}/context 401 | MDI-FN-OAUTH-034 | 2026-12-07 |
| 510 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/statuses/{id}/history 호출 | GET /api/v1/statuses/{id}/history 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/statuses/{id}/history 401 | MDI-FN-OAUTH-034 | 2026-12-07 |
| 511 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/accounts/{id}/statuses 호출 | GET /api/v1/accounts/{id}/statuses 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/accounts/{id}/statuses 401 | MDI-FN-OAUTH-035 | 2026-12-07 |
| 512 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 POST /api/v1/accounts/{id}/unendorse 호출 | POST /api/v1/accounts/{id}/unendorse 응답 코드가 401 로 반환된다 | MDI-REQ-032 · API POST /api/v1/accounts/{id}/unendorse 401 | MDI-FN-OAUTH-035 | 2026-12-07 |
| 513 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/timelines/tag/{hashtag} 호출 | GET /api/v1/timelines/tag/{hashtag} 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/timelines/tag/{hashtag} 401 | MDI-FN-OAUTH-035 | 2026-12-07 |
| 514 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/statuses/{id}/reblogged_by 호출 | GET /api/v1/statuses/{id}/reblogged_by 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/statuses/{id}/reblogged_by 401 | MDI-FN-OAUTH-035 | 2026-12-07 |
| 515 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/statuses/{id}/favourited_by 호출 | GET /api/v1/statuses/{id}/favourited_by 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/statuses/{id}/favourited_by 401 | MDI-FN-OAUTH-035 | 2026-12-07 |
| 516 | 예외 | E2 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/accounts/{account_id}/collections 호출 | GET /api/v1/accounts/{account_id}/collections 응답 코드가 200 으로 반환된다 | MDI-REQ-032 · API GET /api/v1/accounts/{account_id}/collections 401 | MDI-FN-OAUTH-035 | 2026-12-07 |
| 27 | 예외 | E1 | 폐기한 앱 토큰 보유 | 폐기한 토큰으로 GET /api/v1/timelines/public 호출 | 응답의 error 가 "액세스 토큰이 삭제되었습니다." 로 반환된다 | MDI-REQ-033 | MDI-FN-OAUTH-036 | 2026-12-07 |
| 28 | 예외 | E1 | profile 범위 토큰 보유 | profile 범위 토큰으로 GET /api/v1/timelines/home 호출 | 응답의 error 가 "This action is outside the authorized scopes" 로 반환된다 | MDI-REQ-035 | MDI-FN-OAUTH-037 | 2026-12-07 |
| 517 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /oauth/userinfo 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-035 · API GET /oauth/userinfo 403 | MDI-FN-OAUTH-037 | 2026-12-07 |
| 29 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/announcements 호출 | 응답의 error 가 "This method requires an authenticated user" 로 반환된다 | MDI-REQ-036 | MDI-FN-OAUTH-038 | 2026-12-07 |
| 982 | 예외 | E1 | 승인 대기 계정 토큰 보유 | 승인 대기 계정 토큰으로 GET /api/v1/accounts/verify_credentials 호출 | 응답 코드가 403 이고 error 가 "Your login is currently pending approval" 로 반환된다 | MDI-REQ-037 | MDI-FN-OAUTH-043 | 2026-12-30 |
| 30 | 예외 | E1 | 두 번째 사용자 로그인 비활성 상태 | 두 번째 사용자 토큰으로 GET /api/v1/accounts/verify_credentials 호출 | 응답의 error 가 "Your login is currently disabled" 로 반환된다 | MDI-REQ-038 | MDI-FN-OAUTH-039 | 2026-12-07 |
| 983 | 예외 | E1 | 일반 회원 토큰 보유 | 사용자 토큰으로 POST /api/v1/accounts 호출 | 응답 코드가 403 이고 error 가 "This method requires an client credentials authentication" 로 반환된다 | MDI-REQ-039 · API POST /api/v1/accounts 403 | MDI-FN-OAUTH-044 | 2026-12-30 |
| 31 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/admin/accounts 호출 | 응답의 error 가 "Forbidden" 이고 응답 코드가 403 으로 반환된다 | MDI-REQ-040 | MDI-FN-OAUTH-040 | 2026-12-07 |
| 984 | 예외 | E1 | 관리 범위를 받은 일반 회원 토큰 보유 | 관리 범위를 받은 일반 회원 토큰으로 GET /api/v1/admin/accounts 호출 | 응답 코드가 403 이고 error 가 "Forbidden" 로 반환된다 | MDI-REQ-041 | MDI-FN-OAUTH-045 | 2026-12-30 |
| 32 | 정상 | N1 | 토큰 없음 | 토큰 없이 GET /api/v1/timelines/public 호출 | 공개 타임라인 응답 코드가 200 으로 반환된다 | MDI-REQ-042 | MDI-FN-OAUTH-041 | 2026-12-07 |
| 33 | 정상 | N1 | 일반 회원 토큰 보유 | 폼 본문으로 title 을 담아 POST /api/v1/lists 호출 | 만든 리스트의 title 이 보낸 값으로 반환된다 | MDI-REQ-043 | MDI-FN-COMMON-001 | 2026-12-07 |
| 34 | 정상 | N1 | 일반 회원 토큰 보유 | JSON 본문으로 title 을 담아 POST /api/v1/lists 호출 | 만든 리스트의 title 이 보낸 값으로 반환된다 | MDI-REQ-044 | MDI-FN-COMMON-002 | 2026-12-07 |
| 35 | 정상 | N1 | 토큰 없음 | id[]= 두 개로 GET /api/v1/accounts 호출 | 계정 2건이 반환된다 | MDI-REQ-045 | MDI-FN-COMMON-003 | 2026-12-07 |
| 36 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | Content-Type 헤더가 application/json 으로 반환된다 | MDI-REQ-046 | MDI-FN-COMMON-004 | 2026-12-07 |
| 37 | 정상 | N1 | 일반 회원 토큰 보유 | 내 리스트를 DELETE /api/v1/lists/{id} 로 삭제 | 본문 없는 성공 응답이 200 과 {} 로 반환된다 | MDI-REQ-047 | MDI-FN-COMMON-005 | 2026-12-07 |
| 38 | 정상 | N1 | 토큰 없음 | GET /api/v1/accounts/lookup?acct=hana_photo 호출 | 계정 id 가 숫자로만 된 문자열로 반환된다 | MDI-REQ-048 | MDI-FN-COMMON-006 | 2026-12-07 |
| 39 | 정상 | N1 | 일반 회원 토큰 보유 | 글 두 건을 차례로 작성 | 나중 글의 id 가 먼저 글의 id 보다 크게 반환된다 | MDI-REQ-049 | MDI-FN-COMMON-007 | 2026-12-07 |
| 40 | 정상 | N1 | 토큰 없음 | GET /api/v1/timelines/public 호출 | Vary 헤더에 Authorization 이 반환된다 | MDI-REQ-050 | MDI-FN-COMMON-008 | 2026-12-07 |
| 41 | 정상 | N1 | 토큰 없음 | limit=1 로 GET /api/v1/timelines/public 호출 | Link 헤더에 rel="next" 주소가 반환된다 | MDI-REQ-051 | MDI-FN-COMMON-009 | 2026-12-07 |
| 42 | 정상 | N1 | 토큰 없음 | 첫 글 번호를 max_id 로 GET /api/v1/timelines/public 호출 | 모든 글의 id 가 max_id 보다 작게 반환된다 | MDI-REQ-052 | MDI-FN-COMMON-010 | 2026-12-07 |
| 43 | 정상 | N1 | 토큰 없음 | 오래된 글 번호를 since_id 로 GET /api/v1/timelines/public 호출 | 모든 글의 id 가 since_id 보다 크게 반환된다 | MDI-REQ-053 | MDI-FN-COMMON-011 | 2026-12-07 |
| 44 | 정상 | N1 | 토큰 없음 | 오래된 글 번호를 min_id 로 GET /api/v1/timelines/public 호출 | min_id 바로 다음 글부터 반환된다 | MDI-REQ-054 | MDI-FN-COMMON-012 | 2026-12-07 |
| 45 | 정상 | N1 | 토큰 없음 | limit=-2 로 GET /api/v1/timelines/public 호출 | 글 2건이 반환된다 | MDI-REQ-055 | MDI-FN-COMMON-013 | 2026-12-07 |
| 46 | 정상 | N1 | 토큰 없음 | limit=100 으로 GET /api/v1/timelines/public 호출 | 글 40건이 반환된다 | MDI-REQ-056 | MDI-FN-COMMON-014 | 2026-12-07 |
| 47 | 정상 | N1 | 토큰 없음 | offset=1 · limit=1 로 GET /api/v1/directory 호출 | offset=0 · limit=2 의 둘째 계정이 반환된다 | MDI-REQ-057 | MDI-FN-COMMON-015 | 2026-12-07 |
| 48 | 예외 | E1 | 일반 회원 토큰 보유 | offset=-1 로 GET /api/v2/search 호출 | 응답의 error 가 "Pagination values for offset and limit must be positive" 이고 응답 코드가 400 으로 반환된다 | MDI-REQ-058 | MDI-FN-COMMON-016 | 2026-12-07 |
| 49 | 정상 | N1 | 일반 회원 토큰 보유 | limit=80 으로 GET /api/v1/blocks 호출 | Link 헤더에 rel="next" 가 반환되지 않는다 | MDI-REQ-059 | MDI-FN-COMMON-017 | 2026-12-07 |
| 50 | 정상 | N1 | 토큰 없음 | limit 없이 GET /api/v1/timelines/public 호출 | 글 20건이 반환된다 | MDI-REQ-060 | MDI-FN-COMMON-018 | 2026-12-07 |
| 51 | 경계 | B1 | 토큰 없음 | limit=40 으로 GET /api/v1/timelines/public 호출 | 글 40건 이하가 반환된다 | MDI-REQ-061 | MDI-FN-COMMON-019 | 2026-12-07 |
| 518 | 경계 | B2 | 토큰 없음 | limit=41 로 GET /api/v1/timelines/public 호출 | 글 40건 이하가 반환된다 | MDI-REQ-061 | MDI-FN-COMMON-020 | 2026-12-07 |
| 52 | 정상 | N1 | 토큰 없음 | limit 없이 GET /api/v1/directory 호출 | 계정 40건이 반환된다 | MDI-REQ-062 | MDI-FN-COMMON-021 | 2026-12-07 |
| 53 | 경계 | B1 | 토큰 없음 | limit=80 으로 GET /api/v1/directory 호출 | 계정 80건 이하가 반환된다 | MDI-REQ-063 | MDI-FN-COMMON-022 | 2026-12-07 |
| 519 | 경계 | B2 | 토큰 없음 | limit=81 로 GET /api/v1/directory 호출 | 계정 80건 이하가 반환된다 | MDI-REQ-063 | MDI-FN-COMMON-023 | 2026-12-07 |
| 54 | 정상 | N1 | 일반 회원 토큰 보유 | limit 없이 GET /api/v1/notifications 호출 | 알림 40건 이하가 반환된다 | MDI-REQ-064 | MDI-FN-COMMON-024 | 2026-12-07 |
| 520 | 경계 | B1 | 일반 회원 토큰 보유 | limit=80 으로 GET /api/v1/notifications 호출 | 알림 80건 이하가 반환된다 | MDI-REQ-064 | MDI-FN-COMMON-025 | 2026-12-07 |
| 521 | 경계 | B2 | 일반 회원 토큰 보유 | limit=81 로 GET /api/v1/notifications 호출 | 알림 80건 이하가 반환된다 | MDI-REQ-064 | MDI-FN-COMMON-026 | 2026-12-07 |
| 55 | 경계 | B1 | 일반 회원 토큰 보유 | limit=1000 으로 GET /api/v1/notifications/unread_count 호출 | unread_count 의 count 가 1000건 이하가 반환된다 | MDI-REQ-065 | MDI-FN-COMMON-027 | 2026-12-07 |
| 522 | 경계 | B2 | 일반 회원 토큰 보유 | limit=1001 로 GET /api/v1/notifications/unread_count 호출 | unread_count 의 count 가 1000건 이하가 반환된다 | MDI-REQ-065 | MDI-FN-COMMON-028 | 2026-12-07 |
| 56 | 경계 | B1 | 일반 회원 토큰 보유 | limit=40 으로 GET /api/v2/search?type=accounts&q=qa 호출 | 검색 계정 40건 이하가 반환된다 | MDI-REQ-066 | MDI-FN-COMMON-029 | 2026-12-07 |
| 523 | 경계 | B2 | 일반 회원 토큰 보유 | limit=41 로 GET /api/v2/search?type=accounts&q=qa 호출 | 검색 계정 40건 이하가 반환된다 | MDI-REQ-066 | MDI-FN-COMMON-030 | 2026-12-07 |
| 57 | 경계 | B1 | 일반 회원 토큰 보유 | limit=40 으로 GET /api/v1/conversations 호출 | 대화 40건 이하가 반환된다 | MDI-REQ-067 | MDI-FN-COMMON-031 | 2026-12-07 |
| 524 | 경계 | B2 | 일반 회원 토큰 보유 | limit=41 로 GET /api/v1/conversations 호출 | 대화 40건 이하가 반환된다 | MDI-REQ-067 | MDI-FN-COMMON-032 | 2026-12-07 |
| 58 | 경계 | B1 | 일반 회원 토큰 보유 | limit=200 으로 GET /api/v1/followed_tags 호출 | 팔로우 태그 200건 이하가 반환된다 | MDI-REQ-068 | MDI-FN-COMMON-033 | 2026-12-07 |
| 525 | 경계 | B2 | 일반 회원 토큰 보유 | limit=201 로 GET /api/v1/followed_tags 호출 | 팔로우 태그 200건 이하가 반환된다 | MDI-REQ-068 | MDI-FN-COMMON-034 | 2026-12-07 |
| 59 | 경계 | B1 | 토큰 없음 | limit=100 으로 GET /api/v1/accounts/{id}/collections 호출 | 컬렉션 100건 이하가 반환된다 | MDI-REQ-069 | MDI-FN-COMMON-035 | 2026-12-07 |
| 526 | 경계 | B2 | 토큰 없음 | limit=101 로 GET /api/v1/accounts/{id}/collections 호출 | 컬렉션 100건 이하가 반환된다 | MDI-REQ-069 | MDI-FN-COMMON-036 | 2026-12-07 |
| 60 | 경계 | B1 | 토큰 없음 | limit=20 으로 GET /api/v1/trends/tags 호출 | 인기 태그 20건 이하가 반환된다 | MDI-REQ-070 | MDI-FN-COMMON-037 | 2026-12-07 |
| 527 | 경계 | B2 | 토큰 없음 | limit=21 로 GET /api/v1/trends/tags 호출 | 인기 태그 20건 이하가 반환된다 | MDI-REQ-070 | MDI-FN-COMMON-038 | 2026-12-07 |
| 61 | 경계 | B1 | 어드민 키 보유 | limit=200 으로 GET /api/v1/admin/accounts 호출 | 관리 계정 200건 이하가 반환된다 | MDI-REQ-071 | MDI-FN-COMMON-039 | 2026-12-07 |
| 528 | 경계 | B2 | 어드민 키 보유 | limit=201 로 GET /api/v1/admin/accounts 호출 | 관리 계정 200건 이하가 반환된다 | MDI-REQ-071 | MDI-FN-COMMON-040 | 2026-12-07 |
| 62 | 경계 | B1 | 어드민 키 보유 | limit=500 으로 GET /api/v1/admin/domain_blocks 호출 | 관리 도메인 차단 500건 이하가 반환된다 | MDI-REQ-072 | MDI-FN-COMMON-041 | 2026-12-07 |
| 529 | 경계 | B2 | 어드민 키 보유 | limit=501 로 GET /api/v1/admin/domain_blocks 호출 | 관리 도메인 차단 500건 이하가 반환된다 | MDI-REQ-072 | MDI-FN-COMMON-042 | 2026-12-07 |
| 63 | 예외 | E1 | 토큰 없음 | 없는 글 번호로 GET /api/v1/statuses/{id} 호출 | 응답 본문의 error 가 문자열로 반환된다 | MDI-REQ-073 | MDI-FN-COMMON-043 | 2026-12-07 |
| 64 | 예외 | E1 | 일반 회원 토큰 보유 | 남의 컬렉션을 PATCH /api/v1/collections/{id} 로 수정 | PATCH /api/v1/collections/{id} 응답 코드가 403 으로 반환된다 | MDI-REQ-074 · API PATCH /api/v1/collections/{id} 403 | MDI-FN-COMMON-044 | 2026-12-07 |
| 530 | 예외 | E1 | 일반 회원 토큰 보유 | 남의 컬렉션을 DELETE /api/v1/collections/{id} 로 삭제 | DELETE /api/v1/collections/{id} 응답 코드가 403 으로 반환된다 | MDI-REQ-074 · API DELETE /api/v1/collections/{id} 403 | MDI-FN-COMMON-044 | 2026-12-07 |
| 531 | 예외 | E1 | 일반 회원 토큰 보유 | 남의 컬렉션에 POST /api/v1/collections/{collection_id}/items 로 계정 추가 | POST /api/v1/collections/{collection_id}/items 응답 코드가 403 으로 반환된다 | MDI-REQ-074 · API POST /api/v1/collections/{collection_id}/items 403 | MDI-FN-COMMON-044 | 2026-12-07 |
| 532 | 예외 | E1 | 일반 회원 토큰 보유 | 남의 컬렉션 항목을 DELETE /api/v1/collections/{collection_id}/items/{id} 로 제거 | DELETE /api/v1/collections/{collection_id}/items/{id} 응답 코드가 403 으로 반환된다 | MDI-REQ-074 · API DELETE /api/v1/collections/{collection_id}/items/{id} 403 | MDI-FN-COMMON-044 | 2026-12-07 |
| 533 | 예외 | E1 | 일반 회원 토큰 보유 | 내가 들지 않은 컬렉션 항목에 POST /api/v1/collections/{collection_id}/items/{id}/revoke 호출 | POST /api/v1/collections/{collection_id}/items/{id}/revoke 응답 코드가 403 으로 반환된다 | MDI-REQ-074 · API POST /api/v1/collections/{collection_id}/items/{id}/revoke 403 | MDI-FN-COMMON-044 | 2026-12-07 |
| 534 | 예외 | E1 | 일반 회원 토큰 보유 | 남의 컬렉션을 PATCH /api/v1/collections/{id} 로 수정 | 응답의 error 가 "This action is not allowed" 로 반환된다 | MDI-REQ-074 | MDI-FN-COMMON-044 | 2026-12-07 |
| 65 | 예외 | E1 | 토큰 없음 | 없는 글 주소를 url 로 GET /api/oembed 호출 | GET /api/oembed 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/oembed 404 | MDI-FN-COMMON-045 | 2026-12-07 |
| 535 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 계정 번호를 account_id 로 POST /api/v1/reports 호출 | POST /api/v1/reports 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/reports 404 | MDI-FN-COMMON-045 | 2026-12-07 |
| 536 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 PUT /api/v1/lists/{id} 호출 | PUT /api/v1/lists/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API PUT /api/v1/lists/{id} 404 | MDI-FN-COMMON-045 | 2026-12-07 |
| 537 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v1/lists/{id} 호출 | DELETE /api/v1/lists/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/lists/{id} 404 | MDI-FN-COMMON-045 | 2026-12-07 |
| 538 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v1/media/{id} 호출 | DELETE /api/v1/media/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/media/{id} 404 | MDI-FN-COMMON-045 | 2026-12-07 |
| 539 | 예외 | E1 | 토큰 없음 | 없는 번호로 GET /api/v1/polls/{id} 호출 | GET /api/v1/polls/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/polls/{id} 404 | MDI-FN-COMMON-045 | 2026-12-07 |
| 540 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1/filters/{id} 호출 | GET /api/v1/filters/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/filters/{id} 404 | MDI-FN-COMMON-045 | 2026-12-07 |
| 541 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 PUT /api/v1/filters/{id} 호출 | PUT /api/v1/filters/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API PUT /api/v1/filters/{id} 404 | MDI-FN-COMMON-045 | 2026-12-07 |
| 542 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v1/filters/{id} 호출 | DELETE /api/v1/filters/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/filters/{id} 404 | MDI-FN-COMMON-045 | 2026-12-07 |
| 543 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 PUT /api/v2/filters/{id} 호출 | PUT /api/v2/filters/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API PUT /api/v2/filters/{id} 404 | MDI-FN-COMMON-045 | 2026-12-07 |
| 544 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v2/filters/{id} 호출 | DELETE /api/v2/filters/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v2/filters/{id} 404 | MDI-FN-COMMON-046 | 2026-12-07 |
| 545 | 예외 | E1 | 토큰 없음 | 없는 번호로 GET /api/v1/accounts/{id} 호출 | GET /api/v1/accounts/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/accounts/{id} 404 | MDI-FN-COMMON-046 | 2026-12-07 |
| 546 | 예외 | E1 | 일반 회원 토큰 보유 | 인기 링크가 아닌 url 로 GET /api/v1/timelines/link 호출 | GET /api/v1/timelines/link 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/timelines/link 404 | MDI-FN-COMMON-046 | 2026-12-07 |
| 547 | 예외 | E1 | 토큰 없음 | acct 에 없는 이름을 담아 GET /api/v1/accounts/lookup 호출 | GET /api/v1/accounts/lookup 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/accounts/lookup 404 | MDI-FN-COMMON-046 | 2026-12-07 |
| 548 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v1/collections/{id} 호출 | DELETE /api/v1/collections/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/collections/{id} 404 | MDI-FN-COMMON-046 | 2026-12-07 |
| 549 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 PATCH /api/v1/collections/{id} 호출 | PATCH /api/v1/collections/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API PATCH /api/v1/collections/{id} 404 | MDI-FN-COMMON-046 | 2026-12-07 |
| 550 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/accounts/{id}/pin 호출 | POST /api/v1/accounts/{id}/pin 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/pin 404 | MDI-FN-COMMON-046 | 2026-12-07 |
| 551 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/statuses/{id}/pin 호출 | POST /api/v1/statuses/{id}/pin 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/statuses/{id}/pin 404 | MDI-FN-COMMON-046 | 2026-12-07 |
| 552 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/tags/{id}/feature 호출 | POST /api/v1/tags/{id}/feature 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/tags/{id}/feature 404 | MDI-FN-COMMON-046 | 2026-12-07 |
| 553 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/accounts/{id}/mute 호출 | POST /api/v1/accounts/{id}/mute 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/mute 404 | MDI-FN-COMMON-046 | 2026-12-07 |
| 554 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/accounts/{id}/note 호출 | POST /api/v1/accounts/{id}/note 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/note 404 | MDI-FN-COMMON-047 | 2026-12-07 |
| 555 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 GET /api/v1/admin/reports/{id} 호출 | GET /api/v1/admin/reports/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/admin/reports/{id} 404 | MDI-FN-COMMON-047 | 2026-12-07 |
| 556 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 PUT /api/v1/admin/reports/{id} 호출 | PUT /api/v1/admin/reports/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API PUT /api/v1/admin/reports/{id} 404 | MDI-FN-COMMON-047 | 2026-12-07 |
| 557 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v1/conversations/{id} 호출 | DELETE /api/v1/conversations/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/conversations/{id} 404 | MDI-FN-COMMON-047 | 2026-12-07 |
| 558 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v1/featured_tags/{id} 호출 | DELETE /api/v1/featured_tags/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/featured_tags/{id} 404 | MDI-FN-COMMON-047 | 2026-12-07 |
| 559 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1/notifications/{id} 호출 | GET /api/v1/notifications/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/notifications/{id} 404 | MDI-FN-COMMON-047 | 2026-12-07 |
| 560 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/statuses/{id}/mute 호출 | POST /api/v1/statuses/{id}/mute 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/statuses/{id}/mute 404 | MDI-FN-COMMON-047 | 2026-12-07 |
| 561 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/tags/{name}/follow 호출 | POST /api/v1/tags/{name}/follow 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/tags/{name}/follow 404 | MDI-FN-COMMON-047 | 2026-12-07 |
| 562 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/accounts/{id}/block 호출 | POST /api/v1/accounts/{id}/block 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/block 404 | MDI-FN-COMMON-047 | 2026-12-07 |
| 563 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1/accounts/{id}/lists 호출 | GET /api/v1/accounts/{id}/lists 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/accounts/{id}/lists 404 | MDI-FN-COMMON-047 | 2026-12-07 |
| 564 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/accounts/{id}/unpin 호출 | POST /api/v1/accounts/{id}/unpin 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/unpin 404 | MDI-FN-COMMON-048 | 2026-12-07 |
| 565 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 GET /api/v1/admin/accounts/{id} 호출 | GET /api/v1/admin/accounts/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/admin/accounts/{id} 404 | MDI-FN-COMMON-048 | 2026-12-07 |
| 566 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 DELETE /api/v1/admin/accounts/{id} 호출 | DELETE /api/v1/admin/accounts/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/admin/accounts/{id} 404 | MDI-FN-COMMON-048 | 2026-12-07 |
| 567 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1/lists/{id}/accounts 호출 | GET /api/v1/lists/{id}/accounts 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/lists/{id}/accounts 404 | MDI-FN-COMMON-048 | 2026-12-07 |
| 568 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/lists/{id}/accounts 호출 | POST /api/v1/lists/{id}/accounts 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/lists/{id}/accounts 404 | MDI-FN-COMMON-048 | 2026-12-07 |
| 569 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v1/lists/{id}/accounts 호출 | DELETE /api/v1/lists/{id}/accounts 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/lists/{id}/accounts 404 | MDI-FN-COMMON-048 | 2026-12-07 |
| 570 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/statuses/{id}/unpin 호출 | POST /api/v1/statuses/{id}/unpin 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/statuses/{id}/unpin 404 | MDI-FN-COMMON-048 | 2026-12-07 |
| 571 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/tags/{id}/unfeature 호출 | POST /api/v1/tags/{id}/unfeature 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/tags/{id}/unfeature 404 | MDI-FN-COMMON-048 | 2026-12-07 |
| 572 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/accounts/{id}/follow 호출 | POST /api/v1/accounts/{id}/follow 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/follow 404 | MDI-FN-COMMON-048 | 2026-12-07 |
| 573 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/accounts/{id}/unmute 호출 | POST /api/v1/accounts/{id}/unmute 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/unmute 404 | MDI-FN-COMMON-048 | 2026-12-07 |
| 574 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 GET /api/v1/admin/ip_blocks/{id} 호출 | GET /api/v1/admin/ip_blocks/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/admin/ip_blocks/{id} 404 | MDI-FN-COMMON-049 | 2026-12-07 |
| 575 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 PUT /api/v1/admin/ip_blocks/{id} 호출 | PUT /api/v1/admin/ip_blocks/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API PUT /api/v1/admin/ip_blocks/{id} 404 | MDI-FN-COMMON-049 | 2026-12-07 |
| 576 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 DELETE /api/v1/admin/ip_blocks/{id} 호출 | DELETE /api/v1/admin/ip_blocks/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/admin/ip_blocks/{id} 404 | MDI-FN-COMMON-049 | 2026-12-07 |
| 577 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1/statuses/{id}/quotes 호출 | GET /api/v1/statuses/{id}/quotes 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/statuses/{id}/quotes 404 | MDI-FN-COMMON-049 | 2026-12-07 |
| 578 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/statuses/{id}/reblog 호출 | POST /api/v1/statuses/{id}/reblog 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/statuses/{id}/reblog 404 | MDI-FN-COMMON-049 | 2026-12-07 |
| 579 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1/statuses/{id}/source 호출 | GET /api/v1/statuses/{id}/source 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/statuses/{id}/source 404 | MDI-FN-COMMON-049 | 2026-12-07 |
| 580 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/statuses/{id}/unmute 호출 | POST /api/v1/statuses/{id}/unmute 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/statuses/{id}/unmute 404 | MDI-FN-COMMON-049 | 2026-12-07 |
| 581 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/tags/{name}/unfollow 호출 | POST /api/v1/tags/{name}/unfollow 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/tags/{name}/unfollow 404 | MDI-FN-COMMON-049 | 2026-12-07 |
| 582 | 예외 | E1 | 토큰 없음 | 없는 번호로 POST /api/v1/accounts/{id}/endorse 호출 | POST /api/v1/accounts/{id}/endorse 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/endorse 404 | MDI-FN-COMMON-049 | 2026-12-07 |
| 583 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/accounts/{id}/unblock 호출 | POST /api/v1/accounts/{id}/unblock 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/unblock 404 | MDI-FN-COMMON-049 | 2026-12-07 |
| 584 | 예외 | E1 | 토큰 없음 | 없는 번호로 GET /api/v1/statuses/{id}/context 호출 | GET /api/v1/statuses/{id}/context 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/statuses/{id}/context 404 | MDI-FN-COMMON-050 | 2026-12-07 |
| 585 | 예외 | E1 | 토큰 없음 | 없는 번호로 GET /api/v1/statuses/{id}/history 호출 | GET /api/v1/statuses/{id}/history 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/statuses/{id}/history 404 | MDI-FN-COMMON-050 | 2026-12-07 |
| 586 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v2/filters/keywords/{id} 호출 | GET /api/v2/filters/keywords/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v2/filters/keywords/{id} 404 | MDI-FN-COMMON-050 | 2026-12-07 |
| 587 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 PUT /api/v2/filters/keywords/{id} 호출 | PUT /api/v2/filters/keywords/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API PUT /api/v2/filters/keywords/{id} 404 | MDI-FN-COMMON-050 | 2026-12-07 |
| 588 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v2/filters/keywords/{id} 호출 | DELETE /api/v2/filters/keywords/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v2/filters/keywords/{id} 404 | MDI-FN-COMMON-050 | 2026-12-07 |
| 589 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v2/filters/statuses/{id} 호출 | GET /api/v2/filters/statuses/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v2/filters/statuses/{id} 404 | MDI-FN-COMMON-050 | 2026-12-07 |
| 590 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v2/filters/statuses/{id} 호출 | DELETE /api/v2/filters/statuses/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v2/filters/statuses/{id} 404 | MDI-FN-COMMON-050 | 2026-12-07 |
| 591 | 예외 | E1 | 토큰 없음 | 없는 번호로 GET /api/v1/accounts/{id}/statuses 호출 | GET /api/v1/accounts/{id}/statuses 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/accounts/{id}/statuses 404 | MDI-FN-COMMON-050 | 2026-12-07 |
| 592 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/accounts/{id}/unfollow 호출 | POST /api/v1/accounts/{id}/unfollow 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/unfollow 404 | MDI-FN-COMMON-050 | 2026-12-07 |
| 593 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/statuses/{id}/bookmark 호출 | POST /api/v1/statuses/{id}/bookmark 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/statuses/{id}/bookmark 404 | MDI-FN-COMMON-050 | 2026-12-07 |
| 594 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/statuses/{id}/unreblog 호출 | POST /api/v1/statuses/{id}/unreblog 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/statuses/{id}/unreblog 404 | MDI-FN-COMMON-051 | 2026-12-07 |
| 595 | 예외 | E1 | 토큰 없음 | 없는 번호로 GET /api/v1/accounts/{id}/followers 호출 | GET /api/v1/accounts/{id}/followers 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/accounts/{id}/followers 404 | MDI-FN-COMMON-051 | 2026-12-07 |
| 596 | 예외 | E1 | 토큰 없음 | 없는 번호로 GET /api/v1/accounts/{id}/following 호출 | GET /api/v1/accounts/{id}/following 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/accounts/{id}/following 404 | MDI-FN-COMMON-051 | 2026-12-07 |
| 597 | 예외 | E1 | 토큰 없음 | 없는 번호로 POST /api/v1/accounts/{id}/unendorse 호출 | POST /api/v1/accounts/{id}/unendorse 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/unendorse 404 | MDI-FN-COMMON-051 | 2026-12-07 |
| 598 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/conversations/{id}/read 호출 | POST /api/v1/conversations/{id}/read 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/conversations/{id}/read 404 | MDI-FN-COMMON-051 | 2026-12-07 |
| 599 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1/scheduled_statuses/{id} 호출 | GET /api/v1/scheduled_statuses/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/scheduled_statuses/{id} 404 | MDI-FN-COMMON-051 | 2026-12-07 |
| 600 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 PUT /api/v1/scheduled_statuses/{id} 호출 | PUT /api/v1/scheduled_statuses/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API PUT /api/v1/scheduled_statuses/{id} 404 | MDI-FN-COMMON-051 | 2026-12-07 |
| 601 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v1/scheduled_statuses/{id} 호출 | DELETE /api/v1/scheduled_statuses/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/scheduled_statuses/{id} 404 | MDI-FN-COMMON-051 | 2026-12-07 |
| 602 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/statuses/{id}/favourite 호출 | POST /api/v1/statuses/{id}/favourite 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/statuses/{id}/favourite 404 | MDI-FN-COMMON-051 | 2026-12-07 |
| 603 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 GET /api/v1/admin/domain_allows/{id} 호출 | GET /api/v1/admin/domain_allows/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/admin/domain_allows/{id} 404 | MDI-FN-COMMON-051 | 2026-12-07 |
| 604 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 DELETE /api/v1/admin/domain_allows/{id} 호출 | DELETE /api/v1/admin/domain_allows/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/admin/domain_allows/{id} 404 | MDI-FN-COMMON-052 | 2026-12-07 |
| 605 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 PUT /api/v1/admin/domain_blocks/{id} 호출 | PUT /api/v1/admin/domain_blocks/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API PUT /api/v1/admin/domain_blocks/{id} 404 | MDI-FN-COMMON-052 | 2026-12-07 |
| 606 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 DELETE /api/v1/admin/domain_blocks/{id} 호출 | DELETE /api/v1/admin/domain_blocks/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/admin/domain_blocks/{id} 404 | MDI-FN-COMMON-052 | 2026-12-07 |
| 607 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/statuses/{id}/unbookmark 호출 | POST /api/v1/statuses/{id}/unbookmark 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/statuses/{id}/unbookmark 404 | MDI-FN-COMMON-052 | 2026-12-07 |
| 608 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v1/suggestions/{account_id} 호출 | DELETE /api/v1/suggestions/{account_id} 응답 코드가 200 으로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/suggestions/{account_id} 404 | MDI-FN-COMMON-052 | 2026-12-07 |
| 609 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1/timelines/list/{list_id} 호출 | GET /api/v1/timelines/list/{list_id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/timelines/list/{list_id} 404 | MDI-FN-COMMON-052 | 2026-12-07 |
| 610 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 POST /api/v1/admin/reports/{id}/reopen 호출 | POST /api/v1/admin/reports/{id}/reopen 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/admin/reports/{id}/reopen 404 | MDI-FN-COMMON-052 | 2026-12-07 |
| 611 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/statuses/{id}/unfavourite 호출 | POST /api/v1/statuses/{id}/unfavourite 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/statuses/{id}/unfavourite 404 | MDI-FN-COMMON-052 | 2026-12-07 |
| 612 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v2/notifications/{group_key} 호출 | GET /api/v2/notifications/{group_key} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v2/notifications/{group_key} 404 | MDI-FN-COMMON-052 | 2026-12-07 |
| 613 | 예외 | E1 | 토큰 없음 | 없는 번호로 GET /api/v1/accounts/{id}/endorsements 호출 | GET /api/v1/accounts/{id}/endorsements 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/accounts/{id}/endorsements 404 | MDI-FN-COMMON-052 | 2026-12-07 |
| 614 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 POST /api/v1/admin/accounts/{id}/action 호출 | POST /api/v1/admin/accounts/{id}/action 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/admin/accounts/{id}/action 404 | MDI-FN-COMMON-053 | 2026-12-07 |
| 615 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 POST /api/v1/admin/accounts/{id}/enable 호출 | POST /api/v1/admin/accounts/{id}/enable 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/admin/accounts/{id}/enable 404 | MDI-FN-COMMON-053 | 2026-12-07 |
| 616 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 POST /api/v1/admin/accounts/{id}/reject 호출 | POST /api/v1/admin/accounts/{id}/reject 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/admin/accounts/{id}/reject 404 | MDI-FN-COMMON-053 | 2026-12-07 |
| 617 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 POST /api/v1/admin/reports/{id}/resolve 호출 | POST /api/v1/admin/reports/{id}/resolve 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/admin/reports/{id}/resolve 404 | MDI-FN-COMMON-053 | 2026-12-07 |
| 618 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/announcements/{id}/dismiss 호출 | POST /api/v1/announcements/{id}/dismiss 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/announcements/{id}/dismiss 404 | MDI-FN-COMMON-053 | 2026-12-07 |
| 619 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/annual_reports/{year}/read 호출 | POST /api/v1/annual_reports/{year}/read 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/annual_reports/{year}/read 404 | MDI-FN-COMMON-053 | 2026-12-07 |
| 620 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/notifications/{id}/dismiss 호출 | POST /api/v1/notifications/{id}/dismiss 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/notifications/{id}/dismiss 404 | MDI-FN-COMMON-053 | 2026-12-07 |
| 621 | 예외 | E1 | 토큰 없음 | 없는 번호로 GET /api/v1/statuses/{id}/reblogged_by 호출 | GET /api/v1/statuses/{id}/reblogged_by 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/statuses/{id}/reblogged_by 404 | MDI-FN-COMMON-053 | 2026-12-07 |
| 622 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1_alpha/async_refreshes/{id} 호출 | GET /api/v1_alpha/async_refreshes/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1_alpha/async_refreshes/{id} 404 | MDI-FN-COMMON-053 | 2026-12-07 |
| 623 | 예외 | E1 | 토큰 없음 | 없는 번호로 GET /api/v1/accounts/{id}/featured_tags 호출 | GET /api/v1/accounts/{id}/featured_tags 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/accounts/{id}/featured_tags 404 | MDI-FN-COMMON-053 | 2026-12-07 |
| 624 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 POST /api/v1/admin/accounts/{id}/approve 호출 | POST /api/v1/admin/accounts/{id}/approve 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/admin/accounts/{id}/approve 404 | MDI-FN-COMMON-054 | 2026-12-07 |
| 625 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 POST /api/v1/admin/reports/{id}/unassign 호출 | POST /api/v1/admin/reports/{id}/unassign 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/admin/reports/{id}/unassign 404 | MDI-FN-COMMON-054 | 2026-12-07 |
| 626 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1/notifications/requests/{id} 호출 | GET /api/v1/notifications/requests/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/notifications/requests/{id} 404 | MDI-FN-COMMON-054 | 2026-12-07 |
| 627 | 예외 | E1 | 토큰 없음 | 없는 번호로 GET /api/v1/statuses/{id}/favourited_by 호출 | GET /api/v1/statuses/{id}/favourited_by 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/statuses/{id}/favourited_by 404 | MDI-FN-COMMON-054 | 2026-12-07 |
| 628 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v2/filters/{filter_id}/keywords 호출 | GET /api/v2/filters/{filter_id}/keywords 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v2/filters/{filter_id}/keywords 404 | MDI-FN-COMMON-054 | 2026-12-07 |
| 629 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v2/filters/{filter_id}/keywords 호출 | POST /api/v2/filters/{filter_id}/keywords 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v2/filters/{filter_id}/keywords 404 | MDI-FN-COMMON-054 | 2026-12-07 |
| 630 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v2/filters/{filter_id}/statuses 호출 | GET /api/v2/filters/{filter_id}/statuses 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v2/filters/{filter_id}/statuses 404 | MDI-FN-COMMON-054 | 2026-12-07 |
| 631 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v2/filters/{filter_id}/statuses 호출 | POST /api/v2/filters/{filter_id}/statuses 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v2/filters/{filter_id}/statuses 404 | MDI-FN-COMMON-054 | 2026-12-07 |
| 632 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1/accounts/{id}/identity_proofs 호출 | GET /api/v1/accounts/{id}/identity_proofs 응답 코드가 200 으로 반환된다 | MDI-REQ-075 · API GET /api/v1/accounts/{id}/identity_proofs 404 | MDI-FN-COMMON-054 | 2026-12-07 |
| 633 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 POST /api/v1/admin/accounts/{id}/unsilence 호출 | POST /api/v1/admin/accounts/{id}/unsilence 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/admin/accounts/{id}/unsilence 404 | MDI-FN-COMMON-054 | 2026-12-07 |
| 634 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 POST /api/v1/admin/accounts/{id}/unsuspend 호출 | POST /api/v1/admin/accounts/{id}/unsuspend 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/admin/accounts/{id}/unsuspend 404 | MDI-FN-COMMON-055 | 2026-12-07 |
| 635 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 GET /api/v1/admin/email_domain_blocks/{id} 호출 | GET /api/v1/admin/email_domain_blocks/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/admin/email_domain_blocks/{id} 404 | MDI-FN-COMMON-055 | 2026-12-07 |
| 636 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 DELETE /api/v1/admin/email_domain_blocks/{id} 호출 | DELETE /api/v1/admin/email_domain_blocks/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/admin/email_domain_blocks/{id} 404 | MDI-FN-COMMON-055 | 2026-12-07 |
| 637 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 POST /api/v1/admin/accounts/{id}/unsensitive 호출 | POST /api/v1/admin/accounts/{id}/unsensitive 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/admin/accounts/{id}/unsensitive 404 | MDI-FN-COMMON-055 | 2026-12-07 |
| 638 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 PUT /api/v1/statuses/{id}/interaction_policy 호출 | PUT /api/v1/statuses/{id}/interaction_policy 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API PUT /api/v1/statuses/{id}/interaction_policy 404 | MDI-FN-COMMON-055 | 2026-12-07 |
| 639 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 GET /api/v1/admin/canonical_email_blocks/{id} 호출 | GET /api/v1/admin/canonical_email_blocks/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/admin/canonical_email_blocks/{id} 404 | MDI-FN-COMMON-055 | 2026-12-07 |
| 640 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 DELETE /api/v1/admin/canonical_email_blocks/{id} 호출 | DELETE /api/v1/admin/canonical_email_blocks/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/admin/canonical_email_blocks/{id} 404 | MDI-FN-COMMON-055 | 2026-12-07 |
| 641 | 예외 | E1 | 어드민 키 보유 | 없는 번호로 POST /api/v1/admin/reports/{id}/assign_to_self 호출 | POST /api/v1/admin/reports/{id}/assign_to_self 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/admin/reports/{id}/assign_to_self 404 | MDI-FN-COMMON-055 | 2026-12-07 |
| 642 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/collections/{collection_id}/items 호출 | POST /api/v1/collections/{collection_id}/items 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/collections/{collection_id}/items 404 | MDI-FN-COMMON-055 | 2026-12-07 |
| 643 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v2/notifications/{group_key}/dismiss 호출 | POST /api/v2/notifications/{group_key}/dismiss 응답 코드가 200 으로 반환된다 | MDI-REQ-075 · API POST /api/v2/notifications/{group_key}/dismiss 404 | MDI-FN-COMMON-055 | 2026-12-07 |
| 644 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/notifications/requests/{id}/accept 호출 | POST /api/v1/notifications/requests/{id}/accept 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/notifications/requests/{id}/accept 404 | MDI-FN-COMMON-056 | 2026-12-07 |
| 645 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v2/notifications/{group_key}/accounts 호출 | GET /api/v2/notifications/{group_key}/accounts 응답 코드가 200 이고 빈 목록이 반환된다 | MDI-REQ-075 · API GET /api/v2/notifications/{group_key}/accounts 404 | MDI-FN-COMMON-056 | 2026-12-07 |
| 646 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/accounts/{id}/remove_from_followers 호출 | POST /api/v1/accounts/{id}/remove_from_followers 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/accounts/{id}/remove_from_followers 404 | MDI-FN-COMMON-056 | 2026-12-07 |
| 647 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 PUT /api/v1/announcements/{id}/reactions/{name} 호출 | PUT /api/v1/announcements/{id}/reactions/{name} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API PUT /api/v1/announcements/{id}/reactions/{name} 404 | MDI-FN-COMMON-056 | 2026-12-07 |
| 648 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v1/announcements/{id}/reactions/{name} 호출 | DELETE /api/v1/announcements/{id}/reactions/{name} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/announcements/{id}/reactions/{name} 404 | MDI-FN-COMMON-056 | 2026-12-07 |
| 649 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/follow_requests/{account_id}/reject 호출 | POST /api/v1/follow_requests/{account_id}/reject 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/follow_requests/{account_id}/reject 404 | MDI-FN-COMMON-056 | 2026-12-07 |
| 650 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/notifications/requests/{id}/dismiss 호출 | POST /api/v1/notifications/requests/{id}/dismiss 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/notifications/requests/{id}/dismiss 404 | MDI-FN-COMMON-056 | 2026-12-07 |
| 651 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 GET /api/v1/accounts/{account_id}/in_collections 호출 | GET /api/v1/accounts/{account_id}/in_collections 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API GET /api/v1/accounts/{account_id}/in_collections 404 | MDI-FN-COMMON-056 | 2026-12-07 |
| 652 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 DELETE /api/v1/collections/{collection_id}/items/{id} 호출 | DELETE /api/v1/collections/{collection_id}/items/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API DELETE /api/v1/collections/{collection_id}/items/{id} 404 | MDI-FN-COMMON-056 | 2026-12-07 |
| 653 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/follow_requests/{account_id}/authorize 호출 | POST /api/v1/follow_requests/{account_id}/authorize 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/follow_requests/{account_id}/authorize 404 | MDI-FN-COMMON-056 | 2026-12-07 |
| 654 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/collections/{collection_id}/items/{id}/revoke 호출 | POST /api/v1/collections/{collection_id}/items/{id}/revoke 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/collections/{collection_id}/items/{id}/revoke 404 | MDI-FN-COMMON-057 | 2026-12-07 |
| 655 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 번호로 POST /api/v1/statuses/{id}/quotes/{quoting_status_id}/revoke 호출 | POST /api/v1/statuses/{id}/quotes/{quoting_status_id}/revoke 응답 코드가 404 로 반환된다 | MDI-REQ-075 · API POST /api/v1/statuses/{id}/quotes/{quoting_status_id}/revoke 404 | MDI-FN-COMMON-057 | 2026-12-07 |
| 66 | 예외 | E1 | 일반 회원 토큰 보유 | title 을 비워 POST /api/v1/lists 호출 | POST /api/v1/lists 응답 코드가 422 로 반환된다 | MDI-REQ-076 · API POST /api/v1/lists 422 | MDI-FN-COMMON-058 | 2026-12-07 |
| 656 | 예외 | E1 | 일반 회원 토큰 보유 | title 을 비워 PUT /api/v1/lists/{id} 호출 | PUT /api/v1/lists/{id} 응답 코드가 422 로 반환된다 | MDI-REQ-076 · API PUT /api/v1/lists/{id} 422 | MDI-FN-COMMON-058 | 2026-12-07 |
| 657 | 예외 | E1 | 일반 회원 토큰 보유 | title 을 비워 POST /api/v2/filters 호출 | POST /api/v2/filters 응답 코드가 422 로 반환된다 | MDI-REQ-076 · API POST /api/v2/filters 422 | MDI-FN-COMMON-058 | 2026-12-07 |
| 658 | 예외 | E1 | 일반 회원 토큰 보유 | title 을 비워 PUT /api/v2/filters/{id} 호출 | PUT /api/v2/filters/{id} 응답 코드가 422 로 반환된다 | MDI-REQ-076 · API PUT /api/v2/filters/{id} 422 | MDI-FN-COMMON-058 | 2026-12-07 |
| 659 | 예외 | E1 | 일반 회원 토큰 보유 | phrase 를 비워 POST /api/v1/filters 호출 | POST /api/v1/filters 응답 코드가 422 로 반환된다 | MDI-REQ-076 · API POST /api/v1/filters 422 | MDI-FN-COMMON-058 | 2026-12-07 |
| 660 | 예외 | E1 | 일반 회원 토큰 보유 | phrase 를 비워 PUT /api/v1/filters/{id} 호출 | PUT /api/v1/filters/{id} 응답 코드가 422 로 반환된다 | MDI-REQ-076 · API PUT /api/v1/filters/{id} 422 | MDI-FN-COMMON-058 | 2026-12-07 |
| 661 | 예외 | E1 | 일반 회원 토큰 보유 | name 을 비워 POST /api/v1/featured_tags 호출 | POST /api/v1/featured_tags 응답 코드가 400 으로 반환된다 | MDI-REQ-076 · API POST /api/v1/featured_tags 422 | MDI-FN-COMMON-058 | 2026-12-07 |
| 662 | 예외 | E1 | 일반 회원 토큰 보유 | keyword 를 비워 POST /api/v2/filters/{filter_id}/keywords 호출 | POST /api/v2/filters/{filter_id}/keywords 응답 코드가 422 로 반환된다 | MDI-REQ-076 · API POST /api/v2/filters/{filter_id}/keywords 422 | MDI-FN-COMMON-058 | 2026-12-07 |
| 663 | 예외 | E1 | 일반 회원 토큰 보유 | keyword 를 비워 PUT /api/v2/filters/keywords/{id} 호출 | PUT /api/v2/filters/keywords/{id} 응답 코드가 422 로 반환된다 | MDI-REQ-076 · API PUT /api/v2/filters/keywords/{id} 422 | MDI-FN-COMMON-058 | 2026-12-07 |
| 664 | 예외 | E1 | 일반 회원 토큰 보유 | name 을 비워 PATCH /api/v1/collections/{id} 호출 | PATCH /api/v1/collections/{id} 응답 코드가 422 로 반환된다 | MDI-REQ-076 · API PATCH /api/v1/collections/{id} 422 | MDI-FN-COMMON-058 | 2026-12-07 |
| 939 | 경계 | B2 | 토큰 없음 · 다른 케이스와 겹치지 않는 요청 IP | 같은 IP 로 GET /api/v1/instance/rules 301번째 호출 | 응답 코드가 429 이고 error 가 "요청 횟수 제한에 도달했습니다" 로 반환된다 | MDI-REQ-077 · MDI-REQ-094 | MDI-FN-COMMON-074 | 2026-12-30 |
| 67 | 예외 | E1 | 토큰 없음 | 없는 글 번호로 GET /api/v1/statuses/{id} 호출 | 응답의 error 가 "Not Found" 로 반환된다 | MDI-REQ-079 | MDI-FN-COMMON-059 | 2026-12-07 |
| 68 | 예외 | E1 | 토큰 없음 | 없는 계정 번호로 GET /api/v1/accounts/{id} 호출 | 응답의 error 가 "Record not found" 로 반환된다 | MDI-REQ-080 | MDI-FN-COMMON-060 | 2026-12-07 |
| 69 | 정상 | N1 | 토큰 없음 | Accept-Language: ko 로 없는 계정 번호 GET /api/v1/accounts/{id} 호출 | 응답의 error 가 영어 "Record not found" 로 반환된다 | MDI-REQ-081 | MDI-FN-COMMON-061 | 2026-12-07 |
| 70 | 예외 | E1 | 일반 회원 토큰 보유 | display_name 41자로 PATCH /api/v1/accounts/update_credentials 호출 | 422 응답의 details 에 display_name 항목이 반환된다 | MDI-REQ-082 | MDI-FN-COMMON-062 | 2026-12-07 |
| 71 | 예외 | E1 | 일반 회원 토큰 보유 | display_name 41자로 PATCH /api/v1/accounts/update_credentials 호출 | details.display_name 의 description 이 빈 글이 아닌 문구로 반환된다 | MDI-REQ-083 · 화면 검사 — 422 상세 문구 | MDI-FN-COMMON-063 | 2026-12-07 |
| 72 | 정상 | N1 | 일반 회원 토큰 보유 | display_name 41자로 PATCH /api/v1/accounts/update_credentials 호출 | details.display_name 의 error 가 ERR_TOO_LONG 으로 반환된다 | MDI-REQ-084 | MDI-FN-COMMON-064 | 2026-12-07 |
| 73 | 정상 | N1 | 일반 회원 토큰 보유 | 같은 41자 display_name 을 Accept-Language: ko · en 으로 각각 PATCH | 두 응답의 description 이 서로 다른 문구로 반환된다 | MDI-REQ-085 | MDI-FN-COMMON-065 | 2026-12-07 |
| 74 | 예외 | E1 | 잘못된 토큰 보유 | 언어 지정 없이 잘못된 토큰으로 GET /api/v1/timelines/home 호출 | 응답의 error 가 "액세스 토큰이 잘못되었습니다." 로 반환된다 | MDI-REQ-086 | MDI-FN-COMMON-066 | 2026-12-07 |
| 75 | 예외 | E1 | 잘못된 토큰 보유 | Accept-Language: en 과 잘못된 토큰으로 GET /api/v1/timelines/home 호출 | 응답의 error 가 "The access token is invalid" 로 반환된다 | MDI-REQ-087 | MDI-FN-COMMON-067 | 2026-12-07 |
| 76 | 예외 | E1 | 잘못된 토큰 보유 | ?lang=ja 와 잘못된 토큰으로 GET /api/v1/timelines/home 호출 | 응답의 error 가 일본어 문구로 반환된다 | MDI-REQ-088 | MDI-FN-COMMON-068 | 2026-12-07 |
| 77 | 예외 | E1 | 일반 회원 토큰 보유 | status 501자로 POST /api/v1/statuses 호출 | 응답의 error 에 "최대 500자까지 입력할 수 있습니다" 가 반환된다 | MDI-REQ-089 | MDI-FN-COMMON-069 | 2026-12-07 |
| 940 | 예외 | E1 | 토큰 없음 · 다른 케이스와 겹치지 않는 요청 IP | 한도를 넘은 301번째 응답의 X-RateLimit 헤더 조회 | X-RateLimit-Limit 이 300 · X-RateLimit-Remaining 이 0 이고 X-RateLimit-Reset 이 5분 안의 시각으로 반환된다 | MDI-REQ-090 | MDI-FN-COMMON-074 | 2026-12-30 |
| 78 | 정상 | N1 | 토큰 없음 | 토큰 없이 GET /api/v1/timelines/public 호출 | X-RateLimit-Limit · X-RateLimit-Remaining · X-RateLimit-Reset 헤더가 반환된다 | MDI-REQ-091 | MDI-FN-COMMON-070 | 2026-12-07 |
| 943 | 경계 | B1 | 신규 가입 계정 토큰 보유 · 다른 케이스와 겹치지 않는 요청 IP | 한 사용자의 토큰으로 GET /api/v1/emails/check_confirmation 을 5분 안에 1,500번 호출 후 1,501번째 호출 | 1,501번째 응답 코드가 429 이고 X-RateLimit-Limit 이 1500 으로 반환된다 | MDI-REQ-092 | MDI-FN-COMMON-076 | 2026-12-30 |
| 941 | 경계 | B1 | 신규 가입 계정 토큰 보유 · 다른 케이스와 겹치지 않는 요청 IP | 토큰 하나로 GET /api/v1/emails/check_confirmation 을 5분 안에 300번 호출 | 300번째 호출까지 응답 코드가 200 으로 반환된다 | MDI-REQ-093 | MDI-FN-COMMON-075 | 2026-12-30 |
| 942 | 경계 | B2 | 신규 가입 계정 토큰 보유 · 다른 케이스와 겹치지 않는 요청 IP | 같은 토큰으로 GET /api/v1/emails/check_confirmation 301번째 호출 | 응답 코드가 429 이고 X-RateLimit-Limit 이 300 으로 반환된다 | MDI-REQ-093 | MDI-FN-COMMON-075 | 2026-12-30 |
| 938 | 경계 | B1 | 토큰 없음 · 다른 케이스와 겹치지 않는 요청 IP | 토큰 없이 같은 IP 로 GET /api/v1/instance/rules 를 5분 안에 300번 호출 | 300번째 호출까지 응답 코드가 200 으로 반환된다 | MDI-REQ-094 | MDI-FN-COMMON-074 | 2026-12-30 |
| 944 | 경계 | B1 | 토큰 없음 · 다른 케이스와 겹치지 않는 요청 IP | 토큰 없이 같은 IP 로 page · max_id 가 든 요청을 15분 안에 300번 호출 | 300번째 호출까지 429 없이 응답이 반환된다 | MDI-REQ-095 | MDI-FN-COMMON-077 | 2026-12-30 |
| 945 | 경계 | B2 | 토큰 없음 · 다른 케이스와 겹치지 않는 요청 IP | 같은 IP 로 max_id 가 든 GET /api/v1/timelines/public 301번째 호출 | 응답 코드가 429 이고 X-RateLimit-Limit 이 300 으로 반환된다 | MDI-REQ-095 | MDI-FN-COMMON-077 | 2026-12-30 |
| 946 | 경계 | B1 | 신규 가입 계정 토큰 보유 · 다른 케이스와 겹치지 않는 요청 IP | 한 사용자의 토큰으로 POST /api/v1/media · /api/v2/media 를 30분 안에 합쳐 30번 호출 | 30번째 호출까지 429 없이 응답이 반환된다 | MDI-REQ-096 · MDI-REQ-284 | MDI-FN-COMMON-078 | 2026-12-30 |
| 947 | 경계 | B2 | 신규 가입 계정 토큰 보유 · 다른 케이스와 겹치지 않는 요청 IP | 같은 토큰으로 POST /api/v2/media 31번째 호출 | 응답 코드가 429 이고 X-RateLimit-Limit 이 30 으로 반환된다 | MDI-REQ-096 · MDI-REQ-284 | MDI-FN-COMMON-078 | 2026-12-30 |
| 948 | 경계 | B1 | 신규 가입 계정 토큰 보유 · 다른 케이스와 겹치지 않는 요청 IP | 한 사용자의 토큰으로 글 삭제 · 부스트 취소를 30분 안에 합쳐 30번 호출 | 30번째 호출까지 429 없이 응답이 반환된다 | MDI-REQ-097 | MDI-FN-COMMON-079 | 2026-12-30 |
| 949 | 경계 | B2 | 신규 가입 계정 토큰 보유 · 다른 케이스와 겹치지 않는 요청 IP | 같은 토큰으로 DELETE /api/v1/statuses/{id} 31번째 호출 | 응답 코드가 429 이고 X-RateLimit-Limit 이 30 으로 반환된다 | MDI-REQ-097 | MDI-FN-COMMON-079 | 2026-12-30 |
| 950 | 예외 | E1 | 토큰 없음 · 다른 케이스와 겹치지 않는 요청 IP | 토큰 없이 같은 IP 로 POST /api/v1/accounts 를 30분 안에 5번 호출 | 5번째 호출까지 응답 코드가 401 로 반환된다 | MDI-REQ-098 · API POST /api/v1/accounts 401 | MDI-FN-COMMON-080 | 2026-12-30 |
| 951 | 경계 | B2 | 토큰 없음 · 다른 케이스와 겹치지 않는 요청 IP | 같은 IP 로 POST /api/v1/accounts 6번째 호출 | 응답 코드가 429 이고 X-RateLimit-Limit 이 5 로 반환된다 | MDI-REQ-098 | MDI-FN-COMMON-080 | 2026-12-30 |
| 952 | 경계 | B1 | 신규 가입 계정 토큰 보유 · 다른 케이스와 겹치지 않는 요청 IP | 한 사용자의 토큰으로 POST /api/v1/emails/confirmations 를 30분 안에 5번 호출 | 5번째 호출까지 응답 코드가 200 으로 반환된다 | MDI-REQ-099 | MDI-FN-COMMON-081 | 2026-12-30 |
| 953 | 경계 | B2 | 신규 가입 계정 토큰 보유 · 다른 케이스와 겹치지 않는 요청 IP | 같은 토큰으로 POST /api/v1/emails/confirmations 6번째 호출 | 응답 코드가 429 이고 X-RateLimit-Limit 이 5 로 반환된다 | MDI-REQ-099 | MDI-FN-COMMON-081 | 2026-12-30 |
| 954 | 경계 | B1 | 토큰 없음 · 다른 케이스와 겹치지 않는 요청 IP | 토큰 없이 같은 IP 로 POST /api/v1/emails/confirmations 를 5분 안에 25번 호출 | 25번째 호출까지 응답 코드가 401 로 반환된다 | MDI-REQ-099 | MDI-FN-COMMON-082 | 2026-12-30 |
| 955 | 경계 | B2 | 토큰 없음 · 다른 케이스와 겹치지 않는 요청 IP | 같은 IP 로 POST /api/v1/emails/confirmations 26번째 호출 | 응답 코드가 429 이고 X-RateLimit-Limit 이 25 로 반환된다 | MDI-REQ-099 | MDI-FN-COMMON-082 | 2026-12-30 |
| 79 | 정상 | N1 | 일반 회원 토큰 보유 | POST /api/v1/statuses 로 글 작성 | 글 작성 응답에 X-RateLimit-Limit 헤더가 반환된다 | MDI-REQ-103 | MDI-FN-COMMON-071 | 2026-12-07 |
| 958 | 예외 | E1 | 어드민 키 보유 · 시험용 IP 하나 no_access 차단 상태 | 차단된 IP 로 GET /api/v2/instance · POST /api/v1/apps · GET /about 호출 | 세 응답 모두 응답 코드가 403 이고 본문이 JSON 이 아닌 글로 반환된다 | MDI-REQ-105 | MDI-FN-COMMON-083 | 2026-12-30 |
| 959 | 정상 | N1 | 어드민 키 보유 · 시험용 IP 하나 no_access 차단 상태 | 차단되지 않은 다른 IP 로 GET /api/v2/instance 호출 | 차단되지 않은 IP 의 응답 코드가 200 으로 반환된다 | MDI-REQ-105 | MDI-FN-COMMON-083 | 2026-12-30 |
| 80 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/timelines/home 호출 | X-RateLimit-Limit · X-RateLimit-Remaining · X-RateLimit-Reset 헤더가 반환된다 | MDI-REQ-106 · 화면 검사 — X-RateLimit 헤더 | MDI-FN-COMMON-072 | 2026-12-07 |
| 960 | 정상 | N1 | write:accounts 범위 앱 토큰 보유 | username · email · password · agreement · locale 로 POST /api/v1/accounts 호출 | 새 사용자의 access_token 이 반환된다 | MDI-REQ-107 · API POST /api/v1/accounts 200 | MDI-FN-ME-045 | 2026-12-30 |
| 961 | 정상 | N1 | write:accounts 범위 앱 토큰 보유 | 어드민 키로 가입한 username 의 GET /api/v2/admin/accounts 호출 | 가입한 계정이 승인된 상태로 반환된다 | MDI-REQ-107 | MDI-FN-ME-045 | 2026-12-30 |
| 962 | 예외 | E1 | 신규 가입 계정 토큰 보유 | 이메일 확인 전 토큰으로 GET /api/v1/accounts/verify_credentials · POST /api/v1/statuses · GET /api/v1/timelines/home 호출 | 세 응답 모두 응답 코드가 403 이고 error 가 "Your login is missing a confirmed e-mail address" 로 반환된다 | MDI-REQ-108 | MDI-FN-ME-046 | 2026-12-30 |
| 963 | 정상 | N1 | 신규 가입 계정 토큰 보유 | 이메일 확인 전 토큰으로 GET /api/v1/emails/check_confirmation 호출 | 응답 본문이 false 하나로 반환된다 | MDI-REQ-109 | MDI-FN-ME-047 | 2026-12-30 |
| 964 | 정상 | N1 | 신규 가입 계정 토큰 보유 | 이메일 확인 전 토큰으로 POST /api/v1/emails/confirmations 호출 | 확인 메일 재전송 응답 코드가 200 으로 반환된다 | MDI-REQ-109 · API POST /api/v1/emails/confirmations 200 | MDI-FN-ME-047 | 2026-12-30 |
| 976 | 예외 | E1 | 어드민 키 보유 · write:accounts 범위 앱 토큰 보유 · 시험용 IP 하나 sign_up_block 차단 상태 | 가입이 막힌 IP 로 POST /api/v1/accounts 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-110 | MDI-FN-ME-060 | 2026-12-30 |
| 965 | 예외 | E1 | write:accounts 범위 앱 토큰 보유 | 이미 있는 사용자명 qa_user1 로 POST /api/v1/accounts 호출 | 응답 코드가 422 이고 details.username 에 ERR_TAKEN 이 반환된다 | MDI-REQ-111 | MDI-FN-ME-048 | 2026-12-30 |
| 966 | 예외 | E1 | write:accounts 범위 앱 토큰 보유 | 영문자 · 숫자 · _ 밖의 글자가 든 사용자명으로 POST /api/v1/accounts 호출 | 응답 코드가 422 이고 details.username 에 ERR_INVALID 가 반환된다 | MDI-REQ-112 · MDI-REQ-117 | MDI-FN-ME-049 | 2026-12-30 |
| 967 | 예외 | E1 | write:accounts 범위 앱 토큰 보유 | 예약어 사용자명 admin 으로 POST /api/v1/accounts 호출 | 응답 코드가 422 이고 details.username 에 ERR_RESERVED 가 반환된다 | MDI-REQ-113 | MDI-FN-ME-050 | 2026-12-30 |
| 968 | 예외 | E1 | write:accounts 범위 앱 토큰 보유 | agreement=false 로 POST /api/v1/accounts 호출 | 응답 코드가 422 이고 details.agreement 에 ERR_ACCEPTED 가 반환된다 | MDI-REQ-114 | MDI-FN-ME-051 | 2026-12-30 |
| 81 | 경계 | B1 | write:accounts 범위 앱 토큰 보유 | password 7자로 POST /api/v1/accounts 호출 | 응답 코드가 422 이고 details.password 에 ERR_TOO_SHORT 가 반환된다 | MDI-REQ-115 · MDI-REQ-116 · API POST /api/v1/accounts 422 | MDI-FN-ME-052 | 2026-12-30 |
| 969 | 경계 | B2 | write:accounts 범위 앱 토큰 보유 | password 8자로 POST /api/v1/accounts 호출 | 새 사용자의 access_token 이 반환된다 | MDI-REQ-116 | MDI-FN-ME-053 | 2026-12-30 |
| 970 | 경계 | B3 | write:accounts 범위 앱 토큰 보유 | password 72자로 POST /api/v1/accounts 호출 | 새 사용자의 access_token 이 반환된다 | MDI-REQ-116 | MDI-FN-ME-054 | 2026-12-30 |
| 971 | 경계 | B4 | write:accounts 범위 앱 토큰 보유 | password 73자로 POST /api/v1/accounts 호출 | 가입되지 않고 details.password 에 ERR_TOO_LONG 이 반환된다 | MDI-REQ-116 | MDI-FN-ME-055 | 2026-12-30 |
| 972 | 경계 | B1 | write:accounts 범위 앱 토큰 보유 | 사용자명 30자로 POST /api/v1/accounts 호출 | 새 사용자의 access_token 이 반환된다 | MDI-REQ-117 | MDI-FN-ME-056 | 2026-12-30 |
| 973 | 경계 | B2 | write:accounts 범위 앱 토큰 보유 | 사용자명 31자로 POST /api/v1/accounts 호출 | 가입되지 않고 details.username 에 ERR_TOO_LONG 이 반환된다 | MDI-REQ-117 | MDI-FN-ME-057 | 2026-12-30 |
| 974 | 경계 | B1 | write:accounts 범위 앱 토큰 보유 | email 320자로 POST /api/v1/accounts 호출 | 새 사용자의 access_token 이 반환된다 | MDI-REQ-118 | MDI-FN-ME-058 | 2026-12-30 |
| 975 | 경계 | B2 | write:accounts 범위 앱 토큰 보유 | email 321자로 POST /api/v1/accounts 호출 | 가입되지 않고 details.email 에 ERR_TOO_LONG 이 반환된다 | MDI-REQ-118 | MDI-FN-ME-059 | 2026-12-30 |
| 82 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/accounts/verify_credentials 호출 | 응답에 source 와 role 이 반환된다 | MDI-REQ-119 · API GET /api/v1/accounts/verify_credentials 200 | MDI-FN-ME-002 | 2026-12-07 |
| 665 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/accounts/verify_credentials 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-119 · API GET /api/v1/accounts/verify_credentials 401 | MDI-FN-ME-003 | 2026-12-07 |
| 83 | 정상 | N1 | 일반 회원 토큰 보유 | note 를 바꿔 PATCH /api/v1/accounts/update_credentials 호출 후 내 계정 조회 | 내 계정의 note 가 바꾼 값으로 반환된다 | MDI-REQ-120 · API PATCH /api/v1/accounts/update_credentials 200 | MDI-FN-ME-004 | 2026-12-07 |
| 666 | 예외 | E1 | 토큰 없음 | 토큰 없이 PATCH /api/v1/accounts/update_credentials 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-120 · API PATCH /api/v1/accounts/update_credentials 401 | MDI-FN-ME-005 | 2026-12-07 |
| 84 | 경계 | B1 | 일반 회원 토큰 보유 | display_name 40자로 PATCH /api/v1/accounts/update_credentials 호출 | display_name 이 40자로 반환된다 | MDI-REQ-121 | MDI-FN-ME-006 | 2026-12-07 |
| 667 | 경계 | B2 | 일반 회원 토큰 보유 | display_name 41자로 PATCH /api/v1/accounts/update_credentials 호출 | 응답 코드가 422 이고 details.display_name 에 ERR_TOO_LONG 이 반환된다 | MDI-REQ-121 · API PATCH /api/v1/accounts/update_credentials 422 | MDI-FN-ME-007 | 2026-12-07 |
| 85 | 경계 | B1 | 일반 회원 토큰 보유 | note 500자로 PATCH /api/v1/accounts/update_credentials 호출 | 응답 코드가 200 으로 반환된다 | MDI-REQ-122 | MDI-FN-ME-008 | 2026-12-07 |
| 668 | 경계 | B2 | 일반 회원 토큰 보유 | note 501자로 PATCH /api/v1/accounts/update_credentials 호출 | 자기소개가 저장되지 않는다 | MDI-REQ-122 | MDI-FN-ME-009 | 2026-12-07 |
| 86 | 경계 | B1 | 일반 회원 토큰 보유 | fields_attributes 4개로 PATCH /api/v1/accounts/update_credentials 호출 | 프로필 추가 정보 4개가 반환된다 | MDI-REQ-123 | MDI-FN-ME-010 | 2026-12-07 |
| 669 | 경계 | B2 | 일반 회원 토큰 보유 | fields_attributes 5개로 PATCH /api/v1/accounts/update_credentials 호출 | 프로필 추가 정보가 5개로 저장되지 않는다 | MDI-REQ-123 | MDI-FN-ME-011 | 2026-12-07 |
| 87 | 경계 | B1 | 일반 회원 토큰 보유 | 추가 정보 이름 255자로 PATCH /api/v1/accounts/update_credentials 호출 | 추가 정보 이름이 255자로 반환된다 | MDI-REQ-124 | MDI-FN-ME-012 | 2026-12-07 |
| 670 | 경계 | B2 | 일반 회원 토큰 보유 | 추가 정보 이름 256자로 PATCH /api/v1/accounts/update_credentials 호출 | 응답 코드 200 과 255자로 자른 이름이 반환된다 | MDI-REQ-124 | MDI-FN-ME-013 | 2026-12-07 |
| 88 | 경계 | B1 | 일반 회원 토큰 보유 | avatar_description 150자로 PATCH /api/v1/profile 호출 | 응답 코드가 200 으로 반환된다 | MDI-REQ-125 | MDI-FN-ME-014 | 2026-12-07 |
| 671 | 경계 | B2 | 일반 회원 토큰 보유 | avatar_description 151자로 PATCH /api/v1/profile 호출 | 프로필 사진 설명이 저장되지 않는다 | MDI-REQ-125 | MDI-FN-ME-015 | 2026-12-07 |
| 89 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/profile 호출 | 응답에 편집용 프로필의 display_name 이 반환된다 | MDI-REQ-126 · API GET /api/v1/profile 200 | MDI-FN-ME-016 | 2026-12-07 |
| 672 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/profile 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-126 · API GET /api/v1/profile 401 | MDI-FN-ME-017 | 2026-12-07 |
| 90 | 정상 | N1 | 일반 회원 토큰 보유 | show_media 를 바꿔 PATCH /api/v1/profile 호출 후 GET /api/v1/profile 조회 | show_media 가 바꾼 값으로 반환된다 | MDI-REQ-127 · API PATCH /api/v1/profile 200 | MDI-FN-ME-018 | 2026-12-07 |
| 673 | 예외 | E1 | 토큰 없음 | 토큰 없이 PATCH /api/v1/profile 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-127 · API PATCH /api/v1/profile 401 | MDI-FN-ME-019 | 2026-12-07 |
| 91 | 정상 | N1 | 일반 회원 토큰 보유 | 내가 올린 프로필 사진을 DELETE /api/v1/profile/avatar 로 삭제 | 프로필 사진이 기본 그림 주소로 반환된다 | MDI-REQ-128 · API DELETE /api/v1/profile/avatar 200 | MDI-FN-ME-020 | 2026-12-07 |
| 674 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/profile/avatar 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-128 · API DELETE /api/v1/profile/avatar 401 | MDI-FN-ME-021 | 2026-12-07 |
| 92 | 정상 | N1 | 일반 회원 토큰 보유 | 내가 올린 헤더 이미지를 DELETE /api/v1/profile/header 로 삭제 | 헤더 이미지가 기본 그림 주소로 반환된다 | MDI-REQ-129 · API DELETE /api/v1/profile/header 200 | MDI-FN-ME-022 | 2026-12-07 |
| 675 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/profile/header 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-129 · API DELETE /api/v1/profile/header 401 | MDI-FN-ME-023 | 2026-12-07 |
| 93 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/preferences 호출 | 응답에 posting:default:visibility 와 reading:expand:media 가 반환된다 | MDI-REQ-130 · API GET /api/v1/preferences 200 | MDI-FN-ME-024 | 2026-12-07 |
| 676 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/preferences 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-130 · API GET /api/v1/preferences 401 | MDI-FN-ME-025 | 2026-12-07 |
| 94 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/emails/confirmations 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-131 · API POST /api/v1/emails/confirmations 401 | MDI-FN-ME-026 | 2026-12-07 |
| 95 | 예외 | E1 | 일반 회원 토큰 보유 | 가입한 앱이 아닌 토큰으로 POST /api/v1/emails/confirmations 호출 | 응답의 error 가 "This method is only available to the application the user originally signed-up with" 로 반환된다 | MDI-REQ-132 · API POST /api/v1/emails/confirmations 403 | MDI-FN-ME-027 | 2026-12-07 |
| 981 | 예외 | E1 | 가입한 앱의 토큰 보유 | 이메일을 확인한 계정의 토큰으로 POST /api/v1/emails/confirmations 호출 | 응답 코드가 403 이고 error 가 "This method is only available while the e-mail is awaiting confirmation" 로 반환된다 | MDI-REQ-133 | MDI-FN-ME-064 | 2026-12-30 |
| 96 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/emails/check_confirmation 호출 | 응답 본문이 true 하나로 반환된다 | MDI-REQ-134 | MDI-FN-ME-028 | 2026-12-07 |
| 677 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/emails/check_confirmation 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-134 | MDI-FN-ME-029 | 2026-12-07 |
| 97 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/annual_reports 호출 | 응답에 annual_reports · accounts · statuses 배열이 반환된다 | MDI-REQ-135 · API GET /api/v1/annual_reports 200 | MDI-FN-ME-030 | 2026-12-07 |
| 678 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/annual_reports 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-135 · API GET /api/v1/annual_reports 401 | MDI-FN-ME-031 | 2026-12-07 |
| 98 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/annual_reports/2026 호출 | 응답의 annual_reports 에 2026 결산이 반환된다 | MDI-REQ-136 · API GET /api/v1/annual_reports/{year} 200 | MDI-FN-ME-032 | 2026-12-07 |
| 679 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/annual_reports/{year} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-136 · API GET /api/v1/annual_reports/{year} 401 | MDI-FN-ME-033 | 2026-12-07 |
| 99 | 예외 | E1 | 일반 회원 토큰 보유 | 결산이 없는 2000 년으로 GET /api/v1/annual_reports/{year} 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-137 · API GET /api/v1/annual_reports/{year} 404 | MDI-FN-ME-034 | 2026-12-07 |
| 100 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/annual_reports/2026/state 호출 | state 가 available · generating · eligible · ineligible 가운데 하나로 반환된다 | MDI-REQ-138 · API GET /api/v1/annual_reports/{year}/state 200 | MDI-FN-ME-035 | 2026-12-07 |
| 680 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/annual_reports/{year}/state 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-138 · API GET /api/v1/annual_reports/{year}/state 401 | MDI-FN-ME-036 | 2026-12-07 |
| 101 | 정상 | N1 | 일반 회원 토큰 보유 | POST /api/v1/annual_reports/2026/read 호출 | 읽음 처리 응답 코드가 200 으로 반환된다 | MDI-REQ-139 · API POST /api/v1/annual_reports/{year}/read 200 | MDI-FN-ME-037 | 2026-12-07 |
| 681 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/annual_reports/{year}/read 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-139 · API POST /api/v1/annual_reports/{year}/read 401 | MDI-FN-ME-038 | 2026-12-07 |
| 102 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/annual_reports/{year}/generate 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-140 · API POST /api/v1/annual_reports/{year}/generate 401 | MDI-FN-ME-039 | 2026-12-07 |
| 103 | 정상 | N1 | 일반 회원 토큰 보유 | 이미 만들어진 2026 결산에 POST /api/v1/annual_reports/{year}/generate 호출 | 응답이 200 과 {} 로 반환된다 | MDI-REQ-141 · API POST /api/v1/annual_reports/{year}/generate 200 | MDI-FN-ME-040 | 2026-12-07 |
| 104 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/endorsements 호출 | 추천 계정 배열이 반환된다 | MDI-REQ-142 · API GET /api/v1/endorsements 200 | MDI-FN-ME-041 | 2026-12-07 |
| 682 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/endorsements 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-142 · API GET /api/v1/endorsements 401 | MDI-FN-ME-042 | 2026-12-07 |
| 105 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1_alpha/async_refreshes/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-143 · API GET /api/v1_alpha/async_refreshes/{id} 401 | MDI-FN-ME-043 | 2026-12-07 |
| 978 | 정상 | N1 | 토큰 없음 · 쓸 수 있는 초대 qajoinmt 등록 상태 | Accept: application/json 으로 GET /invite/qajoinmt 호출 | 응답 코드가 200 이고 invite_code 가 qajoinmt 로 반환된다 | MDI-REQ-144 | MDI-FN-ME-062 | 2026-12-30 |
| 979 | 예외 | E1 | 토큰 없음 · 만료된 초대 qaexpird 등록 상태 · 사용 횟수를 다 쓴 초대 qausedup 등록 상태 · 동결된 초대자의 초대 qafrozen 등록 상태 · 정지된 초대자의 초대 qasuspnd 등록 상태 | Accept: application/json 으로 만료된 초대 GET /invite/qaexpird 호출 | 만료된 초대의 응답 코드가 401 이고 error 가 "이 초대는 올바르지 않습니다" 로 반환된다 | MDI-REQ-145 | MDI-FN-ME-063 | 2026-12-30 |
| 980 | 예외 | E2 | 토큰 없음 · 만료된 초대 qaexpird 등록 상태 · 사용 횟수를 다 쓴 초대 qausedup 등록 상태 · 동결된 초대자의 초대 qafrozen 등록 상태 · 정지된 초대자의 초대 qasuspnd 등록 상태 | Accept: application/json 으로 사용 횟수를 다 쓴 초대 GET /invite/qausedup 호출 | 사용 횟수를 다 쓴 초대의 응답 코드가 401 이고 error 가 "이 초대는 올바르지 않습니다" 로 반환된다 | MDI-REQ-145 | MDI-FN-ME-063 | 2026-12-30 |
| 1024 | 예외 | E3 | 토큰 없음 · 만료된 초대 qaexpird 등록 상태 · 사용 횟수를 다 쓴 초대 qausedup 등록 상태 · 동결된 초대자의 초대 qafrozen 등록 상태 · 정지된 초대자의 초대 qasuspnd 등록 상태 | Accept: application/json 으로 동결된 초대자의 초대 GET /invite/qafrozen 호출 | 동결된 초대자의 초대 응답 코드가 401 이고 error 가 "이 초대는 올바르지 않습니다" 로 반환된다 | MDI-REQ-145 | MDI-FN-ME-063 | 2026-12-30 |
| 1025 | 예외 | E4 | 토큰 없음 · 만료된 초대 qaexpird 등록 상태 · 사용 횟수를 다 쓴 초대 qausedup 등록 상태 · 동결된 초대자의 초대 qafrozen 등록 상태 · 정지된 초대자의 초대 qasuspnd 등록 상태 | Accept: application/json 으로 정지된 초대자의 초대 GET /invite/qasuspnd 호출 | 정지된 초대자의 초대 응답 코드가 401 이고 error 가 "이 초대는 올바르지 않습니다" 로 반환된다 | MDI-REQ-145 | MDI-FN-ME-063 | 2026-12-30 |
| 106 | 예외 | E1 | 토큰 없음 | Accept: application/json 으로 없는 코드의 GET /invite/{code} 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-146 | MDI-FN-ME-044 | 2026-12-07 |
| 977 | 예외 | E1 | 어드민 키 보유 · 시험용 IP 하나 sign_up_block 차단 상태 | 가입이 막힌 IP 로 Accept: application/json 을 붙여 GET /invite/qajoinmt 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-147 | MDI-FN-ME-061 | 2026-12-30 |
| 107 | 정상 | N1 | 토큰 없음 | hana_photo 계정 번호로 GET /api/v1/accounts/{id} 호출 | 응답의 username 이 hana_photo 로 반환된다 | MDI-REQ-148 · API GET /api/v1/accounts/{id} 200 | MDI-FN-ACCT-001 | 2026-12-07 |
| 108 | 정상 | N1 | 토큰 없음 | hana_photo · minjun_dev 번호를 id[]= 로 GET /api/v1/accounts 호출 | 계정 2건이 반환된다 | MDI-REQ-149 · API GET /api/v1/accounts 200 | MDI-FN-ACCT-002 | 2026-12-07 |
| 683 | 경계 | B1 | 토큰 없음 | id[]= 40개로 GET /api/v1/accounts 호출 | 응답 코드가 200 으로 반환된다 | MDI-REQ-149 | MDI-FN-ACCT-003 | 2026-12-07 |
| 684 | 경계 | B2 | 토큰 없음 | id[]= 41개로 GET /api/v1/accounts 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-149 · API GET /api/v1/accounts 422 | MDI-FN-ACCT-004 | 2026-12-07 |
| 109 | 정상 | N1 | 토큰 없음 | GET /api/v1/accounts/lookup?acct=hana_photo 호출 | 응답의 acct 가 hana_photo 로 반환된다 | MDI-REQ-150 · API GET /api/v1/accounts/lookup 200 | MDI-FN-ACCT-005 | 2026-12-07 |
| 110 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/accounts/search 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-151 · API GET /api/v1/accounts/search 401 | MDI-FN-ACCT-007 | 2026-12-07 |
| 685 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 q=hana 로 GET /api/v1/accounts/search 호출 | 검색 결과에 hana_photo 가 반환된다 | MDI-REQ-151 · API GET /api/v1/accounts/search 200 | MDI-FN-ACCT-006 | 2026-12-07 |
| 111 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/accounts/relationships 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-152 · API GET /api/v1/accounts/relationships 401 | MDI-FN-ACCT-009 | 2026-12-07 |
| 686 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 troll_kim 번호로 GET /api/v1/accounts/relationships 호출 | 관계의 blocking 이 true 로 반환된다 | MDI-REQ-152 · API GET /api/v1/accounts/relationships 200 | MDI-FN-ACCT-008 | 2026-12-07 |
| 112 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/accounts/familiar_followers 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-153 · API GET /api/v1/accounts/familiar_followers 401 | MDI-FN-ACCT-011 | 2026-12-07 |
| 687 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 hana_photo 번호로 GET /api/v1/accounts/familiar_followers 호출 | 응답 항목의 id 가 hana_photo 번호로 반환된다 | MDI-REQ-153 · API GET /api/v1/accounts/familiar_followers 200 | MDI-FN-ACCT-010 | 2026-12-07 |
| 113 | 정상 | N1 | 토큰 없음 | hana_photo 번호로 토큰 없이 GET /api/v1/accounts/{id}/statuses 호출 | hana_photo 의 글이 1건 이상 반환된다 | MDI-REQ-154 · API GET /api/v1/accounts/{id}/statuses 200 | MDI-FN-ACCT-012 | 2026-12-07 |
| 114 | 정상 | N1 | 두 번째 사용자 토큰 보유 | 두 번째 사용자 토큰으로 yuna_locked 의 GET /api/v1/accounts/{id}/statuses 호출 | 팔로워만 공개 글이 1건 이상 반환된다 | MDI-REQ-155 | MDI-FN-ACCT-013 | 2026-12-07 |
| 688 | 예외 | E1 | 토큰 없음 | 토큰 없이 yuna_locked 의 GET /api/v1/accounts/{id}/statuses 호출 | 팔로워만 공개 글이 반환되지 않는다 | MDI-REQ-155 | MDI-FN-ACCT-014 | 2026-12-07 |
| 115 | 정상 | N1 | 토큰 없음 | 일반 회원 계정 번호로 토큰 없이 GET /api/v1/accounts/{id}/followers 호출 | 팔로워 목록에 fan_ryu 가 반환된다 | MDI-REQ-156 · API GET /api/v1/accounts/{id}/followers 200 | MDI-FN-ACCT-015 | 2026-12-07 |
| 116 | 정상 | N1 | 토큰 없음 | 일반 회원 계정 번호로 토큰 없이 GET /api/v1/accounts/{id}/following 호출 | 팔로잉 계정이 1건 이상 반환된다 | MDI-REQ-157 · API GET /api/v1/accounts/{id}/following 200 | MDI-FN-ACCT-016 | 2026-12-07 |
| 117 | 정상 | N1 | 토큰 없음 | hana_photo 번호로 토큰 없이 GET /api/v1/accounts/{id}/featured_tags 호출 | 추천 해시태그 배열이 반환된다 | MDI-REQ-158 · API GET /api/v1/accounts/{id}/featured_tags 200 | MDI-FN-ACCT-017 | 2026-12-07 |
| 118 | 정상 | N1 | 토큰 없음 | 일반 회원 계정 번호로 토큰 없이 GET /api/v1/accounts/{id}/endorsements 호출 | 추천 계정 배열이 반환된다 | MDI-REQ-159 · API GET /api/v1/accounts/{id}/endorsements 200 | MDI-FN-ACCT-018 | 2026-12-07 |
| 119 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/accounts/{id}/lists 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-160 · API GET /api/v1/accounts/{id}/lists 401 | MDI-FN-ACCT-020 | 2026-12-07 |
| 689 | 정상 | N1 | 일반 회원 토큰 보유 | 팔로우한 계정을 넣은 내 리스트가 있는 상태로 GET /api/v1/accounts/{id}/lists 호출 | 그 계정이 든 내 리스트가 반환된다 | MDI-REQ-160 · API GET /api/v1/accounts/{id}/lists 200 | MDI-FN-ACCT-019 | 2026-12-07 |
| 120 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/accounts/{id}/identity_proofs 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-161 · API GET /api/v1/accounts/{id}/identity_proofs 422 | MDI-FN-ACCT-022 | 2026-12-07 |
| 690 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 hana_photo 번호로 GET /api/v1/accounts/{id}/identity_proofs 호출 | 신원 증명 배열이 반환된다 | MDI-REQ-161 · API GET /api/v1/accounts/{id}/identity_proofs 200 | MDI-FN-ACCT-021 | 2026-12-07 |
| 121 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/accounts/{id}/follow 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-162 · API POST /api/v1/accounts/{id}/follow 401 | MDI-FN-ACCT-024 | 2026-12-07 |
| 691 | 정상 | N1 | 일반 회원 토큰 보유 | 팔로우하지 않은 qa_feat_05 계정에 POST /api/v1/accounts/{id}/follow 호출 | 관계의 following 이 true 로 반환된다 | MDI-REQ-162 · API POST /api/v1/accounts/{id}/follow 200 | MDI-FN-ACCT-023 | 2026-12-07 |
| 122 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/accounts/{id}/unfollow 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-163 · API POST /api/v1/accounts/{id}/unfollow 401 | MDI-FN-ACCT-026 | 2026-12-07 |
| 692 | 정상 | N1 | 일반 회원 토큰 보유 | 팔로우한 계정에 POST /api/v1/accounts/{id}/unfollow 호출 | 관계의 following 이 false 로 반환된다 | MDI-REQ-163 · API POST /api/v1/accounts/{id}/unfollow 200 | MDI-FN-ACCT-025 | 2026-12-07 |
| 123 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/accounts/{id}/remove_from_followers 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-164 · API POST /api/v1/accounts/{id}/remove_from_followers 401 | MDI-FN-ACCT-028 | 2026-12-07 |
| 693 | 정상 | N1 | 일반 회원 토큰 보유 | 나를 팔로우한 두 번째 사용자에 POST /api/v1/accounts/{id}/remove_from_followers 호출 | 관계의 followed_by 가 false 로 반환된다 | MDI-REQ-164 · API POST /api/v1/accounts/{id}/remove_from_followers 200 | MDI-FN-ACCT-027 | 2026-12-07 |
| 124 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/accounts/{id}/block 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-165 · API POST /api/v1/accounts/{id}/block 401 | MDI-FN-ACCT-030 | 2026-12-07 |
| 694 | 정상 | N1 | 일반 회원 토큰 보유 | qa_feat_02 계정에 POST /api/v1/accounts/{id}/block 호출 | 관계의 blocking 이 true 로 반환된다 | MDI-REQ-165 · API POST /api/v1/accounts/{id}/block 200 | MDI-FN-ACCT-029 | 2026-12-07 |
| 125 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/accounts/{id}/unblock 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-166 · API POST /api/v1/accounts/{id}/unblock 401 | MDI-FN-ACCT-032 | 2026-12-07 |
| 695 | 정상 | N1 | 일반 회원 토큰 보유 | 차단한 계정에 POST /api/v1/accounts/{id}/unblock 호출 | 관계의 blocking 이 false 로 반환된다 | MDI-REQ-166 · API POST /api/v1/accounts/{id}/unblock 200 | MDI-FN-ACCT-031 | 2026-12-07 |
| 126 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/accounts/{id}/mute 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-167 · API POST /api/v1/accounts/{id}/mute 401 | MDI-FN-ACCT-034 | 2026-12-07 |
| 696 | 정상 | N1 | 일반 회원 토큰 보유 | notifications=true · duration=0 으로 POST /api/v1/accounts/{id}/mute 호출 | 관계의 muting 과 muting_notifications 가 true 로 반환된다 | MDI-REQ-167 · API POST /api/v1/accounts/{id}/mute 200 | MDI-FN-ACCT-033 | 2026-12-07 |
| 127 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/accounts/{id}/unmute 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-168 · API POST /api/v1/accounts/{id}/unmute 401 | MDI-FN-ACCT-036 | 2026-12-07 |
| 697 | 정상 | N1 | 일반 회원 토큰 보유 | 뮤트한 계정에 POST /api/v1/accounts/{id}/unmute 호출 | 관계의 muting 이 false 로 반환된다 | MDI-REQ-168 · API POST /api/v1/accounts/{id}/unmute 200 | MDI-FN-ACCT-035 | 2026-12-07 |
| 128 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/accounts/{id}/pin 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-169 · API POST /api/v1/accounts/{id}/pin 401 | MDI-FN-ACCT-038 | 2026-12-07 |
| 698 | 정상 | N1 | 일반 회원 토큰 보유 | 팔로우한 계정에 POST /api/v1/accounts/{id}/pin 호출 | 관계의 endorsed 가 true 로 반환된다 | MDI-REQ-169 · API POST /api/v1/accounts/{id}/pin 200 | MDI-FN-ACCT-037 | 2026-12-07 |
| 129 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/accounts/{id}/unpin 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-170 · API POST /api/v1/accounts/{id}/unpin 401 | MDI-FN-ACCT-040 | 2026-12-07 |
| 699 | 정상 | N1 | 일반 회원 토큰 보유 | 추천한 계정에 POST /api/v1/accounts/{id}/unpin 호출 | 관계의 endorsed 가 false 로 반환된다 | MDI-REQ-170 · API POST /api/v1/accounts/{id}/unpin 200 | MDI-FN-ACCT-039 | 2026-12-07 |
| 130 | 정상 | N1 | 일반 회원 토큰 보유 | 팔로우한 계정에 POST /api/v1/accounts/{id}/endorse 호출 | 관계의 endorsed 가 true 로 반환된다 | MDI-REQ-171 · API POST /api/v1/accounts/{id}/endorse 200 | MDI-FN-ACCT-041 | 2026-12-07 |
| 131 | 정상 | N1 | 일반 회원 토큰 보유 | 추천한 계정에 POST /api/v1/accounts/{id}/unendorse 호출 | 관계의 endorsed 가 false 로 반환된다 | MDI-REQ-172 · API POST /api/v1/accounts/{id}/unendorse 200 | MDI-FN-ACCT-042 | 2026-12-07 |
| 132 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/accounts/{id}/note 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-173 · API POST /api/v1/accounts/{id}/note 401 | MDI-FN-ACCT-044 | 2026-12-07 |
| 700 | 정상 | N1 | 일반 회원 토큰 보유 | comment 를 담아 POST /api/v1/accounts/{id}/note 호출 | 관계의 note 가 보낸 메모로 반환된다 | MDI-REQ-173 · API POST /api/v1/accounts/{id}/note 200 | MDI-FN-ACCT-043 | 2026-12-07 |
| 133 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/blocks 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-174 · API GET /api/v1/blocks 401 | MDI-FN-ACCT-046 | 2026-12-07 |
| 701 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/blocks 호출 | 차단 목록에 troll_kim 이 반환된다 | MDI-REQ-174 · API GET /api/v1/blocks 200 | MDI-FN-ACCT-045 | 2026-12-07 |
| 134 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/mutes 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-175 · API GET /api/v1/mutes 401 | MDI-FN-ACCT-048 | 2026-12-07 |
| 702 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/mutes 호출 | 뮤트 목록에 noisy_cho 가 반환된다 | MDI-REQ-175 · API GET /api/v1/mutes 200 | MDI-FN-ACCT-047 | 2026-12-07 |
| 135 | 정상 | N1 | 일반 회원 토큰 보유 | noisy_cho 번호로 GET /api/v1/accounts/relationships 호출 | 관계 응답에 muting_notifications 가 반환된다 | MDI-REQ-176 | MDI-FN-ACCT-049 | 2026-12-07 |
| 703 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/mutes 호출 | 뮤트 목록 계정에 muting_notifications 가 반환되지 않는다 | MDI-REQ-176 | MDI-FN-ACCT-049 | 2026-12-07 |
| 136 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/domain_blocks 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-177 · API GET /api/v1/domain_blocks 401 | MDI-FN-ACCT-051 | 2026-12-07 |
| 704 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/domain_blocks 호출 | 차단 도메인 목록에 spam.example 이 반환된다 | MDI-REQ-177 · API GET /api/v1/domain_blocks 200 | MDI-FN-ACCT-050 | 2026-12-07 |
| 137 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/domain_blocks 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-178 · API POST /api/v1/domain_blocks 401 | MDI-FN-ACCT-053 | 2026-12-07 |
| 705 | 정상 | N1 | 일반 회원 토큰 보유 | 새 도메인으로 POST /api/v1/domain_blocks 호출 후 목록 조회 | 차단 도메인 목록에 차단한 도메인이 반환된다 | MDI-REQ-178 · API POST /api/v1/domain_blocks 200 | MDI-FN-ACCT-052 | 2026-12-07 |
| 138 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/domain_blocks 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-179 · API DELETE /api/v1/domain_blocks 401 | MDI-FN-ACCT-055 | 2026-12-07 |
| 706 | 정상 | N1 | 일반 회원 토큰 보유 | 차단한 도메인을 DELETE /api/v1/domain_blocks 로 해제 후 목록 조회 | 해제한 도메인이 차단 도메인 목록에 반환되지 않는다 | MDI-REQ-179 · API DELETE /api/v1/domain_blocks 200 | MDI-FN-ACCT-054 | 2026-12-07 |
| 139 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/domain_blocks/preview?domain=spam.example 호출 | 응답에 영향받는 수가 숫자로 반환된다 | MDI-REQ-180 | MDI-FN-ACCT-056 | 2026-12-07 |
| 707 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/domain_blocks/preview?domain=spam.example 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-180 | MDI-FN-ACCT-057 | 2026-12-07 |
| 140 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/follow_requests 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-181 · API GET /api/v1/follow_requests 401 | MDI-FN-ACCT-059 | 2026-12-07 |
| 708 | 정상 | N1 | 홈이 빈 계정 토큰 보유 · 일반 회원 토큰 보유 | 일반 회원이 잠긴 계정에 팔로우를 요청한 뒤 잠긴 계정 토큰으로 GET /api/v1/follow_requests 호출 | 팔로우 요청 목록에 일반 회원이 반환된다 | MDI-REQ-181 · API GET /api/v1/follow_requests 200 | MDI-FN-ACCT-058 | 2026-12-07 |
| 141 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/follow_requests/{account_id}/authorize 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-182 · API POST /api/v1/follow_requests/{account_id}/authorize 401 | MDI-FN-ACCT-061 | 2026-12-07 |
| 709 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자가 보낸 팔로우 요청에 POST /api/v1/follow_requests/{account_id}/authorize 호출 | 관계의 followed_by 가 true 로 반환된다 | MDI-REQ-182 · API POST /api/v1/follow_requests/{account_id}/authorize 200 · 보류 — 팔로우 요청을 받는 잠긴 계정 | 제거함(MDI-FN-ACCT-060) | 2026-12-07 |
| 142 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/follow_requests/{account_id}/reject 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-183 · API POST /api/v1/follow_requests/{account_id}/reject 401 | MDI-FN-ACCT-063 | 2026-12-07 |
| 710 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자가 보낸 팔로우 요청에 POST /api/v1/follow_requests/{account_id}/reject 호출 | 관계의 requested_by 가 false 이고 followed_by 가 false 로 반환된다 | MDI-REQ-183 · API POST /api/v1/follow_requests/{account_id}/reject 200 · 보류 — 팔로우 요청을 받는 잠긴 계정 | 제거함(MDI-FN-ACCT-062) | 2026-12-07 |
| 143 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/suggestions 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-184 · API GET /api/v1/suggestions 401 | MDI-FN-ACCT-065 | 2026-12-07 |
| 711 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/suggestions 호출 | 추천 계정 배열이 반환된다 | MDI-REQ-184 · API GET /api/v1/suggestions 200 | MDI-FN-ACCT-064 | 2026-12-07 |
| 144 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/suggestions 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-185 · API GET /api/v2/suggestions 401 | MDI-FN-ACCT-067 | 2026-12-07 |
| 712 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v2/suggestions 호출 | 추천 배열의 항목마다 account 가 반환된다 | MDI-REQ-185 · API GET /api/v2/suggestions 200 · 보류 — 추천 계정 | 제거함(MDI-FN-ACCT-066) | 2026-12-07 |
| 145 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/suggestions/{account_id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-186 · API DELETE /api/v1/suggestions/{account_id} 401 | MDI-FN-ACCT-069 | 2026-12-07 |
| 713 | 정상 | N1 | 일반 회원 토큰 보유 | 추천 계정 하나에 DELETE /api/v1/suggestions/{account_id} 호출 | 숨긴 계정의 응답 코드가 200 으로 반환된다 | MDI-REQ-186 · API DELETE /api/v1/suggestions/{account_id} 200 · 보류 — 추천 계정 | 제거함(MDI-FN-ACCT-068) | 2026-12-07 |
| 146 | 정상 | N1 | 토큰 없음 | order=new · local=true 로 GET /api/v1/directory 호출 | 모든 계정의 acct 에 도메인이 붙지 않는다 | MDI-REQ-187 · API GET /api/v1/directory 200 | MDI-FN-ACCT-070 | 2026-12-07 |
| 147 | 예외 | E1 | 토큰 없음 | 없는 계정 번호로 GET /api/v1/accounts/{id} 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-188 | MDI-FN-ACCT-071 | 2026-12-07 |
| 714 | 예외 | E2 | 토큰 없음 | GET /api/v1/accounts/lookup?acct=newbie_wait 호출 | 승인 대기 계정의 응답 코드가 200 으로 반환된다 | MDI-REQ-188 | MDI-FN-ACCT-072 | 2026-12-07 |
| 148 | 예외 | E1 | 일반 회원 토큰 보유 | 내 계정 번호로 POST /api/v1/accounts/{id}/follow 호출 | 응답 코드가 403 이고 error 가 "본인의 계정을 팔로우할 수는 없습니다" 로 반환된다 | MDI-REQ-189 · API POST /api/v1/accounts/{id}/follow 403 | MDI-FN-ACCT-073 | 2026-12-07 |
| 149 | 예외 | E1 | 일반 회원 토큰 보유 | 나를 차단한 blocker_baek 의 GET /api/v1/accounts/{id}/statuses 호출 | 글 목록이 200 과 빈 배열로 반환된다 | MDI-REQ-192 | MDI-FN-ACCT-074 | 2026-12-07 |
| 715 | 예외 | E1 | 일반 회원 토큰 보유 | 나를 차단한 blocker_baek 의 GET /api/v1/accounts/{id}/followers 호출 | 팔로워 목록이 200 과 빈 배열로 반환된다 | MDI-REQ-192 | MDI-FN-ACCT-074 | 2026-12-07 |
| 716 | 예외 | E1 | 일반 회원 토큰 보유 | 나를 차단한 blocker_baek 의 GET /api/v1/accounts/{id}/following 호출 | 팔로잉 목록이 200 과 빈 배열로 반환된다 | MDI-REQ-192 | MDI-FN-ACCT-074 | 2026-12-07 |
| 150 | 예외 | E1 | 토큰 없음 | 정지된 scam_park 의 GET /api/v1/accounts/{id}/statuses 호출 | 글 목록이 200 과 빈 배열로 반환된다 | MDI-REQ-193 | MDI-FN-ACCT-075 | 2026-12-07 |
| 717 | 예외 | E1 | 토큰 없음 | 정지된 scam_park 의 GET /api/v1/accounts/{id}/followers 호출 | 팔로워 목록이 200 과 빈 배열로 반환된다 | MDI-REQ-193 | MDI-FN-ACCT-075 | 2026-12-07 |
| 718 | 예외 | E1 | 토큰 없음 | 정지된 scam_park 의 GET /api/v1/accounts/{id}/following 호출 | 팔로잉 목록이 200 과 빈 배열로 반환된다 | MDI-REQ-193 | MDI-FN-ACCT-075 | 2026-12-07 |
| 1011 | 예외 | E1 | 어드민 키 보유 · 삭제 요청된 계정 qa_api_gone 존재 | 삭제 요청된 계정의 GET /api/v1/accounts/{id}/statuses 호출 | 글 목록 응답 코드가 404 로 반환된다 | MDI-REQ-194 | MDI-FN-ACCT-079 | 2026-12-30 |
| 1012 | 예외 | E2 | 어드민 키 보유 · 삭제 요청된 계정 qa_api_gone 존재 | 삭제 요청된 계정의 GET /api/v1/accounts/{id}/followers 호출 | 팔로워 목록 응답 코드가 404 로 반환된다 | MDI-REQ-194 | MDI-FN-ACCT-079 | 2026-12-30 |
| 1013 | 예외 | E3 | 어드민 키 보유 · 삭제 요청된 계정 qa_api_gone 존재 | 삭제 요청된 계정의 GET /api/v1/accounts/{id}/following 호출 | 팔로잉 목록 응답 코드가 404 로 반환된다 | MDI-REQ-194 | MDI-FN-ACCT-079 | 2026-12-30 |
| 151 | 정상 | N1 | 일반 회원 토큰 보유 | 제한된 promo_lee 의 GET /api/v1/accounts/{id} 호출 | 계정 객체의 limited 가 true 로 반환된다 | MDI-REQ-195 | MDI-FN-ACCT-076 | 2026-12-07 |
| 152 | 정상 | N1 | 일반 회원 토큰 보유 | 제한된 promo_lee 의 GET /api/v1/accounts/{id}/statuses 호출 | 글 목록 응답 코드가 200 으로 반환된다 | MDI-REQ-196 | MDI-FN-ACCT-077 | 2026-12-07 |
| 153 | 예외 | E1 | 일반 회원 토큰 보유 | POST /api/v1/accounts/{id}/email_subscriptions 호출 | 응답 코드가 200 · 404 · 422 가운데 하나로 반환된다 | MDI-REQ-197 · 화면 검사 — 이메일 구독 켜짐 | MDI-FN-ACCT-078 | 2026-12-07 |
| 154 | 정상 | N1 | 일반 회원 토큰 보유 | POST /api/v1/statuses 로 글 작성 후 조회 · 삭제 · 다시 조회 | 작성한 글이 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다 | MDI-REQ-198 · API POST /api/v1/statuses 200 · API GET /api/v1/statuses/{id} 200 · API DELETE /api/v1/statuses/{id} 200 · API GET /api/v1/statuses/{id} 404 | MDI-FN-STATUS-001 | 2026-12-07 |
| 719 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-198 · API POST /api/v1/statuses 401 | MDI-FN-STATUS-002 | 2026-12-07 |
| 155 | 정상 | N1 | 토큰 없음 | hana_photo 공개 글로 토큰 없이 GET /api/v1/statuses/{id} 호출 | 글의 visibility 가 public 으로 반환된다 | MDI-REQ-199 · API GET /api/v1/statuses/{id} 200 | MDI-FN-STATUS-003 | 2026-12-07 |
| 156 | 정상 | N1 | 두 번째 사용자 토큰 보유 | 두 번째 사용자 토큰으로 yuna_locked 팔로워만 공개 글 GET /api/v1/statuses/{id} 호출 | 글의 visibility 가 private 으로 반환된다 | MDI-REQ-200 | MDI-FN-STATUS-004 | 2026-12-07 |
| 720 | 예외 | E1 | 토큰 없음 | 토큰 없이 yuna_locked 팔로워만 공개 글 GET /api/v1/statuses/{id} 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-200 | MDI-FN-STATUS-005 | 2026-12-07 |
| 157 | 정상 | N1 | 토큰 없음 | 공개 글 두 번호를 id[]= 로 GET /api/v1/statuses 호출 | 글 2건이 반환된다 | MDI-REQ-201 · API GET /api/v1/statuses 200 | MDI-FN-STATUS-006 | 2026-12-07 |
| 721 | 경계 | B1 | 토큰 없음 | id[]= 20개로 GET /api/v1/statuses 호출 | 응답 코드가 200 으로 반환된다 | MDI-REQ-201 | MDI-FN-STATUS-007 | 2026-12-07 |
| 722 | 경계 | B2 | 토큰 없음 | id[]= 21개로 GET /api/v1/statuses 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-201 · API GET /api/v1/statuses 422 | MDI-FN-STATUS-008 | 2026-12-07 |
| 158 | 정상 | N1 | 일반 회원 토큰 보유 | 내 글을 PUT /api/v1/statuses/{id} 로 수정 후 조회 | 글 내용이 수정한 글로 반환된다 | MDI-REQ-202 · API PUT /api/v1/statuses/{id} 200 | MDI-FN-STATUS-009 | 2026-12-07 |
| 723 | 예외 | E1 | 토큰 없음 | 토큰 없이 PUT /api/v1/statuses/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-202 · API PUT /api/v1/statuses/{id} 401 | MDI-FN-STATUS-010 | 2026-12-07 |
| 159 | 정상 | N1 | 일반 회원 토큰 보유 | 내 글을 DELETE /api/v1/statuses/{id} 로 삭제 | 삭제 응답의 text 에 원문이 반환된다 | MDI-REQ-203 · API DELETE /api/v1/statuses/{id} 200 | MDI-FN-STATUS-011 | 2026-12-07 |
| 724 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/statuses/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-203 · API DELETE /api/v1/statuses/{id} 401 | MDI-FN-STATUS-012 | 2026-12-07 |
| 160 | 정상 | N1 | 일반 회원 토큰 보유 | 첨부가 있는 내 글을 delete_media=true 로 삭제 후 첨부 조회 | 첨부 미디어 조회 응답 코드가 404 로 반환된다 | MDI-REQ-204 | MDI-FN-STATUS-013 | 2026-12-07 |
| 161 | 정상 | N1 | 토큰 없음 | seoyeon_books 글타래 첫 글로 GET /api/v1/statuses/{id}/context 호출 | descendants 에 답글이 1건 이상 반환된다 | MDI-REQ-205 · API GET /api/v1/statuses/{id}/context 200 | MDI-FN-STATUS-014 | 2026-12-07 |
| 1014 | 경계 | B1 | 컬렉션 주인에게 차단당한 계정 토큰 보유 · 한 줄로 이어진 답글 42단계 글타래 · 답글 61건이 달린 글 | 토큰 없이 42번째 답글의 GET /api/v1/statuses/{id}/context 호출 | 위 대화가 가장 가까운 40건만 반환된다 | MDI-REQ-206 | MDI-FN-STATUS-115 | 2026-12-30 |
| 1015 | 경계 | B2 | 컬렉션 주인에게 차단당한 계정 토큰 보유 · 한 줄로 이어진 답글 42단계 글타래 · 답글 61건이 달린 글 | 토큰 없이 답글 61건이 달린 글의 GET /api/v1/statuses/{id}/context 호출 | 아래 대화가 60건만 반환된다 | MDI-REQ-206 | MDI-FN-STATUS-115 | 2026-12-30 |
| 1016 | 경계 | B3 | 컬렉션 주인에게 차단당한 계정 토큰 보유 · 한 줄로 이어진 답글 42단계 글타래 · 답글 61건이 달린 글 | 토큰 없이 글타래 첫 글의 GET /api/v1/statuses/{id}/context 호출 | 아래 대화가 20단계까지만 반환된다 | MDI-REQ-206 | MDI-FN-STATUS-115 | 2026-12-30 |
| 1017 | 정상 | N1 | 컬렉션 주인에게 차단당한 계정 토큰 보유 · 한 줄로 이어진 답글 42단계 글타래 · 답글 61건이 달린 글 | 로그인 토큰으로 같은 세 글의 GET /api/v1/statuses/{id}/context 호출 | 위 41건 · 아래 61건 · 아래 41단계가 모두 반환된다 | MDI-REQ-206 | MDI-FN-STATUS-115 | 2026-12-30 |
| 162 | 정상 | N1 | 토큰 없음 | minjun_dev 의 수정된 글로 GET /api/v1/statuses/{id}/history 호출 | 수정 이력이 2건 이상 반환된다 | MDI-REQ-207 · API GET /api/v1/statuses/{id}/history 200 | MDI-FN-STATUS-015 | 2026-12-07 |
| 163 | 정상 | N1 | 일반 회원 토큰 보유 | 내 글로 GET /api/v1/statuses/{id}/source 호출 | 응답의 text 가 작성한 원문으로 반환된다 | MDI-REQ-208 · API GET /api/v1/statuses/{id}/source 200 | MDI-FN-STATUS-016 | 2026-12-07 |
| 725 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/statuses/{id}/source 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-208 · API GET /api/v1/statuses/{id}/source 401 | MDI-FN-STATUS-017 | 2026-12-07 |
| 164 | 정상 | N1 | 토큰 없음 | 부스트된 내 글로 GET /api/v1/statuses/{id}/reblogged_by 호출 | 부스트한 계정이 1건 이상 반환된다 | MDI-REQ-209 · API GET /api/v1/statuses/{id}/reblogged_by 200 | MDI-FN-STATUS-018 | 2026-12-07 |
| 165 | 정상 | N1 | 토큰 없음 | 즐겨찾기된 내 글로 GET /api/v1/statuses/{id}/favourited_by 호출 | 즐겨찾기한 계정이 1건 이상 반환된다 | MDI-REQ-210 · API GET /api/v1/statuses/{id}/favourited_by 200 | MDI-FN-STATUS-019 | 2026-12-07 |
| 166 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자가 인용한 내 글로 GET /api/v1/statuses/{id}/quotes 호출 | 인용한 글이 1건 이상 반환된다 | MDI-REQ-211 · API GET /api/v1/statuses/{id}/quotes 200 | MDI-FN-STATUS-020 | 2026-12-07 |
| 726 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/statuses/{id}/quotes 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-211 · API GET /api/v1/statuses/{id}/quotes 401 | MDI-FN-STATUS-021 | 2026-12-07 |
| 167 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자가 인용한 내 글에 POST /api/v1/statuses/{id}/quotes/{quoting_status_id}/revoke 호출 | 응답 글의 quote.state 가 revoked 로 반환된다 | MDI-REQ-212 · API POST /api/v1/statuses/{id}/quotes/{quoting_status_id}/revoke 200 | MDI-FN-STATUS-022 | 2026-12-07 |
| 727 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/quotes/{quoting_status_id}/revoke 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-212 · API POST /api/v1/statuses/{id}/quotes/{quoting_status_id}/revoke 401 | MDI-FN-STATUS-023 | 2026-12-07 |
| 168 | 정상 | N1 | 일반 회원 토큰 보유 | 내 글에 quote_approval_policy=nobody 로 PUT /api/v1/statuses/{id}/interaction_policy 호출 | 글의 quote_approval 이 바뀐 범위로 반환된다 | MDI-REQ-213 · API PUT /api/v1/statuses/{id}/interaction_policy 200 | MDI-FN-STATUS-024 | 2026-12-07 |
| 728 | 예외 | E1 | 토큰 없음 | 토큰 없이 PUT /api/v1/statuses/{id}/interaction_policy 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-213 · API PUT /api/v1/statuses/{id}/interaction_policy 401 | MDI-FN-STATUS-025 | 2026-12-07 |
| 169 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/reblog 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-214 · API POST /api/v1/statuses/{id}/reblog 401 | MDI-FN-STATUS-027 | 2026-12-07 |
| 729 | 정상 | N1 | 일반 회원 토큰 보유 | hana_photo 공개 글에 POST /api/v1/statuses/{id}/reblog 호출 | 부스트 글의 reblog 에 원래 글이 반환된다 | MDI-REQ-214 · API POST /api/v1/statuses/{id}/reblog 200 | MDI-FN-STATUS-026 | 2026-12-07 |
| 170 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/unreblog 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-215 · API POST /api/v1/statuses/{id}/unreblog 401 | MDI-FN-STATUS-029 | 2026-12-07 |
| 730 | 정상 | N1 | 일반 회원 토큰 보유 | 부스트한 글에 POST /api/v1/statuses/{id}/unreblog 호출 | 글의 reblogged 가 false 로 반환된다 | MDI-REQ-215 · API POST /api/v1/statuses/{id}/unreblog 200 | MDI-FN-STATUS-028 | 2026-12-07 |
| 171 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/favourite 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-216 · API POST /api/v1/statuses/{id}/favourite 401 | MDI-FN-STATUS-031 | 2026-12-07 |
| 731 | 정상 | N1 | 일반 회원 토큰 보유 | hana_photo 공개 글에 POST /api/v1/statuses/{id}/favourite 호출 | 글의 favourited 가 true 로 반환된다 | MDI-REQ-216 · API POST /api/v1/statuses/{id}/favourite 200 | MDI-FN-STATUS-030 | 2026-12-07 |
| 172 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/unfavourite 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-217 · API POST /api/v1/statuses/{id}/unfavourite 401 | MDI-FN-STATUS-033 | 2026-12-07 |
| 732 | 정상 | N1 | 일반 회원 토큰 보유 | 즐겨찾기한 글에 POST /api/v1/statuses/{id}/unfavourite 호출 | 글의 favourited 가 false 로 반환된다 | MDI-REQ-217 · API POST /api/v1/statuses/{id}/unfavourite 200 | MDI-FN-STATUS-032 | 2026-12-07 |
| 173 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/bookmark 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-218 · API POST /api/v1/statuses/{id}/bookmark 401 | MDI-FN-STATUS-035 | 2026-12-07 |
| 733 | 정상 | N1 | 일반 회원 토큰 보유 | hana_photo 공개 글에 POST /api/v1/statuses/{id}/bookmark 호출 | 글의 bookmarked 가 true 로 반환된다 | MDI-REQ-218 · API POST /api/v1/statuses/{id}/bookmark 200 | MDI-FN-STATUS-034 | 2026-12-07 |
| 174 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/unbookmark 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-219 · API POST /api/v1/statuses/{id}/unbookmark 401 | MDI-FN-STATUS-037 | 2026-12-07 |
| 734 | 정상 | N1 | 일반 회원 토큰 보유 | 북마크한 글에 POST /api/v1/statuses/{id}/unbookmark 호출 | 글의 bookmarked 가 false 로 반환된다 | MDI-REQ-219 · API POST /api/v1/statuses/{id}/unbookmark 200 | MDI-FN-STATUS-036 | 2026-12-07 |
| 175 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/mute 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-220 · API POST /api/v1/statuses/{id}/mute 401 | MDI-FN-STATUS-039 | 2026-12-07 |
| 735 | 정상 | N1 | 일반 회원 토큰 보유 | 내 글에 POST /api/v1/statuses/{id}/mute 호출 | 글의 muted 가 true 로 반환된다 | MDI-REQ-220 · API POST /api/v1/statuses/{id}/mute 200 | MDI-FN-STATUS-038 | 2026-12-07 |
| 176 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/unmute 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-221 · API POST /api/v1/statuses/{id}/unmute 401 | MDI-FN-STATUS-041 | 2026-12-07 |
| 736 | 정상 | N1 | 일반 회원 토큰 보유 | 알림을 끈 내 글에 POST /api/v1/statuses/{id}/unmute 호출 | 글의 muted 가 false 로 반환된다 | MDI-REQ-221 · API POST /api/v1/statuses/{id}/unmute 200 | MDI-FN-STATUS-040 | 2026-12-07 |
| 177 | 경계 | B1 | 일반 회원 토큰 보유 | 고정 글 4개 상태에서 5번째 글 고정 | 5번째 글의 pinned 가 true 로 반환된다 | MDI-REQ-222 | MDI-FN-STATUS-043 | 2026-12-07 |
| 737 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/pin 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-222 · API POST /api/v1/statuses/{id}/pin 401 | MDI-FN-STATUS-044 | 2026-12-07 |
| 738 | 정상 | N1 | 일반 회원 토큰 보유 | 내 글에 POST /api/v1/statuses/{id}/pin 호출 | 글의 pinned 가 true 로 반환된다 | MDI-REQ-222 · API POST /api/v1/statuses/{id}/pin 200 | MDI-FN-STATUS-042 | 2026-12-07 |
| 178 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/unpin 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-223 · API POST /api/v1/statuses/{id}/unpin 401 | MDI-FN-STATUS-046 | 2026-12-07 |
| 739 | 정상 | N1 | 일반 회원 토큰 보유 | 고정한 내 글에 POST /api/v1/statuses/{id}/unpin 호출 | 글의 pinned 가 false 로 반환된다 | MDI-REQ-223 · API POST /api/v1/statuses/{id}/unpin 200 | MDI-FN-STATUS-045 | 2026-12-07 |
| 179 | 정상 | N1 | 일반 회원 토큰 보유 | 내 글로 POST /api/v1/statuses/{id}/translate 호출 | 응답 코드가 404 이고 error 가 "Not Found" 로 반환된다 | MDI-REQ-224 · API POST /api/v1/statuses/{id}/translate 404 | MDI-FN-STATUS-047 | 2026-12-07 |
| 740 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/statuses/{id}/translate 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-224 · API POST /api/v1/statuses/{id}/translate 401 | MDI-FN-STATUS-048 | 2026-12-07 |
| 180 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/favourites 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-225 · API GET /api/v1/favourites 401 | MDI-FN-STATUS-050 | 2026-12-07 |
| 741 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 내가 즐겨찾기한 글이 있는 상태로 GET /api/v1/favourites 호출 | 즐겨찾기 목록에 즐겨찾기한 글이 반환된다 | MDI-REQ-225 · API GET /api/v1/favourites 200 | MDI-FN-STATUS-049 | 2026-12-07 |
| 181 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/bookmarks 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-226 · API GET /api/v1/bookmarks 401 | MDI-FN-STATUS-052 | 2026-12-07 |
| 742 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 내가 북마크한 글이 있는 상태로 GET /api/v1/bookmarks 호출 | 북마크 목록에 북마크한 글이 반환된다 | MDI-REQ-226 · API GET /api/v1/bookmarks 200 | MDI-FN-STATUS-051 | 2026-12-07 |
| 182 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/scheduled_statuses 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-227 · API GET /api/v1/scheduled_statuses 401 | MDI-FN-STATUS-054 | 2026-12-07 |
| 743 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/scheduled_statuses 호출 | 예약 글이 1건 이상 반환된다 | MDI-REQ-227 · API GET /api/v1/scheduled_statuses 200 | MDI-FN-STATUS-053 | 2026-12-07 |
| 183 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/scheduled_statuses/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-228 · API GET /api/v1/scheduled_statuses/{id} 401 | MDI-FN-STATUS-056 | 2026-12-07 |
| 744 | 정상 | N1 | 일반 회원 토큰 보유 | 내 예약 글로 GET /api/v1/scheduled_statuses/{id} 호출 | 예약 글의 params.text 가 쓴 글로 반환된다 | MDI-REQ-228 · API GET /api/v1/scheduled_statuses/{id} 200 | MDI-FN-STATUS-055 | 2026-12-07 |
| 184 | 예외 | E1 | 토큰 없음 | 토큰 없이 PUT /api/v1/scheduled_statuses/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-229 · API PUT /api/v1/scheduled_statuses/{id} 401 | MDI-FN-STATUS-058 | 2026-12-07 |
| 745 | 정상 | N1 | 일반 회원 토큰 보유 | 내 예약 글 scheduled_at 을 이틀 뒤로 PUT /api/v1/scheduled_statuses/{id} 수정 | 예약 글의 scheduled_at 이 바꾼 시각으로 반환된다 | MDI-REQ-229 · API PUT /api/v1/scheduled_statuses/{id} 200 | MDI-FN-STATUS-057 | 2026-12-07 |
| 185 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/scheduled_statuses/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-230 · API DELETE /api/v1/scheduled_statuses/{id} 401 | MDI-FN-STATUS-060 | 2026-12-07 |
| 746 | 정상 | N1 | 일반 회원 토큰 보유 | 내 예약 글을 DELETE /api/v1/scheduled_statuses/{id} 로 취소 후 조회 | 취소한 예약 글 조회 응답 코드가 404 로 반환된다 | MDI-REQ-230 · API DELETE /api/v1/scheduled_statuses/{id} 200 | MDI-FN-STATUS-059 | 2026-12-07 |
| 186 | 정상 | N1 | 일반 회원 토큰 보유 | 링크 없는 글 작성 | 글 객체의 card 가 null 로 반환된다 | MDI-REQ-231 | MDI-FN-STATUS-061 | 2026-12-07 |
| 187 | 정상 | N1 | 두 번째 사용자 토큰 보유 | 두 번째 사용자가 일반 회원의 공개 글을 인용 | 인용 글의 quote.state 가 accepted 이고 quoted_status 가 반환된다 | MDI-REQ-232 | MDI-FN-STATUS-062 | 2026-12-07 |
| 747 | 예외 | E1 | 일반 회원 토큰 보유 | 인용 허가를 취소한 뒤 인용 글 조회 | 인용 글의 quoted_status 가 null 로 반환된다 | MDI-REQ-232 | MDI-FN-STATUS-063 | 2026-12-07 |
| 188 | 정상 | N1 | 토큰 없음 | 공개 글로 GET /api/v1/statuses/{id} 호출 | 글 객체에 quote_approval 과 quotes_count 가 반환된다 | MDI-REQ-233 | MDI-FN-STATUS-064 | 2026-12-07 |
| 189 | 경계 | B1 | 일반 회원 토큰 보유 | status 500자로 POST /api/v1/statuses 호출 | 응답 코드가 200 으로 반환된다 | MDI-REQ-234 | MDI-FN-STATUS-065 | 2026-12-07 |
| 748 | 경계 | B1 | 일반 회원 토큰 보유 | status 490자와 spoiler_text 10자로 글 작성 | 합산 500자 글의 응답 코드가 200 으로 반환된다 | MDI-REQ-234 | MDI-FN-STATUS-065 | 2026-12-07 |
| 749 | 경계 | B2 | 일반 회원 토큰 보유 | status 501자로 POST /api/v1/statuses 호출 | 응답 코드가 422 이고 error 에 "최대 500자까지 입력할 수 있습니다" 가 반환된다 | MDI-REQ-234 | MDI-FN-STATUS-066 | 2026-12-07 |
| 750 | 경계 | B2 | 일반 회원 토큰 보유 | status 490자와 spoiler_text 11자로 글 작성 | 합산 501자 글의 응답 코드가 422 로 반환된다 | MDI-REQ-234 | MDI-FN-STATUS-066 | 2026-12-07 |
| 751 | 예외 | E1 | 일반 회원 토큰 보유 | 내 글을 status 501자로 PUT /api/v1/statuses/{id} 수정 | 응답 코드가 422 로 반환된다 | MDI-REQ-234 · API PUT /api/v1/statuses/{id} 422 | MDI-FN-STATUS-067 | 2026-12-07 |
| 190 | 정상 | N1 | 일반 회원 토큰 보유 | 글자 470자와 100자 URL 을 담아 글 작성 | URL 을 23자로 세어 응답 코드가 200 으로 반환된다 | MDI-REQ-235 | MDI-FN-STATUS-068 | 2026-12-07 |
| 191 | 정상 | N1 | 일반 회원 토큰 보유 | status 를 비우고 media_ids[] 로 글 작성 | 응답 코드가 200 으로 반환된다 | MDI-REQ-236 | MDI-FN-STATUS-069 | 2026-12-07 |
| 192 | 예외 | E1 | 일반 회원 토큰 보유 | status 를 비우고 설문만 붙여 글 작성 | 응답 코드가 422 로 반환된다 | MDI-REQ-237 | MDI-FN-STATUS-070 | 2026-12-07 |
| 193 | 예외 | E1 | 일반 회원 토큰 보유 | status 와 첨부 · 인용 없이 POST /api/v1/statuses 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-238 · API POST /api/v1/statuses 422 | MDI-FN-STATUS-071 | 2026-12-07 |
| 194 | 정상 | N1 | 일반 회원 토큰 보유 | status 를 비우고 spoiler_text 만 담아 글 작성 | 글 본문에 공개 경고문 글이 반환된다 | MDI-REQ-239 | MDI-FN-STATUS-072 | 2026-12-07 |
| 195 | 정상 | N1 | 일반 회원 토큰 보유 | visibility 없이 글 작성 | 글의 visibility 가 내 기본 공개 범위로 반환된다 | MDI-REQ-240 | MDI-FN-STATUS-073 | 2026-12-07 |
| 196 | 정상 | N1 | 두 번째 사용자 제한 상태 | 두 번째 사용자 토큰으로 visibility=public 글 작성 | 글의 visibility 가 unlisted 로 반환된다 | MDI-REQ-241 | MDI-FN-STATUS-074 | 2026-12-07 |
| 197 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 글 번호를 in_reply_to_id 로 글 작성 | 응답 코드가 404 이고 error 가 "답장하려는 게시물이 존재하지 않습니다." 로 반환된다 | MDI-REQ-242 · API POST /api/v1/statuses 404 | MDI-FN-STATUS-075 | 2026-12-07 |
| 752 | 예외 | E2 | 일반 회원 토큰 보유 | 볼 수 없는 yuna_locked 팔로워만 공개 글을 in_reply_to_id 로 글 작성 | 응답 코드가 404 로 반환된다 | MDI-REQ-242 | MDI-FN-STATUS-076 | 2026-12-07 |
| 198 | 정상 | N1 | 일반 회원 토큰 보유 | quote_approval_policy 없이 글 작성 | 글의 quote_approval 이 source.quote_policy 기본값대로 반환된다 | MDI-REQ-243 | MDI-FN-STATUS-077 | 2026-12-07 |
| 199 | 정상 | N1 | 일반 회원 토큰 보유 | visibility=private 와 quote_approval_policy=public 으로 글 작성 | 글의 인용 허용 범위가 nobody 로 반환된다 | MDI-REQ-244 | MDI-FN-STATUS-078 | 2026-12-07 |
| 753 | 정상 | N1 | 일반 회원 토큰 보유 | visibility=direct 와 quote_approval_policy=public 으로 글 작성 | direct 글의 인용 허용 범위가 nobody 로 반환된다 | MDI-REQ-244 | MDI-FN-STATUS-078 | 2026-12-07 |
| 200 | 정상 | N1 | 일반 회원 토큰 보유 | 내 비공개 글을 인용해 visibility=public 글 작성 | 인용 글의 visibility 가 private 으로 반환된다 | MDI-REQ-245 | MDI-FN-STATUS-079 | 2026-12-07 |
| 201 | 예외 | E1 | 일반 회원 토큰 보유 | 멘션 없이 hana_photo 공개 글을 visibility=direct 로 인용 | 인용 글이 만들어지지 않는다 | MDI-REQ-246 | MDI-FN-STATUS-080 | 2026-12-07 |
| 202 | 정상 | N1 | 일반 회원 토큰 보유 | spoiler_text 를 담아 글 작성 | 글의 sensitive 가 true 로 반환된다 | MDI-REQ-247 | MDI-FN-STATUS-081 | 2026-12-07 |
| 203 | 정상 | N1 | 일반 회원 토큰 보유 | language=ko 로 글 작성 | 글의 language 가 ko 로 반환된다 | MDI-REQ-248 | MDI-FN-STATUS-082 | 2026-12-07 |
| 204 | 경계 | B1 | 일반 회원 토큰 보유 | media_ids[] 4개로 글 작성 | 응답 코드가 200 으로 반환된다 | MDI-REQ-249 | MDI-FN-STATUS-083 | 2026-12-07 |
| 754 | 경계 | B2 | 일반 회원 토큰 보유 | media_ids[] 5개로 글 작성 | 응답 코드가 422 이고 error 에 "최대 4개까지 첨부할 수 있습니다" 가 반환된다 | MDI-REQ-249 | MDI-FN-STATUS-084 | 2026-12-07 |
| 205 | 예외 | E1 | 일반 회원 토큰 보유 | 사진과 동영상 미디어를 함께 첨부해 글 작성 | 응답 코드가 422 이고 error 에 "이미 사진이 첨부된 게시물엔 동영상을 첨부할 수 없습니다." 가 반환된다 | MDI-REQ-250 | MDI-FN-STATUS-085 | 2026-12-07 |
| 206 | 예외 | E1 | 일반 회원 토큰 보유 | 처리 중인 동영상을 바로 첨부해 글 작성 | 응답 코드가 422 이고 error 에 "처리가 끝나지 않은 파일은 첨부할 수 없습니다." 가 반환된다 | MDI-REQ-251 | MDI-FN-STATUS-086 | 2026-12-07 |
| 207 | 정상 | N1 | 일반 회원 토큰 보유 | media_ids[] 와 설문을 함께 담아 글 작성 | 응답 코드가 200 으로 반환된다 | MDI-REQ-252 | MDI-FN-STATUS-087 | 2026-12-07 |
| 208 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 미디어 번호를 media_ids[] 로 글 작성 | 응답 코드가 422 이고 error 에 "찾을 수 없거나 이미 다른 게시물에 첨부되었습니다" 가 반환된다 | MDI-REQ-253 | MDI-FN-STATUS-088 | 2026-12-07 |
| 755 | 예외 | E2 | 일반 회원 토큰 보유 | 두 번째 사용자가 올린 미디어를 media_ids[] 로 글 작성 | 응답 코드가 422 로 반환된다 | MDI-REQ-253 | MDI-FN-STATUS-089 | 2026-12-07 |
| 756 | 예외 | E3 | 일반 회원 토큰 보유 | 내 글에 이미 붙은 미디어를 media_ids[] 로 새 글 작성 | 응답 코드가 422 로 반환된다 | MDI-REQ-253 | MDI-FN-STATUS-114 | 2026-12-07 |
| 209 | 경계 | B1 | 일반 회원 토큰 보유 | poll[options][] 1개로 글 작성 | 설문 글이 만들어지지 않는다 | MDI-REQ-254 | MDI-FN-STATUS-090 | 2026-12-07 |
| 757 | 경계 | B2 | 일반 회원 토큰 보유 | poll[options][] 2개로 글 작성 | 설문 글이 작성된다 | MDI-REQ-254 | MDI-FN-STATUS-091 | 2026-12-07 |
| 758 | 경계 | B3 | 일반 회원 토큰 보유 | poll[options][] 4개로 글 작성 | 설문 글이 작성된다 | MDI-REQ-254 | MDI-FN-STATUS-092 | 2026-12-07 |
| 759 | 경계 | B4 | 일반 회원 토큰 보유 | poll[options][] 5개로 글 작성 | 설문 글이 만들어지지 않는다 | MDI-REQ-254 | MDI-FN-STATUS-093 | 2026-12-07 |
| 210 | 경계 | B1 | 일반 회원 토큰 보유 | 설문 항목 하나를 50자로 글 작성 | 설문 글이 작성된다 | MDI-REQ-255 | MDI-FN-STATUS-094 | 2026-12-07 |
| 760 | 경계 | B2 | 일반 회원 토큰 보유 | 설문 항목 하나를 51자로 글 작성 | 설문 글이 만들어지지 않는다 | MDI-REQ-255 | MDI-FN-STATUS-095 | 2026-12-07 |
| 211 | 예외 | E1 | 일반 회원 토큰 보유 | 같은 항목 둘로 설문 글 작성 | 설문 글이 만들어지지 않는다 | MDI-REQ-256 | MDI-FN-STATUS-096 | 2026-12-07 |
| 212 | 경계 | B1 | 일반 회원 토큰 보유 | poll[expires_in] 299초로 설문 글 작성 | 설문 글이 만들어지지 않는다 | MDI-REQ-257 | MDI-FN-STATUS-097 | 2026-12-07 |
| 761 | 경계 | B2 | 일반 회원 토큰 보유 | poll[expires_in] 300초로 설문 글 작성 | 설문 글이 작성된다 | MDI-REQ-257 | MDI-FN-STATUS-098 | 2026-12-07 |
| 762 | 경계 | B3 | 일반 회원 토큰 보유 | poll[expires_in] 2,629,746초로 설문 글 작성 | 설문 글이 작성된다 | MDI-REQ-257 | MDI-FN-STATUS-099 | 2026-12-07 |
| 763 | 경계 | B4 | 일반 회원 토큰 보유 | poll[expires_in] 2,629,747초로 설문 글 작성 | 설문 글이 만들어지지 않는다 | MDI-REQ-257 | MDI-FN-STATUS-100 | 2026-12-07 |
| 213 | 정상 | N1 | 일반 회원 토큰 보유 | multiple · hide_totals 없이 설문 글 작성 | poll 의 multiple 이 false 로 반환된다 | MDI-REQ-258 | MDI-FN-STATUS-101 | 2026-12-07 |
| 214 | 정상 | N1 | 일반 회원 토큰 보유 | scheduled_at 을 하루 뒤로 담아 글 작성 | 응답에 scheduled_at 이 있는 예약 글이 반환된다 | MDI-REQ-259 | MDI-FN-STATUS-102 | 2026-12-07 |
| 215 | 경계 | B1 | 일반 회원 토큰 보유 | scheduled_at 을 5분 뒤로 담아 글 작성 | 응답 코드가 422 이고 error 에 "미래의 날짜여야 합니다" 가 반환된다 | MDI-REQ-260 | MDI-FN-STATUS-103 | 2026-12-07 |
| 764 | 경계 | B2 | 일반 회원 토큰 보유 | scheduled_at 을 6분 뒤로 담아 글 작성 | 예약 글이 반환된다 | MDI-REQ-260 | MDI-FN-STATUS-104 | 2026-12-07 |
| 765 | 예외 | E1 | 일반 회원 토큰 보유 | 내 예약 글을 scheduled_at 1분 뒤로 PUT /api/v1/scheduled_statuses/{id} 수정 | 응답 코드가 422 로 반환된다 | MDI-REQ-260 · API PUT /api/v1/scheduled_statuses/{id} 422 | MDI-FN-STATUS-105 | 2026-12-07 |
| 1018 | 경계 | B1 | 컬렉션 주인에게 차단당한 계정 토큰 보유 · 예약 글 0건 | 같은 날짜로 예약 글 25건을 POST /api/v1/statuses 로 작성 후 26번째 작성 | 같은 날짜의 25건은 예약되고 26번째는 예약되지 않는다 | MDI-REQ-261 | MDI-FN-STATUS-116 | 2026-12-30 |
| 1019 | 경계 | B2 | 컬렉션 주인에게 차단당한 계정 토큰 보유 · 예약 글 0건 | 다른 날짜로 전체 300건까지 예약 후 301번째 작성 | 전체 300건은 예약되고 301번째는 예약되지 않는다 | MDI-REQ-261 | MDI-FN-STATUS-116 | 2026-12-30 |
| 216 | 예외 | E1 | 일반 회원 토큰 보유 | allowed_mentions[] 에 없는 계정을 멘션한 글 작성 | 응답 코드가 422 이고 unexpected_accounts 가 반환된다 | MDI-REQ-262 | MDI-FN-STATUS-106 | 2026-12-07 |
| 217 | 정상 | N1 | 일반 회원 토큰 보유 | 같은 Idempotency-Key 로 글 작성 두 번 | 두 응답의 글 id 가 같은 값으로 반환된다 | MDI-REQ-263 | MDI-FN-STATUS-107 | 2026-12-07 |
| 218 | 예외 | E1 | 일반 회원 토큰 보유 | 두 번째 사용자 글을 PUT /api/v1/statuses/{id} 로 수정 | 응답 코드가 404 로 반환된다 | MDI-REQ-264 · API PUT /api/v1/statuses/{id} 404 | MDI-FN-STATUS-108 | 2026-12-07 |
| 766 | 예외 | E2 | 일반 회원 토큰 보유 | 두 번째 사용자 글을 DELETE /api/v1/statuses/{id} 로 삭제 | 응답 코드가 404 로 반환된다 | MDI-REQ-264 · API DELETE /api/v1/statuses/{id} 404 | MDI-FN-STATUS-109 | 2026-12-07 |
| 219 | 예외 | E1 | 일반 회원 토큰 보유 | 고정 글 5개 상태에서 6번째 글 고정 | 응답 코드가 422 이고 error 에 "이미 너무 많은 게시물을 고정했습니다" 가 반환된다 | MDI-REQ-265 · API POST /api/v1/statuses/{id}/pin 422 | MDI-FN-STATUS-110 | 2026-12-07 |
| 220 | 예외 | E1 | 일반 회원 토큰 보유 | 내 부스트 글 고정 | 응답 코드가 422 이고 error 에 "부스트는 고정될 수 없습니다" 가 반환된다 | MDI-REQ-266 | MDI-FN-STATUS-111 | 2026-12-07 |
| 221 | 예외 | E1 | 일반 회원 토큰 보유 | 내 direct 글 고정 | 응답 코드가 422 이고 error 에 "멘션된 사용자들에게만 보이는 게시물은 고정될 수 없습니다" 가 반환된다 | MDI-REQ-267 | MDI-FN-STATUS-112 | 2026-12-07 |
| 222 | 정상 | N1 | 일반 회원 토큰 보유 | 작은 PNG 로 POST /api/v2/media 업로드 | 응답 코드가 200 또는 202 이고 미디어 id 가 반환된다 | MDI-REQ-269 · API POST /api/v2/media 200 | MDI-FN-MEDIA-001 | 2026-12-07 |
| 767 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v2/media 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-269 · API POST /api/v2/media 401 | MDI-FN-MEDIA-002 | 2026-12-07 |
| 223 | 정상 | N1 | 일반 회원 토큰 보유 | focus=0.5,-0.5 로 그림 업로드 | meta.focus 의 x 가 0.5 · y 가 -0.5 로 반환된다 | MDI-REQ-270 | MDI-FN-MEDIA-003 | 2026-12-07 |
| 224 | 정상 | N1 | 일반 회원 토큰 보유 | 작은 PNG 로 POST /api/v1/media 업로드 | 응답에 미디어 id 와 url 이 반환된다 | MDI-REQ-271 · API POST /api/v1/media 200 | MDI-FN-MEDIA-004 | 2026-12-07 |
| 768 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/media 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-271 · API POST /api/v1/media 401 | MDI-FN-MEDIA-005 | 2026-12-07 |
| 225 | 정상 | N1 | 일반 회원 토큰 보유 | 내가 올린 미디어로 GET /api/v1/media/{id} 호출 | 응답의 id 가 올린 미디어 번호로 반환된다 | MDI-REQ-272 · API GET /api/v1/media/{id} 200 | MDI-FN-MEDIA-006 | 2026-12-07 |
| 769 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/media/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-272 · API GET /api/v1/media/{id} 401 | MDI-FN-MEDIA-007 | 2026-12-07 |
| 226 | 정상 | N1 | 일반 회원 토큰 보유 | 내 미디어 description 을 PUT /api/v1/media/{id} 로 수정 | description 이 바꾼 글로 반환된다 | MDI-REQ-273 · API PUT /api/v1/media/{id} 200 | MDI-FN-MEDIA-008 | 2026-12-07 |
| 770 | 예외 | E1 | 토큰 없음 | 토큰 없이 PUT /api/v1/media/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-273 · API PUT /api/v1/media/{id} 401 | MDI-FN-MEDIA-009 | 2026-12-07 |
| 227 | 정상 | N1 | 일반 회원 토큰 보유 | 글에 붙기 전 내 미디어를 DELETE /api/v1/media/{id} 로 삭제 후 조회 | 삭제한 미디어 조회 응답 코드가 404 로 반환된다 | MDI-REQ-274 · API DELETE /api/v1/media/{id} 200 | MDI-FN-MEDIA-010 | 2026-12-07 |
| 771 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/media/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-274 · API DELETE /api/v1/media/{id} 401 | MDI-FN-MEDIA-011 | 2026-12-07 |
| 228 | 경계 | B1 | 일반 회원 토큰 보유 | description 10,000자로 PUT /api/v1/media/{id} 수정 | 응답 코드가 200 으로 반환된다 | MDI-REQ-275 | MDI-FN-MEDIA-012 | 2026-12-07 |
| 772 | 경계 | B2 | 일반 회원 토큰 보유 | description 10,001자로 PUT /api/v1/media/{id} 수정 | 응답 코드가 422 로 반환된다 | MDI-REQ-275 · API PUT /api/v1/media/{id} 422 | MDI-FN-MEDIA-013 | 2026-12-07 |
| 229 | 경계 | B1 | 일반 회원 토큰 보유 | 16,777,215바이트 그림 업로드 | 미디어가 만들어진다 | MDI-REQ-276 | MDI-FN-MEDIA-014 | 2026-12-07 |
| 773 | 경계 | B2 | 일반 회원 토큰 보유 | 16,777,216바이트 그림 업로드 | 미디어가 만들어지지 않는다 | MDI-REQ-276 | MDI-FN-MEDIA-015 | 2026-12-07 |
| 230 | 경계 | B1 | 일반 회원 토큰 보유 | 해상도 곱 33,177,600 그림 업로드 | 미디어가 만들어진다 | MDI-REQ-277 | MDI-FN-MEDIA-016 | 2026-12-07 |
| 774 | 경계 | B2 | 일반 회원 토큰 보유 | 해상도 곱 33,177,601 이상 그림 업로드 | 미디어가 만들어지지 않는다 | MDI-REQ-277 | MDI-FN-MEDIA-017 | 2026-12-07 |
| 231 | 경계 | B1 | 일반 회원 토큰 보유 | 103,809,025바이트 동영상 업로드 | 미디어가 만들어지지 않는다 | MDI-REQ-278 | MDI-FN-MEDIA-018 | 2026-12-07 |
| 232 | 경계 | B1 | 일반 회원 토큰 보유 | 해상도 곱 8,294,400 동영상 업로드 | 미디어가 만들어진다 | MDI-REQ-279 | MDI-FN-MEDIA-019 | 2026-12-07 |
| 775 | 경계 | B2 | 일반 회원 토큰 보유 | 해상도 곱 8,294,401 이상 동영상 업로드 | 미디어가 만들어지지 않는다 | MDI-REQ-279 | MDI-FN-MEDIA-020 | 2026-12-07 |
| 233 | 경계 | B1 | 일반 회원 토큰 보유 | 120 프레임 동영상 업로드 | 미디어가 만들어진다 | MDI-REQ-280 | MDI-FN-MEDIA-021 | 2026-12-07 |
| 776 | 경계 | B2 | 일반 회원 토큰 보유 | 121 프레임 동영상 업로드 | 미디어가 만들어지지 않는다 | MDI-REQ-280 | MDI-FN-MEDIA-022 | 2026-12-07 |
| 234 | 정상 | N1 | 일반 회원 토큰 보유 | png · jpeg · gif 그림을 차례로 업로드 | 세 형식 모두 type 이 image 로 반환된다 | MDI-REQ-281 | MDI-FN-MEDIA-023 | 2026-12-07 |
| 235 | 정상 | N1 | 일반 회원 토큰 보유 | mp4 동영상 업로드 | 미디어 type 이 video 또는 gifv 로 반환된다 | MDI-REQ-282 | MDI-FN-MEDIA-024 | 2026-12-07 |
| 236 | 정상 | N1 | 일반 회원 토큰 보유 | wav 음성 업로드 | 미디어 type 이 audio 로 반환된다 | MDI-REQ-283 | MDI-FN-MEDIA-025 | 2026-12-07 |
| 237 | 예외 | E1 | 일반 회원 토큰 보유 | 글자 파일을 POST /api/v2/media 로 업로드 | 응답 코드가 422 이고 error 가 비어 있지 않다 | MDI-REQ-285 · API POST /api/v2/media 422 | MDI-FN-MEDIA-026 | 2026-12-07 |
| 777 | 예외 | E1 | 일반 회원 토큰 보유 | 글자 파일을 POST /api/v1/media 로 업로드 | POST /api/v1/media 응답 코드가 422 로 반환된다 | MDI-REQ-285 · API POST /api/v1/media 422 | MDI-FN-MEDIA-026 | 2026-12-07 |
| 238 | 예외 | E1 | 일반 회원 토큰 보유 | 글에 붙은 내 미디어를 DELETE /api/v1/media/{id} 로 삭제 | 응답 코드가 422 이고 error 가 "Media attachment is currently used by a status" 로 반환된다 | MDI-REQ-287 · API DELETE /api/v1/media/{id} 422 | MDI-FN-MEDIA-027 | 2026-12-07 |
| 239 | 예외 | E1 | 일반 회원 토큰 보유 | 두 번째 사용자 미디어로 GET /api/v1/media/{id} 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-289 · API GET /api/v1/media/{id} 404 | MDI-FN-MEDIA-028 | 2026-12-07 |
| 778 | 예외 | E2 | 일반 회원 토큰 보유 | 글에 붙은 내 미디어를 PUT /api/v1/media/{id} 로 수정 | 응답 코드가 404 로 반환된다 | MDI-REQ-289 · API PUT /api/v1/media/{id} 404 | MDI-FN-MEDIA-029 | 2026-12-07 |
| 240 | 정상 | N1 | 토큰 없음 | minjun_dev 투표 글의 설문으로 GET /api/v1/polls/{id} 호출 | 응답에 options 가 2건 이상 반환된다 | MDI-REQ-290 · API GET /api/v1/polls/{id} 200 | MDI-FN-POLL-001 | 2026-12-07 |
| 241 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자 설문에 choices[]=0 으로 POST /api/v1/polls/{id}/votes 투표 | 설문의 voted 가 true 이고 own_votes 가 [0] 으로 반환된다 | MDI-REQ-291 · API POST /api/v1/polls/{id}/votes 200 | MDI-FN-POLL-002 | 2026-12-07 |
| 779 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/polls/{id}/votes 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-291 · API POST /api/v1/polls/{id}/votes 401 | MDI-FN-POLL-003 | 2026-12-07 |
| 242 | 예외 | E1 | 일반 회원 토큰 보유 | 이미 투표한 단일 선택 설문에 다시 투표 | 응답 코드가 422 이고 error 에 "이미 참여한 설문" 이 반환된다 | MDI-REQ-292 | MDI-FN-POLL-004 | 2026-12-07 |
| 1020 | 예외 | E1 | 홈이 빈 계정 토큰 보유 · minjun_dev 의 종료된 설문 존재 | 종료된 설문에 POST /api/v1/polls/{id}/votes 호출 | 응답 코드가 422 이고 error 에 "이미 종료된 설문" 이 반환된다 | MDI-REQ-293 | MDI-FN-POLL-009 | 2026-12-30 |
| 243 | 예외 | E1 | 일반 회원 토큰 보유 | 두 번째 사용자 설문에 choices[]=9 로 투표 | 응답 코드가 422 이고 error 에 "선택한 투표 항목이 존재하지 않음" 이 반환된다 | MDI-REQ-294 · API POST /api/v1/polls/{id}/votes 422 | MDI-FN-POLL-005 | 2026-12-07 |
| 244 | 예외 | E1 | 일반 회원 토큰 보유 | 내 설문에 투표 | 응답 코드가 422 이고 error 에 "자신이 만든 설문에는 투표할 수 없음" 이 반환된다 | MDI-REQ-295 | MDI-FN-POLL-006 | 2026-12-07 |
| 245 | 예외 | E1 | 일반 회원 토큰 보유 | choices 없이 POST /api/v1/polls/{id}/votes 호출 | 응답 코드가 400 으로 반환된다 | MDI-REQ-296 | MDI-FN-POLL-007 | 2026-12-07 |
| 246 | 예외 | E1 | 일반 회원 토큰 보유 | 볼 수 없는 두 번째 사용자 direct 설문에 투표 | 응답 코드가 404 로 반환된다 | MDI-REQ-297 · API POST /api/v1/polls/{id}/votes 404 | MDI-FN-POLL-008 | 2026-12-07 |
| 247 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/timelines/home 호출 | 홈 타임라인 글 배열이 반환된다 | MDI-REQ-298 · API GET /api/v1/timelines/home 200 | MDI-FN-TL-001 | 2026-12-07 |
| 780 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/timelines/home 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-298 · API GET /api/v1/timelines/home 401 | MDI-FN-TL-002 | 2026-12-07 |
| 248 | 정상 | N1 | 일반 회원 토큰 보유 | 구성원을 홈에서 숨기는 리스트를 만든 뒤 GET /api/v1/timelines/home 호출 | 리스트 구성원의 글이 홈 타임라인에 반환되지 않는다 | MDI-REQ-299 | MDI-FN-TL-003 | 2026-12-07 |
| 249 | 정상 | N1 | 토큰 없음 | local=true 로 GET /api/v1/timelines/public 호출 | 모든 글의 계정 acct 에 도메인이 붙지 않는다 | MDI-REQ-300 · API GET /api/v1/timelines/public 200 | MDI-FN-TL-004 | 2026-12-07 |
| 250 | 정상 | N1 | 토큰 없음 | GET /api/v1/timelines/tag/오늘의사진 호출 | 모든 글의 tags 에 오늘의사진이 반환된다 | MDI-REQ-301 · API GET /api/v1/timelines/tag/{hashtag} 200 | MDI-FN-TL-005 | 2026-12-07 |
| 1021 | 정상 | N1 | 토큰 없음 · 인기 링크로 승인된 Mastodon 4.7 소개 글 주소 존재 | 승인된 인기 링크를 url 로 GET /api/v1/timelines/link 호출 | 그 링크를 공유한 글이 1건 이상 반환된다 | MDI-REQ-302 · API GET /api/v1/timelines/link 200 | MDI-FN-TL-022 | 2026-12-30 |
| 251 | 정상 | N1 | 일반 회원 토큰 보유 | 내 리스트로 GET /api/v1/timelines/list/{list_id} 호출 | 리스트 타임라인 글 배열이 반환된다 | MDI-REQ-303 · API GET /api/v1/timelines/list/{list_id} 200 | MDI-FN-TL-006 | 2026-12-07 |
| 781 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/timelines/list/{list_id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-303 · API GET /api/v1/timelines/list/{list_id} 401 | MDI-FN-TL-007 | 2026-12-07 |
| 252 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/conversations 호출 | 대화 배열이 반환된다 | MDI-REQ-304 · API GET /api/v1/conversations 200 | MDI-FN-TL-008 | 2026-12-07 |
| 782 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/conversations 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-304 · API GET /api/v1/conversations 401 | MDI-FN-TL-009 | 2026-12-07 |
| 253 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자가 보낸 개인 멘션 대화를 POST /api/v1/conversations/{id}/read 처리 | 대화의 unread 가 false 로 반환된다 | MDI-REQ-305 · API POST /api/v1/conversations/{id}/read 200 | MDI-FN-TL-010 | 2026-12-07 |
| 783 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/conversations/{id}/read 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-305 · API POST /api/v1/conversations/{id}/read 401 | MDI-FN-TL-011 | 2026-12-07 |
| 254 | 정상 | N1 | 일반 회원 토큰 보유 | 읽은 대화를 POST /api/v1/conversations/{id}/unread 처리 | 대화의 unread 가 true 로 반환된다 | MDI-REQ-306 | MDI-FN-TL-012 | 2026-12-07 |
| 784 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/conversations/{id}/unread 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-306 | MDI-FN-TL-013 | 2026-12-07 |
| 255 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자가 보낸 개인 멘션 대화를 DELETE /api/v1/conversations/{id} 로 삭제 후 목록 조회 | 지운 대화가 대화 목록에 반환되지 않는다 | MDI-REQ-307 · API DELETE /api/v1/conversations/{id} 200 | MDI-FN-TL-014 | 2026-12-07 |
| 785 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/conversations/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-307 · API DELETE /api/v1/conversations/{id} 401 | MDI-FN-TL-015 | 2026-12-07 |
| 256 | 정상 | N1 | 일반 회원 토큰 보유 | timeline[]=home 으로 GET /api/v1/markers 호출 | 응답 코드가 200 으로 반환된다 | MDI-REQ-308 · API GET /api/v1/markers 200 | MDI-FN-TL-016 | 2026-12-07 |
| 786 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/markers 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-308 · API GET /api/v1/markers 401 | MDI-FN-TL-017 | 2026-12-07 |
| 257 | 정상 | N1 | 일반 회원 토큰 보유 | home[last_read_id] 로 POST /api/v1/markers 저장 후 조회 | home 의 last_read_id 가 저장한 번호로 반환된다 | MDI-REQ-309 · API POST /api/v1/markers 200 | MDI-FN-TL-018 | 2026-12-07 |
| 787 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/markers 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-309 · API POST /api/v1/markers 401 | MDI-FN-TL-019 | 2026-12-07 |
| 258 | 정상 | N1 | 홈이 빈 계정 토큰 보유 | 홈이 빈 계정 토큰으로 GET /api/v1/timelines/home 호출 | 응답이 200 과 빈 배열로 반환된다 | MDI-REQ-312 | MDI-FN-TL-020 | 2026-12-07 |
| 259 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/notifications 호출 | 모든 알림의 type 이 정해진 알림 종류 가운데 하나로 반환된다 | MDI-REQ-313 | MDI-FN-NOTI-001 | 2026-12-07 |
| 260 | 정상 | N1 | 일반 회원 토큰 보유 | types[]=follow 로 GET /api/v1/notifications 호출 | 모든 알림의 type 이 follow 로 반환된다 | MDI-REQ-314 · API GET /api/v1/notifications 200 | MDI-FN-NOTI-002 | 2026-12-07 |
| 788 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/notifications 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-314 · API GET /api/v1/notifications 401 | MDI-FN-NOTI-003 | 2026-12-07 |
| 261 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자 즐겨찾기로 생긴 알림으로 GET /api/v1/notifications/{id} 호출 | 알림의 type 이 favourite 으로 반환된다 | MDI-REQ-315 · API GET /api/v1/notifications/{id} 200 | MDI-FN-NOTI-004 | 2026-12-07 |
| 789 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/notifications/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-315 · API GET /api/v1/notifications/{id} 401 | MDI-FN-NOTI-005 | 2026-12-07 |
| 262 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/notifications/unread_count 호출 | 응답의 count 가 숫자로 반환된다 | MDI-REQ-316 · API GET /api/v1/notifications/unread_count 200 | MDI-FN-NOTI-006 | 2026-12-07 |
| 790 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/notifications/unread_count 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-316 · API GET /api/v1/notifications/unread_count 401 | MDI-FN-NOTI-007 | 2026-12-07 |
| 263 | 정상 | N1 | 홈이 빈 계정 토큰 보유 | 홈이 빈 계정 토큰으로 POST /api/v1/notifications/clear 호출 후 알림 조회 | 알림 목록이 빈 배열로 반환된다 | MDI-REQ-317 · API POST /api/v1/notifications/clear 200 | MDI-FN-NOTI-008 | 2026-12-07 |
| 791 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/notifications/clear 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-317 · API POST /api/v1/notifications/clear 401 | MDI-FN-NOTI-009 | 2026-12-07 |
| 264 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자 즐겨찾기로 생긴 알림을 POST /api/v1/notifications/{id}/dismiss 처리 후 조회 | 지운 알림 조회 응답 코드가 404 로 반환된다 | MDI-REQ-318 · API POST /api/v1/notifications/{id}/dismiss 200 | MDI-FN-NOTI-010 | 2026-12-07 |
| 792 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/notifications/{id}/dismiss 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-318 · API POST /api/v1/notifications/{id}/dismiss 401 | MDI-FN-NOTI-011 | 2026-12-07 |
| 265 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v2/notifications 호출 | 응답에 notification_groups 배열이 반환된다 | MDI-REQ-319 · API GET /api/v2/notifications 200 | MDI-FN-NOTI-012 | 2026-12-07 |
| 793 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/notifications 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-319 · API GET /api/v2/notifications 401 | MDI-FN-NOTI-013 | 2026-12-07 |
| 266 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자 즐겨찾기로 생긴 알림 묶음으로 GET /api/v2/notifications/{group_key} 호출 | 응답 묶음의 group_key 가 요청한 값으로 반환된다 | MDI-REQ-320 · API GET /api/v2/notifications/{group_key} 200 | MDI-FN-NOTI-014 | 2026-12-07 |
| 794 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/notifications/{group_key} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-320 · API GET /api/v2/notifications/{group_key} 401 | MDI-FN-NOTI-015 | 2026-12-07 |
| 267 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자 즐겨찾기로 생긴 알림 묶음으로 GET /api/v2/notifications/{group_key}/accounts 호출 | 묶음 계정에 두 번째 사용자가 반환된다 | MDI-REQ-321 · API GET /api/v2/notifications/{group_key}/accounts 200 | MDI-FN-NOTI-016 | 2026-12-07 |
| 795 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/notifications/{group_key}/accounts 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-321 · API GET /api/v2/notifications/{group_key}/accounts 401 | MDI-FN-NOTI-017 | 2026-12-07 |
| 268 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v2/notifications/unread_count 호출 | 응답의 count 가 숫자로 반환된다 | MDI-REQ-322 · API GET /api/v2/notifications/unread_count 200 | MDI-FN-NOTI-018 | 2026-12-07 |
| 796 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/notifications/unread_count 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-322 · API GET /api/v2/notifications/unread_count 401 | MDI-FN-NOTI-019 | 2026-12-07 |
| 269 | 정상 | N1 | 홈이 빈 계정 토큰 보유 | 홈이 빈 계정 토큰으로 POST /api/v2/notifications/clear 호출 후 알림 조회 | 알림 묶음 목록이 빈 배열로 반환된다 | MDI-REQ-323 | MDI-FN-NOTI-020 | 2026-12-07 |
| 797 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v2/notifications/clear 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-323 | MDI-FN-NOTI-021 | 2026-12-07 |
| 270 | 정상 | N1 | 일반 회원 토큰 보유 | 두 번째 사용자 즐겨찾기로 생긴 알림 묶음을 POST /api/v2/notifications/{group_key}/dismiss 처리 후 조회 | 지운 묶음 조회 응답 코드가 404 로 반환된다 | MDI-REQ-324 · API POST /api/v2/notifications/{group_key}/dismiss 200 | MDI-FN-NOTI-022 | 2026-12-07 |
| 798 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v2/notifications/{group_key}/dismiss 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-324 · API POST /api/v2/notifications/{group_key}/dismiss 401 | MDI-FN-NOTI-023 | 2026-12-07 |
| 271 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v2/notifications/policy 호출 | 응답에 for_not_following 이 accept · filter · drop 가운데 하나로 반환된다 | MDI-REQ-325 · API GET /api/v2/notifications/policy 200 | MDI-FN-NOTI-024 | 2026-12-07 |
| 799 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/notifications/policy 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-325 · API GET /api/v2/notifications/policy 401 | MDI-FN-NOTI-025 | 2026-12-07 |
| 272 | 정상 | N1 | 일반 회원 토큰 보유 | for_bots=filter 로 PATCH /api/v2/notifications/policy 호출 후 조회 | for_bots 가 filter 로 반환된다 | MDI-REQ-326 · API PATCH /api/v2/notifications/policy 200 | MDI-FN-NOTI-026 | 2026-12-07 |
| 800 | 예외 | E1 | 토큰 없음 | 토큰 없이 PATCH /api/v2/notifications/policy 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-326 · API PATCH /api/v2/notifications/policy 401 | MDI-FN-NOTI-027 | 2026-12-07 |
| 273 | 정상 | N1 | 일반 회원 토큰 보유 | v2 for_not_following 을 drop 으로 둔 뒤 GET /api/v1/notifications/policy 호출 | filter_not_following 이 true 로 반환된다 | MDI-REQ-327 | MDI-FN-NOTI-028 | 2026-12-07 |
| 801 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/notifications/policy 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-327 | MDI-FN-NOTI-029 | 2026-12-07 |
| 274 | 정상 | N1 | 일반 회원 토큰 보유 | filter_not_following=true 로 PUT /api/v1/notifications/policy 호출 후 v2 조회 | v2 for_not_following 이 filter 로 반환된다 | MDI-REQ-328 | MDI-FN-NOTI-030 | 2026-12-07 |
| 802 | 예외 | E1 | 토큰 없음 | 토큰 없이 PUT /api/v1/notifications/policy 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-328 | MDI-FN-NOTI-031 | 2026-12-07 |
| 275 | 정상 | N1 | 일반 회원 토큰 보유 | v2 for_not_followers 를 drop 으로 둔 뒤 filter_not_followers=false 로 PATCH /api/v1/notifications/policy 호출 | v2 for_not_followers 가 accept 로 반환된다 | MDI-REQ-329 | MDI-FN-NOTI-032 | 2026-12-07 |
| 276 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/notifications/requests 호출 | 알림 요청 배열이 반환된다 | MDI-REQ-330 · API GET /api/v1/notifications/requests 200 | MDI-FN-NOTI-033 | 2026-12-07 |
| 803 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/notifications/requests 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-330 · API GET /api/v1/notifications/requests 401 | MDI-FN-NOTI-034 | 2026-12-07 |
| 277 | 정상 | N1 | 일반 회원 토큰 보유 | 걸러진 알림 요청으로 GET /api/v1/notifications/requests/{id} 호출 | 요청의 id 가 요청한 번호로 반환된다 | MDI-REQ-331 · API GET /api/v1/notifications/requests/{id} 200 | MDI-FN-NOTI-035 | 2026-12-07 |
| 804 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/notifications/requests/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-331 · API GET /api/v1/notifications/requests/{id} 401 | MDI-FN-NOTI-036 | 2026-12-07 |
| 278 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/notifications/requests/merged 호출 | 응답의 merged 가 true 또는 false 로 반환된다 | MDI-REQ-332 · API GET /api/v1/notifications/requests/merged 200 | MDI-FN-NOTI-037 | 2026-12-07 |
| 805 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/notifications/requests/merged 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-332 · API GET /api/v1/notifications/requests/merged 401 | MDI-FN-NOTI-038 | 2026-12-07 |
| 279 | 정상 | N1 | 일반 회원 토큰 보유 | 걸러진 알림 요청을 POST /api/v1/notifications/requests/{id}/accept 처리 후 요청 조회 | 수락한 요청 조회 응답 코드가 404 로 반환된다 | MDI-REQ-333 · API POST /api/v1/notifications/requests/{id}/accept 200 · 보류 — 한 번 쓰고 버릴 보낸 사람 계정 | 제거함(MDI-FN-NOTI-039) | 2026-12-07 |
| 806 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/notifications/requests/{id}/accept 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-333 · API POST /api/v1/notifications/requests/{id}/accept 401 | MDI-FN-NOTI-040 | 2026-12-07 |
| 280 | 정상 | N1 | 일반 회원 토큰 보유 | 걸러진 알림 요청을 POST /api/v1/notifications/requests/{id}/dismiss 처리 후 요청 조회 | 버린 요청 조회 응답 코드가 404 로 반환된다 | MDI-REQ-334 · API POST /api/v1/notifications/requests/{id}/dismiss 200 | MDI-FN-NOTI-041 | 2026-12-07 |
| 807 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/notifications/requests/{id}/dismiss 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-334 · API POST /api/v1/notifications/requests/{id}/dismiss 401 | MDI-FN-NOTI-042 | 2026-12-07 |
| 281 | 정상 | N1 | 일반 회원 토큰 보유 | 걸러진 알림 요청을 id[] 로 POST /api/v1/notifications/requests/accept 처리 후 요청 조회 | 수락한 요청 조회 응답 코드가 404 로 반환된다 | MDI-REQ-335 · API POST /api/v1/notifications/requests/accept 200 · 보류 — 한 번 쓰고 버릴 보낸 사람 계정 | 제거함(MDI-FN-NOTI-043) | 2026-12-07 |
| 808 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/notifications/requests/accept 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-335 · API POST /api/v1/notifications/requests/accept 401 | MDI-FN-NOTI-044 | 2026-12-07 |
| 282 | 정상 | N1 | 일반 회원 토큰 보유 | 걸러진 알림 요청을 id[] 로 POST /api/v1/notifications/requests/dismiss 처리 후 요청 조회 | 버린 요청 조회 응답 코드가 404 로 반환된다 | MDI-REQ-336 · API POST /api/v1/notifications/requests/dismiss 200 | MDI-FN-NOTI-045 | 2026-12-07 |
| 809 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/notifications/requests/dismiss 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-336 · API POST /api/v1/notifications/requests/dismiss 401 | MDI-FN-NOTI-046 | 2026-12-07 |
| 283 | 정상 | N1 | 일반 회원 토큰 보유 | endpoint · keys 를 담아 POST /api/v1/push/subscription 호출 후 조회 | 구독의 endpoint 가 보낸 주소로 반환된다 | MDI-REQ-337 · API POST /api/v1/push/subscription 200 · API GET /api/v1/push/subscription 200 | MDI-FN-NOTI-047 | 2026-12-07 |
| 810 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/push/subscription 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-337 · API POST /api/v1/push/subscription 401 | MDI-FN-NOTI-048 | 2026-12-07 |
| 284 | 정상 | N1 | 일반 회원 토큰 보유 | 구독을 만든 뒤 GET /api/v1/push/subscription 호출 | 응답에 server_key 가 반환된다 | MDI-REQ-338 | MDI-FN-NOTI-049 | 2026-12-07 |
| 811 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/push/subscription 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-338 · API GET /api/v1/push/subscription 401 | MDI-FN-NOTI-050 | 2026-12-07 |
| 285 | 정상 | N1 | 일반 회원 토큰 보유 | 구독의 data[alerts][follow]=false 로 PUT /api/v1/push/subscription 호출 | alerts.follow 가 false 로 반환된다 | MDI-REQ-339 · API PUT /api/v1/push/subscription 200 | MDI-FN-NOTI-051 | 2026-12-07 |
| 812 | 예외 | E1 | 토큰 없음 | 토큰 없이 PUT /api/v1/push/subscription 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-339 · API PUT /api/v1/push/subscription 401 | MDI-FN-NOTI-052 | 2026-12-07 |
| 286 | 정상 | N1 | 일반 회원 토큰 보유 | 구독을 DELETE /api/v1/push/subscription 으로 삭제 후 조회 | 삭제한 구독 조회 응답 코드가 404 로 반환된다 | MDI-REQ-340 · API DELETE /api/v1/push/subscription 200 | MDI-FN-NOTI-053 | 2026-12-07 |
| 813 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/push/subscription 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-340 · API DELETE /api/v1/push/subscription 401 | MDI-FN-NOTI-054 | 2026-12-07 |
| 287 | 정상 | N1 | 일반 회원 토큰 보유 | 다른 endpoint 로 구독을 다시 만든 뒤 조회 | 구독의 endpoint 가 나중에 보낸 주소로 반환된다 | MDI-REQ-341 | MDI-FN-NOTI-055 | 2026-12-07 |
| 288 | 예외 | E1 | 일반 회원 토큰 보유 | 구독이 없는 상태로 GET /api/v1/push/subscription 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-342 · API GET /api/v1/push/subscription 404 | MDI-FN-NOTI-056 | 2026-12-07 |
| 814 | 예외 | E2 | 일반 회원 토큰 보유 | 구독이 없는 상태로 PUT /api/v1/push/subscription 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-342 · API PUT /api/v1/push/subscription 404 | MDI-FN-NOTI-057 | 2026-12-07 |
| 289 | 정상 | N1 | 일반 회원 토큰 보유 | data[alerts] 에 mention 만 담아 구독 | 구독 alerts 에 poll 키가 반환되지 않는다 | MDI-REQ-343 | MDI-FN-NOTI-058 | 2026-12-07 |
| 290 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | configuration.vapid.public_key 가 빈 글이 아닌 값으로 반환된다 | MDI-REQ-344 | MDI-FN-NOTI-059 | 2026-12-07 |
| 291 | 정상 | N1 | 토큰 없음 | q=hana 로 GET /api/v2/search 호출 | 응답에 accounts · statuses · hashtags · collections 배열이 반환된다 | MDI-REQ-345 · API GET /api/v2/search 200 | MDI-FN-SEARCH-001 | 2026-12-07 |
| 292 | 정상 | N1 | 일반 회원 토큰 보유 | type=accounts · offset=1 로 GET /api/v2/search 호출 | offset=0 의 둘째 계정이 첫 계정으로 반환된다 | MDI-REQ-346 | MDI-FN-SEARCH-002 | 2026-12-07 |
| 293 | 정상 | N1 | 일반 회원 토큰 보유 | 로그인한 토큰으로 offset=1 · type=accounts 검색 | 검색 응답 코드가 200 으로 반환된다 | MDI-REQ-347 | MDI-FN-SEARCH-003 | 2026-12-07 |
| 815 | 예외 | E1 | 토큰 없음 | 토큰 없이 offset=1 · type=accounts 로 GET /api/v2/search 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-347 | MDI-FN-SEARCH-004 | 2026-12-07 |
| 294 | 예외 | E1 | 토큰 없음 | 토큰 없이 offset=1 로 GET /api/v2/search 호출 | 응답 코드가 401 이고 error 가 "Search queries pagination is not supported without authentication" 으로 반환된다 | MDI-REQ-348 · API GET /api/v2/search 401 | MDI-FN-SEARCH-005 | 2026-12-07 |
| 295 | 예외 | E1 | 토큰 없음 | 토큰 없이 resolve=true 로 GET /api/v2/search 호출 | 응답 코드가 401 이고 error 가 "Search queries that resolve remote resources are not supported without authentication" 으로 반환된다 | MDI-REQ-349 | MDI-FN-SEARCH-006 | 2026-12-07 |
| 296 | 예외 | E1 | 토큰 없음 | q 없이 GET /api/v2/search 호출 | 응답 코드가 400 이고 error 가 "param is missing or the value is empty or invalid: q" 로 반환된다 | MDI-REQ-350 | MDI-FN-SEARCH-007 | 2026-12-07 |
| 297 | 예외 | E1 | 토큰 없음 | q=from: 으로 GET /api/v2/search 호출 | 응답이 200 과 빈 결과로 반환된다 | MDI-REQ-351 | MDI-FN-SEARCH-008 | 2026-12-07 |
| 298 | 정상 | N1 | 토큰 없음 | q=카페 로 GET /api/v2/search 호출 | statuses 가 빈 배열로 반환된다 | MDI-REQ-352 | MDI-FN-SEARCH-009 | 2026-12-07 |
| 299 | 정상 | N1 | 토큰 없음 | type=accounts · q=hana_photo 로 GET /api/v2/search 호출 | accounts 에 hana_photo 가 반환된다 | MDI-REQ-353 | MDI-FN-SEARCH-010 | 2026-12-07 |
| 300 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/tags/카페 호출 | 응답의 name 이 카페 이고 following 이 true 로 반환된다 | MDI-REQ-354 · API GET /api/v1/tags/{name} 200 | MDI-FN-SEARCH-011 | 2026-12-07 |
| 301 | 예외 | E1 | 토큰 없음 | 형식에 맞지 않는 이름으로 GET /api/v1/tags/{name} 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-355 · API GET /api/v1/tags/{name} 404 | MDI-FN-SEARCH-012 | 2026-12-07 |
| 302 | 예외 | E1 | 토큰 없음 | 쓰인 적 없는 이름으로 GET /api/v1/tags/{name} 호출 | 응답의 name 이 요청한 이름으로 반환된다 | MDI-REQ-356 | MDI-FN-SEARCH-013 | 2026-12-07 |
| 303 | 정상 | N1 | 일반 회원 토큰 보유 | 새 태그 이름으로 POST /api/v1/tags/{name}/follow 호출 | 응답의 following 이 true 로 반환된다 | MDI-REQ-357 · API POST /api/v1/tags/{name}/follow 200 | MDI-FN-SEARCH-014 | 2026-12-07 |
| 816 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/tags/{name}/follow 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-357 · API POST /api/v1/tags/{name}/follow 401 | MDI-FN-SEARCH-015 | 2026-12-07 |
| 304 | 정상 | N1 | 일반 회원 토큰 보유 | 팔로우한 태그에 POST /api/v1/tags/{name}/unfollow 호출 | 응답의 following 이 false 로 반환된다 | MDI-REQ-358 · API POST /api/v1/tags/{name}/unfollow 200 | MDI-FN-SEARCH-016 | 2026-12-07 |
| 817 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/tags/{name}/unfollow 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-358 · API POST /api/v1/tags/{name}/unfollow 401 | MDI-FN-SEARCH-017 | 2026-12-07 |
| 305 | 정상 | N1 | 일반 회원 토큰 보유 | 새 태그 이름으로 POST /api/v1/tags/{id}/feature 호출 | 응답의 featuring 이 true 로 반환된다 | MDI-REQ-359 · API POST /api/v1/tags/{id}/feature 200 | MDI-FN-SEARCH-018 | 2026-12-07 |
| 818 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/tags/{id}/feature 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-359 · API POST /api/v1/tags/{id}/feature 401 | MDI-FN-SEARCH-019 | 2026-12-07 |
| 306 | 정상 | N1 | 일반 회원 토큰 보유 | 추천한 태그에 POST /api/v1/tags/{id}/unfeature 호출 | 응답의 featuring 이 false 로 반환된다 | MDI-REQ-360 · API POST /api/v1/tags/{id}/unfeature 200 | MDI-FN-SEARCH-020 | 2026-12-07 |
| 819 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/tags/{id}/unfeature 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-360 · API POST /api/v1/tags/{id}/unfeature 401 | MDI-FN-SEARCH-021 | 2026-12-07 |
| 307 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/followed_tags 호출 | 팔로우한 태그에 오늘의사진이 반환된다 | MDI-REQ-361 · API GET /api/v1/followed_tags 200 | MDI-FN-SEARCH-022 | 2026-12-07 |
| 820 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/followed_tags 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-361 · API GET /api/v1/followed_tags 401 | MDI-FN-SEARCH-023 | 2026-12-07 |
| 308 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/featured_tags 호출 | 추천 해시태그 배열이 반환된다 | MDI-REQ-362 · API GET /api/v1/featured_tags 200 | MDI-FN-SEARCH-024 | 2026-12-07 |
| 821 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/featured_tags 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-362 · API GET /api/v1/featured_tags 401 | MDI-FN-SEARCH-025 | 2026-12-07 |
| 309 | 정상 | N1 | 일반 회원 토큰 보유 | 새 태그 이름으로 POST /api/v1/featured_tags 호출 후 목록 조회 | 추천 해시태그 목록에 더한 태그가 반환된다 | MDI-REQ-363 · API POST /api/v1/featured_tags 200 | MDI-FN-SEARCH-026 | 2026-12-07 |
| 822 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/featured_tags 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-363 · API POST /api/v1/featured_tags 401 | MDI-FN-SEARCH-027 | 2026-12-07 |
| 310 | 정상 | N1 | 일반 회원 토큰 보유 | 더한 추천 해시태그를 DELETE /api/v1/featured_tags/{id} 로 삭제 후 목록 조회 | 지운 태그가 목록에 반환되지 않는다 | MDI-REQ-364 · API DELETE /api/v1/featured_tags/{id} 200 | MDI-FN-SEARCH-028 | 2026-12-07 |
| 823 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/featured_tags/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-364 · API DELETE /api/v1/featured_tags/{id} 401 | MDI-FN-SEARCH-029 | 2026-12-07 |
| 311 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/featured_tags/suggestions 호출 | 제안 태그가 10건 이하로 반환된다 | MDI-REQ-365 · API GET /api/v1/featured_tags/suggestions 200 | MDI-FN-SEARCH-030 | 2026-12-07 |
| 824 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/featured_tags/suggestions 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-365 · API GET /api/v1/featured_tags/suggestions 401 | MDI-FN-SEARCH-031 | 2026-12-07 |
| 312 | 경계 | B1 | 일반 회원 토큰 보유 | 추천 해시태그 10개 상태에서 GET /api/v1/featured_tags 호출 | 추천 해시태그 10개가 반환된다 | MDI-REQ-366 | MDI-FN-SEARCH-032 | 2026-12-07 |
| 825 | 경계 | B2 | 일반 회원 토큰 보유 | 추천 해시태그 10개 상태에서 11번째 추가 | 응답 코드가 422 이고 error 에 "추천 해시태그 최대 개수를 초과합니다" 가 반환된다 | MDI-REQ-366 | MDI-FN-SEARCH-033 | 2026-12-07 |
| 313 | 정상 | N1 | 토큰 없음 | GET /api/v1/trends/tags 호출 | 인기 해시태그가 1건 이상 반환된다 | MDI-REQ-368 · API GET /api/v1/trends/tags 200 | MDI-FN-SEARCH-034 | 2026-12-07 |
| 314 | 정상 | N1 | 토큰 없음 | GET /api/v1/trends 와 GET /api/v1/trends/tags 호출 | 두 응답이 같은 배열로 반환된다 | MDI-REQ-369 | MDI-FN-SEARCH-035 | 2026-12-07 |
| 315 | 정상 | N1 | 토큰 없음 | GET /api/v1/trends/statuses 호출 | 인기 글이 1건 이상 반환된다 | MDI-REQ-370 · API GET /api/v1/trends/statuses 200 | MDI-FN-SEARCH-036 | 2026-12-07 |
| 316 | 정상 | N1 | 토큰 없음 | GET /api/v1/trends/links 호출 | 인기 링크가 1건 이상 반환된다 | MDI-REQ-371 · API GET /api/v1/trends/links 200 | MDI-FN-SEARCH-037 | 2026-12-07 |
| 317 | 정상 | N1 | 토큰 없음 | q=maxihan 으로 GET /api/v1/peers/search 호출 | 응답 코드가 200 으로 반환된다 | MDI-REQ-372 | MDI-FN-SEARCH-038 | 2026-12-07 |
| 318 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/lists 호출 | 리스트 목록에 개발 소식이 반환된다 | MDI-REQ-373 · API GET /api/v1/lists 200 | MDI-FN-LIST-001 | 2026-12-07 |
| 826 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/lists 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-373 · API GET /api/v1/lists 401 | MDI-FN-LIST-002 | 2026-12-07 |
| 319 | 정상 | N1 | 일반 회원 토큰 보유 | 내 리스트로 GET /api/v1/lists/{id} 호출 | 리스트의 title 이 만든 이름으로 반환된다 | MDI-REQ-374 · API GET /api/v1/lists/{id} 200 | MDI-FN-LIST-003 | 2026-12-07 |
| 827 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/lists/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-374 · API GET /api/v1/lists/{id} 401 | MDI-FN-LIST-004 | 2026-12-07 |
| 320 | 정상 | N1 | 일반 회원 토큰 보유 | title · replies_policy=followed · exclusive=true 로 POST /api/v1/lists 호출 후 조회 · 삭제 · 다시 조회 | 만든 리스트가 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다 | MDI-REQ-375 · API POST /api/v1/lists 200 · API GET /api/v1/lists/{id} 200 · API DELETE /api/v1/lists/{id} 200 · API GET /api/v1/lists/{id} 404 | MDI-FN-LIST-005 | 2026-12-07 |
| 828 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/lists 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-375 · API POST /api/v1/lists 401 | MDI-FN-LIST-006 | 2026-12-07 |
| 321 | 경계 | B1 | 일반 회원 토큰 보유 | title 256자로 리스트 만들기 | 응답 코드가 200 으로 반환된다 | MDI-REQ-376 | MDI-FN-LIST-007 | 2026-12-07 |
| 829 | 경계 | B2 | 일반 회원 토큰 보유 | title 257자로 리스트 만들기 | 응답 코드가 422 로 반환된다 | MDI-REQ-376 | MDI-FN-LIST-008 | 2026-12-07 |
| 322 | 정상 | N1 | 일반 회원 토큰 보유 | 내 리스트 title 을 PUT /api/v1/lists/{id} 로 수정 후 조회 | 리스트 title 이 바꾼 이름으로 반환된다 | MDI-REQ-377 · API PUT /api/v1/lists/{id} 200 | MDI-FN-LIST-009 | 2026-12-07 |
| 830 | 예외 | E1 | 토큰 없음 | 토큰 없이 PUT /api/v1/lists/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-377 · API PUT /api/v1/lists/{id} 401 | MDI-FN-LIST-010 | 2026-12-07 |
| 323 | 정상 | N1 | 일반 회원 토큰 보유 | 내 리스트를 DELETE /api/v1/lists/{id} 로 삭제 후 조회 | 삭제한 리스트 조회 응답 코드가 404 로 반환된다 | MDI-REQ-378 · API DELETE /api/v1/lists/{id} 200 | MDI-FN-LIST-011 | 2026-12-07 |
| 831 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/lists/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-378 · API DELETE /api/v1/lists/{id} 401 | MDI-FN-LIST-012 | 2026-12-07 |
| 324 | 정상 | N1 | 일반 회원 토큰 보유 | 구성원 하나를 넣은 내 리스트로 GET /api/v1/lists/{id}/accounts 호출 | 구성원 1건이 반환된다 | MDI-REQ-379 · API GET /api/v1/lists/{id}/accounts 200 | MDI-FN-LIST-013 | 2026-12-07 |
| 832 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/lists/{id}/accounts 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-379 · API GET /api/v1/lists/{id}/accounts 401 | MDI-FN-LIST-014 | 2026-12-07 |
| 325 | 정상 | N1 | 일반 회원 토큰 보유 | 팔로우한 계정을 POST /api/v1/lists/{id}/accounts 로 추가 후 구성원 조회 | 구성원에 추가한 계정이 반환된다 | MDI-REQ-380 · API POST /api/v1/lists/{id}/accounts 200 | MDI-FN-LIST-015 | 2026-12-07 |
| 833 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/lists/{id}/accounts 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-380 · API POST /api/v1/lists/{id}/accounts 401 | MDI-FN-LIST-016 | 2026-12-07 |
| 326 | 정상 | N1 | 일반 회원 토큰 보유 | 구성원을 DELETE /api/v1/lists/{id}/accounts 로 제거 후 구성원 조회 | 구성원이 빈 배열로 반환된다 | MDI-REQ-381 · API DELETE /api/v1/lists/{id}/accounts 200 | MDI-FN-LIST-017 | 2026-12-07 |
| 834 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/lists/{id}/accounts 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-381 · API DELETE /api/v1/lists/{id}/accounts 401 | MDI-FN-LIST-018 | 2026-12-07 |
| 327 | 예외 | E1 | 일반 회원 토큰 보유 | 팔로우하지 않은 계정을 POST /api/v1/lists/{id}/accounts 로 추가 | 응답 코드가 422 이고 error 에 "팔로우한 계정이어야 합니다" 가 반환된다 | MDI-REQ-382 · API POST /api/v1/lists/{id}/accounts 422 | MDI-FN-LIST-019 | 2026-12-07 |
| 328 | 예외 | E1 | 홈이 빈 계정 토큰 보유 | 리스트 50개 상태에서 51번째 리스트 만들기 | 응답 코드가 422 이고 error 에 "리스트 최대 개수를 초과합니다" 가 반환된다 | MDI-REQ-383 | MDI-FN-LIST-020 | 2026-12-07 |
| 329 | 예외 | E1 | 일반 회원 토큰 보유 | 두 번째 사용자 리스트로 GET /api/v1/lists/{id} 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-384 | MDI-FN-LIST-021 | 2026-12-07 |
| 330 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v2/filters 호출 | 필터 목록에 스포일러가 반환된다 | MDI-REQ-385 · API GET /api/v2/filters 200 | MDI-FN-FILTER-001 | 2026-12-07 |
| 835 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/filters 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-385 · API GET /api/v2/filters 401 | MDI-FN-FILTER-002 | 2026-12-07 |
| 331 | 정상 | N1 | 일반 회원 토큰 보유 | 내 필터로 GET /api/v2/filters/{id} 호출 | 필터의 title 이 만든 이름으로 반환된다 | MDI-REQ-386 · API GET /api/v2/filters/{id} 200 | MDI-FN-FILTER-003 | 2026-12-07 |
| 836 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/filters/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-386 · API GET /api/v2/filters/{id} 401 | MDI-FN-FILTER-004 | 2026-12-07 |
| 332 | 정상 | N1 | 일반 회원 토큰 보유 | title · context[]=home · filter_action=warn · keywords_attributes 로 POST /api/v2/filters 호출 후 조회 · 삭제 · 다시 조회 | 만든 필터가 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다 | MDI-REQ-387 · API POST /api/v2/filters 200 · API GET /api/v2/filters/{id} 200 · API DELETE /api/v2/filters/{id} 200 · API GET /api/v2/filters/{id} 404 | MDI-FN-FILTER-005 | 2026-12-07 |
| 837 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v2/filters 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-387 · API POST /api/v2/filters 401 | MDI-FN-FILTER-006 | 2026-12-07 |
| 333 | 정상 | N1 | 일반 회원 토큰 보유 | 내 필터 title 을 PUT /api/v2/filters/{id} 로 수정 후 조회 | 필터 title 이 바꾼 이름으로 반환된다 | MDI-REQ-388 · API PUT /api/v2/filters/{id} 200 | MDI-FN-FILTER-007 | 2026-12-07 |
| 838 | 예외 | E1 | 토큰 없음 | 토큰 없이 PUT /api/v2/filters/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-388 · API PUT /api/v2/filters/{id} 401 | MDI-FN-FILTER-008 | 2026-12-07 |
| 334 | 정상 | N1 | 일반 회원 토큰 보유 | 내 필터를 DELETE /api/v2/filters/{id} 로 삭제 후 조회 | 삭제한 필터 조회 응답 코드가 404 로 반환된다 | MDI-REQ-389 · API DELETE /api/v2/filters/{id} 200 | MDI-FN-FILTER-009 | 2026-12-07 |
| 839 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v2/filters/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-389 · API DELETE /api/v2/filters/{id} 401 | MDI-FN-FILTER-010 | 2026-12-07 |
| 335 | 정상 | N1 | 일반 회원 토큰 보유 | 키워드 하나를 넣은 내 필터로 GET /api/v2/filters/{filter_id}/keywords 호출 | 키워드 1건이 반환된다 | MDI-REQ-390 · API GET /api/v2/filters/{filter_id}/keywords 200 | MDI-FN-FILTER-011 | 2026-12-07 |
| 840 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/filters/{filter_id}/keywords 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-390 · API GET /api/v2/filters/{filter_id}/keywords 401 | MDI-FN-FILTER-012 | 2026-12-07 |
| 336 | 정상 | N1 | 일반 회원 토큰 보유 | keyword · whole_word 로 POST /api/v2/filters/{filter_id}/keywords 호출 후 목록 조회 | 키워드 목록에 더한 키워드가 반환된다 | MDI-REQ-391 · API POST /api/v2/filters/{filter_id}/keywords 200 | MDI-FN-FILTER-013 | 2026-12-07 |
| 841 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v2/filters/{filter_id}/keywords 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-391 · API POST /api/v2/filters/{filter_id}/keywords 401 | MDI-FN-FILTER-014 | 2026-12-07 |
| 337 | 정상 | N1 | 일반 회원 토큰 보유 | 내 키워드로 GET /api/v2/filters/keywords/{id} 호출 | 키워드의 keyword 가 넣은 글로 반환된다 | MDI-REQ-392 · API GET /api/v2/filters/keywords/{id} 200 | MDI-FN-FILTER-015 | 2026-12-07 |
| 842 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/filters/keywords/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-392 · API GET /api/v2/filters/keywords/{id} 401 | MDI-FN-FILTER-016 | 2026-12-07 |
| 338 | 정상 | N1 | 일반 회원 토큰 보유 | 내 키워드를 PUT /api/v2/filters/keywords/{id} 로 수정 후 조회 | 키워드의 keyword 가 바꾼 글로 반환된다 | MDI-REQ-393 · API PUT /api/v2/filters/keywords/{id} 200 | MDI-FN-FILTER-017 | 2026-12-07 |
| 843 | 예외 | E1 | 토큰 없음 | 토큰 없이 PUT /api/v2/filters/keywords/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-393 · API PUT /api/v2/filters/keywords/{id} 401 | MDI-FN-FILTER-018 | 2026-12-07 |
| 339 | 정상 | N1 | 일반 회원 토큰 보유 | 내 키워드를 DELETE /api/v2/filters/keywords/{id} 로 삭제 후 조회 | 삭제한 키워드 조회 응답 코드가 404 로 반환된다 | MDI-REQ-394 · API DELETE /api/v2/filters/keywords/{id} 200 | MDI-FN-FILTER-019 | 2026-12-07 |
| 844 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v2/filters/keywords/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-394 · API DELETE /api/v2/filters/keywords/{id} 401 | MDI-FN-FILTER-020 | 2026-12-07 |
| 340 | 정상 | N1 | 일반 회원 토큰 보유 | 글 하나를 넣은 내 필터로 GET /api/v2/filters/{filter_id}/statuses 호출 | 필터에 걸린 글 1건이 반환된다 | MDI-REQ-395 · API GET /api/v2/filters/{filter_id}/statuses 200 | MDI-FN-FILTER-021 | 2026-12-07 |
| 845 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/filters/{filter_id}/statuses 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-395 · API GET /api/v2/filters/{filter_id}/statuses 401 | MDI-FN-FILTER-022 | 2026-12-07 |
| 341 | 정상 | N1 | 일반 회원 토큰 보유 | status_id 로 POST /api/v2/filters/{filter_id}/statuses 호출 후 목록 조회 | 필터 글 목록에 더한 글이 반환된다 | MDI-REQ-396 · API POST /api/v2/filters/{filter_id}/statuses 200 | MDI-FN-FILTER-023 | 2026-12-07 |
| 846 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v2/filters/{filter_id}/statuses 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-396 · API POST /api/v2/filters/{filter_id}/statuses 401 | MDI-FN-FILTER-024 | 2026-12-07 |
| 342 | 정상 | N1 | 일반 회원 토큰 보유 | 필터에 넣은 글로 GET /api/v2/filters/statuses/{id} 호출 | 응답의 status_id 가 넣은 글 번호로 반환된다 | MDI-REQ-397 · API GET /api/v2/filters/statuses/{id} 200 | MDI-FN-FILTER-025 | 2026-12-07 |
| 847 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v2/filters/statuses/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-397 · API GET /api/v2/filters/statuses/{id} 401 | MDI-FN-FILTER-026 | 2026-12-07 |
| 343 | 정상 | N1 | 일반 회원 토큰 보유 | 필터에 넣은 글을 DELETE /api/v2/filters/statuses/{id} 로 삭제 후 조회 | 삭제한 필터 글 조회 응답 코드가 404 로 반환된다 | MDI-REQ-398 · API DELETE /api/v2/filters/statuses/{id} 200 | MDI-FN-FILTER-027 | 2026-12-07 |
| 848 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v2/filters/statuses/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-398 · API DELETE /api/v2/filters/statuses/{id} 401 | MDI-FN-FILTER-028 | 2026-12-07 |
| 344 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/filters 호출 | 구버전 필터 배열이 반환된다 | MDI-REQ-399 · API GET /api/v1/filters 200 | MDI-FN-FILTER-029 | 2026-12-07 |
| 849 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/filters 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-399 · API GET /api/v1/filters 401 | MDI-FN-FILTER-030 | 2026-12-07 |
| 345 | 정상 | N1 | 일반 회원 토큰 보유 | phrase · context[]=home 으로 POST /api/v1/filters 호출 후 조회 | 만든 구버전 필터의 phrase 가 보낸 글로 반환된다 | MDI-REQ-400 · API POST /api/v1/filters 200 | MDI-FN-FILTER-031 | 2026-12-07 |
| 850 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/filters 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-400 · API POST /api/v1/filters 401 | MDI-FN-FILTER-032 | 2026-12-07 |
| 346 | 정상 | N1 | 일반 회원 토큰 보유 | 내 구버전 필터로 GET /api/v1/filters/{id} 호출 | 필터의 phrase 가 만든 글로 반환된다 | MDI-REQ-401 · API GET /api/v1/filters/{id} 200 | MDI-FN-FILTER-033 | 2026-12-07 |
| 851 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/filters/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-401 · API GET /api/v1/filters/{id} 401 | MDI-FN-FILTER-034 | 2026-12-07 |
| 347 | 정상 | N1 | 일반 회원 토큰 보유 | 내 구버전 필터 phrase 를 PUT /api/v1/filters/{id} 로 수정 후 조회 | 필터의 phrase 가 바꾼 글로 반환된다 | MDI-REQ-402 · API PUT /api/v1/filters/{id} 200 | MDI-FN-FILTER-035 | 2026-12-07 |
| 852 | 예외 | E1 | 토큰 없음 | 토큰 없이 PUT /api/v1/filters/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-402 · API PUT /api/v1/filters/{id} 401 | MDI-FN-FILTER-036 | 2026-12-07 |
| 348 | 정상 | N1 | 일반 회원 토큰 보유 | 내 구버전 필터를 DELETE /api/v1/filters/{id} 로 삭제 후 조회 | 삭제한 필터 조회 응답 코드가 404 로 반환된다 | MDI-REQ-403 · API DELETE /api/v1/filters/{id} 200 | MDI-FN-FILTER-037 | 2026-12-07 |
| 853 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/filters/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-403 · API DELETE /api/v1/filters/{id} 401 | MDI-FN-FILTER-038 | 2026-12-07 |
| 349 | 경계 | B1 | 일반 회원 토큰 보유 | title 256자로 필터 만들기 | 응답 코드가 200 으로 반환된다 | MDI-REQ-404 | MDI-FN-FILTER-039 | 2026-12-07 |
| 854 | 경계 | B2 | 일반 회원 토큰 보유 | title 257자로 필터 만들기 | 필터가 만들어지지 않는다 | MDI-REQ-404 | MDI-FN-FILTER-040 | 2026-12-07 |
| 350 | 경계 | B1 | 일반 회원 토큰 보유 | keyword 512자로 필터 키워드 추가 | 응답 코드가 200 으로 반환된다 | MDI-REQ-405 | MDI-FN-FILTER-041 | 2026-12-07 |
| 855 | 경계 | B2 | 일반 회원 토큰 보유 | keyword 513자로 필터 키워드 추가 | 키워드가 추가되지 않는다 | MDI-REQ-405 | MDI-FN-FILTER-042 | 2026-12-07 |
| 351 | 예외 | E1 | 일반 회원 토큰 보유 | context 를 비워 필터 만들기 | 응답 코드가 422 로 반환된다 | MDI-REQ-406 | MDI-FN-FILTER-043 | 2026-12-07 |
| 856 | 예외 | E2 | 일반 회원 토큰 보유 | context[]=unknown 으로 필터 만들기 | 응답 코드가 422 로 반환된다 | MDI-REQ-406 | MDI-FN-FILTER-044 | 2026-12-07 |
| 352 | 정상 | N1 | 일반 회원 토큰 보유 | expires_in=3600 으로 필터 만들기 | 필터의 expires_at 이 지금부터 1시간 뒤로 반환된다 | MDI-REQ-407 | MDI-FN-FILTER-045 | 2026-12-07 |
| 353 | 예외 | E1 | 일반 회원 토큰 보유 | 두 번째 사용자 필터로 GET /api/v2/filters/{id} 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-408 | MDI-FN-FILTER-046 | 2026-12-07 |
| 354 | 정상 | N1 | 일반 회원 토큰 보유 | qa_feat_03 계정을 account_id · comment · category=other 로 POST /api/v1/reports 신고 | 응답의 target_account 가 qa_feat_03 으로 반환된다 | MDI-REQ-409 · API POST /api/v1/reports 200 | MDI-FN-REPORT-001 | 2026-12-07 |
| 857 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/reports 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-409 · API POST /api/v1/reports 401 | MDI-FN-REPORT-002 | 2026-12-07 |
| 355 | 경계 | B1 | 일반 회원 토큰 보유 | comment 1,000자로 신고 | 응답 코드가 200 으로 반환된다 | MDI-REQ-410 | MDI-FN-REPORT-003 | 2026-12-07 |
| 858 | 경계 | B2 | 일반 회원 토큰 보유 | comment 1,001자로 신고 | 신고가 만들어지지 않는다 | MDI-REQ-410 | MDI-FN-REPORT-004 | 2026-12-07 |
| 1022 | 정상 | N1 | 일반 회원 토큰 보유 · 번호가 900001 인 서버 규칙 존재 | category=spam 과 rule_ids[]=900001 로 POST /api/v1/reports 신고 | 신고의 category 가 violation 이고 rule_ids 가 900001 로 반환된다 | MDI-REQ-411 | MDI-FN-REPORT-006 | 2026-12-30 |
| 356 | 예외 | E1 | 일반 회원 토큰 보유 | 없는 규칙 번호를 rule_ids[] 로 신고 | 응답 코드가 422 로 반환된다 | MDI-REQ-412 · API POST /api/v1/reports 422 | MDI-FN-REPORT-005 | 2026-12-07 |
| 357 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/announcements 호출 | 공지 배열이 반환된다 | MDI-REQ-414 · API GET /api/v1/announcements 200 | MDI-FN-ANNC-001 | 2026-12-07 |
| 859 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/announcements 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-414 · API GET /api/v1/announcements 422 | MDI-FN-ANNC-002 | 2026-12-07 |
| 358 | 정상 | N1 | 일반 회원 토큰 보유 | 게시 중인 공지에 POST /api/v1/announcements/{id}/dismiss 호출 | 공지의 read 가 true 로 반환된다 | MDI-REQ-415 · API POST /api/v1/announcements/{id}/dismiss 200 · 보류 — 읽지 않은 게시 중인 공지(읽음 처리를 취소하거나 공지를 만드는 API 가 문서에 없다) | 제거함(MDI-FN-ANNC-003) | 2026-12-07 |
| 860 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/announcements/{id}/dismiss 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-415 · API POST /api/v1/announcements/{id}/dismiss 401 | MDI-FN-ANNC-004 | 2026-12-07 |
| 359 | 정상 | N1 | 일반 회원 토큰 보유 | 게시 중인 공지에 PUT /api/v1/announcements/{id}/reactions/👍 호출 | 공지 reactions 에 👍 가 반환된다 | MDI-REQ-416 · API PUT /api/v1/announcements/{id}/reactions/{name} 200 | MDI-FN-ANNC-005 | 2026-12-07 |
| 861 | 예외 | E1 | 토큰 없음 | 토큰 없이 PUT /api/v1/announcements/{id}/reactions/{name} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-416 · API PUT /api/v1/announcements/{id}/reactions/{name} 401 | MDI-FN-ANNC-006 | 2026-12-07 |
| 360 | 정상 | N1 | 일반 회원 토큰 보유 | 반응을 단 공지에 DELETE /api/v1/announcements/{id}/reactions/👍 호출 | 공지 reactions 에서 👍 가 빠진다 | MDI-REQ-417 · API DELETE /api/v1/announcements/{id}/reactions/{name} 200 | MDI-FN-ANNC-007 | 2026-12-07 |
| 862 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/announcements/{id}/reactions/{name} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-417 · API DELETE /api/v1/announcements/{id}/reactions/{name} 401 | MDI-FN-ANNC-008 | 2026-12-07 |
| 361 | 정상 | N1 | 토큰 없음 | GET /api/v1/custom_emojis 호출 | 커스텀 이모지 배열이 반환된다 | MDI-REQ-418 · API GET /api/v1/custom_emojis 200 | MDI-FN-ANNC-009 | 2026-12-07 |
| 362 | 정상 | N1 | 일반 회원 토큰 보유 | name · sensitive 로 POST /api/v1/collections 호출 후 조회 · 삭제 · 다시 조회 | 만든 컬렉션이 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다 | MDI-REQ-419 · API POST /api/v1/collections 200 · API GET /api/v1/collections/{id} 200 · API DELETE /api/v1/collections/{id} 200 · API GET /api/v1/collections/{id} 404 | MDI-FN-COLL-001 | 2026-12-07 |
| 863 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/collections 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-419 · API POST /api/v1/collections 401 | MDI-FN-COLL-002 | 2026-12-07 |
| 363 | 예외 | E1 | 일반 회원 토큰 보유 | sensitive 없이 컬렉션 만들기 | 컬렉션이 만들어지지 않는다 | MDI-REQ-420 | MDI-FN-COLL-003 | 2026-12-07 |
| 364 | 정상 | N1 | 토큰 없음 | hana_photo 의 QA 빠지기 시험 컬렉션으로 토큰 없이 GET /api/v1/collections/{id} 호출 | 응답에 컬렉션과 구성 계정이 반환된다 | MDI-REQ-421 · API GET /api/v1/collections/{id} 200 | MDI-FN-COLL-004 | 2026-12-07 |
| 365 | 예외 | E1 | 컬렉션 주인에게 차단당한 계정 토큰 보유 | 컬렉션 주인에게 차단당한 계정으로 개발자 친구들 컬렉션 GET /api/v1/collections/{id} 호출 | 응답 코드가 403 이고 error 가 "This action is not allowed" 로 반환된다 | MDI-REQ-422 | MDI-FN-COLL-005 | 2026-12-07 |
| 366 | 정상 | N1 | 일반 회원 토큰 보유 | 내 컬렉션 name 을 PATCH /api/v1/collections/{id} 로 수정 후 조회 | 컬렉션 name 이 바꾼 이름으로 반환된다 | MDI-REQ-423 · API PATCH /api/v1/collections/{id} 200 | MDI-FN-COLL-006 | 2026-12-07 |
| 864 | 예외 | E1 | 토큰 없음 | 토큰 없이 PATCH /api/v1/collections/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-423 · API PATCH /api/v1/collections/{id} 401 | MDI-FN-COLL-007 | 2026-12-07 |
| 367 | 정상 | N1 | 일반 회원 토큰 보유 | 내 컬렉션을 DELETE /api/v1/collections/{id} 로 삭제 후 조회 | 삭제한 컬렉션 조회 응답 코드가 404 로 반환된다 | MDI-REQ-424 · API DELETE /api/v1/collections/{id} 200 | MDI-FN-COLL-008 | 2026-12-07 |
| 865 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/collections/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-424 · API DELETE /api/v1/collections/{id} 401 | MDI-FN-COLL-009 | 2026-12-07 |
| 368 | 정상 | N1 | 토큰 없음 | hana_photo 번호로 토큰 없이 GET /api/v1/accounts/{account_id}/collections 호출 | 모든 컬렉션의 discoverable 이 true 로 반환된다 | MDI-REQ-425 · API GET /api/v1/accounts/{account_id}/collections 200 | MDI-FN-COLL-010 | 2026-12-07 |
| 369 | 정상 | N1 | 컬렉션 주인에게 차단당한 계정 토큰 보유 | 컬렉션 주인에게 차단당한 계정으로 hana_photo 의 GET /api/v1/accounts/{account_id}/collections 호출 | 응답이 200 과 빈 collections 로 반환된다 | MDI-REQ-426 | MDI-FN-COLL-011 | 2026-12-07 |
| 370 | 정상 | N1 | 남의 컬렉션에 든 계정 토큰 보유 | 남의 컬렉션에 든 계정 번호로 GET /api/v1/accounts/{account_id}/in_collections 호출 | QA 빠지기 시험 컬렉션이 반환된다 | MDI-REQ-427 · API GET /api/v1/accounts/{account_id}/in_collections 200 | MDI-FN-COLL-012 | 2026-12-07 |
| 866 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/accounts/{account_id}/in_collections 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-427 · API GET /api/v1/accounts/{account_id}/in_collections 401 | MDI-FN-COLL-013 | 2026-12-07 |
| 371 | 정상 | N1 | 일반 회원 토큰 보유 | 내 컬렉션에 account_id 로 POST /api/v1/collections/{collection_id}/items 호출 후 조회 | 컬렉션 구성 계정에 추가한 계정이 반환된다 | MDI-REQ-428 · API POST /api/v1/collections/{collection_id}/items 200 | MDI-FN-COLL-014 | 2026-12-07 |
| 867 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/collections/{collection_id}/items 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-428 · API POST /api/v1/collections/{collection_id}/items 401 | MDI-FN-COLL-015 | 2026-12-07 |
| 372 | 정상 | N1 | 일반 회원 토큰 보유 | 내 컬렉션 항목을 DELETE /api/v1/collections/{collection_id}/items/{id} 로 제거 후 조회 | 제거한 계정이 컬렉션에 반환되지 않는다 | MDI-REQ-429 · API DELETE /api/v1/collections/{collection_id}/items/{id} 200 | MDI-FN-COLL-016 | 2026-12-07 |
| 868 | 예외 | E1 | 토큰 없음 | 토큰 없이 DELETE /api/v1/collections/{collection_id}/items/{id} 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-429 · API DELETE /api/v1/collections/{collection_id}/items/{id} 401 | MDI-FN-COLL-017 | 2026-12-07 |
| 373 | 정상 | N1 | 남의 컬렉션에 든 계정 토큰 보유 | 일반 회원 컬렉션에 든 남의 컬렉션에 든 계정이 POST /api/v1/collections/{collection_id}/items/{id}/revoke 호출 | 빠진 계정이 컬렉션에 반환되지 않는다 | MDI-REQ-430 · API POST /api/v1/collections/{collection_id}/items/{id}/revoke 200 | MDI-FN-COLL-018 | 2026-12-07 |
| 869 | 예외 | E1 | 토큰 없음 | 토큰 없이 POST /api/v1/collections/{collection_id}/items/{id}/revoke 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-430 · API POST /api/v1/collections/{collection_id}/items/{id}/revoke 401 | MDI-FN-COLL-019 | 2026-12-07 |
| 374 | 경계 | B1 | 일반 회원 토큰 보유 | name 40자로 컬렉션 만들기 | 응답 코드가 200 으로 반환된다 | MDI-REQ-431 | MDI-FN-COLL-020 | 2026-12-07 |
| 870 | 경계 | B2 | 일반 회원 토큰 보유 | name 41자로 컬렉션 만들기 | 컬렉션이 만들어지지 않는다 | MDI-REQ-431 | MDI-FN-COLL-021 | 2026-12-07 |
| 375 | 경계 | B1 | 일반 회원 토큰 보유 | description 100자로 컬렉션 만들기 | 응답 코드가 200 으로 반환된다 | MDI-REQ-432 | MDI-FN-COLL-022 | 2026-12-07 |
| 871 | 경계 | B2 | 일반 회원 토큰 보유 | description 101자로 컬렉션 만들기 | 컬렉션이 만들어지지 않는다 | MDI-REQ-432 | MDI-FN-COLL-023 | 2026-12-07 |
| 376 | 예외 | E1 | 일반 회원 토큰 보유 | account_ids[] 26개로 컬렉션 만들기 | 응답 코드가 422 로 반환된다 | MDI-REQ-433 · API POST /api/v1/collections 422 | MDI-FN-COLL-024 | 2026-12-07 |
| 377 | 예외 | E1 | 일반 회원 토큰 보유 | 계정 25개 컬렉션에 26번째 계정을 항목 추가 | 응답 코드가 422 로 반환된다 | MDI-REQ-434 · API POST /api/v1/collections/{collection_id}/items 422 | MDI-FN-COLL-025 | 2026-12-07 |
| 378 | 예외 | E1 | 홈이 빈 계정 토큰 보유 | 컬렉션 10개 상태에서 11번째 컬렉션 만들기 | 11번째 컬렉션이 만들어지지 않는다 | MDI-REQ-435 | MDI-FN-COLL-026 | 2026-12-07 |
| 379 | 정상 | N1 | 토큰 없음 | hana_photo 컬렉션으로 GET /api/v1_alpha/collections/{id} 호출 | 옛 경로 응답 코드가 200 으로 반환된다 | MDI-REQ-436 | MDI-FN-COLL-027 | 2026-12-07 |
| 380 | 예외 | E1 | 일반 회원 토큰 보유 | account_ids[] 26개로 컬렉션 만들기 | 422 응답의 error 안에 error 와 details 가 반환된다 | MDI-REQ-437 | MDI-FN-COLL-028 | 2026-12-07 |
| 381 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | 응답에 configuration 과 registrations 가 반환된다 | MDI-REQ-438 · API GET /api/v2/instance 200 | MDI-FN-INST-001 | 2026-12-07 |
| 382 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | version 이 4.7.5+qa 로 반환된다 | MDI-REQ-439 | MDI-FN-INST-002 | 2026-12-07 |
| 383 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | domain 이 mastodon.maxihan.com 이고 languages 가 ["ko"] 로 반환된다 | MDI-REQ-440 | MDI-FN-INST-003 | 2026-12-07 |
| 384 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | configuration.statuses 가 max_characters 500 · max_media_attachments 4 · characters_reserved_per_url 23 으로 반환된다 | MDI-REQ-441 | MDI-FN-INST-004 | 2026-12-07 |
| 385 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | configuration.polls 가 max_options 4 · max_characters_per_option 50 · min_expiration 300 · max_expiration 2629746 으로 반환된다 | MDI-REQ-442 | MDI-FN-INST-005 | 2026-12-07 |
| 386 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | configuration.accounts 가 max_display_name_length 40 · max_note_length 500 · max_featured_tags 10 · max_pinned_statuses 5 · max_profile_fields 4 로 반환된다 | MDI-REQ-443 | MDI-FN-INST-006 | 2026-12-07 |
| 387 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | configuration.media_attachments 가 description_limit 10000 · image_size_limit 16777216 · image_matrix_limit 33177600 · video_size_limit 103809024 · video_matrix_limit 8294400 · video_frame_rate_limit 120 으로 반환된다 | MDI-REQ-444 | MDI-FN-INST-007 | 2026-12-07 |
| 388 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | configuration.translation.enabled 가 false 로 반환된다 | MDI-REQ-445 | MDI-FN-INST-008 | 2026-12-07 |
| 389 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | registrations 가 enabled true · approval_required false · reason_required false 로 반환된다 | MDI-REQ-446 | MDI-FN-INST-009 | 2026-12-07 |
| 390 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | api_versions.mastodon 이 11 로 반환된다 | MDI-REQ-447 | MDI-FN-INST-010 | 2026-12-07 |
| 391 | 정상 | N1 | 토큰 없음 | GET /api/v1/instance 호출 | 구버전 응답의 version 이 4.7.5+qa 로 반환된다 | MDI-REQ-448 · API GET /api/v1/instance 200 | MDI-FN-INST-011 | 2026-12-07 |
| 392 | 정상 | N1 | 토큰 없음 | GET /api/v1/instance/rules 호출 | 응답이 빈 배열로 반환된다 | MDI-REQ-449 · API GET /api/v1/instance/rules 200 | MDI-FN-INST-012 | 2026-12-07 |
| 393 | 정상 | N1 | 토큰 없음 | GET /api/v1/instance/extended_description 호출 | 응답에 content 가 반환된다 | MDI-REQ-450 · API GET /api/v1/instance/extended_description 200 | MDI-FN-INST-013 | 2026-12-07 |
| 394 | 정상 | N1 | 토큰 없음 | GET /api/v1/instance/privacy_policy 호출 | 응답에 content 가 반환된다 | MDI-REQ-451 · API GET /api/v1/instance/privacy_policy 200 | MDI-FN-INST-014 | 2026-12-07 |
| 395 | 정상 | N1 | 토큰 없음 | GET /api/v1/instance/terms_of_service 호출 | 응답 코드가 200 이고 약관 본문(content)이 반환된다 | MDI-REQ-452 · API GET /api/v1/instance/terms_of_service 200 | MDI-FN-INST-015 | 2026-12-07 |
| 396 | 정상 | N1 | 토큰 없음 | date=2026-01-01 로 GET /api/v1/instance/terms_of_service/{date} 호출 | 응답 코드가 404 이고 error 가 "Record not found" 로 반환된다 | MDI-REQ-453 · API GET /api/v1/instance/terms_of_service/{date} 404 | MDI-FN-INST-016 | 2026-12-07 |
| 397 | 정상 | N1 | 토큰 없음 | GET /api/v1/instance/languages 호출 | 지원 언어 배열에 ko 가 반환된다 | MDI-REQ-454 | MDI-FN-INST-017 | 2026-12-07 |
| 398 | 정상 | N1 | 토큰 없음 | GET /api/v1/instance/translation_languages 호출 | 응답이 {} 로 반환된다 | MDI-REQ-455 · API GET /api/v1/instance/translation_languages 200 | MDI-FN-INST-018 | 2026-12-07 |
| 399 | 정상 | N1 | 토큰 없음 | GET /api/v1/instance/peers 호출 | 응답 코드가 200 이고 도메인 배열이 반환된다 | MDI-REQ-456 · API GET /api/v1/instance/peers 200 | MDI-FN-INST-019 | 2026-12-07 |
| 400 | 정상 | N1 | 토큰 없음 | GET /api/v1/instance/activity 호출 | 응답 코드가 200 이고 주간 활동 배열이 반환된다 | MDI-REQ-457 · API GET /api/v1/instance/activity 200 | MDI-FN-INST-020 | 2026-12-07 |
| 401 | 정상 | N1 | 토큰 없음 | GET /api/v1/instance/domain_blocks 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-458 · API GET /api/v1/instance/domain_blocks 404 | MDI-FN-INST-021 | 2026-12-07 |
| 402 | 정상 | N1 | 토큰 없음 | GET /health 호출 | 응답 본문이 OK 로 반환된다 | MDI-REQ-459 · API GET /health 200 | MDI-FN-INST-022 | 2026-12-07 |
| 403 | 정상 | N1 | 토큰 없음 | hana_photo 공개 글 주소로 GET /api/oembed 호출 | 응답에 html 이 반환된다 | MDI-REQ-460 · API GET /api/oembed 200 | MDI-FN-INST-023 | 2026-12-07 |
| 404 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v1/donation_campaigns 호출 | 설정이 없어 응답 코드가 204 로 반환된다 | MDI-REQ-461 | MDI-FN-INST-024 | 2026-12-07 |
| 872 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/donation_campaigns 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-461 | MDI-FN-INST-025 | 2026-12-07 |
| 405 | 정상 | N1 | 토큰 없음 | GET /api/v2/instance 호출 | configuration.urls.streaming 이 wss://mastodon.maxihan.com 으로 반환된다 | MDI-REQ-463 | MDI-FN-STREAM-001 | 2026-12-07 |
| 406 | 정상 | N1 | 일반 회원 토큰 보유 | access_token 쿼리로 /api/v1/streaming 에 WebSocket 연결 | WebSocket 연결이 열린다 | MDI-REQ-464 | MDI-FN-STREAM-002 | 2026-12-07 |
| 407 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/streaming/user 연결 | Content-Type 헤더가 text/event-stream 으로 반환된다 | MDI-REQ-465 · API GET /api/v1/streaming/user 200 | MDI-FN-STREAM-003 | 2026-12-07 |
| 873 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/streaming/user 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-465 · API GET /api/v1/streaming/user 401 | MDI-FN-STREAM-004 | 2026-12-07 |
| 408 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/streaming/user/notification 연결 | Content-Type 헤더가 text/event-stream 으로 반환된다 | MDI-REQ-466 · API GET /api/v1/streaming/user/notification 200 | MDI-FN-STREAM-005 | 2026-12-07 |
| 874 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/streaming/user/notification 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-466 · API GET /api/v1/streaming/user/notification 401 | MDI-FN-STREAM-006 | 2026-12-07 |
| 409 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/streaming/public 연결 | Content-Type 헤더가 text/event-stream 으로 반환된다 | MDI-REQ-467 · API GET /api/v1/streaming/public 200 | MDI-FN-STREAM-007 | 2026-12-07 |
| 875 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/streaming/public 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-467 · API GET /api/v1/streaming/public 401 | MDI-FN-STREAM-008 | 2026-12-07 |
| 410 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/streaming/public/local 연결 | Content-Type 헤더가 text/event-stream 으로 반환된다 | MDI-REQ-468 · API GET /api/v1/streaming/public/local 200 | MDI-FN-STREAM-009 | 2026-12-07 |
| 876 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/streaming/public/local 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-468 · API GET /api/v1/streaming/public/local 401 | MDI-FN-STREAM-010 | 2026-12-07 |
| 411 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/streaming/public/remote 연결 | Content-Type 헤더가 text/event-stream 으로 반환된다 | MDI-REQ-469 · API GET /api/v1/streaming/public/remote 200 | MDI-FN-STREAM-011 | 2026-12-07 |
| 877 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/streaming/public/remote 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-469 · API GET /api/v1/streaming/public/remote 401 | MDI-FN-STREAM-012 | 2026-12-07 |
| 412 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/streaming/hashtag?tag=카페 연결 | Content-Type 헤더가 text/event-stream 으로 반환된다 | MDI-REQ-470 · API GET /api/v1/streaming/hashtag 200 | MDI-FN-STREAM-013 | 2026-12-07 |
| 878 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/streaming/hashtag 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-470 · API GET /api/v1/streaming/hashtag 401 | MDI-FN-STREAM-014 | 2026-12-07 |
| 413 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/streaming/hashtag/local?tag=카페 연결 | Content-Type 헤더가 text/event-stream 으로 반환된다 | MDI-REQ-471 · API GET /api/v1/streaming/hashtag/local 200 | MDI-FN-STREAM-015 | 2026-12-07 |
| 879 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/streaming/hashtag/local 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-471 · API GET /api/v1/streaming/hashtag/local 401 | MDI-FN-STREAM-016 | 2026-12-07 |
| 414 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/streaming/direct 연결 | Content-Type 헤더가 text/event-stream 으로 반환된다 | MDI-REQ-472 · API GET /api/v1/streaming/direct 200 | MDI-FN-STREAM-017 | 2026-12-07 |
| 880 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/streaming/direct 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-472 · API GET /api/v1/streaming/direct 401 | MDI-FN-STREAM-018 | 2026-12-07 |
| 415 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/streaming/list?list={id} 연결 | Content-Type 헤더가 text/event-stream 으로 반환된다 | MDI-REQ-473 · API GET /api/v1/streaming/list 200 | MDI-FN-STREAM-019 | 2026-12-07 |
| 881 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/streaming/list 호출 | 응답 코드가 401 로 반환된다 | MDI-REQ-473 · API GET /api/v1/streaming/list 401 | MDI-FN-STREAM-020 | 2026-12-07 |
| 416 | 예외 | E1 | 일반 회원 토큰 보유 | GET /api/v1/streaming/unknown 호출 | 응답 코드가 400 이고 error 가 "Unknown channel requested" 로 반환된다 | MDI-REQ-474 | MDI-FN-STREAM-021 | 2026-12-07 |
| 417 | 정상 | N1 | 토큰 없음 | 토큰 없이 GET /api/v1/streaming/health 호출 | text/plain 응답 본문이 OK 로 반환된다 | MDI-REQ-475 · API GET /api/v1/streaming/health 200 | MDI-FN-STREAM-022 | 2026-12-07 |
| 418 | 예외 | E1 | 토큰 없음 | 토큰 없이 GET /api/v1/streaming/public 호출 | 응답 코드가 401 이고 error 가 "Missing access token" 으로 반환된다 | MDI-REQ-476 | MDI-FN-STREAM-023 | 2026-12-07 |
| 419 | 예외 | E1 | 잘못된 토큰 보유 | 잘못된 토큰으로 GET /api/v1/streaming/public 호출 | 응답 코드가 401 이고 error 가 "Invalid access token" 으로 반환된다 | MDI-REQ-477 | MDI-FN-STREAM-024 | 2026-12-07 |
| 420 | 예외 | E1 | profile 범위 토큰 보유 | profile 범위 토큰으로 GET /api/v1/streaming/user 호출 | error 가 "Access token does not have the required scopes" 로 반환된다 | MDI-REQ-478 | MDI-FN-STREAM-025 | 2026-12-07 |
| 421 | 정상 | N1 | 일반 회원 토큰 보유 | user 스트림을 연 뒤 두 번째 사용자가 내 글 즐겨찾기 | 스트림에 notification 이벤트가 반환된다 | MDI-REQ-479 | MDI-FN-STREAM-026 | 2026-12-07 |
| 422 | 정상 | N1 | 일반 회원 토큰 보유 | user 스트림을 연 뒤 내 글 작성 | 스트림에 update 이벤트가 반환된다 | MDI-REQ-480 | MDI-FN-STREAM-027 | 2026-12-07 |
| 423 | 정상 | N1 | 일반 회원 토큰 보유 | public 스트림을 20초 동안 읽기 | 스트림에 :thump 줄이 반환된다 | MDI-REQ-481 | MDI-FN-STREAM-028 | 2026-12-07 |
| 424 | 정상 | N1 | 토큰 없음 | GET /api/v1/streaming/health 호출 | 스트리밍 서버 응답 OK 가 반환된다 | MDI-REQ-482 | MDI-FN-STREAM-029 | 2026-12-07 |
| 425 | 예외 | E1 | 두 번째 사용자 토큰 보유 | 두 번째 사용자 토큰으로 GET /api/v1/admin/accounts 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-483 | MDI-FN-ADMIN-001 | 2026-12-07 |
| 995 | 예외 | E1 | admin 범위 없는 관리자 토큰 보유 | admin 범위 없는 관리자 토큰으로 GET /api/v1/admin/accounts 호출 | 응답 코드가 403 이고 error 가 "This action is outside the authorized scopes" 로 반환된다 | MDI-REQ-484 | MDI-FN-ADMIN-120 | 2026-12-30 |
| 1000 | 예외 | E1 | Moderator 토큰 보유 | Moderator 토큰으로 GET /api/v1/admin/domain_blocks 호출 | 도메인 차단 응답 코드가 403 이고 error 가 "This action is not allowed" 로 반환된다 | MDI-REQ-485 · MDI-REQ-488 | MDI-FN-ADMIN-122 | 2026-12-30 |
| 1001 | 예외 | E2 | Moderator 토큰 보유 | Moderator 토큰으로 GET /api/v1/admin/domain_allows 호출 | 도메인 허용 응답 코드가 403 이고 error 가 "This action is not allowed" 로 반환된다 | MDI-REQ-485 · MDI-REQ-488 | MDI-FN-ADMIN-122 | 2026-12-30 |
| 1002 | 예외 | E3 | Moderator 토큰 보유 | Moderator 토큰으로 GET /api/v1/admin/email_domain_blocks 호출 | 이메일 도메인 차단 응답 코드가 403 이고 error 가 "This action is not allowed" 로 반환된다 | MDI-REQ-485 · MDI-REQ-488 | MDI-FN-ADMIN-122 | 2026-12-30 |
| 1003 | 예외 | E4 | Moderator 토큰 보유 | Moderator 토큰으로 GET /api/v1/admin/ip_blocks 호출 | IP 차단 응답 코드가 403 이고 error 가 "This action is not allowed" 로 반환된다 | MDI-REQ-485 · MDI-REQ-488 | MDI-FN-ADMIN-122 | 2026-12-30 |
| 1004 | 예외 | E5 | Moderator 토큰 보유 | Moderator 토큰으로 GET /api/v1/admin/canonical_email_blocks 호출 | 정규화 이메일 차단 응답 코드가 403 이고 error 가 "This action is not allowed" 로 반환된다 | MDI-REQ-485 · MDI-REQ-488 | MDI-FN-ADMIN-122 | 2026-12-30 |
| 426 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 GET /api/v1/admin/domain_blocks 호출 | Owner 의 관리 API 응답 코드가 200 으로 반환된다 | MDI-REQ-486 | MDI-FN-ADMIN-002 | 2026-12-07 |
| 996 | 정상 | N1 | Moderator 토큰 보유 | Moderator 토큰으로 GET /api/v1/admin/accounts · /api/v2/admin/accounts 호출 | 계정 관리 API 응답 코드가 모두 200 으로 반환된다 | MDI-REQ-487 | MDI-FN-ADMIN-121 | 2026-12-30 |
| 997 | 정상 | N1 | Moderator 토큰 보유 | Moderator 토큰으로 GET /api/v1/admin/reports 호출 | 신고 관리 API 응답 코드가 200 으로 반환된다 | MDI-REQ-487 | MDI-FN-ADMIN-121 | 2026-12-30 |
| 998 | 정상 | N1 | Moderator 토큰 보유 | Moderator 토큰으로 GET /api/v1/admin/tags · /api/v1/admin/trends/tags · /statuses · /links 호출 | 태그와 인기 항목 관리 API 응답 코드가 모두 200 으로 반환된다 | MDI-REQ-487 | MDI-FN-ADMIN-121 | 2026-12-30 |
| 999 | 정상 | N1 | Moderator 토큰 보유 | Moderator 토큰으로 POST /api/v1/admin/measures · /dimensions · /retention 호출 | 통계 관리 API 응답 코드가 모두 200 으로 반환된다 | MDI-REQ-487 | MDI-FN-ADMIN-121 | 2026-12-30 |
| 1005 | 예외 | E1 | 어드민 키 보유 · Moderator 토큰 보유 · 신규 가입 계정 1건 정지 상태 | Moderator 토큰으로 정지된 계정에 DELETE /api/v1/admin/accounts/{id} 호출 | 응답 코드가 403 이고 error 가 "This action is not allowed" 로 반환된다 | MDI-REQ-488 | MDI-FN-ADMIN-123 | 2026-12-30 |
| 427 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 local=true 로 GET /api/v1/admin/accounts 호출 | 관리 계정 배열에 두 번째 사용자가 반환된다 | MDI-REQ-489 · API GET /api/v1/admin/accounts 200 | MDI-FN-ADMIN-003 | 2026-12-07 |
| 882 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/accounts 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-489 · API GET /api/v1/admin/accounts 403 | MDI-FN-ADMIN-004 | 2026-12-07 |
| 428 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 origin=local 로 GET /api/v2/admin/accounts 호출 | 관리 계정 배열에 두 번째 사용자가 반환된다 | MDI-REQ-490 · API GET /api/v2/admin/accounts 200 | MDI-FN-ADMIN-005 | 2026-12-07 |
| 883 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v2/admin/accounts 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-490 · API GET /api/v2/admin/accounts 403 | MDI-FN-ADMIN-006 | 2026-12-07 |
| 429 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 두 번째 사용자 계정 번호의 GET /api/v1/admin/accounts/{id} 호출 | 계정 상세에 email 과 role 이 반환된다 | MDI-REQ-491 · API GET /api/v1/admin/accounts/{id} 200 | MDI-FN-ADMIN-007 | 2026-12-07 |
| 884 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/accounts/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-491 · API GET /api/v1/admin/accounts/{id} 403 | MDI-FN-ADMIN-008 | 2026-12-07 |
| 430 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 두 번째 사용자에 type=sensitive 로 POST /api/v1/admin/accounts/{id}/action 호출 후 상세 조회 | 두 번째 사용자의 sensitized 가 true 로 반환된다 | MDI-REQ-492 · API POST /api/v1/admin/accounts/{id}/action 200 | MDI-FN-ADMIN-009 | 2026-12-07 |
| 885 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/accounts/{id}/action 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-492 · API POST /api/v1/admin/accounts/{id}/action 403 | MDI-FN-ADMIN-010 | 2026-12-07 |
| 1023 | 예외 | E1 | 어드민 키 보유 · 다른 서버에서 온 계정 1건 이상 존재 | 어드민 키로 다른 서버 계정에 type=disable 로 POST /api/v1/admin/accounts/{id}/action 호출 | 다른 서버 계정의 disable 조치가 4xx 로 거절된다 | MDI-REQ-493 | MDI-FN-ADMIN-127 | 2026-12-30 |
| 1007 | 예외 | E1 | Moderator 토큰 보유 · admin 범위 없는 관리자 토큰 보유 | Moderator 토큰으로 역할이 더 높은 관리자에 type=none 으로 POST /api/v1/admin/accounts/{id}/action 호출 | 역할이 더 높은 관리자 조치가 403 과 "This action is not allowed" 로 거절된다 | MDI-REQ-494 | MDI-FN-ADMIN-124 | 2026-12-30 |
| 1008 | 경계 | B1 | Moderator 토큰 보유 · admin 범위 없는 관리자 토큰 보유 | Moderator 토큰으로 역할이 같은 자기 계정에 type=none 으로 POST /api/v1/admin/accounts/{id}/action 호출 | 역할이 같은 계정 조치가 403 과 "This action is not allowed" 로 거절된다 | MDI-REQ-494 | MDI-FN-ADMIN-124 | 2026-12-30 |
| 431 | 정상 | N1 | 어드민 키 보유 | 로그인 비활성으로 둔 두 번째 사용자에 POST /api/v1/admin/accounts/{id}/enable 호출 | 두 번째 사용자의 disabled 가 false 로 반환된다 | MDI-REQ-495 · API POST /api/v1/admin/accounts/{id}/enable 200 | MDI-FN-ADMIN-011 | 2026-12-07 |
| 886 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/accounts/{id}/enable 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-495 · API POST /api/v1/admin/accounts/{id}/enable 403 | MDI-FN-ADMIN-012 | 2026-12-07 |
| 432 | 정상 | N1 | 어드민 키 보유 | 민감 표시한 두 번째 사용자에 POST /api/v1/admin/accounts/{id}/unsensitive 호출 | 두 번째 사용자의 sensitized 가 false 로 반환된다 | MDI-REQ-496 · API POST /api/v1/admin/accounts/{id}/unsensitive 200 | MDI-FN-ADMIN-013 | 2026-12-07 |
| 887 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/accounts/{id}/unsensitive 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-496 · API POST /api/v1/admin/accounts/{id}/unsensitive 403 | MDI-FN-ADMIN-014 | 2026-12-07 |
| 433 | 정상 | N1 | 어드민 키 보유 | 제한한 두 번째 사용자에 POST /api/v1/admin/accounts/{id}/unsilence 호출 | 두 번째 사용자의 silenced 가 false 로 반환된다 | MDI-REQ-497 · API POST /api/v1/admin/accounts/{id}/unsilence 200 | MDI-FN-ADMIN-015 | 2026-12-07 |
| 888 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/accounts/{id}/unsilence 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-497 · API POST /api/v1/admin/accounts/{id}/unsilence 403 | MDI-FN-ADMIN-016 | 2026-12-07 |
| 434 | 정상 | N1 | 어드민 키 보유 | 정지한 두 번째 사용자에 POST /api/v1/admin/accounts/{id}/unsuspend 호출 | 두 번째 사용자의 suspended 가 false 로 반환된다 | MDI-REQ-498 · API POST /api/v1/admin/accounts/{id}/unsuspend 200 | MDI-FN-ADMIN-017 | 2026-12-07 |
| 889 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/accounts/{id}/unsuspend 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-498 · API POST /api/v1/admin/accounts/{id}/unsuspend 403 | MDI-FN-ADMIN-018 | 2026-12-07 |
| 435 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/accounts/{id}/approve 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-499 · API POST /api/v1/admin/accounts/{id}/approve 403 | MDI-FN-ADMIN-019 | 2026-12-07 |
| 1009 | 정상 | N1 | 어드민 키 보유 · 승인 대기인 신규 가입 계정 1건 | 어드민 키로 승인 대기 계정에 POST /api/v1/admin/accounts/{id}/approve 호출 후 조회 | 계정의 approved 가 true 로 반환된다 | MDI-REQ-499 · API POST /api/v1/admin/accounts/{id}/approve 200 | MDI-FN-ADMIN-125 | 2026-12-30 |
| 436 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/accounts/{id}/reject 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-500 · API POST /api/v1/admin/accounts/{id}/reject 403 | MDI-FN-ADMIN-020 | 2026-12-07 |
| 1010 | 정상 | N1 | 어드민 키 보유 · 승인 대기인 신규 가입 계정 1건 | 어드민 키로 승인 대기 계정에 POST /api/v1/admin/accounts/{id}/reject 호출 후 조회 | 거절한 계정 조회 응답 코드가 404 로 반환된다 | MDI-REQ-500 · API POST /api/v1/admin/accounts/{id}/reject 200 | MDI-FN-ADMIN-126 | 2026-12-30 |
| 437 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 DELETE /api/v1/admin/accounts/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-501 · API DELETE /api/v1/admin/accounts/{id} 403 | MDI-FN-ADMIN-021 | 2026-12-07 |
| 1006 | 정상 | N1 | 어드민 키 보유 · Moderator 토큰 보유 · 신규 가입 계정 1건 정지 상태 | 어드민 키로 정지된 계정에 DELETE /api/v1/admin/accounts/{id} 호출 | 어드민 키의 삭제 응답 코드가 200 으로 반환된다 | MDI-REQ-501 · API DELETE /api/v1/admin/accounts/{id} 200 | MDI-FN-ADMIN-123 | 2026-12-30 |
| 438 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 resolved=false 로 GET /api/v1/admin/reports 호출 | 미해결 신고 배열이 1건 이상 반환된다 | MDI-REQ-502 · API GET /api/v1/admin/reports 200 | MDI-FN-ADMIN-022 | 2026-12-07 |
| 890 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/reports 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-502 · API GET /api/v1/admin/reports 403 | MDI-FN-ADMIN-023 | 2026-12-07 |
| 439 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 일반 회원이 만든 신고의 GET /api/v1/admin/reports/{id} 호출 | 신고 상세의 target_account 가 신고한 계정으로 반환된다 | MDI-REQ-503 · API GET /api/v1/admin/reports/{id} 200 | MDI-FN-ADMIN-024 | 2026-12-07 |
| 891 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/reports/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-503 · API GET /api/v1/admin/reports/{id} 403 | MDI-FN-ADMIN-025 | 2026-12-07 |
| 440 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 일반 회원이 만든 신고를 category=spam 으로 PUT /api/v1/admin/reports/{id} 수정 | 신고의 category 가 spam 으로 반환된다 | MDI-REQ-504 · API PUT /api/v1/admin/reports/{id} 200 | MDI-FN-ADMIN-026 | 2026-12-07 |
| 892 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 PUT /api/v1/admin/reports/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-504 · API PUT /api/v1/admin/reports/{id} 403 | MDI-FN-ADMIN-027 | 2026-12-07 |
| 441 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 일반 회원이 만든 신고에 POST /api/v1/admin/reports/{id}/assign_to_self 호출 | 신고의 assigned_account 가 반환된다 | MDI-REQ-505 · API POST /api/v1/admin/reports/{id}/assign_to_self 200 | MDI-FN-ADMIN-028 | 2026-12-07 |
| 893 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/reports/{id}/assign_to_self 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-505 · API POST /api/v1/admin/reports/{id}/assign_to_self 403 | MDI-FN-ADMIN-029 | 2026-12-07 |
| 442 | 정상 | N1 | 어드민 키 보유 | 담당을 지정한 신고에 POST /api/v1/admin/reports/{id}/unassign 호출 | 신고의 assigned_account 가 null 로 반환된다 | MDI-REQ-506 · API POST /api/v1/admin/reports/{id}/unassign 200 | MDI-FN-ADMIN-030 | 2026-12-07 |
| 894 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/reports/{id}/unassign 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-506 · API POST /api/v1/admin/reports/{id}/unassign 403 | MDI-FN-ADMIN-031 | 2026-12-07 |
| 443 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 일반 회원이 만든 신고에 POST /api/v1/admin/reports/{id}/resolve 호출 | 신고의 action_taken 이 true 로 반환된다 | MDI-REQ-507 · API POST /api/v1/admin/reports/{id}/resolve 200 | MDI-FN-ADMIN-032 | 2026-12-07 |
| 895 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/reports/{id}/resolve 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-507 · API POST /api/v1/admin/reports/{id}/resolve 403 | MDI-FN-ADMIN-033 | 2026-12-07 |
| 444 | 정상 | N1 | 어드민 키 보유 | 해결한 신고에 POST /api/v1/admin/reports/{id}/reopen 호출 | 신고의 action_taken 이 false 로 반환된다 | MDI-REQ-508 · API POST /api/v1/admin/reports/{id}/reopen 200 | MDI-FN-ADMIN-034 | 2026-12-07 |
| 896 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/reports/{id}/reopen 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-508 · API POST /api/v1/admin/reports/{id}/reopen 403 | MDI-FN-ADMIN-035 | 2026-12-07 |
| 445 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 GET /api/v1/admin/domain_blocks 호출 | 도메인 차단 배열이 반환된다 | MDI-REQ-509 · API GET /api/v1/admin/domain_blocks 200 | MDI-FN-ADMIN-036 | 2026-12-07 |
| 897 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/domain_blocks 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-509 · API GET /api/v1/admin/domain_blocks 403 | MDI-FN-ADMIN-037 | 2026-12-07 |
| 446 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 도메인 차단의 GET /api/v1/admin/domain_blocks/{id} 호출 | 도메인 차단의 domain 이 만든 도메인으로 반환된다 | MDI-REQ-510 · API GET /api/v1/admin/domain_blocks/{id} 200 | MDI-FN-ADMIN-038 | 2026-12-07 |
| 898 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/domain_blocks/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-510 · API GET /api/v1/admin/domain_blocks/{id} 403 | MDI-FN-ADMIN-039 | 2026-12-07 |
| 447 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 domain · severity=silence 로 POST /api/v1/admin/domain_blocks 호출 후 조회 · 삭제 · 다시 조회 | 삭제 뒤 GET /api/v1/admin/domain_blocks/{id} 응답 코드가 404 로 반환된다 | MDI-REQ-511 · API POST /api/v1/admin/domain_blocks 200 · API GET /api/v1/admin/domain_blocks/{id} 404 | MDI-FN-ADMIN-040 | 2026-12-07 |
| 899 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/domain_blocks 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-511 · API POST /api/v1/admin/domain_blocks 403 | MDI-FN-ADMIN-041 | 2026-12-07 |
| 448 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 도메인 차단을 severity=suspend 로 PUT /api/v1/admin/domain_blocks/{id} 수정 | 도메인 차단의 severity 가 suspend 로 반환된다 | MDI-REQ-512 · API PUT /api/v1/admin/domain_blocks/{id} 200 | MDI-FN-ADMIN-042 | 2026-12-07 |
| 900 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 PUT /api/v1/admin/domain_blocks/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-512 · API PUT /api/v1/admin/domain_blocks/{id} 403 | MDI-FN-ADMIN-043 | 2026-12-07 |
| 449 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 도메인 차단을 DELETE /api/v1/admin/domain_blocks/{id} 로 삭제 후 조회 | 삭제한 도메인 차단 조회 응답 코드가 404 로 반환된다 | MDI-REQ-513 · API DELETE /api/v1/admin/domain_blocks/{id} 200 | MDI-FN-ADMIN-044 | 2026-12-07 |
| 901 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 DELETE /api/v1/admin/domain_blocks/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-513 · API DELETE /api/v1/admin/domain_blocks/{id} 403 | MDI-FN-ADMIN-045 | 2026-12-07 |
| 450 | 예외 | E1 | 어드민 키 보유 | 이미 차단한 도메인을 POST /api/v1/admin/domain_blocks 로 다시 차단 | 응답 코드가 422 로 반환된다 | MDI-REQ-514 · API POST /api/v1/admin/domain_blocks 422 | MDI-FN-ADMIN-046 | 2026-12-07 |
| 451 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 GET /api/v1/admin/domain_allows 호출 | 허용 도메인 배열이 반환된다 | MDI-REQ-515 · API GET /api/v1/admin/domain_allows 200 | MDI-FN-ADMIN-047 | 2026-12-07 |
| 902 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/domain_allows 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-515 · API GET /api/v1/admin/domain_allows 403 | MDI-FN-ADMIN-048 | 2026-12-07 |
| 452 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 허용 도메인의 GET /api/v1/admin/domain_allows/{id} 호출 | 허용 도메인의 domain 이 만든 도메인으로 반환된다 | MDI-REQ-516 · API GET /api/v1/admin/domain_allows/{id} 200 | MDI-FN-ADMIN-049 | 2026-12-07 |
| 903 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/domain_allows/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-516 · API GET /api/v1/admin/domain_allows/{id} 403 | MDI-FN-ADMIN-050 | 2026-12-07 |
| 453 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 domain 으로 POST /api/v1/admin/domain_allows 호출 후 목록 조회 | 허용 도메인 목록에 만든 도메인이 반환된다 | MDI-REQ-517 · API POST /api/v1/admin/domain_allows 200 | MDI-FN-ADMIN-051 | 2026-12-07 |
| 904 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/domain_allows 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-517 · API POST /api/v1/admin/domain_allows 403 | MDI-FN-ADMIN-052 | 2026-12-07 |
| 454 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 허용 도메인을 DELETE /api/v1/admin/domain_allows/{id} 로 삭제 후 조회 | 삭제한 허용 도메인 조회 응답 코드가 404 로 반환된다 | MDI-REQ-518 · API DELETE /api/v1/admin/domain_allows/{id} 200 | MDI-FN-ADMIN-053 | 2026-12-07 |
| 905 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 DELETE /api/v1/admin/domain_allows/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-518 · API DELETE /api/v1/admin/domain_allows/{id} 403 | MDI-FN-ADMIN-054 | 2026-12-07 |
| 455 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 GET /api/v1/admin/email_domain_blocks 호출 | 이메일 도메인 차단 배열이 반환된다 | MDI-REQ-519 · API GET /api/v1/admin/email_domain_blocks 200 | MDI-FN-ADMIN-055 | 2026-12-07 |
| 906 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/email_domain_blocks 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-519 · API GET /api/v1/admin/email_domain_blocks 403 | MDI-FN-ADMIN-056 | 2026-12-07 |
| 456 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 이메일 도메인 차단의 GET /api/v1/admin/email_domain_blocks/{id} 호출 | 차단의 domain 이 만든 도메인으로 반환된다 | MDI-REQ-520 · API GET /api/v1/admin/email_domain_blocks/{id} 200 | MDI-FN-ADMIN-057 | 2026-12-07 |
| 907 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/email_domain_blocks/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-520 · API GET /api/v1/admin/email_domain_blocks/{id} 403 | MDI-FN-ADMIN-058 | 2026-12-07 |
| 457 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 domain 으로 POST /api/v1/admin/email_domain_blocks 호출 후 목록 조회 | 이메일 도메인 차단 목록에 만든 도메인이 반환된다 | MDI-REQ-521 · API POST /api/v1/admin/email_domain_blocks 200 | MDI-FN-ADMIN-059 | 2026-12-07 |
| 908 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/email_domain_blocks 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-521 · API POST /api/v1/admin/email_domain_blocks 403 | MDI-FN-ADMIN-060 | 2026-12-07 |
| 458 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 이메일 도메인 차단을 DELETE /api/v1/admin/email_domain_blocks/{id} 로 삭제 후 조회 | 삭제한 차단 조회 응답 코드가 404 로 반환된다 | MDI-REQ-522 · API DELETE /api/v1/admin/email_domain_blocks/{id} 200 | MDI-FN-ADMIN-061 | 2026-12-07 |
| 909 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 DELETE /api/v1/admin/email_domain_blocks/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-522 · API DELETE /api/v1/admin/email_domain_blocks/{id} 403 | MDI-FN-ADMIN-062 | 2026-12-07 |
| 459 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 GET /api/v1/admin/ip_blocks 호출 | IP 차단 배열이 반환된다 | MDI-REQ-523 · API GET /api/v1/admin/ip_blocks 200 | MDI-FN-ADMIN-063 | 2026-12-07 |
| 910 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/ip_blocks 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-523 · API GET /api/v1/admin/ip_blocks 403 | MDI-FN-ADMIN-064 | 2026-12-07 |
| 460 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 IP 차단의 GET /api/v1/admin/ip_blocks/{id} 호출 | IP 차단의 ip 가 만든 주소로 반환된다 | MDI-REQ-524 · API GET /api/v1/admin/ip_blocks/{id} 200 | MDI-FN-ADMIN-065 | 2026-12-07 |
| 911 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/ip_blocks/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-524 · API GET /api/v1/admin/ip_blocks/{id} 403 | MDI-FN-ADMIN-066 | 2026-12-07 |
| 461 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 ip=192.0.2.0/24 · severity=sign_up_requires_approval 로 POST /api/v1/admin/ip_blocks 호출 후 조회 | 만든 IP 차단의 severity 가 sign_up_requires_approval 로 반환된다 | MDI-REQ-525 · API POST /api/v1/admin/ip_blocks 200 | MDI-FN-ADMIN-067 | 2026-12-07 |
| 912 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/ip_blocks 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-525 · API POST /api/v1/admin/ip_blocks 403 | MDI-FN-ADMIN-068 | 2026-12-07 |
| 462 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 IP 차단을 severity=sign_up_block 으로 PUT /api/v1/admin/ip_blocks/{id} 수정 | IP 차단의 severity 가 sign_up_block 으로 반환된다 | MDI-REQ-526 · API PUT /api/v1/admin/ip_blocks/{id} 200 | MDI-FN-ADMIN-069 | 2026-12-07 |
| 913 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 PUT /api/v1/admin/ip_blocks/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-526 · API PUT /api/v1/admin/ip_blocks/{id} 403 | MDI-FN-ADMIN-070 | 2026-12-07 |
| 463 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 IP 차단을 DELETE /api/v1/admin/ip_blocks/{id} 로 삭제 후 조회 | 삭제한 IP 차단 조회 응답 코드가 404 로 반환된다 | MDI-REQ-527 · API DELETE /api/v1/admin/ip_blocks/{id} 200 | MDI-FN-ADMIN-071 | 2026-12-07 |
| 914 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 DELETE /api/v1/admin/ip_blocks/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-527 · API DELETE /api/v1/admin/ip_blocks/{id} 403 | MDI-FN-ADMIN-072 | 2026-12-07 |
| 464 | 예외 | E1 | 어드민 키 보유 | ip=not-an-ip 로 POST /api/v1/admin/ip_blocks 호출 | 응답 코드가 422 로 반환된다 | MDI-REQ-528 · API POST /api/v1/admin/ip_blocks 422 | MDI-FN-ADMIN-073 | 2026-12-07 |
| 465 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 GET /api/v1/admin/canonical_email_blocks 호출 | 정규화 이메일 차단 배열이 반환된다 | MDI-REQ-529 · API GET /api/v1/admin/canonical_email_blocks 200 | MDI-FN-ADMIN-074 | 2026-12-07 |
| 915 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/canonical_email_blocks 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-529 · API GET /api/v1/admin/canonical_email_blocks 403 | MDI-FN-ADMIN-075 | 2026-12-07 |
| 466 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 정규화 이메일 차단의 GET /api/v1/admin/canonical_email_blocks/{id} 호출 | 차단의 canonical_email_hash 가 만든 값으로 반환된다 | MDI-REQ-530 · API GET /api/v1/admin/canonical_email_blocks/{id} 200 | MDI-FN-ADMIN-076 | 2026-12-07 |
| 916 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/canonical_email_blocks/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-530 · API GET /api/v1/admin/canonical_email_blocks/{id} 403 | MDI-FN-ADMIN-077 | 2026-12-07 |
| 467 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 email 로 POST /api/v1/admin/canonical_email_blocks 호출 | 응답에 canonical_email_hash 가 반환된다 | MDI-REQ-531 · API POST /api/v1/admin/canonical_email_blocks 200 | MDI-FN-ADMIN-078 | 2026-12-07 |
| 917 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/canonical_email_blocks 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-531 · API POST /api/v1/admin/canonical_email_blocks 403 | MDI-FN-ADMIN-079 | 2026-12-07 |
| 468 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 만든 정규화 이메일 차단을 DELETE /api/v1/admin/canonical_email_blocks/{id} 로 삭제 후 조회 | 삭제한 차단 조회 응답 코드가 404 로 반환된다 | MDI-REQ-532 · API DELETE /api/v1/admin/canonical_email_blocks/{id} 200 | MDI-FN-ADMIN-080 | 2026-12-07 |
| 918 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 DELETE /api/v1/admin/canonical_email_blocks/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-532 · API DELETE /api/v1/admin/canonical_email_blocks/{id} 403 | MDI-FN-ADMIN-081 | 2026-12-07 |
| 469 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 차단한 email 로 POST /api/v1/admin/canonical_email_blocks/test 호출 | 검사 결과에 차단한 해시가 1건 이상 반환된다 | MDI-REQ-533 · API POST /api/v1/admin/canonical_email_blocks/test 200 | MDI-FN-ADMIN-082 | 2026-12-07 |
| 919 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/canonical_email_blocks/test 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-533 · API POST /api/v1/admin/canonical_email_blocks/test 403 | MDI-FN-ADMIN-083 | 2026-12-07 |
| 470 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 GET /api/v1/admin/tags 호출 | 해시태그 배열이 반환된다 | MDI-REQ-534 | MDI-FN-ADMIN-084 | 2026-12-07 |
| 920 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/tags 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-534 | MDI-FN-ADMIN-085 | 2026-12-07 |
| 471 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 카페 태그 번호의 GET /api/v1/admin/tags/{id} 호출 | 태그의 name 이 카페 로 반환된다 | MDI-REQ-535 | 제거함(MDI-FN-ADMIN-086) | 2026-12-07 |
| 921 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/tags/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-535 | MDI-FN-ADMIN-087 | 2026-12-07 |
| 472 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 ai 태그의 display_name 을 AI 로 PUT /api/v1/admin/tags/{id} 수정 후 되돌림 | 태그 name 이 AI 로 반환된다 | MDI-REQ-536 | 제거함(MDI-FN-ADMIN-088) | 2026-12-07 |
| 922 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 PUT /api/v1/admin/tags/{id} 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-536 | MDI-FN-ADMIN-089 | 2026-12-07 |
| 473 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 GET /api/v1/admin/trends/tags 호출 | 인기 태그 후보 배열이 반환된다 | MDI-REQ-537 · API GET /api/v1/admin/trends/tags 200 | MDI-FN-ADMIN-090 | 2026-12-07 |
| 923 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/trends/tags 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-537 · API GET /api/v1/admin/trends/tags 403 | MDI-FN-ADMIN-091 | 2026-12-07 |
| 474 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 GET /api/v1/admin/trends/links 호출 | 인기 링크 후보 배열이 반환된다 | MDI-REQ-538 · API GET /api/v1/admin/trends/links 200 | MDI-FN-ADMIN-092 | 2026-12-07 |
| 924 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/trends/links 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-538 · API GET /api/v1/admin/trends/links 403 | MDI-FN-ADMIN-093 | 2026-12-07 |
| 475 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 GET /api/v1/admin/trends/statuses 호출 | 인기 글 후보 배열이 반환된다 | MDI-REQ-539 · API GET /api/v1/admin/trends/statuses 200 | MDI-FN-ADMIN-094 | 2026-12-07 |
| 925 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/trends/statuses 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-539 · API GET /api/v1/admin/trends/statuses 403 | MDI-FN-ADMIN-095 | 2026-12-07 |
| 476 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 GET /api/v1/admin/trends/links/publishers 호출 | 링크 게시자 배열에 blog.joinmastodon.org 가 반환된다 | MDI-REQ-540 | 제거함(MDI-FN-ADMIN-096) | 2026-12-07 |
| 926 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/admin/trends/links/publishers 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-540 | MDI-FN-ADMIN-097 | 2026-12-07 |
| 477 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 가을 태그에 POST /api/v1/admin/trends/tags/{id}/approve 호출 | 태그의 requires_review 가 false 로 반환된다 | MDI-REQ-541 | 제거함(MDI-FN-ADMIN-098) | 2026-12-07 |
| 927 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/trends/tags/{id}/approve 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-541 | MDI-FN-ADMIN-099 | 2026-12-07 |
| 478 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 가을 태그에 POST /api/v1/admin/trends/tags/{id}/reject 호출 | 태그의 trendable 이 false 로 반환된다 | MDI-REQ-542 | 제거함(MDI-FN-ADMIN-100) | 2026-12-07 |
| 928 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/trends/tags/{id}/reject 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-542 | MDI-FN-ADMIN-101 | 2026-12-07 |
| 479 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 인기 링크 후보에 POST /api/v1/admin/trends/links/{id}/approve 호출 | 링크 응답 코드가 200 으로 반환된다 | MDI-REQ-543 · 보류 — 승인할 인기 링크 후보가 없고 관리 경로가 API 문서에 없다 | 제거함(MDI-FN-ADMIN-102) | 2026-12-07 |
| 929 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/trends/links/{id}/approve 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-543 | MDI-FN-ADMIN-103 | 2026-12-07 |
| 480 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 인기 링크 후보에 POST /api/v1/admin/trends/links/{id}/reject 호출 | 링크 응답 코드가 200 으로 반환된다 | MDI-REQ-544 · 보류 — 승인할 인기 링크 후보가 없고 관리 경로가 API 문서에 없다 | 제거함(MDI-FN-ADMIN-104) | 2026-12-07 |
| 930 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/trends/links/{id}/reject 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-544 | MDI-FN-ADMIN-105 | 2026-12-07 |
| 481 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 검토 대기 인기 글에 POST /api/v1/admin/trends/statuses/{id}/approve 호출 | 인기 글 응답 코드가 200 으로 반환된다 | MDI-REQ-545 | 제거함(MDI-FN-ADMIN-106) | 2026-12-07 |
| 931 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/trends/statuses/{id}/approve 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-545 | MDI-FN-ADMIN-107 | 2026-12-07 |
| 482 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 검토 대기 인기 글에 POST /api/v1/admin/trends/statuses/{id}/reject 호출 | 인기 글 응답 코드가 200 으로 반환된다 | MDI-REQ-546 | 제거함(MDI-FN-ADMIN-108) | 2026-12-07 |
| 932 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/trends/statuses/{id}/reject 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-546 | MDI-FN-ADMIN-109 | 2026-12-07 |
| 483 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 blog.joinmastodon.org 게시자에 POST /api/v1/admin/trends/links/publishers/{id}/approve 호출 | 게시자 응답 코드가 200 으로 반환된다 | MDI-REQ-547 | 제거함(MDI-FN-ADMIN-110) | 2026-12-07 |
| 933 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/trends/links/publishers/{id}/approve 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-547 | MDI-FN-ADMIN-111 | 2026-12-07 |
| 484 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 blog.joinmastodon.org 게시자에 POST /api/v1/admin/trends/links/publishers/{id}/reject 호출 | 게시자 응답 코드가 200 으로 반환된다 | MDI-REQ-548 | 제거함(MDI-FN-ADMIN-112) | 2026-12-07 |
| 934 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/trends/links/publishers/{id}/reject 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-548 | MDI-FN-ADMIN-113 | 2026-12-07 |
| 485 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 keys[]=active_users · start_at · end_at 으로 POST /api/v1/admin/measures 호출 | 응답에 active_users 지표가 반환된다 | MDI-REQ-549 · API POST /api/v1/admin/measures 200 | MDI-FN-ADMIN-114 | 2026-12-07 |
| 935 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/measures 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-549 · API POST /api/v1/admin/measures 403 | MDI-FN-ADMIN-115 | 2026-12-07 |
| 486 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 keys[]=languages · start_at · end_at 으로 POST /api/v1/admin/dimensions 호출 | 응답에 languages 차원이 반환된다 | MDI-REQ-550 · API POST /api/v1/admin/dimensions 200 | MDI-FN-ADMIN-116 | 2026-12-07 |
| 936 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/dimensions 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-550 · API POST /api/v1/admin/dimensions 403 | MDI-FN-ADMIN-117 | 2026-12-07 |
| 487 | 정상 | N1 | 어드민 키 보유 | 어드민 키로 start_at · end_at · frequency=day 로 POST /api/v1/admin/retention 호출 | 가입 유지율 배열이 반환된다 | MDI-REQ-551 · API POST /api/v1/admin/retention 200 | MDI-FN-ADMIN-118 | 2026-12-07 |
| 937 | 예외 | E1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 POST /api/v1/admin/retention 호출 | 응답 코드가 403 으로 반환된다 | MDI-REQ-551 · API POST /api/v1/admin/retention 403 | MDI-FN-ADMIN-119 | 2026-12-07 |
| 488 | 정상 | N1 | 토큰 없음 | 공개 글 번호로 GET /api/v1/statuses/{id}/card 호출 | 응답 코드가 404 이고 본문이 JSON 이 아닌 HTML 로 반환된다 | MDI-REQ-552 | MDI-FN-STATUS-113 | 2026-12-07 |
| 489 | 정상 | N1 | 일반 회원 토큰 보유 | 일반 회원 토큰으로 GET /api/v1/timelines/direct 호출 | 응답 코드가 404 로 반환된다 | MDI-REQ-553 · API GET /api/v1/timelines/direct 200 · API GET /api/v1/timelines/direct 404 · 화면 검사 — 응답 코드 | MDI-FN-TL-021 | 2026-12-07 |
| 490 | 정상 | N1 | 토큰 없음 | GET /api/v1/search?q=a 호출 | 응답 코드가 404 이고 본문이 JSON 이 아닌 HTML 로 반환된다 | MDI-REQ-554 | MDI-FN-SEARCH-039 | 2026-12-07 |
| 491 | 정상 | N1 | 일반 회원 토큰 보유 | POST /api/v1/notifications/dismiss 호출 | 응답 코드가 404 이고 본문이 JSON 이 아닌 HTML 로 반환된다 | MDI-REQ-555 | MDI-FN-NOTI-060 | 2026-12-07 |
| 492 | 정상 | N1 | 일반 회원 토큰 보유 | GET /api/v2_alpha/notifications 호출 | 응답 코드가 404 이고 본문이 JSON 이 아닌 HTML 로 반환된다 | MDI-REQ-556 | MDI-FN-NOTI-061 | 2026-12-07 |
| 493 | 정상 | N1 | 토큰 없음 | GET /api/proofs 호출 | 응답 코드가 404 이고 본문이 JSON 이 아닌 HTML 로 반환된다 | MDI-REQ-557 | MDI-FN-COMMON-073 | 2026-12-07 |

## 제외

| 요구 | 종류 | 사유 |
|------|------|------|
| MDI-REQ-023 | 테스트 가치 없음 | 겪는 것 없음 — 모든 사용자 API 케이스가 이 헤더로 토큰을 보내 따로 확인할 결과가 없다 |
| MDI-REQ-034 | 환경 한계 | 시계 넘기기 — 토큰이 만료되지 않아(MDI-REQ-021) 만료된 토큰을 만들 수 없다 |
| MDI-REQ-078 | 환경 한계 | 바깥 서비스 — 원격 서버 · 저장소 장애를 일부러 낼 수 없다 |
| MDI-REQ-100 | 환경 한계 | 호출 한도 채우기 — 글 작성 · 수정 · 부스트 한도(3시간 300회)는 테스트 계정에 풀려 있어 채울 수 없다 |
| MDI-REQ-101 | 환경 한계 | 호출 한도 채우기 — 팔로우 한도(24시간 400회)는 테스트 계정에 풀려 있어 채울 수 없다 |
| MDI-REQ-102 | 환경 한계 | 호출 한도 채우기 — 신고 한도(24시간 400회)는 테스트 계정에 풀려 있어 채울 수 없다 |
| MDI-REQ-104 | 환경 한계 | 호출 한도 채우기 — 글 작성 · 팔로우 · 신고 한도는 테스트 계정에 풀려 있어 초과 응답을 낼 수 없다 |
| MDI-REQ-190 | 환경 한계 | 호출 한도 채우기 — 팔로우 한도(24시간 400회)는 테스트 계정에 풀려 있어 채울 수 없다 |
| MDI-REQ-191 | 환경 한계 | 호출 한도 채우기 — 팔로잉 7,500명을 채우려면 팔로우할 계정이 7,500개 있어야 하는데 서버에 없다 |
| MDI-REQ-268 | 환경 한계 | 호출 한도 채우기 — 글 쓰기 한도(3시간 300회)는 테스트 계정에 풀려 있어 채울 수 없다. 삭제 한도(30분 30회)는 MDI-REQ-097 의 케이스가 확인한다 |
| MDI-REQ-286 | 환경 한계 | 바깥 서비스 — 썸네일 처리 실패를 일부러 낼 수 없다 |
| MDI-REQ-288 | 환경 한계 | 바깥 서비스 — 처리에 실패한 미디어를 일부러 만들 수 없다 |
| MDI-REQ-310 | 환경 한계 | 서버 전체 초기화 — 공개 타임라인을 비공개로 바꾸려면 서버 설정을 바꿔야 한다 |
| MDI-REQ-311 | 환경 한계 | 앱 응답 늦추기 — 마커 충돌은 동시 갱신이 서버 안에서 겹칠 때만 나 일부러 낼 수 없다 |
| MDI-REQ-367 | 환경 한계 | 호출 한도 채우기 — 태그 팔로우가 같이 쓰는 팔로우 한도(24시간 400회)는 테스트 계정에 풀려 있어 채울 수 없다 |
| MDI-REQ-413 | 환경 한계 | 호출 한도 채우기 — 신고 한도(하루 400건)는 테스트 계정에 풀려 있어 채울 수 없다 |
| MDI-REQ-462 | 테스트 가치 없음 | 겪는 것 없음 — 시간 · 운영 설정에 따라 바뀌는 값을 기대값으로 고정하지 말라는 작성 지침이라 확인할 동작이 없다 |
| API DELETE /api/v1/admin/accounts/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API DELETE /api/v1/admin/accounts/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/admin/canonical_email_blocks/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API DELETE /api/v1/admin/canonical_email_blocks/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/admin/domain_allows/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API DELETE /api/v1/admin/domain_allows/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/admin/domain_blocks/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API DELETE /api/v1/admin/domain_blocks/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/admin/email_domain_blocks/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API DELETE /api/v1/admin/email_domain_blocks/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/admin/ip_blocks/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API DELETE /api/v1/admin/ip_blocks/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/announcements/{id}/reactions/{name} 400 | 만들 수 없는 응답 | 반응 이름 오류를 400 으로 정한 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/announcements/{id}/reactions/{name} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/collections/{collection_id}/items/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/collections/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/conversations/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/domain_blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/domain_blocks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/featured_tags/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/filters/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/lists/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/lists/{id}/accounts 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/profile/avatar 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/profile/avatar 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/profile/header 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/profile/header 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/push/subscription 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/push/subscription 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/scheduled_statuses/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/statuses/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v1/suggestions/{account_id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v2/filters/keywords/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v2/filters/statuses/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API DELETE /api/v2/filters/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /.well-known/oauth-authorization-server 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /.well-known/oauth-authorization-server 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /.well-known/oauth-authorization-server 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/oembed 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/oembed 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/familiar_followers 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/familiar_followers 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/lookup 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/relationships 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/relationships 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/search 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/search 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/verify_credentials 403 | 만들 수 없는 응답 | 이 API 의 403 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/verify_credentials 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/verify_credentials 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{account_id}/collections 404 | 만들 수 없는 응답 | 볼 수 없는 경우도 200 빈 목록이라(MDI-REQ-426) 404 를 낼 조건이 없다 |
| API GET /api/v1/accounts/{account_id}/collections 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{account_id}/in_collections 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id} 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id}/endorsements 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id}/endorsements 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id}/featured_tags 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id}/featured_tags 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id}/followers 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id}/followers 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id}/following 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id}/following 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id}/identity_proofs 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id}/lists 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/accounts/{id}/statuses 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/accounts 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/accounts 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/accounts 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/accounts/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/accounts/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/canonical_email_blocks 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/canonical_email_blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/canonical_email_blocks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/canonical_email_blocks/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/canonical_email_blocks/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/domain_allows 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/domain_allows 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/domain_allows 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/domain_allows/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/domain_allows/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/domain_blocks 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/domain_blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/domain_blocks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/domain_blocks/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/domain_blocks/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/email_domain_blocks 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/email_domain_blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/email_domain_blocks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/email_domain_blocks/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/email_domain_blocks/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/ip_blocks 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/ip_blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/ip_blocks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/ip_blocks/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/ip_blocks/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/reports 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/reports 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/reports 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/reports/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/reports/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/trends/links 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/trends/links 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/trends/links 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/trends/statuses 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/trends/statuses 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/trends/statuses 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/trends/tags 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/admin/trends/tags 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/admin/trends/tags 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/announcements 401 | 만들 수 없는 응답 | 범위 검사 없이 사용자만 보는 API 라 토큰 없이는 422(MDI-REQ-036)이고 401 을 낼 조건이 없다 |
| API GET /api/v1/announcements 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/annual_reports 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/annual_reports 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/annual_reports/{year} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/annual_reports/{year}/state 404 | 만들 수 없는 응답 | 결산 상태는 해마다 state 로 돌려줘(MDI-REQ-138) 404 를 낼 조건이 없다 |
| API GET /api/v1/annual_reports/{year}/state 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/apps/verify_credentials 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/apps/verify_credentials 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/blocks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/bookmarks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/bookmarks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/collections/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/conversations 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/conversations 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/custom_emojis 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/custom_emojis 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/custom_emojis 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/directory 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/directory 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/directory 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/domain_blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/domain_blocks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/endorsements 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/endorsements 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/favourites 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/favourites 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/featured_tags 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/featured_tags 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/featured_tags/suggestions 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/featured_tags/suggestions 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/filters 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/filters 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/filters/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/follow_requests 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/follow_requests 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/followed_tags 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/followed_tags 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/activity 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/activity 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/activity 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/domain_blocks 200 | 만들 수 없는 응답 | 도메인 차단 공개가 꺼진 서버라(MDI-REQ-458) 200 을 낼 조건이 없다 |
| API GET /api/v1/instance/domain_blocks 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/domain_blocks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/extended_description 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/extended_description 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/extended_description 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/peers 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/peers 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/peers 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/privacy_policy 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/privacy_policy 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/privacy_policy 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/rules 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/rules 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/rules 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/terms_of_service 404 | 만들 수 없는 응답 | 약관이 게시된 서버라(MDI-REQ-452) 404 를 낼 조건이 없다 |
| API GET /api/v1/instance/terms_of_service 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/terms_of_service 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/terms_of_service/{date} 200 | 만들 수 없는 응답 | 약관을 등록하지 않은 서버라(MDI-REQ-453) 200 을 낼 조건이 없다 |
| API GET /api/v1/instance/terms_of_service/{date} 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/terms_of_service/{date} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/translation_languages 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/translation_languages 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/instance/translation_languages 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/lists 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/lists 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/lists/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/lists/{id}/accounts 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/markers 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/markers 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/media/{id} 422 | 만들 수 없는 응답 | 처리에 실패한 미디어(MDI-REQ-288)를 일부러 만들 수 없다 |
| API GET /api/v1/mutes 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/mutes 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/notifications 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/notifications 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/notifications/requests 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/notifications/requests 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/notifications/requests/merged 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/notifications/requests/merged 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/notifications/requests/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/notifications/unread_count 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/notifications/unread_count 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/notifications/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/polls/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/preferences 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/preferences 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/profile 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/profile 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/push/subscription 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/scheduled_statuses 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/scheduled_statuses 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/scheduled_statuses/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/statuses 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/statuses/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/statuses/{id}/context 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/statuses/{id}/favourited_by 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/statuses/{id}/history 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/statuses/{id}/quotes 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/statuses/{id}/reblogged_by 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/statuses/{id}/source 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/direct 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/direct 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/hashtag 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/hashtag 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/hashtag/local 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/hashtag/local 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/health 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/health 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/health 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/list 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/list 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/public 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/public 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/public/local 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/public/local 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/public/remote 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/public/remote 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/user 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/user 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/user/notification 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/streaming/user/notification 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/suggestions 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/suggestions 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/tags/{name} 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/tags/{name} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/timelines/direct 401 | 만들 수 없는 응답 | 이 서버에 없는 경로라(MDI-REQ-553) 늘 404 로 돌아온다 |
| API GET /api/v1/timelines/direct 422 | 만들 수 없는 응답 | 이 서버에 없는 경로라(MDI-REQ-553) 늘 404 로 돌아온다 |
| API GET /api/v1/timelines/home 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/timelines/home 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/timelines/link 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/timelines/list/{list_id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/timelines/public 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/timelines/public 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/timelines/tag/{hashtag} 404 | 만들 수 없는 응답 | 해시태그 타임라인은 없는 이름을 404 로 돌려준다는 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/timelines/tag/{hashtag} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/trends/links 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/trends/links 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/trends/links 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/trends/statuses 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/trends/statuses 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/trends/statuses 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/trends/tags 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/trends/tags 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v1/trends/tags 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v1_alpha/async_refreshes/{id} 200 | 만들 수 없는 응답 | 비동기 갱신 번호는 결산 생성 202 응답 헤더로만 오는데(MDI-REQ-143) 올해 결산이 이미 있어 202 를 낼 수 없다 |
| API GET /api/v1_alpha/async_refreshes/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/admin/accounts 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API GET /api/v2/admin/accounts 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/admin/accounts 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/filters 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/filters 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/filters/keywords/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/filters/statuses/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/filters/{filter_id}/keywords 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/filters/{filter_id}/statuses 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/filters/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/instance 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/instance 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/instance 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/notifications 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/notifications 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/notifications/policy 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/notifications/policy 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/notifications/unread_count 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/notifications/unread_count 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/notifications/{group_key} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/notifications/{group_key}/accounts 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/search 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/search 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/suggestions 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /api/v2/suggestions 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /health 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API GET /health 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /health 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /oauth/authorize 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /oauth/authorize 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API GET /oauth/userinfo 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API GET /oauth/userinfo 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API PATCH /api/v1/accounts/update_credentials 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API PATCH /api/v1/profile 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API PATCH /api/v1/profile 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API PATCH /api/v2/notifications/policy 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API PATCH /api/v2/notifications/policy 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/block 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/endorse 403 | 만들 수 없는 응답 | 이 API 의 403 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/endorse 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/follow 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/mute 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/note 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/pin 403 | 만들 수 없는 응답 | 이 API 의 403 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/pin 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/remove_from_followers 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/unblock 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/unendorse 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/unfollow 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/unmute 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/accounts/{id}/unpin 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/accounts/{id}/action 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/accounts/{id}/action 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/accounts/{id}/approve 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/accounts/{id}/approve 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/accounts/{id}/enable 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/accounts/{id}/enable 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/accounts/{id}/reject 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/accounts/{id}/reject 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/accounts/{id}/unsensitive 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/accounts/{id}/unsensitive 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/accounts/{id}/unsilence 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/accounts/{id}/unsilence 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/accounts/{id}/unsuspend 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/accounts/{id}/unsuspend 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/canonical_email_blocks 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/canonical_email_blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/canonical_email_blocks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/canonical_email_blocks/test 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/canonical_email_blocks/test 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/canonical_email_blocks/test 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/dimensions 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/dimensions 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/dimensions 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/domain_allows 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/domain_allows 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/domain_allows 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/domain_blocks 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/domain_blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/email_domain_blocks 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/email_domain_blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/email_domain_blocks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/ip_blocks 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/ip_blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/measures 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/measures 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/measures 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/reports/{id}/assign_to_self 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/reports/{id}/assign_to_self 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/reports/{id}/reopen 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/reports/{id}/reopen 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/reports/{id}/resolve 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/reports/{id}/resolve 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/reports/{id}/unassign 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/reports/{id}/unassign 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/retention 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API POST /api/v1/admin/retention 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/admin/retention 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/announcements/{id}/dismiss 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/annual_reports/{year}/generate 404 | 만들 수 없는 응답 | 기간 밖 해와 이미 만든 해는 200 {} 라(MDI-REQ-141) 404 를 낼 조건이 없다 |
| API POST /api/v1/annual_reports/{year}/generate 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/annual_reports/{year}/read 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/apps 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/apps 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/collections 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/collections/{collection_id}/items/{id}/revoke 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/conversations/{id}/read 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/domain_blocks 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/domain_blocks 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/emails/confirmations 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/emails/confirmations 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/featured_tags 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/filters 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/follow_requests/{account_id}/authorize 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/follow_requests/{account_id}/reject 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/lists 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/markers 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/markers 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/media 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/notifications/clear 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/notifications/clear 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/notifications/requests/accept 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/notifications/requests/accept 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/notifications/requests/dismiss 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/notifications/requests/dismiss 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/notifications/requests/{id}/accept 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/notifications/requests/{id}/dismiss 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/notifications/{id}/dismiss 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/push/subscription 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/push/subscription 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/bookmark 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/favourite 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/mute 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/quotes/{quoting_status_id}/revoke 403 | 만들 수 없는 응답 | 이 API 의 403 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/quotes/{quoting_status_id}/revoke 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/reblog 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/translate 200 | 만들 수 없는 응답 | 번역이 꺼진 서버라(MDI-REQ-224) 번역 성공을 낼 조건이 없다 |
| API POST /api/v1/statuses/{id}/translate 403 | 만들 수 없는 응답 | 번역이 꺼진 서버라(MDI-REQ-224) 번역 거절을 낼 조건이 없다 |
| API POST /api/v1/statuses/{id}/translate 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/unbookmark 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/unfavourite 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/unmute 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/unpin 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/statuses/{id}/unreblog 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/tags/{id}/feature 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/tags/{id}/unfeature 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/tags/{name}/follow 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v1/tags/{name}/unfollow 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v2/filters 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v2/filters/{filter_id}/statuses 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /api/v2/media 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /api/v2/notifications/{group_key}/dismiss 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /oauth/revoke 401 | 만들 수 없는 응답 | 토큰을 보지 않는 공개 API 라 401 을 낼 조건이 문서 · 기획서에 없다 |
| API POST /oauth/revoke 403 | 만들 수 없는 응답 | 이 API 의 403 조건이 문서 · 기획서에 없다 |
| API POST /oauth/revoke 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /oauth/revoke 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API POST /oauth/token 404 | 만들 수 없는 응답 | 경로에 번호가 없어 없는 대상을 가리킬 조건이 문서 · 기획서에 없다 |
| API POST /oauth/token 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API PUT /api/v1/admin/domain_blocks/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API PUT /api/v1/admin/domain_blocks/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API PUT /api/v1/admin/ip_blocks/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API PUT /api/v1/admin/ip_blocks/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API PUT /api/v1/admin/reports/{id} 401 | 만들 수 없는 응답 | 관리 API 는 토큰 검사보다 관리 권한 검사가 먼저라 토큰 없이도 403(MDI-REQ-040)이고 401 을 낼 조건이 없다 |
| API PUT /api/v1/admin/reports/{id} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API PUT /api/v1/announcements/{id}/reactions/{name} 400 | 만들 수 없는 응답 | 반응 이름 오류를 400 으로 정한 조건이 문서 · 기획서에 없다 |
| API PUT /api/v1/announcements/{id}/reactions/{name} 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API PUT /api/v1/push/subscription 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
| API PUT /api/v1/statuses/{id}/interaction_policy 422 | 만들 수 없는 응답 | 422 를 내는 검증 조건이 문서 · 기획서에 없다 |
