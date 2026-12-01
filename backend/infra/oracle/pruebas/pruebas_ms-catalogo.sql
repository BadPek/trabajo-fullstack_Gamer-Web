-- =====================================================================
-- ms-catalogo · pruebas aisladas de V1 y V2 en Oracle 21c
--
-- Ejecutar conectado como GZ_PRUEBA_BACKEND (esquema desechable), DESPUÉS
-- de haber ejecutado ahí V1__create_catalog_schema.sql y
-- V2__seed_catalog_products.sql.
--
-- No ejecutar en MS_CATALOGO. Los datos de prueba se revierten con ROLLBACK,
-- así que el script se puede repetir. Resultado esperado: "0 fallas".
-- =====================================================================

SET SERVEROUTPUT ON SIZE UNLIMITED

DECLARE
    v_ok     PLS_INTEGER := 0;
    v_fallas PLS_INTEGER := 0;
    v_n      NUMBER;
    v_txt    VARCHAR2(100);
    v_ts1    TIMESTAMP(6);
    v_ts2    TIMESTAMP(6);
    -- Identificadores ficticios
    c_cat1 CONSTANT VARCHAR2(36) := '10000000-0000-4000-8000-000000000001';
    c_cat2 CONSTANT VARCHAR2(36) := '10000000-0000-4000-8000-000000000002';
    c_cat9 CONSTANT VARCHAR2(36) := '10000000-0000-4000-8000-000000000009';
    c_emp1 CONSTANT VARCHAR2(36) := '20000000-0000-4000-8000-000000000001';
    c_emp2 CONSTANT VARCHAR2(36) := '20000000-0000-4000-8000-000000000002';
    c_mod1 CONSTANT VARCHAR2(36) := '30000000-0000-4000-8000-000000000001';
    c_mod2 CONSTANT VARCHAR2(36) := '30000000-0000-4000-8000-000000000002';
    c_lan1 CONSTANT VARCHAR2(36) := '40000000-0000-4000-8000-000000000001';
    c_lan2 CONSTANT VARCHAR2(36) := '40000000-0000-4000-8000-000000000002';
    c_p1   CONSTANT VARCHAR2(36) := '50000000-0000-4000-8000-000000000001';
    c_p2   CONSTANT VARCHAR2(36) := '50000000-0000-4000-8000-000000000002';
    c_p9   CONSTANT VARCHAR2(36) := '50000000-0000-4000-8000-000000000009';
    c_m1   CONSTANT VARCHAR2(36) := '60000000-0000-4000-8000-000000000001';
    c_m2   CONSTANT VARCHAR2(36) := '60000000-0000-4000-8000-000000000002';
    c_m3   CONSTANT VARCHAR2(36) := '60000000-0000-4000-8000-000000000003';
    c_m9   CONSTANT VARCHAR2(36) := '60000000-0000-4000-8000-000000000009';
    --
    PROCEDURE marcar(p_nombre VARCHAR2, p_paso BOOLEAN, p_detalle VARCHAR2 DEFAULT NULL) IS
    BEGIN
        IF p_paso THEN
            v_ok := v_ok + 1;
            DBMS_OUTPUT.PUT_LINE('OK     ' || p_nombre);
        ELSE
            v_fallas := v_fallas + 1;
            DBMS_OUTPUT.PUT_LINE('FALLA  ' || p_nombre
                || CASE WHEN p_detalle IS NOT NULL THEN '  ->  ' || p_detalle END);
        END IF;
    END;
    --
    PROCEDURE debe_aceptar(p_nombre VARCHAR2, p_sql VARCHAR2) IS
    BEGIN
        EXECUTE IMMEDIATE p_sql;
        marcar(p_nombre, TRUE);
    EXCEPTION
        WHEN OTHERS THEN
            marcar(p_nombre, FALSE, SQLERRM);
    END;
    --
    PROCEDURE debe_rechazar(p_nombre VARCHAR2, p_sql VARCHAR2, p_codigo PLS_INTEGER) IS
    BEGIN
        EXECUTE IMMEDIATE p_sql;
        marcar(p_nombre, FALSE,
               'se acepto y debia rechazarse con ORA' || TO_CHAR(p_codigo, 'FM00000'));
    EXCEPTION
        WHEN OTHERS THEN
            marcar(p_nombre, SQLCODE = p_codigo, 'error distinto al esperado: ' || SQLERRM);
    END;
    --
    FUNCTION lit(p_valor VARCHAR2) RETURN VARCHAR2 IS
    BEGIN
        RETURN '''' || REPLACE(p_valor, '''', '''''') || '''';
    END;
    --
    FUNCTION ins_producto(p_id VARCHAR2, p_titulo VARCHAR2, p_precio VARCHAR2,
                          p_cat VARCHAR2,
                          p_fecha VARCHAR2 DEFAULT 'DATE ''2024-06-21''',
                          p_status VARCHAR2 DEFAULT '''ACTIVE''') RETURN VARCHAR2 IS
    BEGIN
        RETURN 'INSERT INTO products (product_id, title, price_clp, category_id, '
            || 'short_description, description_text, release_date, status) VALUES ('
            || p_id || ', ' || p_titulo || ', ' || p_precio || ', ' || p_cat
            || ', ''Descripcion corta de prueba'', ''Descripcion larga de prueba'', '
            || p_fecha || ', ' || p_status || ')';
    END;
