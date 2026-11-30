-- The guest quota fingerprint is signed by the server. Do not let anonymous
-- clients call this SECURITY DEFINER RPC with arbitrary fingerprints.
revoke all on function public.consume_nerdlyy_guest_ai_quota(text)
  from public, anon, authenticated;
grant execute on function public.consume_nerdlyy_guest_ai_quota(text)
  to service_role;
