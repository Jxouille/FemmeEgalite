import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_articles_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__articles_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'editrice');
  CREATE TYPE "public"."enum_accueil_blocks_bandeau_couleur" AS ENUM('violet', 'vert', 'clair');
  CREATE TYPE "public"."enum_accueil_blocks_bandeau_bouton_type_lien" AS ENUM('page', 'categorie', 'article', 'url');
  CREATE TYPE "public"."enum_accueil_blocks_derniers_articles_affichage" AS ENUM('complet', 'cartes');
  CREATE TYPE "public"."enum_accueil_blocks_galerie_colonnes" AS ENUM('2', '3', '4');
  CREATE TYPE "public"."enum_accueil_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__accueil_v_blocks_bandeau_couleur" AS ENUM('violet', 'vert', 'clair');
  CREATE TYPE "public"."enum__accueil_v_blocks_bandeau_bouton_type_lien" AS ENUM('page', 'categorie', 'article', 'url');
  CREATE TYPE "public"."enum__accueil_v_blocks_derniers_articles_affichage" AS ENUM('complet', 'cartes');
  CREATE TYPE "public"."enum__accueil_v_blocks_galerie_colonnes" AS ENUM('2', '3', '4');
  CREATE TYPE "public"."enum__accueil_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_navigation_onglets_sous_onglets_type_lien" AS ENUM('page', 'categorie', 'article', 'url');
  CREATE TYPE "public"."enum_navigation_onglets_type_lien" AS ENUM('aucun', 'page', 'categorie', 'article', 'url');
  CREATE TYPE "public"."enum_parametres_reseaux_reseau" AS ENUM('facebook', 'instagram', 'youtube', 'x', 'autre');
  CREATE TABLE "articles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"image_une_id" integer,
  	"contenu" jsonb,
  	"resume" varchar,
  	"date_publication" timestamp(3) with time zone,
  	"epingle" boolean DEFAULT false,
  	"a_verifier" boolean DEFAULT false,
  	"note_verification" varchar,
  	"slug" varchar,
  	"texte_recherche" varchar,
  	"ancienne_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_articles_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "articles_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer,
  	"categories_id" integer
  );
  
  CREATE TABLE "_articles_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_titre" varchar,
  	"version_image_une_id" integer,
  	"version_contenu" jsonb,
  	"version_resume" varchar,
  	"version_date_publication" timestamp(3) with time zone,
  	"version_epingle" boolean DEFAULT false,
  	"version_a_verifier" boolean DEFAULT false,
  	"version_note_verification" varchar,
  	"version_slug" varchar,
  	"version_texte_recherche" varchar,
  	"version_ancienne_url" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__articles_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_articles_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer,
  	"categories_id" integer
  );
  
  CREATE TABLE "pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"contenu" jsonb,
  	"resume" varchar,
  	"slug" varchar,
  	"texte_recherche" varchar,
  	"ancienne_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_titre" varchar,
  	"version_contenu" jsonb,
  	"version_resume" varchar,
  	"version_slug" varchar,
  	"version_texte_recherche" varchar,
  	"version_ancienne_url" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nom" varchar NOT NULL,
  	"slug" varchar,
  	"description" varchar,
  	"parent_id" integer,
  	"ancienne_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"legende" varchar,
  	"ancienne_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_vignette_url" varchar,
  	"sizes_vignette_width" numeric,
  	"sizes_vignette_height" numeric,
  	"sizes_vignette_mime_type" varchar,
  	"sizes_vignette_filesize" numeric,
  	"sizes_vignette_filename" varchar,
  	"sizes_moyenne_url" varchar,
  	"sizes_moyenne_width" numeric,
  	"sizes_moyenne_height" numeric,
  	"sizes_moyenne_mime_type" varchar,
  	"sizes_moyenne_filesize" numeric,
  	"sizes_moyenne_filename" varchar,
  	"sizes_grande_url" varchar,
  	"sizes_grande_width" numeric,
  	"sizes_grande_height" numeric,
  	"sizes_grande_mime_type" varchar,
  	"sizes_grande_filesize" numeric,
  	"sizes_grande_filename" varchar
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nom" varchar,
  	"role" "enum_users_role" DEFAULT 'editrice' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"articles_id" integer,
  	"pages_id" integer,
  	"categories_id" integer,
  	"media_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "accueil_blocks_bandeau" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"texte" varchar,
  	"image_id" integer,
  	"couleur" "enum_accueil_blocks_bandeau_couleur" DEFAULT 'violet',
  	"bouton_libelle" varchar,
  	"bouton_type_lien" "enum_accueil_blocks_bandeau_bouton_type_lien" DEFAULT 'page',
  	"bouton_page_id" integer,
  	"bouton_categorie_id" integer,
  	"bouton_article_id" integer,
  	"bouton_url" varchar,
  	"bouton_nouvel_onglet" boolean,
  	"block_name" varchar
  );
  
  CREATE TABLE "accueil_blocks_articles_une" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titre" varchar DEFAULT 'À la une',
  	"inclure_epingles" boolean DEFAULT true,
  	"block_name" varchar
  );
  
  CREATE TABLE "accueil_blocks_derniers_articles" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titre" varchar DEFAULT 'Dernières actualités',
  	"nombre" numeric DEFAULT 10,
  	"categorie_id" integer,
  	"affichage" "enum_accueil_blocks_derniers_articles_affichage" DEFAULT 'complet',
  	"lien_tous" boolean DEFAULT true,
  	"block_name" varchar
  );
  
  CREATE TABLE "accueil_blocks_categorie" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"categorie_id" integer,
  	"nombre" numeric DEFAULT 4,
  	"block_name" varchar
  );
  
  CREATE TABLE "accueil_blocks_texte_libre" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"contenu" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "accueil_blocks_galerie_images" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"lien" varchar
  );
  
  CREATE TABLE "accueil_blocks_galerie" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"colonnes" "enum_accueil_blocks_galerie_colonnes" DEFAULT '3',
  	"block_name" varchar
  );
  
  CREATE TABLE "accueil" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_status" "enum_accueil_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "accueil_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"articles_id" integer
  );
  
  CREATE TABLE "_accueil_v_blocks_bandeau" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"texte" varchar,
  	"image_id" integer,
  	"couleur" "enum__accueil_v_blocks_bandeau_couleur" DEFAULT 'violet',
  	"bouton_libelle" varchar,
  	"bouton_type_lien" "enum__accueil_v_blocks_bandeau_bouton_type_lien" DEFAULT 'page',
  	"bouton_page_id" integer,
  	"bouton_categorie_id" integer,
  	"bouton_article_id" integer,
  	"bouton_url" varchar,
  	"bouton_nouvel_onglet" boolean,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_accueil_v_blocks_articles_une" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar DEFAULT 'À la une',
  	"inclure_epingles" boolean DEFAULT true,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_accueil_v_blocks_derniers_articles" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar DEFAULT 'Dernières actualités',
  	"nombre" numeric DEFAULT 10,
  	"categorie_id" integer,
  	"affichage" "enum__accueil_v_blocks_derniers_articles_affichage" DEFAULT 'complet',
  	"lien_tous" boolean DEFAULT true,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_accueil_v_blocks_categorie" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"categorie_id" integer,
  	"nombre" numeric DEFAULT 4,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_accueil_v_blocks_texte_libre" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"contenu" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_accueil_v_blocks_galerie_images" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"lien" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_accueil_v_blocks_galerie" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"colonnes" "enum__accueil_v_blocks_galerie_colonnes" DEFAULT '3',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_accueil_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version__status" "enum__accueil_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_accueil_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"articles_id" integer
  );
  
  CREATE TABLE "navigation_onglets_sous_onglets" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"libelle" varchar NOT NULL,
  	"type_lien" "enum_navigation_onglets_sous_onglets_type_lien" DEFAULT 'page' NOT NULL,
  	"page_id" integer,
  	"categorie_id" integer,
  	"article_id" integer,
  	"url" varchar,
  	"nouvel_onglet" boolean
  );
  
  CREATE TABLE "navigation_onglets" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"libelle" varchar NOT NULL,
  	"type_lien" "enum_navigation_onglets_type_lien" DEFAULT 'aucun' NOT NULL,
  	"page_id" integer,
  	"categorie_id" integer,
  	"article_id" integer,
  	"url" varchar,
  	"nouvel_onglet" boolean
  );
  
  CREATE TABLE "navigation" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "parametres_reseaux" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"reseau" "enum_parametres_reseaux_reseau" NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "parametres" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nom_site" varchar DEFAULT 'Organisation de Femmes Égalité' NOT NULL,
  	"slogan" varchar DEFAULT 'Pour l’Émancipation et le Progrès Social',
  	"description" varchar DEFAULT 'L’Organisation de Femmes Égalité se mobilise pour les femmes des milieux populaires : droits des femmes, travailleuses sans-papiers, luttes sociales et solidarité internationale.',
  	"logo_id" integer,
  	"coordonnees_email" varchar,
  	"coordonnees_telephone" varchar,
  	"coordonnees_adresse" varchar,
  	"pied_de_page" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "articles" ADD CONSTRAINT "articles_image_une_id_media_id_fk" FOREIGN KEY ("image_une_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_parent_id_articles_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_image_une_id_media_id_fk" FOREIGN KEY ("version_image_une_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v_rels" ADD CONSTRAINT "_articles_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v_rels" ADD CONSTRAINT "_articles_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v_rels" ADD CONSTRAINT "_articles_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "accueil_blocks_bandeau" ADD CONSTRAINT "accueil_blocks_bandeau_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accueil_blocks_bandeau" ADD CONSTRAINT "accueil_blocks_bandeau_bouton_page_id_pages_id_fk" FOREIGN KEY ("bouton_page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accueil_blocks_bandeau" ADD CONSTRAINT "accueil_blocks_bandeau_bouton_categorie_id_categories_id_fk" FOREIGN KEY ("bouton_categorie_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accueil_blocks_bandeau" ADD CONSTRAINT "accueil_blocks_bandeau_bouton_article_id_articles_id_fk" FOREIGN KEY ("bouton_article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accueil_blocks_bandeau" ADD CONSTRAINT "accueil_blocks_bandeau_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."accueil"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "accueil_blocks_articles_une" ADD CONSTRAINT "accueil_blocks_articles_une_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."accueil"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "accueil_blocks_derniers_articles" ADD CONSTRAINT "accueil_blocks_derniers_articles_categorie_id_categories_id_fk" FOREIGN KEY ("categorie_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accueil_blocks_derniers_articles" ADD CONSTRAINT "accueil_blocks_derniers_articles_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."accueil"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "accueil_blocks_categorie" ADD CONSTRAINT "accueil_blocks_categorie_categorie_id_categories_id_fk" FOREIGN KEY ("categorie_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accueil_blocks_categorie" ADD CONSTRAINT "accueil_blocks_categorie_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."accueil"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "accueil_blocks_texte_libre" ADD CONSTRAINT "accueil_blocks_texte_libre_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."accueil"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "accueil_blocks_galerie_images" ADD CONSTRAINT "accueil_blocks_galerie_images_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accueil_blocks_galerie_images" ADD CONSTRAINT "accueil_blocks_galerie_images_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."accueil_blocks_galerie"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "accueil_blocks_galerie" ADD CONSTRAINT "accueil_blocks_galerie_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."accueil"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "accueil_rels" ADD CONSTRAINT "accueil_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."accueil"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "accueil_rels" ADD CONSTRAINT "accueil_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_bandeau" ADD CONSTRAINT "_accueil_v_blocks_bandeau_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_bandeau" ADD CONSTRAINT "_accueil_v_blocks_bandeau_bouton_page_id_pages_id_fk" FOREIGN KEY ("bouton_page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_bandeau" ADD CONSTRAINT "_accueil_v_blocks_bandeau_bouton_categorie_id_categories_id_fk" FOREIGN KEY ("bouton_categorie_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_bandeau" ADD CONSTRAINT "_accueil_v_blocks_bandeau_bouton_article_id_articles_id_fk" FOREIGN KEY ("bouton_article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_bandeau" ADD CONSTRAINT "_accueil_v_blocks_bandeau_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_accueil_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_articles_une" ADD CONSTRAINT "_accueil_v_blocks_articles_une_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_accueil_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_derniers_articles" ADD CONSTRAINT "_accueil_v_blocks_derniers_articles_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_accueil_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_derniers_articles" ADD CONSTRAINT "_accueil_v_blocks_derniers_articles_categorie_id_ca_e5ac3fa8_fk" FOREIGN KEY ("categorie_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_categorie" ADD CONSTRAINT "_accueil_v_blocks_categorie_categorie_id_categories_id_fk" FOREIGN KEY ("categorie_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_categorie" ADD CONSTRAINT "_accueil_v_blocks_categorie_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_accueil_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_texte_libre" ADD CONSTRAINT "_accueil_v_blocks_texte_libre_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_accueil_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_galerie_images" ADD CONSTRAINT "_accueil_v_blocks_galerie_images_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_galerie_images" ADD CONSTRAINT "_accueil_v_blocks_galerie_images_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_accueil_v_blocks_galerie"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_accueil_v_blocks_galerie" ADD CONSTRAINT "_accueil_v_blocks_galerie_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_accueil_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_accueil_v_rels" ADD CONSTRAINT "_accueil_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_accueil_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_accueil_v_rels" ADD CONSTRAINT "_accueil_v_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_onglets_sous_onglets" ADD CONSTRAINT "navigation_onglets_sous_onglets_page_id_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "navigation_onglets_sous_onglets" ADD CONSTRAINT "navigation_onglets_sous_onglets_categorie_id_categories_id_fk" FOREIGN KEY ("categorie_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "navigation_onglets_sous_onglets" ADD CONSTRAINT "navigation_onglets_sous_onglets_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "navigation_onglets_sous_onglets" ADD CONSTRAINT "navigation_onglets_sous_onglets_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation_onglets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_onglets" ADD CONSTRAINT "navigation_onglets_page_id_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "navigation_onglets" ADD CONSTRAINT "navigation_onglets_categorie_id_categories_id_fk" FOREIGN KEY ("categorie_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "navigation_onglets" ADD CONSTRAINT "navigation_onglets_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "navigation_onglets" ADD CONSTRAINT "navigation_onglets_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "parametres_reseaux" ADD CONSTRAINT "parametres_reseaux_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."parametres"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "parametres" ADD CONSTRAINT "parametres_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "articles_image_une_idx" ON "articles" USING btree ("image_une_id");
  CREATE INDEX "articles_date_publication_idx" ON "articles" USING btree ("date_publication");
  CREATE INDEX "articles_epingle_idx" ON "articles" USING btree ("epingle");
  CREATE INDEX "articles_a_verifier_idx" ON "articles" USING btree ("a_verifier");
  CREATE UNIQUE INDEX "articles_slug_idx" ON "articles" USING btree ("slug");
  CREATE UNIQUE INDEX "articles_ancienne_url_idx" ON "articles" USING btree ("ancienne_url");
  CREATE INDEX "articles_updated_at_idx" ON "articles" USING btree ("updated_at");
  CREATE INDEX "articles_created_at_idx" ON "articles" USING btree ("created_at");
  CREATE INDEX "articles__status_idx" ON "articles" USING btree ("_status");
  CREATE INDEX "articles_rels_order_idx" ON "articles_rels" USING btree ("order");
  CREATE INDEX "articles_rels_parent_idx" ON "articles_rels" USING btree ("parent_id");
  CREATE INDEX "articles_rels_path_idx" ON "articles_rels" USING btree ("path");
  CREATE INDEX "articles_rels_media_id_idx" ON "articles_rels" USING btree ("media_id");
  CREATE INDEX "articles_rels_categories_id_idx" ON "articles_rels" USING btree ("categories_id");
  CREATE INDEX "_articles_v_parent_idx" ON "_articles_v" USING btree ("parent_id");
  CREATE INDEX "_articles_v_version_version_image_une_idx" ON "_articles_v" USING btree ("version_image_une_id");
  CREATE INDEX "_articles_v_version_version_date_publication_idx" ON "_articles_v" USING btree ("version_date_publication");
  CREATE INDEX "_articles_v_version_version_epingle_idx" ON "_articles_v" USING btree ("version_epingle");
  CREATE INDEX "_articles_v_version_version_a_verifier_idx" ON "_articles_v" USING btree ("version_a_verifier");
  CREATE INDEX "_articles_v_version_version_slug_idx" ON "_articles_v" USING btree ("version_slug");
  CREATE INDEX "_articles_v_version_version_ancienne_url_idx" ON "_articles_v" USING btree ("version_ancienne_url");
  CREATE INDEX "_articles_v_version_version_updated_at_idx" ON "_articles_v" USING btree ("version_updated_at");
  CREATE INDEX "_articles_v_version_version_created_at_idx" ON "_articles_v" USING btree ("version_created_at");
  CREATE INDEX "_articles_v_version_version__status_idx" ON "_articles_v" USING btree ("version__status");
  CREATE INDEX "_articles_v_created_at_idx" ON "_articles_v" USING btree ("created_at");
  CREATE INDEX "_articles_v_updated_at_idx" ON "_articles_v" USING btree ("updated_at");
  CREATE INDEX "_articles_v_latest_idx" ON "_articles_v" USING btree ("latest");
  CREATE INDEX "_articles_v_autosave_idx" ON "_articles_v" USING btree ("autosave");
  CREATE INDEX "_articles_v_rels_order_idx" ON "_articles_v_rels" USING btree ("order");
  CREATE INDEX "_articles_v_rels_parent_idx" ON "_articles_v_rels" USING btree ("parent_id");
  CREATE INDEX "_articles_v_rels_path_idx" ON "_articles_v_rels" USING btree ("path");
  CREATE INDEX "_articles_v_rels_media_id_idx" ON "_articles_v_rels" USING btree ("media_id");
  CREATE INDEX "_articles_v_rels_categories_id_idx" ON "_articles_v_rels" USING btree ("categories_id");
  CREATE UNIQUE INDEX "pages_slug_idx" ON "pages" USING btree ("slug");
  CREATE UNIQUE INDEX "pages_ancienne_url_idx" ON "pages" USING btree ("ancienne_url");
  CREATE INDEX "pages_updated_at_idx" ON "pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "pages" USING btree ("created_at");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_ancienne_url_idx" ON "_pages_v" USING btree ("version_ancienne_url");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE INDEX "_pages_v_autosave_idx" ON "_pages_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "categories_slug_idx" ON "categories" USING btree ("slug");
  CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id");
  CREATE INDEX "categories_ancienne_url_idx" ON "categories" USING btree ("ancienne_url");
  CREATE INDEX "categories_updated_at_idx" ON "categories" USING btree ("updated_at");
  CREATE INDEX "categories_created_at_idx" ON "categories" USING btree ("created_at");
  CREATE INDEX "media_ancienne_url_idx" ON "media" USING btree ("ancienne_url");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_vignette_sizes_vignette_filename_idx" ON "media" USING btree ("sizes_vignette_filename");
  CREATE INDEX "media_sizes_moyenne_sizes_moyenne_filename_idx" ON "media" USING btree ("sizes_moyenne_filename");
  CREATE INDEX "media_sizes_grande_sizes_grande_filename_idx" ON "media" USING btree ("sizes_grande_filename");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_articles_id_idx" ON "payload_locked_documents_rels" USING btree ("articles_id");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("categories_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "accueil_blocks_bandeau_order_idx" ON "accueil_blocks_bandeau" USING btree ("_order");
  CREATE INDEX "accueil_blocks_bandeau_parent_id_idx" ON "accueil_blocks_bandeau" USING btree ("_parent_id");
  CREATE INDEX "accueil_blocks_bandeau_path_idx" ON "accueil_blocks_bandeau" USING btree ("_path");
  CREATE INDEX "accueil_blocks_bandeau_image_idx" ON "accueil_blocks_bandeau" USING btree ("image_id");
  CREATE INDEX "accueil_blocks_bandeau_bouton_bouton_page_idx" ON "accueil_blocks_bandeau" USING btree ("bouton_page_id");
  CREATE INDEX "accueil_blocks_bandeau_bouton_bouton_categorie_idx" ON "accueil_blocks_bandeau" USING btree ("bouton_categorie_id");
  CREATE INDEX "accueil_blocks_bandeau_bouton_bouton_article_idx" ON "accueil_blocks_bandeau" USING btree ("bouton_article_id");
  CREATE INDEX "accueil_blocks_articles_une_order_idx" ON "accueil_blocks_articles_une" USING btree ("_order");
  CREATE INDEX "accueil_blocks_articles_une_parent_id_idx" ON "accueil_blocks_articles_une" USING btree ("_parent_id");
  CREATE INDEX "accueil_blocks_articles_une_path_idx" ON "accueil_blocks_articles_une" USING btree ("_path");
  CREATE INDEX "accueil_blocks_derniers_articles_order_idx" ON "accueil_blocks_derniers_articles" USING btree ("_order");
  CREATE INDEX "accueil_blocks_derniers_articles_parent_id_idx" ON "accueil_blocks_derniers_articles" USING btree ("_parent_id");
  CREATE INDEX "accueil_blocks_derniers_articles_path_idx" ON "accueil_blocks_derniers_articles" USING btree ("_path");
  CREATE INDEX "accueil_blocks_derniers_articles_categorie_idx" ON "accueil_blocks_derniers_articles" USING btree ("categorie_id");
  CREATE INDEX "accueil_blocks_categorie_order_idx" ON "accueil_blocks_categorie" USING btree ("_order");
  CREATE INDEX "accueil_blocks_categorie_parent_id_idx" ON "accueil_blocks_categorie" USING btree ("_parent_id");
  CREATE INDEX "accueil_blocks_categorie_path_idx" ON "accueil_blocks_categorie" USING btree ("_path");
  CREATE INDEX "accueil_blocks_categorie_categorie_idx" ON "accueil_blocks_categorie" USING btree ("categorie_id");
  CREATE INDEX "accueil_blocks_texte_libre_order_idx" ON "accueil_blocks_texte_libre" USING btree ("_order");
  CREATE INDEX "accueil_blocks_texte_libre_parent_id_idx" ON "accueil_blocks_texte_libre" USING btree ("_parent_id");
  CREATE INDEX "accueil_blocks_texte_libre_path_idx" ON "accueil_blocks_texte_libre" USING btree ("_path");
  CREATE INDEX "accueil_blocks_galerie_images_order_idx" ON "accueil_blocks_galerie_images" USING btree ("_order");
  CREATE INDEX "accueil_blocks_galerie_images_parent_id_idx" ON "accueil_blocks_galerie_images" USING btree ("_parent_id");
  CREATE INDEX "accueil_blocks_galerie_images_image_idx" ON "accueil_blocks_galerie_images" USING btree ("image_id");
  CREATE INDEX "accueil_blocks_galerie_order_idx" ON "accueil_blocks_galerie" USING btree ("_order");
  CREATE INDEX "accueil_blocks_galerie_parent_id_idx" ON "accueil_blocks_galerie" USING btree ("_parent_id");
  CREATE INDEX "accueil_blocks_galerie_path_idx" ON "accueil_blocks_galerie" USING btree ("_path");
  CREATE INDEX "accueil__status_idx" ON "accueil" USING btree ("_status");
  CREATE INDEX "accueil_rels_order_idx" ON "accueil_rels" USING btree ("order");
  CREATE INDEX "accueil_rels_parent_idx" ON "accueil_rels" USING btree ("parent_id");
  CREATE INDEX "accueil_rels_path_idx" ON "accueil_rels" USING btree ("path");
  CREATE INDEX "accueil_rels_articles_id_idx" ON "accueil_rels" USING btree ("articles_id");
  CREATE INDEX "_accueil_v_blocks_bandeau_order_idx" ON "_accueil_v_blocks_bandeau" USING btree ("_order");
  CREATE INDEX "_accueil_v_blocks_bandeau_parent_id_idx" ON "_accueil_v_blocks_bandeau" USING btree ("_parent_id");
  CREATE INDEX "_accueil_v_blocks_bandeau_path_idx" ON "_accueil_v_blocks_bandeau" USING btree ("_path");
  CREATE INDEX "_accueil_v_blocks_bandeau_image_idx" ON "_accueil_v_blocks_bandeau" USING btree ("image_id");
  CREATE INDEX "_accueil_v_blocks_bandeau_bouton_bouton_page_idx" ON "_accueil_v_blocks_bandeau" USING btree ("bouton_page_id");
  CREATE INDEX "_accueil_v_blocks_bandeau_bouton_bouton_categorie_idx" ON "_accueil_v_blocks_bandeau" USING btree ("bouton_categorie_id");
  CREATE INDEX "_accueil_v_blocks_bandeau_bouton_bouton_article_idx" ON "_accueil_v_blocks_bandeau" USING btree ("bouton_article_id");
  CREATE INDEX "_accueil_v_blocks_articles_une_order_idx" ON "_accueil_v_blocks_articles_une" USING btree ("_order");
  CREATE INDEX "_accueil_v_blocks_articles_une_parent_id_idx" ON "_accueil_v_blocks_articles_une" USING btree ("_parent_id");
  CREATE INDEX "_accueil_v_blocks_articles_une_path_idx" ON "_accueil_v_blocks_articles_une" USING btree ("_path");
  CREATE INDEX "_accueil_v_blocks_derniers_articles_order_idx" ON "_accueil_v_blocks_derniers_articles" USING btree ("_order");
  CREATE INDEX "_accueil_v_blocks_derniers_articles_parent_id_idx" ON "_accueil_v_blocks_derniers_articles" USING btree ("_parent_id");
  CREATE INDEX "_accueil_v_blocks_derniers_articles_path_idx" ON "_accueil_v_blocks_derniers_articles" USING btree ("_path");
  CREATE INDEX "_accueil_v_blocks_derniers_articles_categorie_idx" ON "_accueil_v_blocks_derniers_articles" USING btree ("categorie_id");
  CREATE INDEX "_accueil_v_blocks_categorie_order_idx" ON "_accueil_v_blocks_categorie" USING btree ("_order");
  CREATE INDEX "_accueil_v_blocks_categorie_parent_id_idx" ON "_accueil_v_blocks_categorie" USING btree ("_parent_id");
  CREATE INDEX "_accueil_v_blocks_categorie_path_idx" ON "_accueil_v_blocks_categorie" USING btree ("_path");
  CREATE INDEX "_accueil_v_blocks_categorie_categorie_idx" ON "_accueil_v_blocks_categorie" USING btree ("categorie_id");
  CREATE INDEX "_accueil_v_blocks_texte_libre_order_idx" ON "_accueil_v_blocks_texte_libre" USING btree ("_order");
  CREATE INDEX "_accueil_v_blocks_texte_libre_parent_id_idx" ON "_accueil_v_blocks_texte_libre" USING btree ("_parent_id");
  CREATE INDEX "_accueil_v_blocks_texte_libre_path_idx" ON "_accueil_v_blocks_texte_libre" USING btree ("_path");
  CREATE INDEX "_accueil_v_blocks_galerie_images_order_idx" ON "_accueil_v_blocks_galerie_images" USING btree ("_order");
  CREATE INDEX "_accueil_v_blocks_galerie_images_parent_id_idx" ON "_accueil_v_blocks_galerie_images" USING btree ("_parent_id");
  CREATE INDEX "_accueil_v_blocks_galerie_images_image_idx" ON "_accueil_v_blocks_galerie_images" USING btree ("image_id");
  CREATE INDEX "_accueil_v_blocks_galerie_order_idx" ON "_accueil_v_blocks_galerie" USING btree ("_order");
  CREATE INDEX "_accueil_v_blocks_galerie_parent_id_idx" ON "_accueil_v_blocks_galerie" USING btree ("_parent_id");
  CREATE INDEX "_accueil_v_blocks_galerie_path_idx" ON "_accueil_v_blocks_galerie" USING btree ("_path");
  CREATE INDEX "_accueil_v_version_version__status_idx" ON "_accueil_v" USING btree ("version__status");
  CREATE INDEX "_accueil_v_created_at_idx" ON "_accueil_v" USING btree ("created_at");
  CREATE INDEX "_accueil_v_updated_at_idx" ON "_accueil_v" USING btree ("updated_at");
  CREATE INDEX "_accueil_v_latest_idx" ON "_accueil_v" USING btree ("latest");
  CREATE INDEX "_accueil_v_autosave_idx" ON "_accueil_v" USING btree ("autosave");
  CREATE INDEX "_accueil_v_rels_order_idx" ON "_accueil_v_rels" USING btree ("order");
  CREATE INDEX "_accueil_v_rels_parent_idx" ON "_accueil_v_rels" USING btree ("parent_id");
  CREATE INDEX "_accueil_v_rels_path_idx" ON "_accueil_v_rels" USING btree ("path");
  CREATE INDEX "_accueil_v_rels_articles_id_idx" ON "_accueil_v_rels" USING btree ("articles_id");
  CREATE INDEX "navigation_onglets_sous_onglets_order_idx" ON "navigation_onglets_sous_onglets" USING btree ("_order");
  CREATE INDEX "navigation_onglets_sous_onglets_parent_id_idx" ON "navigation_onglets_sous_onglets" USING btree ("_parent_id");
  CREATE INDEX "navigation_onglets_sous_onglets_page_idx" ON "navigation_onglets_sous_onglets" USING btree ("page_id");
  CREATE INDEX "navigation_onglets_sous_onglets_categorie_idx" ON "navigation_onglets_sous_onglets" USING btree ("categorie_id");
  CREATE INDEX "navigation_onglets_sous_onglets_article_idx" ON "navigation_onglets_sous_onglets" USING btree ("article_id");
  CREATE INDEX "navigation_onglets_order_idx" ON "navigation_onglets" USING btree ("_order");
  CREATE INDEX "navigation_onglets_parent_id_idx" ON "navigation_onglets" USING btree ("_parent_id");
  CREATE INDEX "navigation_onglets_page_idx" ON "navigation_onglets" USING btree ("page_id");
  CREATE INDEX "navigation_onglets_categorie_idx" ON "navigation_onglets" USING btree ("categorie_id");
  CREATE INDEX "navigation_onglets_article_idx" ON "navigation_onglets" USING btree ("article_id");
  CREATE INDEX "parametres_reseaux_order_idx" ON "parametres_reseaux" USING btree ("_order");
  CREATE INDEX "parametres_reseaux_parent_id_idx" ON "parametres_reseaux" USING btree ("_parent_id");
  CREATE INDEX "parametres_logo_idx" ON "parametres" USING btree ("logo_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "articles" CASCADE;
  DROP TABLE "articles_rels" CASCADE;
  DROP TABLE "_articles_v" CASCADE;
  DROP TABLE "_articles_v_rels" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "categories" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "accueil_blocks_bandeau" CASCADE;
  DROP TABLE "accueil_blocks_articles_une" CASCADE;
  DROP TABLE "accueil_blocks_derniers_articles" CASCADE;
  DROP TABLE "accueil_blocks_categorie" CASCADE;
  DROP TABLE "accueil_blocks_texte_libre" CASCADE;
  DROP TABLE "accueil_blocks_galerie_images" CASCADE;
  DROP TABLE "accueil_blocks_galerie" CASCADE;
  DROP TABLE "accueil" CASCADE;
  DROP TABLE "accueil_rels" CASCADE;
  DROP TABLE "_accueil_v_blocks_bandeau" CASCADE;
  DROP TABLE "_accueil_v_blocks_articles_une" CASCADE;
  DROP TABLE "_accueil_v_blocks_derniers_articles" CASCADE;
  DROP TABLE "_accueil_v_blocks_categorie" CASCADE;
  DROP TABLE "_accueil_v_blocks_texte_libre" CASCADE;
  DROP TABLE "_accueil_v_blocks_galerie_images" CASCADE;
  DROP TABLE "_accueil_v_blocks_galerie" CASCADE;
  DROP TABLE "_accueil_v" CASCADE;
  DROP TABLE "_accueil_v_rels" CASCADE;
  DROP TABLE "navigation_onglets_sous_onglets" CASCADE;
  DROP TABLE "navigation_onglets" CASCADE;
  DROP TABLE "navigation" CASCADE;
  DROP TABLE "parametres_reseaux" CASCADE;
  DROP TABLE "parametres" CASCADE;
  DROP TYPE "public"."enum_articles_status";
  DROP TYPE "public"."enum__articles_v_version_status";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_version_status";
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_accueil_blocks_bandeau_couleur";
  DROP TYPE "public"."enum_accueil_blocks_bandeau_bouton_type_lien";
  DROP TYPE "public"."enum_accueil_blocks_derniers_articles_affichage";
  DROP TYPE "public"."enum_accueil_blocks_galerie_colonnes";
  DROP TYPE "public"."enum_accueil_status";
  DROP TYPE "public"."enum__accueil_v_blocks_bandeau_couleur";
  DROP TYPE "public"."enum__accueil_v_blocks_bandeau_bouton_type_lien";
  DROP TYPE "public"."enum__accueil_v_blocks_derniers_articles_affichage";
  DROP TYPE "public"."enum__accueil_v_blocks_galerie_colonnes";
  DROP TYPE "public"."enum__accueil_v_version_status";
  DROP TYPE "public"."enum_navigation_onglets_sous_onglets_type_lien";
  DROP TYPE "public"."enum_navigation_onglets_type_lien";
  DROP TYPE "public"."enum_parametres_reseaux_reseau";`)
}
