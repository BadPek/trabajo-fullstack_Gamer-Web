-- =====================================================================
-- ms-catalogo · V2: juegos de ejemplo iniciales (desde juegosData.js)
-- IDs UUID fijos determinísticos para que sean idénticos en todos los entornos.
-- =====================================================================

-- 1. Categorías
INSERT INTO categories (category_id, name, name_normalized)
VALUES ('a1000000-0000-4000-8000-000000000001', 'Action RPG / Fantasía Oscura', 'action rpg / fantasía oscura');
INSERT INTO categories (category_id, name, name_normalized)
VALUES ('a1000000-0000-4000-8000-000000000002', 'RPG / Mundo Abierto Futurista', 'rpg / mundo abierto futurista');
INSERT INTO categories (category_id, name, name_normalized)
VALUES ('a1000000-0000-4000-8000-000000000003', 'Aventura / Acción / Mundo Abierto', 'aventura / acción / mundo abierto');
INSERT INTO categories (category_id, name, name_normalized)
VALUES ('a1000000-0000-4000-8000-000000000004', 'Sci-Fi RPG / Exploración Espacial', 'sci-fi rpg / exploración espacial');
INSERT INTO categories (category_id, name, name_normalized)
VALUES ('a1000000-0000-4000-8000-000000000005', 'CRPG / Rol Táctico D&D', 'crpg / rol táctico d&d');

-- 2. Empresas (desarrolladores y editores)
INSERT INTO companies (company_id, name, name_normalized)
VALUES ('a2000000-0000-4000-8000-000000000001', 'FromSoftware Inc.', 'fromsoftware inc.');
INSERT INTO companies (company_id, name, name_normalized)
VALUES ('a2000000-0000-4000-8000-000000000002', 'Bandai Namco Entertainment', 'bandai namco entertainment');
INSERT INTO companies (company_id, name, name_normalized)
VALUES ('a2000000-0000-4000-8000-000000000003', 'CD PROJEKT RED', 'cd projekt red');
INSERT INTO companies (company_id, name, name_normalized)
VALUES ('a2000000-0000-4000-8000-000000000004', 'Nintendo EPD', 'nintendo epd');
INSERT INTO companies (company_id, name, name_normalized)
VALUES ('a2000000-0000-4000-8000-000000000005', 'Nintendo', 'nintendo');
INSERT INTO companies (company_id, name, name_normalized)
VALUES ('a2000000-0000-4000-8000-000000000006', 'Bethesda Game Studios', 'bethesda game studios');
INSERT INTO companies (company_id, name, name_normalized)
VALUES ('a2000000-0000-4000-8000-000000000007', 'Bethesda Softworks', 'bethesda softworks');
INSERT INTO companies (company_id, name, name_normalized)
VALUES ('a2000000-0000-4000-8000-000000000008', 'Square Enix Creative Business Unit III', 'square enix creative business unit iii');
INSERT INTO companies (company_id, name, name_normalized)
VALUES ('a2000000-0000-4000-8000-000000000009', 'Square Enix', 'square enix');
INSERT INTO companies (company_id, name, name_normalized)
VALUES ('a2000000-0000-4000-8000-000000000010', 'Larian Studios', 'larian studios');

-- 3. Modos de juego
INSERT INTO game_modes (mode_id, name) VALUES ('a3000000-0000-4000-8000-000000000001', 'Un jugador');
INSERT INTO game_modes (mode_id, name) VALUES ('a3000000-0000-4000-8000-000000000002', 'Cooperativo en línea');
INSERT INTO game_modes (mode_id, name) VALUES ('a3000000-0000-4000-8000-000000000003', 'JcJ en línea');
INSERT INTO game_modes (mode_id, name) VALUES ('a3000000-0000-4000-8000-000000000004', 'Multijugador multiplataforma');

-- 4. Idiomas
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000001', 'Español (interfaz y subtítulos)');
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000002', 'Inglés (voces)');
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000003', 'Español (voces y textos)');
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000004', 'Inglés');
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000005', 'Francés');
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000006', 'Alemán');
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000007', 'Español de América');
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000008', 'Español de España');
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000009', 'Japonés');
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000010', 'Inglés (voces completas)');
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000011', 'Español latinoamericano (voces y textos)');
INSERT INTO languages (language_id, name) VALUES ('a4000000-0000-4000-8000-000000000012', 'Español de España (interfaz y subtítulos)');

