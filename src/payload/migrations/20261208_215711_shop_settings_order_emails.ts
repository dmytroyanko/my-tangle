import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "shop_settings_order_emails" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL
  );
  
  -- The addresses move from their own global to the shop settings (a settings row is made if none was saved).
  INSERT INTO "shop_settings" ("updated_at", "created_at")
    SELECT now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM "shop_settings") AND EXISTS (SELECT 1 FROM "order_notifications_emails");
  INSERT INTO "shop_settings_order_emails" ("_order", "_parent_id", "id", "email")
    SELECT "_order", (SELECT min("id") FROM "shop_settings"), "id", "email" FROM "order_notifications_emails";
  DROP TABLE "order_notifications_emails" CASCADE;
  DROP TABLE "order_notifications" CASCADE;
  ALTER TABLE "shop_settings_order_emails" ADD CONSTRAINT "shop_settings_order_emails_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."shop_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "shop_settings_order_emails_order_idx" ON "shop_settings_order_emails" USING btree ("_order");
  CREATE INDEX "shop_settings_order_emails_parent_id_idx" ON "shop_settings_order_emails" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "order_notifications_emails" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL
  );
  
  CREATE TABLE "order_notifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  INSERT INTO "order_notifications" ("updated_at", "created_at")
    SELECT now(), now() WHERE EXISTS (SELECT 1 FROM "shop_settings_order_emails");
  INSERT INTO "order_notifications_emails" ("_order", "_parent_id", "id", "email")
    SELECT "_order", (SELECT min("id") FROM "order_notifications"), "id", "email" FROM "shop_settings_order_emails";
  DROP TABLE "shop_settings_order_emails" CASCADE;
  ALTER TABLE "order_notifications_emails" ADD CONSTRAINT "order_notifications_emails_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."order_notifications"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "order_notifications_emails_order_idx" ON "order_notifications_emails" USING btree ("_order");
  CREATE INDEX "order_notifications_emails_parent_id_idx" ON "order_notifications_emails" USING btree ("_parent_id");`)
}
