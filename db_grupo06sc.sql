-- =====================================================================
-- UNEXO - Base de datos del modelo de dominio (grupo06sc)
-- PostgreSQL 15+  ·  Base: db_grupo06sc  ·  Esquema: public
--
-- Tablas (segun el diagrama de clases):
--   users (con rol_id), roles, programas, modulos, programa_modulo,
--   cohortes, grupos, horarios, matriculas
--
-- 1) ELIMINA todo lo que exista en el esquema public.
-- 2) CREA solo las tablas del modelo.
-- 3) Inserta los 3 roles del sistema.
--
-- Uso:  psql -h db.tecnoweb.org.bo -U grupo06sc -d db_grupo06sc -f db_grupo06sc.sql
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Eliminar todo
-- ---------------------------------------------------------------------
DO $$
DECLARE r record;
BEGIN
    FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
        EXECUTE format('DROP TABLE IF EXISTS public.%I CASCADE', r.tablename);
    END LOOP;
    FOR r IN SELECT viewname FROM pg_views WHERE schemaname = 'public' LOOP
        EXECUTE format('DROP VIEW IF EXISTS public.%I CASCADE', r.viewname);
    END LOOP;
    FOR r IN SELECT sequencename FROM pg_sequences WHERE schemaname = 'public' LOOP
        EXECUTE format('DROP SEQUENCE IF EXISTS public.%I CASCADE', r.sequencename);
    END LOOP;
    FOR r IN SELECT p.oid::regprocedure AS firma
             FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
             WHERE n.nspname = 'public'
               AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e') LOOP
        EXECUTE format('DROP FUNCTION IF EXISTS %s CASCADE', r.firma);
    END LOOP;
END $$;

-- ---------------------------------------------------------------------
-- 2) Crear las tablas del modelo
-- ---------------------------------------------------------------------
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SET client_min_messages = warning;
SET search_path = public;

--
--

\restrict IUV0VIrxRGrisYUeD6c3pPVVNjyCb1sTYUUinfQ1XWssBeaY3wE5l40SqHGUROh

--
-- Name: cohortes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cohortes (
    id bigint NOT NULL,
    programa_id bigint NOT NULL,
    nombre character varying(255) NOT NULL,
    fecha_inicio date NOT NULL,
    fecha_fin date,
    estado character varying(20) DEFAULT 'planificado'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT ck_cohortes_estado CHECK (((estado)::text = ANY ((ARRAY['planificado'::character varying, 'en_convocatoria'::character varying, 'en_curso'::character varying, 'finalizado'::character varying, 'cancelado'::character varying])::text[]))),
    CONSTRAINT ck_cohortes_fechas CHECK (((fecha_fin IS NULL) OR (fecha_fin >= fecha_inicio)))
);

--
-- Name: cohortes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cohortes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: cohortes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cohortes_id_seq OWNED BY public.cohortes.id;

--
-- Name: grupos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.grupos (
    id bigint NOT NULL,
    modulo_id bigint NOT NULL,
    cohorte_id bigint,
    docente_id bigint,
    version integer NOT NULL,
    fecha_inicio date NOT NULL,
    fecha_fin date NOT NULL,
    cupo_minimo integer DEFAULT 20 NOT NULL,
    cupo_maximo integer,
    enlace_meet character varying(255),
    estado character varying(20) DEFAULT 'planificado'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT ck_grupos_cupos CHECK (((cupo_minimo > 0) AND ((cupo_maximo IS NULL) OR (cupo_maximo >= cupo_minimo)))),
    CONSTRAINT ck_grupos_estado CHECK (((estado)::text = ANY ((ARRAY['planificado'::character varying, 'en_convocatoria'::character varying, 'habilitado'::character varying, 'en_curso'::character varying, 'finalizado'::character varying, 'cancelado'::character varying])::text[]))),
    CONSTRAINT ck_grupos_fechas CHECK ((fecha_fin >= fecha_inicio))
);

--
-- Name: grupos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.grupos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: grupos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.grupos_id_seq OWNED BY public.grupos.id;