-- 5. Productos (6 juegos)
INSERT INTO products (
    product_id, title, price_clp, category_id, short_description,
    description_text, release_date, video_url, status
) VALUES (
    'a5000000-0000-4000-8000-000000000001',
    'Elden Ring',
    59990,
    'a1000000-0000-4000-8000-000000000001',
    'Álzate, Sinluz, y déjate guiar por la gracia para esgrimir el poder del Círculo de Elden y convertirte en el Señor del Círculo en las Tierras Intermedias.',
    '<p>EL NUEVO JUEGO DE ROL Y ACCIÓN DE FANTASÍA. Álzate, Sinluz, y déjate guiar por la gracia para esgrimir el poder del Círculo de Elden y convertirte en el Señor del Círculo en las Tierras Intermedias.</p><p>Un vasto mundo lleno de emoción: Un vasto mundo donde los campos abiertos con una variedad de situaciones y enormes mazmorras con diseños complejos y tridimensionales se conectan fluidamente. A medida que exploras, te espera la alegría de descubrir amenazas desconocidas y abrumadoras.</p><ul><li><strong>Crea tu propio personaje:</strong> Además de personalizar la apariencia de tu personaje, puedes combinar libremente las armas, armaduras y magias que equipas.</li><li><strong>Un drama épico nacido de un mito:</strong> Una historia de múltiples capas contada en fragmentos. Un drama épico en el que los diversos pensamientos de los personajes se cruzan en las Tierras Intermedias.</li></ul>',
    DATE '2022-02-25',
    NULL,
    'ACTIVE'
);

INSERT INTO products (
    product_id, title, price_clp, category_id, short_description,
    description_text, release_date, video_url, status
) VALUES (
    'a5000000-0000-4000-8000-000000000002',
    'Cyberpunk 2077',
    49990,
    'a1000000-0000-4000-8000-000000000002',
    'Cyberpunk 2077 es un RPG de acción y aventura de mundo abierto ambientado en la megalópolis de Night City, donde te pones en la piel de un mercenario cibernético.',
    '<p>Conviértete en V, un mercenario al margen de la ley que persigue un implante único que permite alcanzar la inmortalidad. Personaliza las mejoras cibernéticas, las habilidades y el estilo de juego de tu personaje mientras exploras una inmensa ciudad donde tus decisiones dan forma a la historia.</p><ul><li><strong>Crea tu propio ciberdelincuente:</strong> Elige entre docenas de habilidades y armas mejorables según tu estilo de combate (sigilo, hackeo o fuerza bruta).</li><li><strong>Explora la ciudad del futuro:</strong> Night City está repleta de cosas que hacer, lugares que ver y personas que conocer. Y tú decides a dónde ir, cuándo ir y cómo llegar.</li></ul>',
    DATE '2020-12-10',
    'https://cdn.akamai.steamstatic.com/steam/apps/256805177/movie480_vp9.webm',
    'ACTIVE'
);

INSERT INTO products (
    product_id, title, price_clp, category_id, short_description,
    description_text, release_date, video_url, status
) VALUES (
    'a5000000-0000-4000-8000-000000000003',
    'The Legend of Zelda: Tears of the Kingdom',
    69990,
    'a1000000-0000-4000-8000-000000000003',
    'Una aventura épica a través de la tierra y los cielos de Hyrule te espera en la secuela directa de The Legend of Zelda: Breath of the Wild.',
    '<p>En esta secuela de The Legend of Zelda: Breath of the Wild, decidirás tu propio camino a través de los extensos paisajes de Hyrule y las misteriosas islas flotantes en los cielos infinitos.</p><ul><li><strong>Crea y experimenta:</strong> Aprovecha el poder de las nuevas habilidades de Link como Ultramano y Combinación para fabricar armas improvisadas y vehículos ingeniosos.</li><li><strong>Explora las profundidades:</strong> Desciende a un mundo subterráneo lleno de peligros oscuros y recompensas legendarias.</li></ul>',
    DATE '2023-05-12',
    NULL,
    'ACTIVE'
);

