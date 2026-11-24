---
title: Backup Strategies for Home and Small Business
category: specs-explainer
language: en
---

# Backup Strategies for Home and Small Business

This is the doc we wish every customer read before they needed it. Every storage device fails eventually — the question is not "if" but "when," and the answer to "what did I lose?" depends entirely on what you set up before the failure happened.

The good news: a sensible backup setup takes 30 minutes to configure and runs automatically forever after. Most people skip it not because it's hard, but because nothing has gone wrong yet.

## What can go wrong without a backup

A few real situations we see in the shop:

- **The hard drive fails on a 4-year-old laptop.** Family photos from a decade of weddings, birthdays, school events — gone. Recovery from a fully dead drive ranges from "very expensive" to "impossible."
- **A power surge kills a billing PC.** The day's transactions, customer database, inventory records — gone. Business is paralysed until something is rebuilt.
- **A child accidentally deletes years of college work.** Sometimes recoverable from the recycle bin; often not.
- **A laptop is stolen.** Everything that was only on that laptop is gone forever.
- **Ransomware encrypts a small office's files.** All the company's records held hostage.

In every one of these situations, the customer wished they had a backup. None of them did at the time.

## The 3-2-1 rule (the gold standard, easier than it sounds)

Backup professionals use a simple rule: **3-2-1**.

- **3 copies** of your important data
- **2 different storage types**
- **1 copy offsite** (in a different physical location)

For a home user, this can be:

- **Copy 1:** the file on your laptop's SSD (the "working" copy)
- **Copy 2:** the same file backed up to an external hard drive at home (different storage type)
- **Copy 3:** the same file synced to a cloud service like Google Drive or OneDrive (offsite)

If your laptop dies — you still have copies 2 and 3. If your house has a power problem that fries your external drive too — you still have copy 3 in the cloud. The chance of losing all three at the same time is vanishingly small.

You don't need to get this perfect. **Even a single second copy** is a huge improvement over no backup at all.

## For home users — the simplest setup

If you do nothing else, do this:

**1. Set up cloud backup for important documents and photos.**

Free options give you 5-15 GB of space, which is enough for documents and limited photos:

- **Google Drive** — 15 GB free
- **OneDrive** — 5 GB free
- **Apple iCloud** — 5 GB free (if you have any Apple device)

Paid plans for more space are cheap<!-- price --> (₹130-300 per month for 100 GB to 200 GB across the major services)<!-- /price -->. For a family with thousands of photos, the paid plan is worth every rupee.

**2. Get an external hard drive for big stuff.**

A 1-2 TB external HDD<!-- price --> costs ₹4,000-6,500<!-- /price -->. Plug it in once a week, run a backup, unplug it.

**3. Set automatic backups so you don't have to remember.**

- **Windows:** built-in "File History" feature — point it at the external drive once, it backs up automatically.
- **Mac:** Time Machine — same idea.
- **Google Drive / OneDrive:** install the desktop app, mark a folder for sync. Anything you save there is automatically backed up.

That's it. 30 minutes to set up, decades of peace of mind.

## What to back up

Not everything needs to be backed up. Focus on what is **irreplaceable:**

- **Documents:** important PDFs, work files, school assignments, scanned documents (Aadhar copies, certificates, contracts).
- **Photos and videos:** family photos especially. Once these are gone, they're gone forever.
- **Email archives** if you use a desktop email client.
- **Browser bookmarks and passwords** (these usually sync automatically via your browser account — Chrome, Firefox, Edge).

What you usually don't need to back up:

- Installed apps (you can reinstall them)
- The operating system (you can reinstall Windows)
- Music and movies you can re-download from streaming services
- Cached files, temporary files, browser history

A typical family's truly irreplaceable data is usually 50-200 GB — manageable for any backup approach.

## For small business — additional precautions

If a PC failure could halt your business for a day, you need a stronger setup.

**1. Daily backup of business-critical data.**

- **Billing/accounting data** (Tally, Marg, BUSY etc.): these programs have built-in backup features. **Use them every day.** Most can be configured to backup automatically to a connected USB drive.
- **Customer database** and any other database your business runs on.
- **Invoices, GST records, contracts** from the last 7+ years (legal requirement).

**2. Multiple backup locations.**

For a shop with a billing PC:

- **Local:** automatic backup to a USB drive that lives in a drawer at the shop.
- **Offsite:** copy to a Google Drive or OneDrive account weekly. Or take a USB drive home every Saturday.
- The owner's phone can hold the most recent backup as a temporary fallback.

**3. Test restoring from a backup at least once.**

A backup that has never been tested is not a backup — it's just a hope. Once every 6 months, **practice restoring** a file from your backup to confirm the backup actually works. People discover their backup has been failing silently only when they need it. Don't be that person.

**4. UPS (battery backup) is part of your backup strategy.**

A UPS prevents the kind of sudden shutdowns that corrupt databases. For shops running billing software, a UPS is not optional — it's the first line of defence against data loss.<!-- price --> ₹3,000-6,000 well spent.<!-- /price -->

## Common mistakes that look like backups but aren't

**"My files are on Google Drive, so I'm backed up."**
Sort of. If Google Drive is _syncing_ (the file appears in both places automatically), and you delete the file or it gets corrupted, **the deletion or corruption syncs too**. You lose both copies. Drive does keep deleted files for 30 days, but ransomware-corrupted files often sync everywhere before you notice.

**"I have an external hard drive, so I'm backed up."**
Only if you actually copy files to it. Many people buy an external drive and never set up automatic backup — the drive sits unused while they think they're protected.

**"My PC has two hard drives, so the second one is the backup."**
Not really — both drives share the same PC, the same power supply, the same risks. A power surge or theft takes both at once. Two drives in one PC is _storage_, not backup.

**"I'll back up later."**
The most common mistake. Set up backup today, however imperfectly. A simple cloud sync on important folders is better than a perfect plan that never gets implemented.

## What to do if you've lost data and have no backup

First — don't panic, and **don't write anything new to the drive that lost the data**. Continued use overwrites the deleted data and reduces recovery chances.

1. **Stop using the device immediately.**
2. **Bring it in.** Some data recovery is possible from drives that look completely dead. The fresher the failure, the better the chances.
3. **For non-critical recovery,** free tools like Recuva or PhotoRec can sometimes recover recently deleted files from a drive that's still working.
4. **For critical recovery** (failed drive with irreplaceable data), specialist data recovery services exist but are expensive. They're a last resort, not a backup plan.

## A note for parents

If you have children using a family PC for school work, **enable a separate Windows user account for each child** with regular (non-admin) permissions. This prevents accidental system damage, makes their files easier to back up separately, and gives you a clean way to recover their data if something goes wrong on the main account.

Drop by the shop if you'd like help setting up a backup strategy that fits your situation — home or business. It takes us less than an hour for most setups, and once it's running, you don't have to think about it again.
