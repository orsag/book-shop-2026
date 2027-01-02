-- The previous migration dropped "coverUrl", but schema.prisma still uses it.
-- IF NOT EXISTS: databases that already got the column through `db push` keep it and its data.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "coverUrl" TEXT NOT NULL DEFAULT '';
