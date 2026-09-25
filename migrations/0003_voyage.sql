alter table bottles add column if not exists lang text not null default 'ar';
alter table bottles add column if not exists voyage_id text;
alter table bottles add column if not exists prev_id text;
alter table bottles add column if not exists hidden boolean not null default false;

update bottles set voyage_id = id where voyage_id is null;
update bottles set lang = 'en' where id in ('seed-shore-5', 'seed-shore-6');

create index if not exists bottles_voyage_idx on bottles (voyage_id, created_at);
create index if not exists bottles_open_idx on bottles (hidden, lang);

create table if not exists reports (
  id text primary key,
  bottle_id text not null references bottles (id),
  drift_key text not null,
  created_at timestamptz not null default now(),
  unique (bottle_id, drift_key)
);

create index if not exists reports_drift_idx on reports (drift_key, created_at desc);
