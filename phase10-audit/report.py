"""Rebuild accounts.csv and print the summary tables from the raw logs."""
import collections, csv, json, os, statistics as st
os.chdir(os.path.dirname(os.path.abspath(__file__)))
runs = sorted((json.loads(l) for l in open('accounts.jsonl')), key=lambda d: d['seed'])
assert [d['seed'] for d in runs] == list(range(1, 101))
assert all(d['progress'] == '100.00%' and d['main']['level'] >= 99 for d in runs)
med = lambda xs: round(st.median(list(xs)), 2)
FIELDS = ['level','wins','deaths','hours','flee','hub','cover','heavy','super','ambush','credits','lp','firstRed','fullRed','reds','power']
with open('accounts.csv', 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['seed','class','progress','saveChecks','raidQualified'] + [f'{k}_{x}' for k in ('main','hard') for x in FIELDS + [f'winsT{t}' for t in range(1,6)] + [f'lossesT{t}' for t in range(1,6)]] + ['hard_stalled'])
    for d in runs:
        row = [d['seed'], d['main']['role'], d['progress'], d['checks'], d['main']['raidQualified']]
        for k in ('main','hard'):
            h = d[k]; row += [round(h[x],3) if x == 'hours' else h[x] for x in FIELDS] + h['tierWins'][1:] + h['tierLosses'][1:]
        w.writerow(row + [d['hard']['stalled']])
print('accounts', len(runs), 'save checks', sum(d['checks'] for d in runs), 'kills', sum(d[k]['wins'] for d in runs for k in ('main','hard')))
print('account hours min/median/max', *(round(f(d['main']['hours']+d['hard']['hours'] for d in runs), 2) for f in (min, med, max)))
for k in ('main','hard'):
    hs = [d[k] for d in runs]
    print(f'\n{k}: reached goal {sum(not h["stalled"] for h in hs)}/100, deathless {sum(h["deaths"]==0 for h in hs)}, deaths min {min(h["deaths"] for h in hs)} max {max(h["deaths"] for h in hs)}')
    for x in FIELDS: print(' median', x, med(h[x] for h in hs))
    print(' tier wins', [sum(h['tierWins'][t] for h in hs) for t in range(1,6)], 'losses', [sum(h['tierLosses'][t] for h in hs) for t in range(1,6)])
    for r in sorted({h['role'] for h in hs}):
        g = [h for h in hs if h['role'] == r]; print(' ', r, len(g), 'hours', med(h['hours'] for h in g), 'deaths', med(h['deaths'] for h in g))
    for l in hs[0]['levels']: print('  level', l, 'kills', med(h['levels'][l]['wins'] for h in hs), 'hours', med(h['levels'][l]['hours'] for h in hs), 'deaths', med(h['levels'][l]['deaths'] for h in hs))
def elite(name):
    d = collections.OrderedDict()
    for r in csv.DictReader(open(name)):
        c = d.setdefault((r['mode'], int(r['heat']), int(r['tier']), r['strategy']), [0, 0]); c[0] += int(r['wins']); c[1] += int(r['fights'])
    return d
a, b = elite('elite-before.csv'), elite('elite-after.csv')
print('\nelite fights', sum(c[1] for c in a.values()), 'before,', sum(c[1] for c in b.values()), 'after')
for k in b: print(' ', *k, '| before', f'{100*a[k][0]/a[k][1]:.1f}%', '| after', f'{100*b[k][0]/b[k][1]:.1f}%')
ctrl = [json.loads(l) for l in open('control-random.jsonl')]
print('\nrandom-target control accounts', len(ctrl), 'complete', sum(d['progress'] == '100.00%' for d in ctrl))
for k in ('main','hard'): print(' ', k, 'median hours', med(d[k]['hours'] for d in ctrl), 'median deaths', med(d[k]['deaths'] for d in ctrl))
