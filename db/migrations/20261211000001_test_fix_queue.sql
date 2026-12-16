-- 테스트 수정 대기열 — bts_test_fix 에 대기 상태 QUEUED 를 더한다. 정각 묶기가 애플리케이션마다 대기 줄을 작성 하나로 묶는다 (공통/4-데이터모델 "테스트 수정은 대기열을 거친다" · 도메인/BTS §3.12 "테스트 수정 묶음" · TFB-F1)
-- grafana_ro 에 아무것도 주지 않는다 — 화면 응답이 읽고 어느 패널도 안 읽는다

-- migrate:up

ALTER TABLE bts_test_fix DROP CONSTRAINT bts_test_fix_state_check;
ALTER TABLE bts_test_fix ADD CONSTRAINT bts_test_fix_state_check CHECK (state IN ('QUEUED', 'FIXING', 'WAIT_MERGE', 'RERUNNING', 'PASSED', 'FAILED', 'GAVE_UP', 'FLAKY'));
ALTER TABLE bts_test_fix ALTER COLUMN state SET DEFAULT 'QUEUED';
-- 같은 테스트 · 대상 서버에 실행 중인 줄은 하나다. 대기 줄도 든다
DROP INDEX bts_test_fix_service_id_tc_id_env_idx;   -- 처음 색인(20261111000002)은 이름 없이 만들어 Postgres 가 붙인 이름이다
CREATE UNIQUE INDEX ON bts_test_fix (service_id, tc_id, env) WHERE state IN ('QUEUED', 'FIXING', 'WAIT_MERGE', 'RERUNNING');
-- 정각 묶기가 애플리케이션마다 대기 줄을 읽는다
CREATE INDEX ON bts_test_fix (service_id, created_at) WHERE state = 'QUEUED';

-- migrate:down

UPDATE bts_test_fix SET state = 'GAVE_UP', reason = '대기열을 걷었어요', updated_at = now() WHERE state = 'QUEUED';
DROP INDEX bts_test_fix_service_id_created_at_idx;
DROP INDEX bts_test_fix_service_id_tc_id_env_idx;
CREATE UNIQUE INDEX ON bts_test_fix (service_id, tc_id, env) WHERE state IN ('FIXING', 'WAIT_MERGE', 'RERUNNING');
ALTER TABLE bts_test_fix ALTER COLUMN state SET DEFAULT 'FIXING';
ALTER TABLE bts_test_fix DROP CONSTRAINT bts_test_fix_state_check;
ALTER TABLE bts_test_fix ADD CONSTRAINT bts_test_fix_state_check CHECK (state IN ('FIXING', 'WAIT_MERGE', 'RERUNNING', 'PASSED', 'FAILED', 'GAVE_UP', 'FLAKY'));
