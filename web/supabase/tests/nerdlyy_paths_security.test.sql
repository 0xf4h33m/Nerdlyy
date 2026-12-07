begin;
select plan(14);

select has_table('public','nerdlyy_learning_paths','Learning paths table exists');
select has_table('public','nerdlyy_learning_path_events','Path event journal exists');
select ok((select relrowsecurity from pg_class where oid='public.nerdlyy_learning_paths'::regclass),'RLS is enabled on learning paths');
select ok((select relrowsecurity from pg_class where oid='public.nerdlyy_learning_path_events'::regclass),'RLS is enabled on path events');
select ok(has_table_privilege('authenticated','public.nerdlyy_learning_paths','SELECT'),'Learners can read their own paths through RLS');
select ok(not has_table_privilege('authenticated','public.nerdlyy_learning_paths','INSERT'),'Path creation is server-authoritative; clients cannot insert path rows');
select ok(not has_table_privilege('authenticated','public.nerdlyy_learning_paths','UPDATE'),'Clients cannot directly overwrite authoritative path state');
select ok(not has_table_privilege('authenticated','public.nerdlyy_learning_paths','DELETE'),'Clients cannot directly delete path state');
select ok(not has_table_privilege('authenticated','public.nerdlyy_learning_path_events','INSERT'),'Clients cannot forge path events');
select ok(not has_function_privilege('authenticated','public.save_nerdlyy_path_roadmap(uuid,uuid,bigint,integer,jsonb,jsonb,jsonb)','EXECUTE'),'Clients cannot directly publish AI roadmaps');
select ok(not has_function_privilege('authenticated','public.commit_nerdlyy_path_checkpoint(uuid,uuid,bigint,text,text,jsonb)','EXECUTE'),'Clients cannot directly write authoritative checkpoints');
select ok(has_function_privilege('service_role','public.commit_nerdlyy_path_checkpoint(uuid,uuid,bigint,text,text,jsonb)','EXECUTE'),'Only the trusted server role can commit path checkpoints');
select ok(not has_function_privilege('authenticated','public.update_nerdlyy_path_goal(uuid,uuid,bigint,text,text,integer,text)','EXECUTE'),'Clients cannot bypass the validated goal-update endpoint');
select ok(not has_function_privilege('authenticated','public.complete_nerdlyy_learning_path(uuid,uuid,bigint,text,jsonb)','EXECUTE'),'Clients cannot award themselves goal completion');

select * from finish();
rollback;
