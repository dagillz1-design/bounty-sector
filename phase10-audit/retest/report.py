"""Rebuild accounts.csv and print the three-way comparison."""
import collections, csv, json, os, statistics as st
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def load(name): return sorted((json.loads(l) for l in open(name)), key=lambda d: d['seed'])
num = lambda x: f'{x:,.2f}'.rstrip('0').rstrip('.') if isinstance(x, float) else f'{x:,}'
spread = lambda xs: '/'.join(num(f(xs)) for f in (min, st.median, max))
med = lambda xs: num(float(st.median(xs)))
hours = lambda d: d['main']['hours'] + (d['hard']['hours'] if d.get('hard') else 0)

base = sorted((json.loads(l) for f in ('complete1', 'complete51') for l in open(f'../../maxout-audit/{f}.jsonl')), key=lambda d: d['seed'])
for d in base:
    for k in ('main', 'hard'):
        h = d[k]
        h['hours'] = h['secs'] / 3600
        h['levels'] = {l: dict(v, hours=v['secs'] / 3600) for l, v in h['lv'].items()}
        h['prestige'] = 0
c10, new = load('../10c/accounts.jsonl'), load('accounts.jsonl')
groups = {'original': base, 'phase 10c': c10, 'new version': new}
for name, runs in groups.items():
    assert [d['seed'] for d in runs] == list(range(1, 101)), name

SINKS = ['modules', 'upgrades', 'infusion', 'crafting', 'shop', 'cosmetics']
KEYS = ['level', 'wins', 'deaths', 'flee', 'hours', 'credits', 'lp', 'beskar', 'firstRed', 'fullRed', 'maxRepAt', 'prestige']
EXTRA = ['cosmetics', 'modules', 'plus', 'bacta', 'defeatWait', 'drops', 'catalog', 'factionItems', 'gearHeld']
with open('accounts.csv', 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['seed', 'class', 'progress', 'saveChecks', 'bytes', 'battles'] + [f'{k}_{x}' for k in ('main', 'hard')
               for x in KEYS + EXTRA + ['earnedCredits', 'earnedLp', 'earnedBeskar'] + [f'{c}_{s}' for s in SINKS for c in ('credits', 'lp')]])
    for d in new:
        row = [d['seed'], d['main']['role'], d['progress'], d['checks'], d['bytes'], d['battles']]
        for k in ('main', 'hard'):
            h = d[k]
            row += [round(h[x], 3) if x == 'hours' else h[x] for x in KEYS + EXTRA] + [h['earned'][c] for c in ('credits', 'lp', 'beskar')]
            row += [h['spent'].get(s, {}).get(c, 0) for s in SINKS for c in ('credits', 'lp')]
        w.writerow(row)

print('COMPARISON, min/median/max'); print()
for name, runs in groups.items():
    print(f'{name}: {len(runs)} accounts, {sum(d["progress"] == "100.00%" for d in runs)} at 100%, {sum(d[k]["wins"] for d in runs for k in ("main", "hard")):,} kills,',
          f'{sum(d["checks"] for d in runs):,} save checks, account hours {spread([hours(d) for d in runs])}')
for k in ('main', 'hard'):
    print(f'\n{k} hero')
    for x in KEYS:
        print(f'  {x:10}', ' | '.join(spread([float(d[k][x]) for d in runs]) for runs in groups.values()))
    for l in ('5', '10', '20', '25', '50', '68', '90', '99'):
        cells = [[d[k]['levels'][l]['hours'] for d in runs if l in d[k]['levels']] for runs in groups.values()]
        if all(cells): print(f'  hours to {l:3}', ' | '.join(spread(c) for c in cells))
    for role in ('Bounty Hunter', 'Enforcer', 'Smuggler'):
        print(f'  {role:14}', ' | '.join(f'{med([d[k]["hours"] for d in runs if d[k]["role"] == role])} h, {med([d[k]["deaths"] for d in runs if d[k]["role"] == role])} defeats' for runs in groups.values()))

