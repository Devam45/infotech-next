# Database backups

Supabase's free plan keeps no backups, so a GitHub Action
([`.github/workflows/backup.yml`](../../.github/workflows/backup.yml)) makes one every
**Sunday at 02:00 IST**: it dumps the shop's data, encrypts it with AES-256 using a passphrase only
you hold, and keeps the last **four weeks** as private files on the repository. GitHub only ever
stores the encrypted file.

**Included:** everything in the `public` schema: products, categories, product image records,
leads, repair tickets, chats and transcripts, reviews, FAQs, gallery entries, shop settings,
analytics, audit log.
**Not included:** the photo files themselves (Supabase Storage) and the owner's login (Supabase
Auth). Keep the original photos on the shop computer; the login can be recreated.

## One-time setup (about 10 minutes)

1. **Get the database address.** Supabase dashboard → your project → **Connect** (top bar) →
   **Connection string** → choose **Session pooler** (not "Direct connection": GitHub can't reach
   that one). Copy the URI. It looks like
   `postgresql://postgres.<project-ref>:[YOUR-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`.
   Replace `[YOUR-PASSWORD]` with the database password. If you don't know it: Project Settings →
   Database → **Reset database password** (the website is not affected; it uses API keys). If the
   password contains `@ : / ? # %`, use a password without them, or URL-encode those characters.
2. **Make a passphrase.** At least 20 characters; six random words work well
   (e.g. `mango-window-river-seven-paper-lamp`). **Store it in a password manager.** Without it the
   backups cannot be opened by anyone, including you.
3. **Add both as secrets.** GitHub → the repository → **Settings → Secrets and variables →
   Actions → New repository secret**:
   - `SUPABASE_DB_URL` = the URI from step 1
   - `BACKUP_PASSPHRASE` = the passphrase from step 2
4. **Test it now.** GitHub → **Actions → Database backup → Run workflow**. After about a minute
   the run is green and shows an artifact named `infotech-db-YYYY-MM-DD`.

## Restoring

Restore into a **new** Supabase project first, never straight over the live one: the backup is up
to a week old, and anything newer would be lost.

You need GnuPG (Windows: [Gpg4win](https://www.gpg4win.org/)) and the PostgreSQL 17 tools
(`pg_restore`, from the PostgreSQL installer).

1. GitHub → **Actions → Database backup** → the run you want → download the artifact and unzip it.
2. Decrypt (asks for the passphrase):
   ```bash
   gpg --output db.dump --decrypt infotech-db-YYYY-MM-DD.dump.gpg
   ```
3. Create a new Supabase project (region Mumbai). In **Database → Extensions** enable `vector` and
   `pg_trgm`.
4. Restore, using the new project's Session pooler URI:
   ```bash
   pg_restore --no-owner --no-privileges --dbname "postgresql://…new project…" db.dump
   ```
5. Then either point the website at the new project (update the Supabase variables in Vercel), or
   copy just the rows you need back into the live project.
6. Delete `db.dump` when finished: it is your customers' data, unencrypted.

**Practise once:** do steps 1–4 on a throwaway project after the first backup, so a real restore
is never the first try.
