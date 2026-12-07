import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_categories_google_product_category" AS ENUM('487', '486', '8452', '1483', '502988', '171', '6385');
  CREATE TABLE "merchant_feed" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"enabled" boolean DEFAULT true,
  	"shipping_price" numeric DEFAULT 80 NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "products" ADD COLUMN "merchant_exclude" boolean DEFAULT false;
  ALTER TABLE "products" ADD COLUMN "merchant_custom_label0" varchar;
  ALTER TABLE "products" ADD COLUMN "merchant_custom_label1" varchar;
  ALTER TABLE "products" ADD COLUMN "merchant_custom_label2" varchar;
  ALTER TABLE "products" ADD COLUMN "merchant_custom_label3" varchar;
  ALTER TABLE "products" ADD COLUMN "merchant_custom_label4" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_merchant_exclude" boolean DEFAULT false;
  ALTER TABLE "_products_v" ADD COLUMN "version_merchant_custom_label0" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_merchant_custom_label1" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_merchant_custom_label2" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_merchant_custom_label3" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_merchant_custom_label4" varchar;
  ALTER TABLE "categories" ADD COLUMN "google_product_category" "enum_categories_google_product_category";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "merchant_feed" CASCADE;
  ALTER TABLE "products" DROP COLUMN "merchant_exclude";
  ALTER TABLE "products" DROP COLUMN "merchant_custom_label0";
  ALTER TABLE "products" DROP COLUMN "merchant_custom_label1";
  ALTER TABLE "products" DROP COLUMN "merchant_custom_label2";
  ALTER TABLE "products" DROP COLUMN "merchant_custom_label3";
  ALTER TABLE "products" DROP COLUMN "merchant_custom_label4";
  ALTER TABLE "_products_v" DROP COLUMN "version_merchant_exclude";
  ALTER TABLE "_products_v" DROP COLUMN "version_merchant_custom_label0";
  ALTER TABLE "_products_v" DROP COLUMN "version_merchant_custom_label1";
  ALTER TABLE "_products_v" DROP COLUMN "version_merchant_custom_label2";
  ALTER TABLE "_products_v" DROP COLUMN "version_merchant_custom_label3";
  ALTER TABLE "_products_v" DROP COLUMN "version_merchant_custom_label4";
  ALTER TABLE "categories" DROP COLUMN "google_product_category";
  DROP TYPE "public"."enum_categories_google_product_category";`)
}
