import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" ADD COLUMN "is_article" boolean DEFAULT false;
  ALTER TABLE "_pages_v" ADD COLUMN "version_is_article" boolean DEFAULT false;`)
  // The two guides moved from the old site are articles; the other pages stay WebPage.
  await db.execute(sql`
   UPDATE "pages" SET "is_article" = true
   WHERE "id" IN (
     SELECT "_parent_id" FROM "pages_locales"
     WHERE "_locale" = 'uk' AND "slug" IN ('yak-myty-tangle-teezer', 'yak-vidriznyty-oryhinal')
   );`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" DROP COLUMN "is_article";
  ALTER TABLE "_pages_v" DROP COLUMN "version_is_article";`)
}
