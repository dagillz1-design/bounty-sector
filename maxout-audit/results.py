import json,statistics as st,glob,csv
data=sorted([json.loads(r) for f in glob.glob('complete*.jsonl') for r in open(f)],key=lambda r:r['seed'])
assert [d['seed'] for d in data]==list(range(1,101))
assert all(d['progress']=='100.00%' and d['main']['level']>=99 and d['main']['reds']==6 and d['hard']['level']>=50 for d in data)
with open('100-runs.csv','w') as file:
 def flatten(d):
  result=dict(Seed=d['seed'],Class=d['main']['role'],Progress=d['progress'],Days=d['days'],ActiveHours=round((d['main']['secs']+d['hard']['secs'])/3600,2),SaveChecks=d['checks'],Bytes=d['bytes'])
  for key in ['main','hard']:
   h=d[key]
   for k in ['level','wins','shots','deaths','flee','cover','refresh','reds','firstRed','fullRed','credits','lp','maxRepAt','beskar','power','ordnance','heavy','super','pucks','boss']:
    result[key+'_'+k]=h[k]
   for i in [5,10,20,25,50,68,90,99]:
    if str(i) in h['lv']:
     v=h['lv'][str(i)]
     result[f'{key}_L{i}_wins']=v['wins']
     result[f'{key}_L{i}_hours']=round(v['secs']/3600,3)
  return result
 w=csv.DictWriter(file,fieldnames=list(flatten(data[0])))
 w.writeheader()
 w.writerows(map(flatten,data))
print('death free',sum(d['main']['deaths']+d['hard']['deaths']==0 for d in data))
print('2000 LP at 10',sum(d['main']['lv']['10']['lp']>=2000 for d in data))
print('post99',st.median(d['main']['wins']-d['main']['lv']['99']['wins'] for d in data))
print('boss strikes',sum(d['main']['boss'] for d in data))
print('all kills',sum(d[k]['wins'] for d in data for k in ('main','hard')))
def summary(name,x):
 print(name,'n',len(x),'min',round(min(x),2),'median',round(st.median(x),2),'max',round(max(x),2),'sum',round(sum(x),2))
print('total',len(data))
for key in ['main','hard']:
 rows=[d[key] for d in data]
 for k in ['wins','shots','deaths','flee','cover','refresh','reds','firstRed','fullRed','level','credits','lp','maxRepAt','beskar','power','ordnance','storm']:
  summary(key+' '+k,[h[k] for h in rows])
 for l in rows[0]['lv']:
  if all(l in h['lv'] for h in rows):print(l,'wins',st.median(h['lv'][l]['wins'] for h in rows),'hours',round(st.median(h['lv'][l]['secs'] for h in rows)/3600,3),'reds',st.median(h['lv'][l]['reds'] for h in rows),'lp',st.median(h['lv'][l]['lp'] for h in rows))
 summary(key+' hours',[h['secs']/3600 for h in rows])
 for role in sorted(set(h['role'] for h in rows)):summary(key+' '+role,[h['secs']/3600 for h in rows if h['role']==role])
 print('tiers', [sum(h['tiers'][i] for h in rows) for i in range(1,6)])
 print('all red by 50',sum(h['lv']['50']['reds']==6 for h in rows))
summary('account hours',[(d['main']['secs']+d['hard']['secs'])/3600 for d in data])
summary('days',[d['days'] for d in data])
summary('checks',[d['checks'] for d in data])
summary('bytes',[d['bytes'] for d in data])
for f in sorted(glob.glob('control-*.jsonl')):
 rows=[json.loads(r)['main'] for r in open(f)]
 if not rows:continue
 summary(f,[h['deaths'] for h in rows])
 print('wins',st.median(h['wins'] for h in rows),'flee',st.median(h['flee'] for h in rows),'hours',round(st.median(h['secs'] for h in rows)/3600,2),'defeated per 100',round(100*sum(h['deaths'] for h in rows)/sum(h['wins']+h['deaths'] for h in rows),2))
