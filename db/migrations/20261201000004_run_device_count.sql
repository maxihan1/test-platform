-- 정식 실행의 멀티 디바이스 칸 — 고른 디바이스 대수와 멀티 디바이스 케이스의 둘째 디바이스 (docs/spec/공통/4-데이터모델.md "멀티 디바이스 칸" · 도메인/실행 §3.2 "멀티 디바이스 실행")

-- migrate:up

-- 실행을 만들 때 고른 대수를 박제한다. 옛 실행은 한 대씩 돌아 1 이다. devices 가 아니다 — 실행 목록 응답의 devices(디바이스 모델 목록)와 부딪힌다
ALTER TABLE test_run ADD COLUMN device_count SMALLINT NOT NULL DEFAULT 1 CHECK (device_count BETWEEN 1 AND 20);
-- 멀티 디바이스 케이스(devices: 2)의 둘째 디바이스. run_item.device 와 같은 모양이고 그 밖의 줄은 NULL
ALTER TABLE run_item ADD COLUMN device2 JSONB CHECK (device2 IS NULL OR jsonb_typeof(device2) = 'object');

-- migrate:down

ALTER TABLE run_item DROP COLUMN IF EXISTS device2;
ALTER TABLE test_run DROP COLUMN IF EXISTS device_count;