INSERT INTO products (
    product_id, title, price_clp, category_id, short_description,
    description_text, release_date, video_url, status
) VALUES (
    'a5000000-0000-4000-8000-000000000004',
    'Starfield',
    69990,
    'a1000000-0000-4000-8000-000000000004',
    'Starfield es el primer universo nuevo en más de 25 años de Bethesda Game Studios. Crea el personaje que quieras y explora con una libertad inigualable.',
    '<p>En el año 2330, la humanidad se ha aventurado más allá de nuestro sistema solar para asentarse en nuevos planetas. Te unirás a Constelación, el último grupo de exploradores espaciales en busca de artefactos raros por toda la galaxia.</p><ul><li><strong>Navega y pilota tu nave:</strong> Pilota y personaliza el aspecto de tu nave espacial, modifica sistemas clave como armamento y escudos, y recluta a miembros de la tripulación.</li><li><strong>Más de mil planetas:</strong> Explora mundos alienígenas, extrae recursos para fabricar objetos y construye bases avanzadas.</li></ul>',
    DATE '2023-09-06',
    'https://cdn.akamai.steamstatic.com/steam/apps/256950290/movie480_vp9.webm',
    'ACTIVE'
);

INSERT INTO products (
    product_id, title, price_clp, category_id, short_description,
    description_text, release_date, video_url, status
) VALUES (
    'a5000000-0000-4000-8000-000000000005',
    'Final Fantasy XVI',
    64990,
    'a1000000-0000-4000-8000-000000000001',
    'Un trágico destino amenaza al reino de Valisthea. Sigue a Clive Rosfield en una historia de venganza y gigantescas batallas de Eikon.',
    '<p>Final Fantasy XVI transporta a los jugadores al oscuro mundo de Valisthea, una tierra bendecida por la luz de los Cristales Madre, donde la paz se ve amenazada por la propagación de las tierras marchitas y el choque mortal de los Eikons.</p><ul><li><strong>Combates colosales:</strong> Cuando los Dominantes desatan el poder de sus Eikons, se libran batallas a escala titánica con fluidez cinematográfica.</li><li><strong>Acción visceral:</strong> Diseñado por el director de combate de Devil May Cry V para ofrecer una experiencia rápida, dinámica y técnica.</li></ul>',
    DATE '2023-06-22',
    NULL,
    'ACTIVE'
);

INSERT INTO products (
    product_id, title, price_clp, category_id, short_description,
    description_text, release_date, video_url, status
) VALUES (
    'a5000000-0000-4000-8000-000000000006',
    'Baldur''s Gate 3',
    59990,
    'a1000000-0000-4000-8000-000000000005',
    'Reúne a tu grupo y regresa a los Reinos Olvidados en una historia de compañerismo, traición, sacrificio y la atracción de un poder absoluto.',
    '<p>Reúne a tu grupo y regresa a los Reinos Olvidados en una historia de compañerismo, traición, sacrificio, supervivencia y la atracción de un poder absoluto.</p><p>Unas misteriosas aptitudes empiezan a surgir en tu interior por obra de un parásito de los azotamentes que te han implantado en el cerebro. Resístete y vuelve la oscuridad contra sí misma o abraza la corrupción y conviértete en el mal supremo.</p><ul><li><strong>Libertad absoluta de D&D:</strong> Elige entre 12 clases y 11 razas del Manual del jugador de D&D o crea tu propio héroe original.</li><li><strong>Multijugador cooperativo de hasta 4 jugadores:</strong> Combina tus fuerzas en el combate por turnos y divide a tu grupo para cumplir misiones simultáneas.</li><li><strong>Reconocimiento mundial:</strong> Ganador indiscutible del premio Juego del Año (GOTY 2023).</li></ul>',
    DATE '2023-08-03',
    'src/videos/baldurs.webm',
    'ACTIVE'
);

