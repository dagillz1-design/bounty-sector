"""Rebuild accounts.csv from accounts.jsonl and print the Phase 10C summary."""
import collections, csv, json, os, statistics as st
os.chdir(os.path.dirname(os.path.abspath(__file__)))
load = lambda name: sorted((json.loads(l) for l in open(name)), key=lambda d: d['seed'])
spread = lambda xs: '/'.join(f'{f(xs):,.2f}'.rstrip('0').rstrip('.') for f in (min, st.median, max))
hours = lambda d: d['main']['hours'] + d['hard']['hours']
SINKS = ['modules', 'upgrades', 'infusion', 'crafting', 'cosmetics']
runs = load('accounts.jsonl')
assert [d['seed'] for d in runs] == list(range(1, 101))
FIELDS = ['level', 'wins', 'deaths', 'hours', 'credits', 'lp', 'beskar', 'charted', 'firstRed', 'fullRed', 'maxRepAt', 'prestige', 'cosmetics', 'modules', 'plus']
with open('accounts.csv', 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['seed', 'class', 'progress', 'saveChecks'] + [f'{k}_{x}' for k in ('main', 'hard')
               for x in FIELDS + ['earnedCredits', 'earnedLp', 'earnedBeskar'] + [f'credits_{s}' for s in SINKS]] + ['hard_stalled'])
    for d in runs:
        row = [d['seed'], d['main']['role'], d['progress'], d['checks']]
        for k in ('main', 'hard'):
            h = d[k]
            row += [round(h[x], 3) if x == 'hours' else h[x] for x in FIELDS] + [h['earned'][c] for c in ('credits', 'lp', 'beskar')]
            row += [h['spent'].get(s, {}).get('credits', 0) for s in SINKS]
        w.writerow(row + [d['hard']['stalled']])
print('accounts', len(runs), 'at 100%', sum(d['progress'] == '100.00%' for d in runs), 'save checks', sum(d['checks'] for d in runs),
      'kills', sum(d[k]['wins'] for d in runs for k in ('main', 'hard')))
print('account hours min/median/max', spread([hours(d) for d in runs]))
for k in ('main', 'hard'):
    hs = [d[k] for d in runs]
    print(f'\n{k}: stalled {sum(h["stalled"] for h in hs)}')
    for x in FIELDS:
        if x != 'modules': print(' ', x, 'min/median/max', spread([h[x] for h in hs]))
    for c in ('credits', 'lp', 'beskar'):
        print('  earned', c, spread([h['earned'][c] for h in hs]))
        for s in SINKS: print('    spent on', s, spread([h['spent'].get(s, {}).get(c, 0) for h in hs]))
    for l in hs[0]['levels']:
        at = [h['levels'][l] for h in hs if l in h['levels']]
        print('  level', l, 'reached', len(at), 'hours', spread([x['hours'] for x in at]), 'charted LP', spread([x['charted'] for x in at]),
              'credits held', spread([x['credits'] for x in at]), 'upgrade steps', st.median(x['plus'] for x in at))
off = load('control-no-spending.jsonl')
print('\nno-spending control accounts', len(off), 'complete', sum(d['progress'] == '100.00%' for d in off), 'hours', spread([hours(d) for d in off]),
      'level 99 hours', spread([d['main']['levels']['99']['hours'] for d in off]), 'credits held', spread([d['main']['credits'] for d in off]))
def elite(name):
    d = collections.OrderedDict()
    for r in csv.DictReader(open(name)):
        c = d.setdefault((r['mode'], int(r['heat']), int(r['tier']), r['strategy']), [0, 0])
        c[0] += int(r['wins']); c[1] += int(r['fights'])
    return d
a, b = elite('elite-plain.csv'), elite('elite-invested.csv')
print('\nelite win rate without / with modules and upgrades,', sum(c[1] for c in a.values()), 'fights each')
for key in a: print(' ', *key, *(f'{100 * e[key][0] / e[key][1]:.1f}%' for e in (a, b)))
