"""Rebuild accounts.csv from accounts.jsonl and print the Phase 10B summary."""
import collections, csv, json, os, statistics as st
os.chdir(os.path.dirname(os.path.abspath(__file__)))
runs = sorted((json.loads(l) for l in open('accounts.jsonl')), key=lambda d: d['seed'])
assert [d['seed'] for d in runs] == list(range(1, 101))
med = lambda xs: round(st.median(list(xs)), 2)
spread = lambda xs: '/'.join(str(round(f(xs), 2)) for f in (min, st.median, max))
FIELDS = ['level', 'wins', 'deaths', 'hours', 'flee', 'hub', 'cover', 'heavy', 'super', 'ambush', 'credits', 'lp',
          'firstRed', 'fullRed', 'maxRepAt', 'prestige', 'exclusives', 'reds', 'power']
with open('accounts.csv', 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['seed', 'class', 'progress', 'saveChecks', 'raidQualified'] + [f'{k}_{x}' for k in ('main', 'hard')
               for x in FIELDS + ['hoursTo50', 'hoursTo99'] + [f'lossesT{t}' for t in range(1, 6)]] + ['hard_stalled'])
    for d in runs:
        row = [d['seed'], d['main']['role'], d['progress'], d['checks'], d['main']['raidQualified']]
        for k in ('main', 'hard'):
            h = d[k]
            row += [round(h[x], 3) if x == 'hours' else h[x] for x in FIELDS]
            row += [round(h['levels'][l]['hours'], 3) if l in h['levels'] else '' for l in ('50', '99')] + h['tierLosses'][1:]
        w.writerow(row + [d['hard']['stalled']])
print('accounts', len(runs), 'at 100%', sum(d['progress'] == '100.00%' for d in runs),
      'save checks', sum(d['checks'] for d in runs), 'kills', sum(d[k]['wins'] for d in runs for k in ('main', 'hard')))
print('account hours min/median/max', spread([d['main']['hours'] + d['hard']['hours'] for d in runs]))
for k in ('main', 'hard'):
    hs = [d[k] for d in runs]
    print(f'\n{k}: stalled {sum(h["stalled"] for h in hs)}, deathless {sum(h["deaths"] == 0 for h in hs)}')
    for x in FIELDS: print(' ', x, 'min/median/max', spread([h[x] for h in hs]))
    for t in range(5): 
        got = [h['firstTier'][t] for h in hs if len(h['firstTier']) > t]
        if got: print('  first tier', t, 'level min/median/max', spread(got))
    print('  tier wins', [sum(h['tierWins'][t] for h in hs) for t in range(1, 6)], 'losses', [sum(h['tierLosses'][t] for h in hs) for t in range(1, 6)])
    for r in sorted({h['role'] for h in hs}):
        g = [h for h in hs if h['role'] == r]
        print(' ', r, len(g), 'hours', med(h['hours'] for h in g), 'deaths', med(h['deaths'] for h in g))
    for l in hs[0]['levels']:
        at = [h['levels'][l] for h in hs if l in h['levels']]
        print('  level', l, 'reached', len(at), 'hours', med(x['hours'] for x in at), 'kills', med(x['wins'] for x in at),
              'deaths', med(x['deaths'] for x in at), 'reds', med(x['reds'] for x in at), 'ranks', [med(x['ranks'][i] for x in at) for i in range(3)])
def elite(name):
    d = collections.OrderedDict()
    for r in csv.DictReader(open(name)):
        c = d.setdefault((r['mode'], int(r['heat']), int(r['tier']), r['strategy']), [0, 0])
        c[0] += int(r['wins']); c[1] += int(r['fights'])
    return d
e = {p: elite(f'elite-prestige-{p}.csv') for p in (0, 10, 20)}
print('\nelite win rate by Prestige rank 0 / 10 / 20,', sum(c[1] for c in e[0].values()), 'fights each')
for key in e[0]: print(' ', *key, *(f'{100 * e[p][key][0] / e[p][key][1]:.1f}%' for p in e))