-- 6. Empresas por producto (DEVELOPER y PUBLISHER)
INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', 'DEVELOPER');
INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000002', 'PUBLISHER');

INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000002', 'a2000000-0000-4000-8000-000000000003', 'DEVELOPER');
INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000002', 'a2000000-0000-4000-8000-000000000003', 'PUBLISHER');

INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000003', 'a2000000-0000-4000-8000-000000000004', 'DEVELOPER');
INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000003', 'a2000000-0000-4000-8000-000000000005', 'PUBLISHER');

INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000004', 'a2000000-0000-4000-8000-000000000006', 'DEVELOPER');
INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000004', 'a2000000-0000-4000-8000-000000000007', 'PUBLISHER');

INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000005', 'a2000000-0000-4000-8000-000000000008', 'DEVELOPER');
INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000005', 'a2000000-0000-4000-8000-000000000009', 'PUBLISHER');

INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000006', 'a2000000-0000-4000-8000-000000000010', 'DEVELOPER');
INSERT INTO product_companies (product_id, company_id, company_role) VALUES ('a5000000-0000-4000-8000-000000000006', 'a2000000-0000-4000-8000-000000000010', 'PUBLISHER');

-- 7. Portadas y galerías (product_media)
-- Elden Ring
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000001', 'a5000000-0000-4000-8000-000000000001', 'src/img/elden_ring.jpg', 'IMAGE', 'COVER', 0);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000002', 'a5000000-0000-4000-8000-000000000001', 'src/img/elden_ring.jpg', 'IMAGE', 'GALLERY', 1);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000003', 'a5000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 2);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000004', 'a5000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 3);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000005', 'a5000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 4);

-- Cyberpunk 2077
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000006', 'a5000000-0000-4000-8000-000000000002', 'src/img/cyberpunk2077.jpeg', 'IMAGE', 'COVER', 0);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000007', 'a5000000-0000-4000-8000-000000000002', 'src/img/cyberpunk2077.jpeg', 'IMAGE', 'GALLERY', 1);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000008', 'a5000000-0000-4000-8000-000000000002', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 2);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000009', 'a5000000-0000-4000-8000-000000000002', 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 3);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000010', 'a5000000-0000-4000-8000-000000000002', 'https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 4);

-- The Legend of Zelda: Tears of the Kingdom
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000011', 'a5000000-0000-4000-8000-000000000003', 'src/img/zelda.jpg', 'IMAGE', 'COVER', 0);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000012', 'a5000000-0000-4000-8000-000000000003', 'src/img/zelda.jpg', 'IMAGE', 'GALLERY', 1);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000013', 'a5000000-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 2);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000014', 'a5000000-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 3);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000015', 'a5000000-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 4);

-- Starfield
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000016', 'a5000000-0000-4000-8000-000000000004', 'src/img/starfield.jpeg', 'IMAGE', 'COVER', 0);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000017', 'a5000000-0000-4000-8000-000000000004', 'src/img/starfield.jpeg', 'IMAGE', 'GALLERY', 1);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000018', 'a5000000-0000-4000-8000-000000000004', 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 2);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000019', 'a5000000-0000-4000-8000-000000000004', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 3);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000020', 'a5000000-0000-4000-8000-000000000004', 'https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 4);

-- Final Fantasy XVI
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000021', 'a5000000-0000-4000-8000-000000000005', 'src/img/final_fantasy_xvi.jpeg', 'IMAGE', 'COVER', 0);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000022', 'a5000000-0000-4000-8000-000000000005', 'src/img/final_fantasy_xvi.jpeg', 'IMAGE', 'GALLERY', 1);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000023', 'a5000000-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 2);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000024', 'a5000000-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 3);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000025', 'a5000000-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?q=80&w=800&fit=crop', 'IMAGE', 'GALLERY', 4);

