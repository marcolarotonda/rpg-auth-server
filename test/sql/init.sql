CREATE TABLE public.users (
	id int8 GENERATED ALWAYS AS IDENTITY NOT NULL,
	user_id uuid NOT NULL,
	email varchar(32) NOT NULL,
	password_hash varchar(255) NOT NULL,
	created_at timestamp DEFAULT now() NOT NULL,
	updated_at timestamp DEFAULT now() NOT NULL,
	last_login timestamp NULL,
    email_verified bool DEFAULT false NOT NULL,
	CONSTRAINT users_pkey PRIMARY KEY (id),
	CONSTRAINT users_user_id_key UNIQUE (user_id),
	CONSTRAINT users_username_key UNIQUE (email)
);

CREATE TABLE public.roles (
	id int8 GENERATED ALWAYS AS IDENTITY NOT NULL,
	role_key varchar(32) NOT NULL,
	CONSTRAINT roles_pkey PRIMARY KEY (id),
	CONSTRAINT roles_role_key_key UNIQUE (role_key)
);

CREATE TABLE public.user_roles (
	id int8 GENERATED ALWAYS AS IDENTITY NOT NULL,
	user_id int8 NOT NULL,
	role_id int8 NOT NULL,
	CONSTRAINT uq_user_role UNIQUE (user_id, role_id),
	CONSTRAINT user_roles_pkey PRIMARY KEY (id),
	CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES public.roles(id) ON DELETE CASCADE,
	CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE
);

CREATE TABLE public.email_verification_tokens (
	id int8 GENERATED ALWAYS AS IDENTITY NOT NULL,
	user_id int8 NOT NULL,
	token_hash varchar(255) NOT NULL,
	expires_at timestamp NOT NULL,
	created_at timestamp DEFAULT now() NOT NULL,
	used_at timestamp NULL,
	CONSTRAINT email_verification_tokens_pkey PRIMARY KEY (id),
	CONSTRAINT email_verification_tokens_token_hash_key UNIQUE (token_hash),
	CONSTRAINT email_verification_tokens_users_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE
);
CREATE INDEX email_verification_tokens_token_hash_idx ON public.email_verification_tokens USING btree (token_hash);

CREATE TABLE public.password_reset_tokens (
    id int8 GENERATED ALWAYS AS IDENTITY NOT NULL,
    user_id int8 NOT NULL,
    token_hash varchar(255) NOT NULL,
    expires_at timestamp NOT NULL,
    created_at timestamp DEFAULT now() NOT NULL,
    used_at timestamp NULL,
    CONSTRAINT password_reset_tokens_pkey PRIMARY KEY (id),
    CONSTRAINT password_reset_tokens_token_hash_key UNIQUE (token_hash),
    CONSTRAINT password_reset_tokens_users_fk
        FOREIGN KEY (user_id)
        REFERENCES public.users(id)
        ON DELETE CASCADE
);

CREATE TABLE public.refresh_tokens (
    id int8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id int8 NOT NULL,
    jti uuid NOT NULL UNIQUE,
    revoked boolean NOT NULL DEFAULT false,
    created_at timestamp NOT NULL DEFAULT now(),
    expires_at timestamp NOT NULL,
    CONSTRAINT refresh_tokens_user_fk
        FOREIGN KEY (user_id)
        REFERENCES public.users(id)
        ON DELETE CASCADE
);