--
-- Name: horarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.horarios (
    id bigint NOT NULL,
    grupo_id bigint NOT NULL,
    dia_semana smallint NOT NULL,
    hora_inicio time(0) without time zone NOT NULL,
    hora_fin time(0) without time zone NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT ck_horarios_dia CHECK (((dia_semana >= 1) AND (dia_semana <= 7))),
    CONSTRAINT ck_horarios_horas CHECK ((hora_fin > hora_inicio))
);

--
-- Name: horarios_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.horarios_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: horarios_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.horarios_id_seq OWNED BY public.horarios.id;

--
-- Name: matriculas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.matriculas (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    grupo_id bigint NOT NULL,
    estado character varying(20) DEFAULT 'reservada'::character varying NOT NULL,
    origen character varying(10) DEFAULT 'manual'::character varying NOT NULL,
    crm_lead_id character varying(100),
    acepto_requisitos boolean DEFAULT false NOT NULL,
    fecha_aceptacion timestamp(0) without time zone,
    nota_final numeric(5,2),
    resultado character varying(15),
    motivo_retiro text,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT ck_matriculas_estado CHECK (((estado)::text = ANY ((ARRAY['reservada'::character varying, 'activa'::character varying, 'retirada'::character varying, 'finalizada'::character varying, 'anulada'::character varying])::text[]))),
    CONSTRAINT ck_matriculas_nota CHECK (((nota_final IS NULL) OR ((nota_final >= (0)::numeric) AND (nota_final <= (100)::numeric)))),
    CONSTRAINT ck_matriculas_origen CHECK (((origen)::text = ANY ((ARRAY['api'::character varying, 'manual'::character varying])::text[]))),
    CONSTRAINT ck_matriculas_resultado CHECK (((resultado IS NULL) OR ((resultado)::text = ANY ((ARRAY['aprobado'::character varying, 'reprobado'::character varying])::text[]))))
);

--
-- Name: matriculas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.matriculas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: matriculas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.matriculas_id_seq OWNED BY public.matriculas.id;

--
-- Name: modulos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.modulos (
    id bigint NOT NULL,
    codigo character varying(50) NOT NULL,
    nombre character varying(255) NOT NULL,
    descripcion text,
    requisitos text,
    temario text,
    horas integer DEFAULT 0 NOT NULL,
    precio numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    se_oferta_por_separado boolean DEFAULT true NOT NULL,
    estado_comercial character varying(20) DEFAULT 'borrador'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT ck_modulos_estado CHECK (((estado_comercial)::text = ANY ((ARRAY['borrador'::character varying, 'abierto'::character varying, 'cerrado'::character varying])::text[]))),
    CONSTRAINT ck_modulos_horas CHECK ((horas >= 0)),
    CONSTRAINT ck_modulos_precio CHECK ((precio >= (0)::numeric))
);

--
-- Name: modulos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.modulos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: modulos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.modulos_id_seq OWNED BY public.modulos.id;

--
-- Name: programa_modulo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.programa_modulo (
    id bigint NOT NULL,
    programa_id bigint NOT NULL,
    modulo_id bigint NOT NULL,
    orden integer NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT ck_pm_orden CHECK ((orden > 0))
);

--
-- Name: programa_modulo_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.programa_modulo_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: programa_modulo_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.programa_modulo_id_seq OWNED BY public.programa_modulo.id;

--
-- Name: programas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.programas (
    id bigint NOT NULL,
    codigo character varying(50) NOT NULL,
    nombre character varying(255) NOT NULL,
    descripcion text,
    cantidad_modulos integer NOT NULL,
    precio_contado numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    estado_comercial character varying(20) DEFAULT 'borrador'::character varying NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT ck_programas_cantidad CHECK ((cantidad_modulos > 0)),
    CONSTRAINT ck_programas_estado CHECK (((estado_comercial)::text = ANY ((ARRAY['borrador'::character varying, 'abierto'::character varying, 'cerrado'::character varying])::text[]))),
    CONSTRAINT ck_programas_precio CHECK ((precio_contado >= (0)::numeric))
);

--
-- Name: programas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.programas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: programas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.programas_id_seq OWNED BY public.programas.id;

--
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.roles (
    id bigint NOT NULL,
    nombre character varying(50) NOT NULL,
    descripcion character varying(255),
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone
);

