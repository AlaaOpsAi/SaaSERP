# Moving SaaSERP to a new VPS (Hostinger KVM 2 → Hostinger KVM 2)

Date: 2026-11-27 · Status: **done (2026-11-27): the new server 2.25.15.157 is live**

Both servers are on Hostinger with the same plan (KVM 2). A Hostinger backup or snapshot can't be restored onto a different VPS, so the app's own backups are used instead.

**What moves:** the database dump, the uploads archive and `.env`. The code comes fresh from GitHub.

## Replace before running
- `NEW_IP`: the new VPS's IP address.
- `<stamp>`: the backup's date and time in its file name, for example `20261127-210000`.

Commands marked **OLD** run in the old VPS's browser terminal, and **NEW** in the new one's.

## 0. A day before
- **TTL:** in hPanel, go to Domains → opsaibridge.eu → DNS / Nameservers, and set the `app` A record's TTL to 300 seconds.
- **Practice name:** add an A record `new` → `NEW_IP` with TTL 300.

## 1. Prepare the new server (NEW)
Choose Ubuntu 24.04 in hPanel, with or without the Docker template, and set a root password.

```bash
apt-get update -y && apt-get install -y git
cd /root && git clone --branch claude/affectionate-sagan-hru2m7 https://github.com/AlaaOpsAi/SaaSERP.git SaaSERP
cd /root/SaaSERP && bash deploy/server-setup.sh
echo 'alias dc="docker compose -f docker-compose.yml -f docker-compose.prod.yml"' >> /root/.bashrc && source /root/.bashrc
```

The repository is private: sign in with your GitHub username and a read-only token, as described in docs/DEPLOY-HOSTINGER.md.

## 2. Practice run: test with real data at new.opsaibridge.eu

**OLD:** take a backup now and send it to the new server. You'll be asked for the new server's root password.

```bash
cd /root/SaaSERP && ./scripts/backup.sh
ssh root@NEW_IP mkdir -p /root/move
scp .env $(ls -t backups/saaserp-*.dump | head -1) $(ls -t backups/saaserp-*.uploads.tar.gz | head -1) root@NEW_IP:/root/move/
```

**NEW:** use the old `.env` (same passwords and keys), temporarily on the practice name. Then start the app, restore the data and unpack the files.

```bash
cd /root/SaaSERP && mkdir -p backups && cp /root/move/.env . && cp /root/move/saaserp-* backups/
sed -i 's/^DOMAIN=.*/DOMAIN=new.opsaibridge.eu/' .env
dc up -d --build
./scripts/restore.sh backups/saaserp-<stamp>.dump      # type RESTORE
tar -xzf backups/saaserp-<stamp>.uploads.tar.gz
```

**Test at https://new.opsaibridge.eu:**
- sign in;
- open contracts, a signed copy and an issued document;
- open HR;
- check the logos.

The old server keeps running normally all this time.

## 3. Switch, at a quiet hour (about 15–30 min of downtime)

1. **hPanel:** take a **snapshot of the old VPS**. It is the way back to the old server exactly as it is.

2. **OLD:** stop the app so nothing changes, take the final backup and send it.

   ```bash
   cd /root/SaaSERP && dc stop app
   ./scripts/backup.sh
   scp $(ls -t backups/saaserp-*.dump | head -1) $(ls -t backups/saaserp-*.uploads.tar.gz | head -1) root@NEW_IP:/root/move/
   ```

3. **NEW:** switch back to the real name, then restore the final backup.

   ```bash
   cd /root/SaaSERP && cp /root/move/saaserp-* backups/
   sed -i 's/^DOMAIN=.*/DOMAIN=app.opsaibridge.eu/' .env
   dc up -d
   ./scripts/restore.sh backups/saaserp-<final stamp>.dump    # type RESTORE
   tar -xzf backups/saaserp-<final stamp>.uploads.tar.gz
   ```

4. **hPanel DNS:** point the `app` A record at `NEW_IP`.

5. **NEW:** watch Caddy get the https certificate. It takes a minute or two once the DNS has changed.

   ```bash
   dc logs caddy --tail 50
   ```

## 4. Check
- https://app.opsaibridge.eu: sign in, contracts, documents, HR, and the operator console.
- `dc ps` on NEW: the `app`, `db`, `caddy` and `backup` services are all up.
- The next morning, check that `ls -lt backups | head` on NEW shows the nightly backup.

**If anything is wrong:** point the `app` record back to the old IP, then run `dc start app` on OLD.

