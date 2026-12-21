-- Rode este arquivo inteiro no SQL Editor do Supabase (botão Run).

create table pessoas (
  id bigint generated always as identity primary key,
  nome text not null,
  cong text not null default 'Sem congregação',
  tel text not null default '',
  tam text not null default 'M',
  st text not null default 'duv' check (st in ('conf','duv','des')),
  ent boolean not null default false,
  entd date,
  sec boolean not null default false,
  criado timestamptz not null default now()
);

create table pagamentos (
  id bigint generated always as identity primary key,
  pessoa_id bigint not null references pessoas(id) on delete cascade,
  d date not null default current_date,
  v numeric(10,2) not null check (v > 0)
);

create table ensaios (
  id bigint generated always as identity primary key,
  data date not null
);

create table presencas (
  ensaio_id bigint not null references ensaios(id) on delete cascade,
  pessoa_id bigint not null references pessoas(id) on delete cascade,
  primary key (ensaio_id, pessoa_id)
);

-- Segurança: só usuários logados leem e mexem
alter table pessoas    enable row level security;
alter table pagamentos enable row level security;
alter table ensaios    enable row level security;
alter table presencas  enable row level security;

create policy "logados" on pessoas    for all to authenticated using (true) with check (true);
create policy "logados" on pagamentos for all to authenticated using (true) with check (true);
create policy "logados" on ensaios    for all to authenticated using (true) with check (true);
create policy "logados" on presencas  for all to authenticated using (true) with check (true);

grant select, insert, update, delete on pessoas, pagamentos, ensaios, presencas to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Atualização em tempo real entre os aparelhos
alter publication supabase_realtime add table pessoas, pagamentos, ensaios, presencas;