--
-- Name: roles_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.roles_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: roles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.roles_id_seq OWNED BY public.roles.id;

--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    name character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    email_verified_at timestamp(0) without time zone,
    password character varying(255) NOT NULL,
    remember_token character varying(100),
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    apellidos character varying(255) NOT NULL,
    documento character varying(30) NOT NULL,
    correo_institucional character varying(255),
    telefono character varying(30) NOT NULL,
    activo boolean DEFAULT true NOT NULL,
    google_id character varying(255),
    moodle_user_id character varying(255),
    crm_id character varying(255),
    debe_cambiar_password boolean DEFAULT true NOT NULL,
    rol_id bigint
);

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;

--
-- Name: cohortes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cohortes ALTER COLUMN id SET DEFAULT nextval('public.cohortes_id_seq'::regclass);

--
-- Name: grupos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grupos ALTER COLUMN id SET DEFAULT nextval('public.grupos_id_seq'::regclass);

--
-- Name: horarios id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.horarios ALTER COLUMN id SET DEFAULT nextval('public.horarios_id_seq'::regclass);

--
-- Name: matriculas id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matriculas ALTER COLUMN id SET DEFAULT nextval('public.matriculas_id_seq'::regclass);

--
-- Name: modulos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modulos ALTER COLUMN id SET DEFAULT nextval('public.modulos_id_seq'::regclass);

--
-- Name: programa_modulo id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programa_modulo ALTER COLUMN id SET DEFAULT nextval('public.programa_modulo_id_seq'::regclass);

--
-- Name: programas id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programas ALTER COLUMN id SET DEFAULT nextval('public.programas_id_seq'::regclass);

--
-- Name: roles id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles ALTER COLUMN id SET DEFAULT nextval('public.roles_id_seq'::regclass);

--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);

--
-- Name: cohortes cohortes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cohortes
    ADD CONSTRAINT cohortes_pkey PRIMARY KEY (id);

--
-- Name: grupos grupos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grupos
    ADD CONSTRAINT grupos_pkey PRIMARY KEY (id);

--
-- Name: horarios horarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.horarios
    ADD CONSTRAINT horarios_pkey PRIMARY KEY (id);

--
-- Name: matriculas matriculas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matriculas
    ADD CONSTRAINT matriculas_pkey PRIMARY KEY (id);

--
-- Name: modulos modulos_codigo_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modulos
    ADD CONSTRAINT modulos_codigo_unique UNIQUE (codigo);

--
-- Name: modulos modulos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modulos
    ADD CONSTRAINT modulos_pkey PRIMARY KEY (id);

--
-- Name: programa_modulo programa_modulo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programa_modulo
    ADD CONSTRAINT programa_modulo_pkey PRIMARY KEY (id);

--
-- Name: programas programas_codigo_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programas
    ADD CONSTRAINT programas_codigo_unique UNIQUE (codigo);

--
-- Name: programas programas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programas
    ADD CONSTRAINT programas_pkey PRIMARY KEY (id);

--
-- Name: roles roles_nombre_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_nombre_unique UNIQUE (nombre);

--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);

--
-- Name: grupos uq_grupos_modulo_version; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grupos
    ADD CONSTRAINT uq_grupos_modulo_version UNIQUE (modulo_id, version);

--
-- Name: matriculas uq_matriculas_lead_grupo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matriculas
    ADD CONSTRAINT uq_matriculas_lead_grupo UNIQUE (crm_lead_id, grupo_id);

--
-- Name: matriculas uq_matriculas_user_grupo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matriculas
    ADD CONSTRAINT uq_matriculas_user_grupo UNIQUE (user_id, grupo_id);

--
-- Name: programa_modulo uq_pm_programa_modulo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programa_modulo
    ADD CONSTRAINT uq_pm_programa_modulo UNIQUE (programa_id, modulo_id);

--
-- Name: programa_modulo uq_pm_programa_orden; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programa_modulo
    ADD CONSTRAINT uq_pm_programa_orden UNIQUE (programa_id, orden);

--
-- Name: users users_correo_institucional_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_correo_institucional_unique UNIQUE (correo_institucional);

--
-- Name: users users_crm_id_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_crm_id_unique UNIQUE (crm_id);

--
-- Name: users users_documento_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_documento_unique UNIQUE (documento);