print('\nNEW VERSION DETAIL')
for k in ('main', 'hard'):
    hs = [d[k] for d in new]
    print(f'\n{k}: stalled {sum(h["stalled"] for h in hs)}')
    for x in EXTRA + ['done']:
        if x == 'modules': print('  modules', collections.Counter(''.join(sorted(h[x])) for h in hs).most_common(4))
        elif x != 'done': print(' ', x, spread([h[x] for h in hs]))
    print('  tier wins', [sum(h['tierWins'][i] for h in hs) for i in range(1, 6)], 'losses', [sum(h['tierLosses'][i] for h in hs) for i in range(1, 6)])
    print('  heroes without a defeat', sum(not h['deaths'] for h in hs))
    print('  exclusives found', spread([len(h['exclusives']) for h in hs]))
    print('  mail', 'credits', spread([h['mailed']['credits'] for h in hs]), 'beskar', spread([h['mailed']['beskar'] for h in hs]))
    print('  longest wait for better gear, hours', spread([h['gap']['hours'] for h in hs]), 'starting level', spread([h['gap']['from'] for h in hs]), 'ending', spread([h['gap']['to'] for h in hs]))
    for lo, hi in ((1, 10), (11, 25), (26, 33), (34, 49), (50, 65), (66, 80), (81, 98)):
        def at(h, l): return h['levels'].get(str(l), {}).get('hours')
        print(f'  gear improvements levels {lo}-{hi}', spread([sum(n for l, n in h['gearSteps'].items() if lo <= int(l) <= hi) for h in hs]))
    for c in ('credits', 'lp', 'beskar'):
        print('  earned', c, spread([h['earned'][c] for h in hs]), 'left', spread([h[c] for h in hs]))
        for s in SINKS: print('    spent on', s, spread([h['spent'].get(s, {}).get(c, 0) for h in hs]))
    items = sorted({i for h in hs for i in h['bought']})
    for i in items: print('  bought', i, spread([h['bought'].get(i, 0) for h in hs]))
    for l in hs[0]['levels']:
        at = [h['levels'][l] for h in hs]
        print(f'  level {l}: hours', spread([a['hours'] for a in at]), 'defeats', med([a['deaths'] for a in at]), 'reds', med([a['reds'] for a in at]), 'credits', med([a['credits'] for a in at]), 'lp', med([a['lp'] for a in at]))
print('\nsave size bytes: original', spread([d['bytes'] for d in base]), 'new', spread([d['bytes'] for d in new]))
print('crew rank at the end', collections.Counter(d['crew'] for d in new), 'inbox', spread([d['inbox'] for d in new]), 'battles counted', spread([d['battles'] for d in new]))

print('\nCONTROLS, same seeds')
def line(name, runs):
    print(f'  {name}: {len(runs)} accounts, {sum(d["progress"] == "100.00%" for d in runs)} at 100%, account hours {spread([hours(d) for d in runs])}, level 99 {med([d["main"]["levels"]["99"]["hours"] for d in runs])} h,',
          f'main {med([d["main"]["hours"] for d in runs])} h, main defeats {med([d["main"]["deaths"] for d in runs])}, Death Mark defeats {med([d["hard"]["deaths"] for d in runs])}, lp left {med([d["main"]["lp"] for d in runs])}')
for name, title in (('control-10c-player', '10C player on the new version'), ('control-no-crafting', 'no crafted consumables'), ('control-random', 'random targets, never flees, 10C player'), ('control-no-spending', 'no spending, 10C player')):
    runs = load(name + '.jsonl'); seeds = {d['seed'] for d in runs}
    line(title, runs)
    line('  phase 10c, same seeds', [d for d in c10 if d['seed'] in seeds])
    line('  new version, same seeds', [d for d in new if d['seed'] in seeds])
    if name == 'control-random': line('  careful 10C player, same seeds', [d for d in load('control-10c-player.jsonl') if d['seed'] in seeds])
chase = load('collection.jsonl')
print('\ncollection hunt:', len(chase), 'heroes, all 18 exclusives', sum(len(d['main']['exclusives']) == 18 for d in chase),
      'hours from level 99', spread([d['main']['hours'] - d['main']['levels']['99']['hours'] for d in chase]), 'hours after completion', spread([d['main']['hours'] - d['main']['done'] for d in chase]))

def elite(name):
    d = collections.OrderedDict()
    for r in csv.DictReader(open(name)):
        c = d.setdefault((r['mode'], int(r['heat']), int(r['tier']), r['strategy']), [0, 0])
        c[0] += int(r['wins']); c[1] += int(r['fights'])
    return d
tables = [elite(n) for n in ('../elite-before.csv', '../10c/elite-invested.csv', 'elite.csv', 'elite-crafted.csv')]
print('\nelite win rate: original rules / 10C invested / new version / new version with Overcharge and Bacta,', [sum(c[1] for c in t.values()) for t in tables], 'fights')
for key in tables[2]: print(' ', *key, *(f'{100 * t[key][0] / t[key][1]:.1f}%' if key in t else '-' for t in tables))