BEGIN
    DBMS_OUTPUT.PUT_LINE('== Pruebas V1-V2 ms-catalogo en el esquema ' || USER || ' ==');
    --
    -- 0. Semilla inicial (V2)
    SELECT COUNT(*) INTO v_n FROM products WHERE status = 'ACTIVE';
    marcar('semilla V2: 6 productos ACTIVE cargados', v_n = 6, 'encontrados: ' || v_n);
    SELECT COUNT(*) INTO v_n FROM product_media WHERE media_role = 'COVER' AND position = 0;
    marcar('semilla V2: 6 portadas COVER en posicion 0', v_n = 6, 'encontradas: ' || v_n);
    SELECT COUNT(*) INTO v_n FROM system_requirements;
    marcar('semilla V2: 12 filas de requisitos (MINIMUM y RECOMMENDED x 6)', v_n = 12, 'encontradas: ' || v_n);
    --
    -- 1. Catálogos de referencia (categories, companies, game_modes, languages)
    debe_aceptar('acepta categoria valida',
        'INSERT INTO categories (category_id, name, name_normalized) VALUES ('
        || lit(c_cat1) || q'[, 'Accion RPG', 'accion rpg')]');
    debe_rechazar('rechaza categoria con name_normalized repetido',
        'INSERT INTO categories (category_id, name, name_normalized) VALUES ('
        || lit(c_cat2) || q'[, 'ACCION RPG', 'accion rpg')]', -1);
    debe_aceptar('acepta empresa valida',
        'INSERT INTO companies (company_id, name, name_normalized) VALUES ('
        || lit(c_emp1) || q'[, 'FromSoftware', 'fromsoftware')]');
    debe_rechazar('rechaza empresa con name_normalized repetido',
        'INSERT INTO companies (company_id, name, name_normalized) VALUES ('
        || lit(c_emp2) || q'[, 'FROMSOFTWARE', 'fromsoftware')]', -1);
    debe_aceptar('acepta modo de juego valido',
        'INSERT INTO game_modes (mode_id, name) VALUES (' || lit(c_mod1) || q'[, 'Modo prueba')]');
    debe_rechazar('rechaza modo de juego repetido',
        'INSERT INTO game_modes (mode_id, name) VALUES (' || lit(c_mod2) || q'[, 'Modo prueba')]', -1);
    debe_aceptar('acepta idioma valido',
        'INSERT INTO languages (language_id, name) VALUES (' || lit(c_lan1) || q'[, 'Espanol')]');
    debe_rechazar('rechaza idioma repetido',
        'INSERT INTO languages (language_id, name) VALUES (' || lit(c_lan2) || q'[, 'Espanol')]', -1);
    --
    -- 2. Productos y restricciones
    debe_aceptar('acepta producto valido con estado por defecto',
        'INSERT INTO products (product_id, title, price_clp, category_id, short_description, '
        || 'description_text, release_date) VALUES (' || lit(c_p1)
        || q'[, 'Elden Ring', 59990, ]' || lit(c_cat1)
        || q'[, 'RPG de accion', 'Descripcion extendida de Elden Ring.', DATE '2022-02-25')]');
    BEGIN
        SELECT status INTO v_txt FROM products WHERE product_id = c_p1;
        marcar('estado inicial del producto es ACTIVE', v_txt = 'ACTIVE', 'estado: ' || v_txt);
    EXCEPTION
        WHEN OTHERS THEN marcar('lectura del producto 1', FALSE, SQLERRM);
    END;
    debe_aceptar('permite archivar producto (ARCHIVED)',
        'UPDATE products SET status = ''ARCHIVED'' WHERE product_id = ' || lit(c_p1));
    debe_aceptar('permite reactivar producto (ACTIVE)',
        'UPDATE products SET status = ''ACTIVE'' WHERE product_id = ' || lit(c_p1));
    debe_rechazar('rechaza precio 0',
        ins_producto(lit(c_p9), q'['Juego gratis']', '0', lit(c_cat1)), -2290);
    debe_rechazar('rechaza precio negativo',
        ins_producto(lit(c_p9), q'['Juego negativo']', '-1000', lit(c_cat1)), -2290);
    debe_rechazar('rechaza release_date con hora distinta de 00:00:00',
        ins_producto(lit(c_p9), q'['Con hora']', '19990', lit(c_cat1),
            q'[TO_DATE('2024-06-21 15:30:00', 'YYYY-MM-DD HH24:MI:SS')]'), -2290);
    debe_rechazar('rechaza estado invalido (DRAFT)',
        ins_producto(lit(c_p9), q'['Borrador']', '19990', lit(c_cat1),
            q'[DATE '2024-06-21']', q'['DRAFT']'), -2290);
    debe_rechazar('rechaza categoria inexistente',
        ins_producto(lit(c_p9), q'['Sin categoria']', '19990', lit(c_cat9)), -2291);
    debe_rechazar('no permite borrar una categoria en uso',
        'DELETE FROM categories WHERE category_id = ' || lit(c_cat1), -2292);
    --
    -- 3. Empresas por producto (product_companies)
    debe_aceptar('acepta rol DEVELOPER en product_companies',
        'INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('
        || lit(c_p1) || ', ' || lit(c_emp1) || q'[, 'DEVELOPER')]');
    debe_aceptar('acepta rol PUBLISHER para la misma empresa en product_companies',
        'INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('
        || lit(c_p1) || ', ' || lit(c_emp1) || q'[, 'PUBLISHER')]');
    debe_rechazar('rechaza rol duplicado para misma empresa y producto',
        'INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('
        || lit(c_p1) || ', ' || lit(c_emp1) || q'[, 'DEVELOPER')]', -1);
    debe_rechazar('rechaza company_role invalido',
        'INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('
        || lit(c_p1) || ', ' || lit(c_emp1) || q'[, 'STUDIO')]', -2290);
    debe_rechazar('no permite borrar una empresa en uso',
        'DELETE FROM companies WHERE company_id = ' || lit(c_emp1), -2292);
    --
    -- 4. Media (product_media)
    debe_aceptar('acepta COVER en posicion 0',
        'INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('
        || lit(c_m1) || ', ' || lit(c_p1) || q'[, 'https://cdn.gamerzone.cl/cover.jpg', 'IMAGE', 'COVER', 0)]');
    debe_aceptar('acepta GALLERY en posicion 1',
        'INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('
        || lit(c_m2) || ', ' || lit(c_p1) || q'[, 'https://cdn.gamerzone.cl/g1.jpg', 'IMAGE', 'GALLERY', 1)]');
    debe_aceptar('acepta GALLERY VIDEO en posicion 20',
        'INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('
        || lit(c_m3) || ', ' || lit(c_p1) || q'[, 'https://cdn.gamerzone.cl/trailer.mp4', 'VIDEO', 'GALLERY', 20)]');
    debe_rechazar('rechaza segundo COVER en posicion 0',
        'INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('
        || lit(c_m9) || ', ' || lit(c_p1) || q'[, 'https://cdn.gamerzone.cl/cover2.jpg', 'IMAGE', 'COVER', 0)]', -1);
    debe_rechazar('rechaza COVER en posicion distinta de 0',
        'INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('
        || lit(c_m9) || ', ' || lit(c_p1) || q'[, 'https://cdn.gamerzone.cl/cover2.jpg', 'IMAGE', 'COVER', 1)]', -2290);
    debe_rechazar('rechaza GALLERY en posicion 0',
        'INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('
        || lit(c_m9) || ', ' || lit(c_p1) || q'[, 'https://cdn.gamerzone.cl/g0.jpg', 'IMAGE', 'GALLERY', 0)]', -2290);
    debe_rechazar('rechaza GALLERY en posicion 21',
        'INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('
        || lit(c_m9) || ', ' || lit(c_p1) || q'[, 'https://cdn.gamerzone.cl/g21.jpg', 'IMAGE', 'GALLERY', 21)]', -2290);
    debe_rechazar('rechaza media_type invalido',
        'INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('
        || lit(c_m9) || ', ' || lit(c_p1) || q'[, 'https://cdn.gamerzone.cl/a.mp3', 'AUDIO', 'GALLERY', 2)]', -2290);
    debe_rechazar('rechaza media_role invalido',
        'INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('
        || lit(c_m9) || ', ' || lit(c_p1) || q'[, 'https://cdn.gamerzone.cl/b.jpg', 'IMAGE', 'BANNER', 2)]', -2290);
    --
    -- 5. Requisitos de sistema (system_requirements)
    debe_aceptar('acepta requisito MINIMUM',
        'INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, '
        || 'directx, storage) VALUES (' || lit(c_p1)
        || q'[, 'MINIMUM', 'Windows 10', 'i5-8400', '12 GB RAM', 'GTX 1060', 'Version 12', '60 GB')]');
    debe_aceptar('acepta requisito RECOMMENDED',
        'INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, '
        || 'directx, storage) VALUES (' || lit(c_p1)
        || q'[, 'RECOMMENDED', 'Windows 11', 'i7-8700K', '16 GB RAM', 'GTX 1070', 'Version 12', '60 GB SSD')]');
    debe_rechazar('rechaza requisito duplicado del mismo tipo',
        'INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, '
        || 'directx, storage) VALUES (' || lit(c_p1)
        || q'[, 'MINIMUM', 'Windows 10', 'i5', '8 GB', 'GTX 970', 'DX12', '60 GB')]', -1);
    debe_rechazar('rechaza requirement_kind invalido',
        'INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, '
        || 'directx, storage) VALUES (' || lit(c_p1)
        || q'[, 'ULTRA', 'Windows 11', 'i9', '32 GB', 'RTX 4090', 'DX12', '60 GB')]', -2290);
    --
    -- 6. Modos de juego e idiomas por producto
    debe_aceptar('asocia modo de juego al producto',
        'INSERT INTO product_game_modes (product_id, mode_id) VALUES (' || lit(c_p1) || ', ' || lit(c_mod1) || ')');
    debe_rechazar('rechaza modo de juego repetido en el producto',
        'INSERT INTO product_game_modes (product_id, mode_id) VALUES (' || lit(c_p1) || ', ' || lit(c_mod1) || ')', -1);
    debe_rechazar('no permite borrar un modo de juego en uso',
        'DELETE FROM game_modes WHERE mode_id = ' || lit(c_mod1), -2292);
    debe_aceptar('asocia idioma al producto',
        'INSERT INTO product_languages (product_id, language_id) VALUES (' || lit(c_p1) || ', ' || lit(c_lan1) || ')');
    debe_rechazar('rechaza idioma repetido en el producto',
        'INSERT INTO product_languages (product_id, language_id) VALUES (' || lit(c_p1) || ', ' || lit(c_lan1) || ')', -1);
    debe_rechazar('no permite borrar un idioma en uso',
        'DELETE FROM languages WHERE language_id = ' || lit(c_lan1), -2292);
    --
    -- 7. Trigger de updated_at en products
    debe_aceptar('acepta fechas explicitas en products (preparacion del trigger)',
        'INSERT INTO products (product_id, title, price_clp, category_id, short_description, '
        || 'description_text, release_date, created_at, updated_at) VALUES (' || lit(c_p2)
        || q'[, 'Hades', 19990, ]' || lit(c_cat1)
        || q'[, 'Roguelike', 'Descripcion larga de Hades.', DATE '2020-09-17', ]'
        || q'[TIMESTAMP '2020-01-01 00:00:00', TIMESTAMP '2020-01-01 00:00:00')]');
    BEGIN
        UPDATE products SET price_clp = 21990 WHERE product_id = c_p2;
        SELECT created_at, updated_at INTO v_ts1, v_ts2 FROM products WHERE product_id = c_p2;
        marcar('el trigger renueva updated_at al actualizar producto',
            v_ts2 > TIMESTAMP '2020-01-01 00:00:00', 'updated_at: ' || TO_CHAR(v_ts2));
        marcar('created_at no cambia al actualizar producto',
            v_ts1 = TIMESTAMP '2020-01-01 00:00:00', 'created_at: ' || TO_CHAR(v_ts1));
    EXCEPTION
        WHEN OTHERS THEN marcar('trigger de updated_at en products', FALSE, SQLERRM);
    END;
    --
    -- 8. Borrado en cascada al eliminar un producto
    BEGIN
        DELETE FROM products WHERE product_id = c_p1;
        SELECT (SELECT COUNT(*) FROM product_companies WHERE product_id = c_p1)
             + (SELECT COUNT(*) FROM product_media WHERE product_id = c_p1)
             + (SELECT COUNT(*) FROM system_requirements WHERE product_id = c_p1)
             + (SELECT COUNT(*) FROM product_game_modes WHERE product_id = c_p1)
             + (SELECT COUNT(*) FROM product_languages WHERE product_id = c_p1)
        INTO v_n FROM dual;
        marcar('borrar un producto elimina empresas, media, requisitos, modos e idiomas asociados',
            v_n = 0, 'quedaron: ' || v_n);
    EXCEPTION
        WHEN OTHERS THEN marcar('borrado en cascada de producto', FALSE, SQLERRM);
    END;
    --
    -- 9. Estructura creada por V1
    SELECT COUNT(*) INTO v_n FROM user_objects WHERE status <> 'VALID';
    marcar('no hay objetos invalidos en el esquema', v_n = 0, v_n || ' objetos invalidos');
    SELECT COUNT(*) INTO v_n FROM user_triggers
    WHERE trigger_name = 'TRG_PRODUCTS_UPDATED_AT' AND status = 'ENABLED';
    marcar('trigger trg_products_updated_at habilitado', v_n = 1, 'encontrados: ' || v_n);
    SELECT COUNT(*) INTO v_n FROM user_indexes
    WHERE table_name = 'PRODUCTS' AND index_type <> 'LOB';
    marcar('products tiene 5 indices (PK + 4)', v_n = 5, 'encontrados: ' || v_n);
    --
    ROLLBACK;
    DBMS_OUTPUT.PUT_LINE('== Resultado: ' || v_ok || ' OK, ' || v_fallas
        || ' fallas (datos de prueba revertidos) ==');
    IF v_fallas = 0 THEN
        DBMS_OUTPUT.PUT_LINE('V1-V2 de ms-catalogo validadas.');
    END IF;
END;
/
