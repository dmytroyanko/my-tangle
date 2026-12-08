import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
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
  
  ALTER TABLE "order_notifications_emails" ADD CONSTRAINT "order_notifications_emails_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."order_notifications"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "order_notifications_emails_order_idx" ON "order_notifications_emails" USING btree ("_order");
  CREATE INDEX "order_notifications_emails_parent_id_idx" ON "order_notifications_emails" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "order_notifications_emails" CASCADE;
  DROP TABLE "order_notifications" CASCADE;`)
}
