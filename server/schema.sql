create table access (
  id boolean primary key default true check (id),
  salt text not null,
  hash text not null
);

create table failed_logins (
  at timestamptz not null default now()
);

create table devices (
  token_hash text primary key,
  created_at timestamptz not null default now()
);

create sequence records_revision;

create table records (
  kind text not null,
  id text not null,
  version integer not null,
  updated_at bigint not null,
  data jsonb not null,
  revision bigint not null unique,
  primary key (kind, id)
);