## 5. After a few days
- Delete the `new` DNS record and put the TTL back to its usual value.
- **You** terminate the old VPS in hPanel, which also removes its snapshot.

## What was done on 2026-11-27, over SSH from the Mac

**Access:**
- A key just for this move: `~/.ssh/saaserp_migration` on the Mac, added by the user to both VPSs.
- Old server: 179.198.221.35. New server: 2.25.15.157, running Ubuntu 26.04 with Docker.

**Found:** the old server also hosts **GoalPace** (`trackerapp.opsaibridge.eu`), and it moves too:
- its API, database and backups are in `/opt/goalpace`;
- its web pages are in `/var/www/goalpace`;
- SaaSERP's Caddy serves it through `deploy/sites/goalpace.caddy`.

**Copied old → new** (piped through the Mac; nothing was changed on the old server):
- `/root/SaaSERP` with its `.env`, `uploads` and `deploy/sites`;
- `/opt/goalpace` with its `.env`;
- `/var/www/goalpace`;
- the two docker prune cron jobs.

**On the new server:**
- `deploy/server-setup.sh` was run: firewall, automatic security updates, 2 GB swap.
- SaaSERP was started **without Caddy**, so the new server doesn't request the https certificates before the DNS points to it.
- The 26 Nov backup was restored. Counts match the old server: 2 companies, 18 users, 197 contracts.
- GoalPace was started and its 27 Nov backup restored. Every table count matches.

**Tested** through an SSH tunnel: the SaaSERP sign-in page and API, and GoalPace's API health check.

## Switch, adapted for both apps (to run when the user says go)

1. **User:** take a Hostinger snapshot of the old VPS, and lower the TTL of the `app` and `trackerapp` records.

2. **OLD:** stop both apps so nothing changes during the switch.

   ```bash
   dc stop app
   cd /opt/goalpace && docker compose stop api
   ```

3. **OLD:** take the final backups.
   - SaaSERP: `./scripts/backup.sh`
   - GoalPace: `pg_dump` into `/opt/goalpace/backups`

4. **Copy to NEW:** the SaaSERP dump, `uploads`, and GoalPace's dump plus `data/uploads`. Also copy `/var/www/goalpace` again in case a deploy happened since.

5. **NEW:** restore both dumps, then start Caddy:

   ```bash
   dc up -d caddy
   ```

6. **User:** in the DNS, point `app` and `trackerapp` to 2.25.15.157.

7. **Check:** Caddy gets both certificates; sign in to both apps.

8. **User:** in GoalPace's GitHub repository, change the deploy secret (VPS host/IP) to 2.25.15.157, so new builds go to the new server.

9. **After a few days:**
   - remove the key from both servers and from the Mac;
   - the user terminates the old VPS.

## Switch attempt, 2026-11-27 (about 17:10–17:40)

**What was done:**
- Both apps were stopped on the old server and final backups taken.
- The backups were restored on the new server. The counts matched: 18 users and 197 contracts for SaaSERP; every GoalPace table.
- The new Caddy's first certificate requests failed because the DNS still pointed to the old server. It was stopped, and the old server's valid certificates were copied into it. Both sites then answered over https at the new IP.

**Why it stopped:** the DNS change didn't take effect. Hostinger's name servers still gave 179.198.221.35 for `app` and `trackerapp` after 10 minutes.

**Rolled back:** both apps were restarted on the old server, which is live again.

**Next time:**
1. The user checks the two A records in hPanel and says when ready, **without saving the change yet**.
2. I stop the old apps and copy a fresh final backup to the new server.
3. The user saves the DNS change.

## Switch completed, 2026-11-27

**What happened:**
- The user turned the old VPS off in hPanel.
- I changed the DNS through the Hostinger connector: `app` and `trackerapp` now point to **2.25.15.157** (TTL 300).
- Hostinger, Cloudflare and Google all returned the new IP within about 10 seconds.

**Checked:**
- Both sites answer over https with valid certificates.
- SaaSERP's sign-in page and API work, and GoalPace's API is healthy.
- All seven containers are up and set to restart on their own. Caddy logs no errors.

**Data:** the new server holds the old server's data as of **27 Nov, 17:11**.
- The old apps were running again from about 17:40 until the old VPS was turned off.
- Anything entered in that window stayed on the old disk. If something is missing, start the old VPS and copy it across.

**Still to do:**
1. **The user:** in GoalPace's GitHub repository, change the deploy secret (VPS host) to 2.25.15.157.
2. **After a few days:** remove the `saaserp-migration` key from the new server and the Mac; the user deletes the old VPS.
