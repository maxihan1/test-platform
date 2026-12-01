-- 정식 실행 창에서 선택한 Device VISION 디바이스(serial) — 실행은 이 디바이스들만 할당하고 다시 실행 창이 미리 선택한다 (docs/spec/공통/4-데이터모델.md "멀티 디바이스 칸" · 도메인/실행 §3.2 "멀티 디바이스 실행")

-- migrate:up

-- 비면 선택하지 않은 실행이다 — 지금처럼 비어 있는 디바이스를 할당한다. 옛 실행도 비어 있다. 상한은 device_count 와 같은 20
ALTER TABLE test_run ADD COLUMN device_serials TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(device_serials) <= 20);

-- migrate:down

ALTER TABLE test_run DROP COLUMN IF EXISTS device_serials;