-- Baldur's Gate 3
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000026', 'a5000000-0000-4000-8000-000000000006', 'src/img/baldurs_gate.jpg', 'IMAGE', 'COVER', 0);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000027', 'a5000000-0000-4000-8000-000000000006', 'src/img/baldurs_gate.jpg', 'IMAGE', 'GALLERY', 1);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000028', 'a5000000-0000-4000-8000-000000000006', 'src/img/juegos/baldurs_gate/captura1.jpg', 'IMAGE', 'GALLERY', 2);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000029', 'a5000000-0000-4000-8000-000000000006', 'src/img/juegos/baldurs_gate/captura2.png', 'IMAGE', 'GALLERY', 3);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000030', 'a5000000-0000-4000-8000-000000000006', 'src/img/juegos/baldurs_gate/captura3.jpg', 'IMAGE', 'GALLERY', 4);
INSERT INTO product_media (media_id, product_id, media_ref, media_type, media_role, position) VALUES ('a6000000-0000-4000-8000-000000000031', 'a5000000-0000-4000-8000-000000000006', 'src/img/juegos/baldurs_gate/captura4.jpg', 'IMAGE', 'GALLERY', 5);

-- 8. Requisitos de sistema (MINIMUM y RECOMMENDED)
-- Elden Ring
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000001', 'MINIMUM', 'Windows 10 (64-bit)', 'Intel Core i5-8400 o AMD Ryzen 3 3300X', '12 GB de RAM', 'NVIDIA GeForce GTX 1060 (3 GB) o AMD Radeon RX 580 (4 GB)', 'Versión 12', '60 GB de espacio disponible');
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000001', 'RECOMMENDED', 'Windows 10 / 11 (64-bit)', 'Intel Core i7-8700K o AMD Ryzen 5 3600X', '16 GB de RAM', 'NVIDIA GeForce GTX 1070 (8 GB) o AMD Radeon RX Vega 56 (8 GB)', 'Versión 12', '60 GB de espacio disponible (SSD recomendado)');

-- Cyberpunk 2077
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000002', 'MINIMUM', 'Windows 10 (64-bit)', 'Intel Core i7-6700 o AMD Ryzen 5 1600', '12 GB de RAM', 'NVIDIA GeForce GTX 1060 (6 GB) o AMD Radeon RX 580', 'Versión 12', '70 GB de espacio disponible (SSD recomendado)');
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000002', 'RECOMMENDED', 'Windows 10 / 11 (64-bit)', 'Intel Core i7-12700 o AMD Ryzen 7 7800X3D', '16 GB de RAM', 'NVIDIA GeForce RTX 2060 SUPER o AMD Radeon RX 5700 XT', 'Versión 12', '70 GB en SSD');

-- The Legend of Zelda: Tears of the Kingdom
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000003', 'MINIMUM', 'Consola Nintendo Switch / OLED / Lite', 'NVIDIA Tegra Custom', '4 GB LPDDR4', '720p Modo Portátil / 1080p Modo TV', 'N/A (Nintendo OS)', '18.2 GB de espacio en memoria');
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000003', 'RECOMMENDED', 'Consola Nintendo Switch (Modo TV con Switch Pro Controller)', 'NVIDIA Tegra Custom', '4 GB LPDDR4', '1080p 60Hz compatible', 'N/A (Nintendo OS)', 'Tarjeta MicroSD Clase 10 recomendada');

-- Starfield
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000004', 'MINIMUM', 'Windows 10 versión 21H1 (64-bit)', 'AMD Ryzen 5 2600X o Intel Core i7-6800K', '16 GB de RAM', 'AMD Radeon RX 5700 o NVIDIA GeForce GTX 1070 Ti', 'Versión 12', '125 GB de espacio disponible (SSD Obligatorio)');
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000004', 'RECOMMENDED', 'Windows 10 / 11 actualizado', 'AMD Ryzen 5 3600X o Intel i5-10600K', '16 GB de RAM', 'AMD Radeon RX 6800 XT o NVIDIA GeForce RTX 2080', 'Versión 12', '125 GB en SSD NVMe');

-- Final Fantasy XVI
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000005', 'MINIMUM', 'PlayStation 5 / Windows 10 (64-bit)', 'AMD Ryzen 5 1600 o Intel Core i5-8400', '16 GB de RAM', 'AMD Radeon RX 5700 o NVIDIA GeForce GTX 1070', 'Versión 12', '170 GB de espacio disponible (SSD)');
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000005', 'RECOMMENDED', 'Windows 11 (64-bit)', 'AMD Ryzen 7 5700X o Intel Core i7-10700', '16 GB de RAM', 'AMD Radeon RX 6700 XT o NVIDIA GeForce RTX 2080', 'Versión 12', '170 GB en SSD ultra rápido');

