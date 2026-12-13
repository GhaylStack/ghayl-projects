-- Fail the API start if the runtime can own DDL, change history, or administer the cluster.
DO $checks$
BEGIN
    IF has_database_privilege('projects_app',current_database(),'CREATE,TEMPORARY')
       OR EXISTS (SELECT FROM pg_namespace WHERE nspname NOT LIKE 'pg_%'
          AND has_schema_privilege('projects_app',oid,'CREATE'))
       OR EXISTS (SELECT FROM pg_roles WHERE rolname IN ('projects_app','projects_migrator')
          AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))
       OR has_table_privilege('projects_app','public."__EFMigrationsHistory"','INSERT,UPDATE,DELETE,TRUNCATE')
       OR has_table_privilege('projects_app','hangfire.schema','INSERT,UPDATE,DELETE,TRUNCATE')
       OR has_table_privilege('projects_app','projects."Changes"','UPDATE,DELETE,TRUNCATE')
       OR has_table_privilege('projects_app','audit."AuditRecords"','UPDATE,TRUNCATE')
       OR NOT has_table_privilege('projects_app','projects."Workspaces"','UPDATE')
       OR NOT has_table_privilege('projects_app','hangfire.job','INSERT')
       OR NOT has_table_privilege('projects_app','tenant."Tenants"','INSERT')
    THEN
        RAISE EXCEPTION 'Unexpected database role policy. Review ownership, memberships and grants.';
    END IF;
END
$checks$;
