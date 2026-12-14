-- Ephemeral invites and an idempotent, non-spendable social ledger.
-- Nicknames, room IDs and public handles are not account credentials.
create table bba_private.party_profiles (
  pid text primary key references bba_private.players(pid) on delete cascade,
  handle uuid unique not null default gen_random_uuid(),
  referred_by uuid references bba_private.party_profiles(handle) on delete set null,
  qualified_at timestamptz,
  last_create timestamptz,
  last_call timestamptz, calls int default 0
);
create index party_invites on bba_private.party_profiles(referred_by,qualified_at);
create table bba_private.party_store (
  code text primary key check (code ~ '^[A-Z2-9]{9}$'),
  rev bigint not null default 1, state jsonb not null,
  expires_at timestamptz not null
);
create index party_expiry on bba_private.party_store(expires_at);
alter table bba_private.party_profiles enable row level security;
alter table bba_private.party_store enable row level security;
revoke all on bba_private.party_profiles,bba_private.party_store from public,anon,authenticated;

-- Reuse the arcade's existing account / guest verification. Never accept a public
-- handle as proof. Only the caller's profile and cosmetic progress are returned.
create function public.bba_party_identity(p_body jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare p bba_private.players; u bba_private.party_profiles; n int;
begin
  if octet_length(p_body::text)>1024 then raise exception 'Bad profile'; end if;
  p:=bba_private.authorized_player(p_body);
  insert into bba_private.party_profiles(pid) values(p.pid) on conflict do nothing;
  update bba_private.party_profiles set
    calls=case when last_call is null or last_call<now()-interval '10 seconds' then 1 else calls+1 end,
    last_call=case when last_call is null or last_call<now()-interval '10 seconds' then now() else last_call end
    where pid=p.pid returning * into u;
  if u.calls>40 then raise exception 'Slow down'; end if;
  select count(*) into n from bba_private.party_profiles where referred_by=u.handle and qualified_at is not null;
  return jsonb_build_object('id',u.handle,'name',p.name,'friends',n,
    'points',25*(n+(u.qualified_at is not null and u.referred_by is not null)::int));
end $$;
revoke all on function public.bba_party_identity(jsonb) from public;
grant execute on function public.bba_party_identity(jsonb) to anon,authenticated;

-- Service-only persistence. The edge referee authorizes every transition. A
-- revision conflict requires re-reading and applying the command again.
create function public.bba_party_store(p_code text,p_actor uuid,p_rev bigint default null,
  p_state jsonb default null,p_ref uuid default null,p_finish uuid[] default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare r bba_private.party_store; u uuid; ref uuid;
begin
  if p_state is null then
    select * into r from bba_private.party_store where code=p_code and expires_at>now();
    if not found then return null; end if;
    return jsonb_build_object('rev',r.rev,'state',r.state);
  end if;
  if octet_length(p_state::text)>96000 then raise exception 'Room too large'; end if;
  if p_rev=0 then
    update bba_private.party_profiles set last_create=now() where handle=p_actor
      and (last_create is null or last_create<now()-interval '4 seconds');
    if not found then raise exception 'Please wait a few seconds'; end if;
    delete from bba_private.party_store where code in
      (select code from bba_private.party_store where expires_at<=now() limit 100);
    insert into bba_private.party_store(code,state,expires_at)
      values(p_code,p_state,now()+case when p_state->>'type'='room' then interval '24 hours' else interval '7 days' end)
      returning * into r;
  else
    update bba_private.party_store set state=p_state,rev=rev+1
      where code=p_code and rev=p_rev and expires_at>now() returning * into r;
    if not found then return null; end if;
  end if;
  -- First attribution only, for a new profile invited by an older profile.
  if p_ref is not null and p_ref<>p_actor then
    update bba_private.party_profiles a set referred_by=p_ref
      from bba_private.players guest,bba_private.party_profiles inviter,bba_private.players owner
      where a.handle=p_actor and a.referred_by is null and a.qualified_at is null
      and guest.pid=a.pid and guest.created_at>now()-interval '24 hours'
      and inviter.handle=p_ref and owner.pid=inviter.pid and owner.created_at<guest.created_at;
  end if;
  for u in select distinct x from unnest(p_finish) x order by x loop
    select referred_by into ref from bba_private.party_profiles where handle=u and qualified_at is null for update;
    if not found then continue; end if;
    if ref is not null then
      perform pg_advisory_xact_lock(hashtextextended(ref::text,19));
      if (select count(*) from bba_private.party_profiles where referred_by=ref and qualified_at>now()-interval '24 hours')>=10 then
        ref:=null;
      end if;
    end if;
    update bba_private.party_profiles set qualified_at=now(),referred_by=ref where handle=u;
  end loop;
  return jsonb_build_object('rev',r.rev);
end $$;
revoke all on function public.bba_party_store(text,uuid,bigint,jsonb,uuid,uuid[]) from public,anon,authenticated;
grant execute on function public.bba_party_store(text,uuid,bigint,jsonb,uuid,uuid[]) to service_role;