-- Baldur's Gate 3
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000006', 'MINIMUM', 'Windows 10 de 64 bits', 'Intel Core i5-4690 o AMD FX 8350', '8 GB de RAM', 'NVIDIA GeForce GTX 970 o AMD Radeon RX 480 (4 GB VRAM)', 'Versión 11', '150 GB de espacio disponible (SSD requerido)');
INSERT INTO system_requirements (product_id, requirement_kind, os, processor, memory, graphics, directx, storage)
VALUES ('a5000000-0000-4000-8000-000000000006', 'RECOMMENDED', 'Windows 10 / 11 de 64 bits', 'Intel Core i7-8700K o AMD Ryzen 5 3600', '16 GB de RAM', 'NVIDIA GeForce RTX 2060 SUPER o AMD Radeon RX 5700 XT (8 GB VRAM)', 'Versión 11', '150 GB de espacio en SSD');

-- 9. Modos de juego por producto
INSERT INTO product_game_modes (product_id, mode_id) VALUES ('a5000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000001');
INSERT INTO product_game_modes (product_id, mode_id) VALUES ('a5000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000002');
INSERT INTO product_game_modes (product_id, mode_id) VALUES ('a5000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000003');

INSERT INTO product_game_modes (product_id, mode_id) VALUES ('a5000000-0000-4000-8000-000000000002', 'a3000000-0000-4000-8000-000000000001');
INSERT INTO product_game_modes (product_id, mode_id) VALUES ('a5000000-0000-4000-8000-000000000003', 'a3000000-0000-4000-8000-000000000001');
INSERT INTO product_game_modes (product_id, mode_id) VALUES ('a5000000-0000-4000-8000-000000000004', 'a3000000-0000-4000-8000-000000000001');
INSERT INTO product_game_modes (product_id, mode_id) VALUES ('a5000000-0000-4000-8000-000000000005', 'a3000000-0000-4000-8000-000000000001');

INSERT INTO product_game_modes (product_id, mode_id) VALUES ('a5000000-0000-4000-8000-000000000006', 'a3000000-0000-4000-8000-000000000001');
INSERT INTO product_game_modes (product_id, mode_id) VALUES ('a5000000-0000-4000-8000-000000000006', 'a3000000-0000-4000-8000-000000000002');
INSERT INTO product_game_modes (product_id, mode_id) VALUES ('a5000000-0000-4000-8000-000000000006', 'a3000000-0000-4000-8000-000000000004');

-- 10. Idiomas por producto
-- Elden Ring
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001');
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000002');

-- Cyberpunk 2077
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000002', 'a4000000-0000-4000-8000-000000000003');
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000002', 'a4000000-0000-4000-8000-000000000004');
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000002', 'a4000000-0000-4000-8000-000000000005');
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000002', 'a4000000-0000-4000-8000-000000000006');

-- The Legend of Zelda: Tears of the Kingdom
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000003', 'a4000000-0000-4000-8000-000000000007');
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000003', 'a4000000-0000-4000-8000-000000000008');
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000003', 'a4000000-0000-4000-8000-000000000004');
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000003', 'a4000000-0000-4000-8000-000000000009');

-- Starfield
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000004', 'a4000000-0000-4000-8000-000000000001');
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000004', 'a4000000-0000-4000-8000-000000000010');

-- Final Fantasy XVI
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000005', 'a4000000-0000-4000-8000-000000000011');
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000005', 'a4000000-0000-4000-8000-000000000004');
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000005', 'a4000000-0000-4000-8000-000000000009');

-- Baldur's Gate 3
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000006', 'a4000000-0000-4000-8000-000000000012');
INSERT INTO product_languages (product_id, language_id) VALUES ('a5000000-0000-4000-8000-000000000006', 'a4000000-0000-4000-8000-000000000010');
