"""Build a sample Things 3 database (main.sqlite) to the public schema (thingsapi/things.py), with made-up data.
Usage: python3 make_sample_db.py OUT.sqlite [--hostile]"""
import sqlite3, sys, random, datetime, plistlib, time
out = sys.argv[1]; hostile = "--hostile" in sys.argv
random.seed(7)
db = sqlite3.connect(out)
c = db.cursor()
c.executescript("""
CREATE TABLE TMTask (uuid TEXT PRIMARY KEY, leavesTombstone INTEGER, creationDate REAL, userModificationDate REAL, type INTEGER, status INTEGER, stopDate REAL, trashed INTEGER, title TEXT, notes TEXT, notesSync INTEGER, cachedTags BLOB, start INTEGER, startDate INTEGER, startBucket INTEGER, reminderTime INTEGER, lastReminderInteractionDate REAL, deadline INTEGER, deadlineSuppressionDate INTEGER, t2_deadlineOffset INTEGER, "index" INTEGER, todayIndex INTEGER, todayIndexReferenceDate INTEGER, area TEXT, project TEXT, heading TEXT, contact TEXT, untrashedLeafActionsCount INTEGER, openUntrashedLeafActionsCount INTEGER, checklistItemsCount INTEGER, openChecklistItemsCount INTEGER, rt1_repeatingTemplate TEXT, rt1_recurrenceRule BLOB, rt1_instanceCreationStartDate INTEGER, rt1_instanceCreationPaused INTEGER, rt1_instanceCreationCount INTEGER, rt1_afterCompletionReferenceDate INTEGER, rt1_nextInstanceStartDate INTEGER, experimental BLOB, repeater BLOB, repeaterMigrationDate REAL);
CREATE TABLE TMArea (uuid TEXT PRIMARY KEY, title TEXT, visible INTEGER, "index" INTEGER, cachedTags BLOB, experimental BLOB);
CREATE TABLE TMTag (uuid TEXT PRIMARY KEY, title TEXT, shortcut TEXT, usedDate REAL, parent TEXT, "index" INTEGER, experimental BLOB);
CREATE TABLE TMTaskTag (tasks TEXT NOT NULL, tags TEXT NOT NULL);
CREATE TABLE TMAreaTag (areas TEXT NOT NULL, tags TEXT NOT NULL);
CREATE TABLE TMChecklistItem (uuid TEXT PRIMARY KEY, userModificationDate REAL, creationDate REAL, title TEXT, status INTEGER, stopDate REAL, "index" INTEGER, task TEXT, leavesTombstone INTEGER, experimental BLOB);
CREATE TABLE Meta (key TEXT PRIMARY KEY, value TEXT);
INSERT INTO Meta VALUES ('databaseVersion','26');
""")
n = [0]
def uid():
    n[0] += 1
    return "S" + format(n[0], "06d") + "x" + "".join(random.choice("ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789") for _ in range(12))
today = datetime.date.today()
def tdate(d): return d.year << 16 | d.month << 12 | d.day << 7
def ttime(h, m): return h << 26 | m << 20
now = time.time()
X = (lambda s: s + ' <script>alert(1)</script><img src=x onerror=alert(2)>') if hostile else (lambda s: s)
tags = {}
for i, (t, p, k) in enumerate([("Errand", None, "e"), ("Home", None, "h"), ("Work", None, "w"), ("Calls", "Work", None), ("Email", "Work", None), ("Waiting", None, None), ("Important", None, "i"), ("低能量", None, None)]):
    u = uid(); tags[t] = u
    c.execute("INSERT INTO TMTag (uuid,title,shortcut,parent,\"index\") VALUES (?,?,?,?,?)", (u, X(t), k, tags.get(p), i))
areas = {}
for i, a in enumerate(["Personal", "Work", "Health", "家庭"]):
    u = uid(); areas[a] = u
    c.execute("INSERT INTO TMArea (uuid,title,visible,\"index\") VALUES (?,?,1,?)", (u, X(a), i))
c.execute("INSERT INTO TMAreaTag VALUES (?,?)", (areas["Work"], tags["Work"]))
verbs = ["Call", "Email", "Buy", "Write", "Review", "Plan", "Fix", "Book", "Read", "Clean", "Send", "Pay", "Order", "Draft", "Update"]
objs = ["the landlord", "dentist appointment", "groceries", "quarterly report", "slides for Monday", "bike tyre", "flight to Lisbon", "chapter 3", "garage", "invoice #42", "birthday card", "new shoes", "budget", "team notes", "passport renewal", "车险续保", "周报", "给妈妈的礼物"]
def title(): return X(random.choice(verbs) + " " + random.choice(objs))
rows = []
def task(**k):
    u = uid()
    d = dict(uuid=u, type=0, status=0, trashed=0, title=title(), notes="", start=1, startDate=None, startBucket=0, deadline=None, reminderTime=None,
             index=len(rows), todayIndex=0, area=None, project=None, heading=None, creationDate=now - random.randint(0, 90) * 86400, userModificationDate=now, stopDate=None,
             rt1_recurrenceRule=None, rt1_nextInstanceStartDate=None, rt1_repeatingTemplate=None)
    d.update(k); rows.append(d); return u
