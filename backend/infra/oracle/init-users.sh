#!/usr/bin/env bash
# Ejecutado por gvenzl/oracle-xe desde /container-entrypoint-startdb.d/ en cada arranque.
# Envuelto en subshell para que sea seguro tanto si se ejecuta (-x) como si se hace source (.).
(
  set -euo pipefail

  export PATH="${ORACLE_HOME:-/opt/oracle/product/21c/dbhomeXE}/bin:$PATH"
  export NLS_LANG=AMERICAN_AMERICA.AL32UTF8

  for var in MS_CATALOGO_PASSWORD MS_AUTH_PASSWORD MS_CARRITO_PASSWORD MS_PEDIDO_PASSWORD MS_CONTACTO_PASSWORD; do
    if [[ -z "${!var:-}" ]]; then
      echo "ERROR: falta la variable de entorno obligatoria $var" >&2
      exit 1
    fi
  done

  echo "Inicializando esquemas MS_* en XEPDB1..."

  sqlplus -s / as sysdba <<SQL
WHENEVER SQLERROR EXIT SQL.SQLCODE
SET SERVEROUTPUT ON
SET VERIFY OFF
SET FEEDBACK OFF
SET DEFINE OFF
ALTER SESSION SET CONTAINER = XEPDB1;

DECLARE
    PROCEDURE ensure_user(p_user VARCHAR2, p_pass VARCHAR2) IS
        v_cnt NUMBER;
    BEGIN
        SELECT COUNT(*) INTO v_cnt FROM dba_users WHERE username = UPPER(p_user);
        IF v_cnt = 0 THEN
            EXECUTE IMMEDIATE 'CREATE USER ' || p_user || ' IDENTIFIED BY "' || p_pass
                || '" DEFAULT TABLESPACE USERS TEMPORARY TABLESPACE TEMP QUOTA 500M ON USERS';
            DBMS_OUTPUT.PUT_LINE('Usuario creado: ' || p_user);
        ELSE
            EXECUTE IMMEDIATE 'ALTER USER ' || p_user || ' IDENTIFIED BY "' || p_pass
                || '" DEFAULT TABLESPACE USERS TEMPORARY TABLESPACE TEMP QUOTA 500M ON USERS';
            DBMS_OUTPUT.PUT_LINE('Usuario actualizado: ' || p_user);
        END IF;
        EXECUTE IMMEDIATE 'GRANT CREATE SESSION, CREATE TABLE, CREATE TRIGGER TO ' || p_user;
    END;
BEGIN
    ensure_user('MS_CATALOGO', '${MS_CATALOGO_PASSWORD}');
    ensure_user('MS_AUTH',     '${MS_AUTH_PASSWORD}');
    ensure_user('MS_CARRITO',  '${MS_CARRITO_PASSWORD}');
    ensure_user('MS_PEDIDO',   '${MS_PEDIDO_PASSWORD}');
    ensure_user('MS_CONTACTO', '${MS_CONTACTO_PASSWORD}');
END;
/
EXIT;
SQL

  echo "Esquemas MS_* listos en XEPDB1."
)