--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);

--
-- Name: users users_google_id_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_google_id_unique UNIQUE (google_id);

--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);

--
-- Name: idx_cohortes_programa; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cohortes_programa ON public.cohortes USING btree (programa_id);

--
-- Name: idx_grupos_cohorte; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_grupos_cohorte ON public.grupos USING btree (cohorte_id);

--
-- Name: idx_grupos_docente; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_grupos_docente ON public.grupos USING btree (docente_id);

--
-- Name: idx_grupos_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_grupos_estado ON public.grupos USING btree (estado);

--
-- Name: idx_grupos_modulo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_grupos_modulo ON public.grupos USING btree (modulo_id);

--
-- Name: idx_horarios_grupo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_horarios_grupo ON public.horarios USING btree (grupo_id);

--
-- Name: idx_matriculas_grupo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_matriculas_grupo ON public.matriculas USING btree (grupo_id, estado);

--
-- Name: idx_matriculas_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_matriculas_user ON public.matriculas USING btree (user_id);

--
-- Name: idx_modulos_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_modulos_estado ON public.modulos USING btree (estado_comercial);

--
-- Name: idx_pm_programa; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pm_programa ON public.programa_modulo USING btree (programa_id, orden);

--
-- Name: idx_programas_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_programas_estado ON public.programas USING btree (estado_comercial);

--
-- Name: cohortes cohortes_programa_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cohortes
    ADD CONSTRAINT cohortes_programa_id_foreign FOREIGN KEY (programa_id) REFERENCES public.programas(id) ON DELETE RESTRICT;

--
-- Name: grupos grupos_cohorte_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grupos
    ADD CONSTRAINT grupos_cohorte_id_foreign FOREIGN KEY (cohorte_id) REFERENCES public.cohortes(id) ON DELETE RESTRICT;

--
-- Name: grupos grupos_docente_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grupos
    ADD CONSTRAINT grupos_docente_id_foreign FOREIGN KEY (docente_id) REFERENCES public.users(id) ON DELETE RESTRICT;

--
-- Name: grupos grupos_modulo_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grupos
    ADD CONSTRAINT grupos_modulo_id_foreign FOREIGN KEY (modulo_id) REFERENCES public.modulos(id) ON DELETE RESTRICT;

--
-- Name: horarios horarios_grupo_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.horarios
    ADD CONSTRAINT horarios_grupo_id_foreign FOREIGN KEY (grupo_id) REFERENCES public.grupos(id) ON DELETE CASCADE;

--
-- Name: matriculas matriculas_grupo_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matriculas
    ADD CONSTRAINT matriculas_grupo_id_foreign FOREIGN KEY (grupo_id) REFERENCES public.grupos(id) ON DELETE RESTRICT;

--
-- Name: matriculas matriculas_user_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matriculas
    ADD CONSTRAINT matriculas_user_id_foreign FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE RESTRICT;

--
-- Name: programa_modulo programa_modulo_modulo_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programa_modulo
    ADD CONSTRAINT programa_modulo_modulo_id_foreign FOREIGN KEY (modulo_id) REFERENCES public.modulos(id) ON DELETE RESTRICT;

--
-- Name: programa_modulo programa_modulo_programa_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programa_modulo
    ADD CONSTRAINT programa_modulo_programa_id_foreign FOREIGN KEY (programa_id) REFERENCES public.programas(id) ON DELETE RESTRICT;

--
-- Name: users users_rol_id_foreign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_rol_id_foreign FOREIGN KEY (rol_id) REFERENCES public.roles(id) ON DELETE RESTRICT;

--
--

\unrestrict IUV0VIrxRGrisYUeD6c3pPVVNjyCb1sTYUUinfQ1XWssBeaY3wE5l40SqHGUROh


-- ---------------------------------------------------------------------
-- 3) Roles del sistema
-- ---------------------------------------------------------------------
INSERT INTO public.roles (nombre, descripcion, created_at, updated_at) VALUES
    ('estudiante',    'Alumno matriculado en programas.',   now(), now()),
    ('docente',       'Imparte modulos y califica alumnos.', now(), now()),
    ('administrador', 'Acceso total al sistema.',            now(), now());