projects = {}
for pname, area in [("Move to new apartment", "Personal"), ("Q4 planning", "Work"), ("Marathon training", "Health"), ("Website redesign", "Work"), ("Garden", None), ("春节准备", "家庭")]:
    pu = task(type=1, title=X(pname), area=areas.get(area), notes=X("Outcome: done by the end of the month.\n\n**Key** links: https://example.com"))
    projects[pname] = pu
    heads = []
    for hi, h in enumerate(["Planning", "Doing", "Wrap-up"] if pname != "Garden" else []):
        heads.append(task(type=2, title=X(h), project=pu, index=hi))
    for j in range(random.randint(14, 30)):
        st = random.random()
        k = dict(project=pu, heading=random.choice(heads) if heads and random.random() < .7 else None)
        if st < .25: k.update(status=3, stopDate=now - random.randint(0, 40) * 86400)
        elif st < .3: k.update(status=2, stopDate=now - random.randint(0, 40) * 86400)
        elif st < .45: k.update(startDate=tdate(today))
        elif st < .55: k.update(start=2, startDate=tdate(today + datetime.timedelta(days=random.randint(1, 60))))
        elif st < .6: k.update(start=2)
        if random.random() < .15: k.update(deadline=tdate(today + datetime.timedelta(days=random.randint(-3, 20))))
        task(**k)
# inbox, loose, today/evening, someday, trash
for j in range(25): task(start=0, title=title())
for j in range(20): task(startDate=tdate(today), startBucket=1 if j % 4 == 0 else 0, todayIndex=j, area=random.choice(list(areas.values()) + [None]), reminderTime=ttime(9 + j % 10, 30) if j % 5 == 0 else None)
for j in range(30): task(start=2, area=random.choice(list(areas.values()) + [None]))
for j in range(40): task(start=2, startDate=tdate(today + datetime.timedelta(days=random.randint(1, 200))), area=random.choice(list(areas.values()) + [None]))
for j in range(40): task(area=random.choice(list(areas.values())))
for j in range(60): task(status=3, stopDate=now - random.randint(0, 120) * 86400, area=random.choice(list(areas.values()) + [None]))
for j in range(8): task(trashed=1)
task(type=1, title=X("Old finished project"), status=3, stopDate=now - 20 * 86400, area=areas["Work"])
# repeating templates: binary plist and XML plist
rule_week = plistlib.dumps({"fu": 256, "fa": 1, "tp": 0, "of": [{"wd": 2}, {"wd": 4}], "sr": tdate(today - datetime.timedelta(days=14)), "ed": 64092211200, "ia": tdate(today)}, fmt=plistlib.FMT_BINARY)
rule_month = plistlib.dumps({"fu": 8, "fa": 1, "tp": 0, "of": [{"dy": -1}], "sr": tdate(today), "ed": 64092211200}, fmt=plistlib.FMT_XML)
rule_after = plistlib.dumps({"fu": 16, "fa": 3, "tp": 1, "of": [{"dy": 0}], "sr": tdate(today), "ed": 64092211200}, fmt=plistlib.FMT_BINARY)
t1 = task(title=X("Water the plants"), rt1_recurrenceRule=rule_week, rt1_nextInstanceStartDate=tdate(today + datetime.timedelta(days=1)), start=2)
t2 = task(title=X("Pay rent"), rt1_recurrenceRule=rule_month, start=2, area=areas["Personal"])
t3 = task(title=X("Clean coffee machine"), rt1_recurrenceRule=rule_after, start=2)
task(title=X("Water the plants"), rt1_repeatingTemplate=t1, startDate=tdate(today))
for d in rows:
    cols = list(d.keys())
    c.execute(f"INSERT INTO TMTask ({','.join(chr(34)+k+chr(34) for k in cols)}) VALUES ({','.join('?'*len(cols))})", [d[k] for k in cols])
# tags and checklists
todos = [d for d in rows if d["type"] == 0]
for d in random.sample(todos, 70):
    for t in random.sample(list(tags.values()), random.randint(1, 2)):
        c.execute("INSERT INTO TMTaskTag VALUES (?,?)", (d["uuid"], t))
cl = 0
for d in random.sample(todos, 35):
    for i in range(random.randint(2, 6)):
        c.execute("INSERT INTO TMChecklistItem (uuid,title,status,\"index\",task,creationDate,userModificationDate) VALUES (?,?,?,?,?,?,?)", (uid(), X("Step %d" % (i + 1)), 3 if random.random() < .3 else 0, i, d["uuid"], now, now)); cl += 1
if hostile:
    c.execute("INSERT INTO TMTask (uuid,type,status,trashed,title,start,\"index\",startDate,deadline) VALUES (?,?,?,?,?,?,?,?,?)", ('"><img src=x onerror=alert(3)>', 0, 0, 0, "bad id", 1, 1, 99999999999, -5))
    c.execute("INSERT INTO TMTask (uuid,type,status,trashed,title,start,\"index\",project) VALUES (?,?,?,?,?,?,?,?)", ("orphan1", 7, 9, 0, None, 5, 2, "doesnotexist"))
    c.execute("INSERT INTO TMTaskTag VALUES (?,?)", ("nope", "nada"))
db.commit()
st = {k: c.execute(q).fetchone()[0] for k, q in {
    "todos": "select count(*) from TMTask where type=0", "projects": "select count(*) from TMTask where type=1", "headings": "select count(*) from TMTask where type=2",
    "areas": "select count(*) from TMArea", "tags": "select count(*) from TMTag", "checklist": "select count(*) from TMChecklistItem",
    "repeating": "select count(*) from TMTask where rt1_recurrenceRule is not null", "trashed": "select count(*) from TMTask where trashed=1"}.items()}
print(st)
