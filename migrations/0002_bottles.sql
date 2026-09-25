create table if not exists bottles (
  id text primary key,
  body text not null,
  pen_name text not null default '',
  drift_key text not null,
  created_at timestamptz not null default now()
);

create index if not exists bottles_drift_idx on bottles (drift_key, created_at desc);

create table if not exists finds (
  id text primary key,
  bottle_id text not null references bottles (id),
  drift_key text not null,
  created_at timestamptz not null default now(),
  unique (bottle_id, drift_key)
);

create index if not exists finds_drift_idx on finds (drift_key, created_at desc);

insert into bottles (id, body, pen_name, drift_key, created_at)
values
  (
    'seed-shore-1',
    'لا أعرف من سيقرأ هذا. إن كان يومك ثقيلاً، فالزجاجة لا تطلب منك شيئاً. اجلس قليلاً، ثم أرسل واحدة لغيرك.',
    'مسافر',
    'horizon',
    now() - interval '4 days'
  ),
  (
    'seed-shore-2',
    'كتبت هذا على عجل قبل أن أغيّر رأيي. بعض الجمل تموت إن انتظرت الشجاعة.',
    'نافذة',
    'horizon',
    now() - interval '3 days'
  ),
  (
    'seed-shore-3',
    'إذا كنت تبحث عن ردّ، فلن تجده هنا. اكتب رسالة جديدة. هكذا يعمل هذا البحر: كل شخص يرمي زجاجته لمن يليه.',
    'الشاطئ',
    'horizon',
    now() - interval '2 days'
  ),
  (
    'seed-shore-4',
    'مررت بالكورنيش وذكّرني الضوء بشخص لا أستطيع مراسلته. فوضعت الضوء في زجاجة.',
    'آخر الليل',
    'horizon',
    now() - interval '26 hours'
  ),
  (
    'seed-shore-5',
    'This is not a reply. It is a letter that needed somewhere to go. If you are reading it, you are the somewhere.',
    'night walk',
    'horizon',
    now() - interval '18 hours'
  ),
  (
    'seed-shore-6',
    'Be gentle with the next person you write to. They will not know it was you, and that is the point.',
    'unsigned',
    'horizon',
    now() - interval '5 hours'
  )
on conflict (id) do nothing;
