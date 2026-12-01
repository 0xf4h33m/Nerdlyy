-- Restore schema traversal for authenticated callers of the deliberately
-- exposed SECURITY INVOKER wrappers in public. Individual private functions
-- remain protected by their explicit EXECUTE grants; do not grant function
-- execution broadly here.
grant usage on schema private to authenticated;
