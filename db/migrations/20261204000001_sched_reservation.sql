-- 정기 실행 디바이스 예약 — 세트의 예약할 디바이스 · 길이와 날짜 · 디바이스마다 Device VISION 예약 하나 (docs/spec/공통/4-데이터모델.md "정기 실행 표" · 도메인/정기실행 §3.16 "디바이스 예약" · DRS-F2-03)

-- migrate:up

-- 둘 다 NULL 이면 예약하지 않는다(웹 · API 세트 · 리포트 일정 · 이 기능 전에 만든 세트)
ALTER TABLE sched_set ADD COLUMN device_serials TEXT[];
ALTER TABLE sched_set ADD COLUMN reserve_minutes SMALLINT CHECK (reserve_minutes BETWEEN 30 AND 240 AND reserve_minutes % 30 = 0);
ALTER TABLE sched_set ADD CONSTRAINT sched_set_reserve_pair CHECK ((device_serials IS NULL) = (reserve_minutes IS NULL));
ALTER TABLE sched_set ADD CONSTRAINT sched_set_device_count CHECK (device_serials IS NULL OR cardinality(device_serials) BETWEEN 1 AND 20);

-- 번호표는 'sched-' || id 라 admin 을 다시 켜도 같은 값이다. 취소한 뒤 다시 예약할 때도 같은 줄을 UPDATE 한다
CREATE TABLE sched_reservation (
  id          BIGSERIAL   PRIMARY KEY,
  set_id      BIGINT      NOT NULL REFERENCES sched_set(id) ON DELETE CASCADE,
  planned_on  DATE        NOT NULL,
  serial      TEXT        NOT NULL,
  starts_at   TIMESTAMPTZ NOT NULL,
  minutes     SMALLINT    NOT NULL,
  vision_id   TEXT,
  state       TEXT        NOT NULL CHECK (state IN ('OK', 'FAILED', 'CANCELLED')),
  reason      TEXT,
  tried_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (set_id, planned_on, serial)
);

-- migrate:down

DROP TABLE IF EXISTS sched_reservation;
ALTER TABLE sched_set DROP CONSTRAINT IF EXISTS sched_set_device_count;
ALTER TABLE sched_set DROP CONSTRAINT IF EXISTS sched_set_reserve_pair;
ALTER TABLE sched_set DROP COLUMN IF EXISTS reserve_minutes;
ALTER TABLE sched_set DROP COLUMN IF EXISTS device_serials;
