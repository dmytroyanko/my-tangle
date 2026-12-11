import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_home_page_features_items_icon" AS ENUM('teeth', 'gentle', 'hair', 'water', 'colours', 'award', 'original');
  CREATE TABLE "home_page_features_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon" "enum_home_page_features_items_icon" NOT NULL
  );
  
  CREATE TABLE "home_page_features_items_locales" (
  	"title" varchar NOT NULL,
  	"text" jsonb NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "home_page_locales" (
  	"features_title" varchar,
  	"features_intro" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  ALTER TABLE "home_page_features_items" ADD CONSTRAINT "home_page_features_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_page_features_items_locales" ADD CONSTRAINT "home_page_features_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page_features_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_page_locales" ADD CONSTRAINT "home_page_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_page_features_items_order_idx" ON "home_page_features_items" USING btree ("_order");
  CREATE INDEX "home_page_features_items_parent_id_idx" ON "home_page_features_items" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "home_page_features_items_locales_locale_parent_id_unique" ON "home_page_features_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_page_features_items_locales_parent_id_idx" ON "home_page_features_items_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "home_page_locales_locale_parent_id_unique" ON "home_page_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_page_locales_parent_id_idx" ON "home_page_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "home_page_features_items" CASCADE;
  DROP TABLE "home_page_features_items_locales" CASCADE;
  DROP TABLE "home_page_locales" CASCADE;
  DROP TYPE "public"."enum_home_page_features_items_icon";`)
}
