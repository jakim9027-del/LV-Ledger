// Account-scoped ledger. No prompts, replies or credentials in the usage file.
const file="ledger-v1.json", queues=new Map()
const day=t=>new Date(t+32400000).toISOString().slice(0,10)
const valid=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0
const defaults={daily:1000,low:5,rate:0,sidebar:true,composer:true,prices:""}
const or="https://openrouter.ai/api/v1/"
async function json(url,key){
 const r=await spindle.cors(url,{method:"GET",headers:key?{Authorization:"Bearer "+key}:{}})
 if(r.status!==200)throw Error("조회 실패")
 return JSON.parse(r.body)
}
async function read(uid){
 const db=spindle.userStorage
 if(await db.exists(file,uid)){
  const b=await db.getJson(file,{userId:uid})
  if(!b.rows||!b.options||(!b.keys&&!b.accounts))throw Error("저장 오류")
  return b
 }
 return {rows:{},options:{...defaults},keys:{},rates:{},base:{},extra:{},catalog:{},errors:{}}
}
function queue(uid,fn){
 const task=(queues.get(uid)||Promise.resolve()).catch(()=>{}).then(async()=>{
  const b=await read(uid)
  const migrating=!b.accounts
  await migrate(uid,b)
  const result=await fn(b)
  if(migrating||result!==false)await spindle.userStorage.setJson(file,b,{userId:uid,indent:0})
  return b
 })
 queues.set(uid,task)
 const done=()=>{if(queues.get(uid)===task)queues.delete(uid)}
 return task.finally(done)
}
function priceList(s){
 const map=new Map()
 for(const line of s.trim().split(/\n/)){
  if(!line.trim())continue
  const [model,...rates]=line.trim().split(/\s+/)
  if(!model||rates.length<2||rates.length>4||!rates.every(x=>valid(Number(x))))throw Error("단가 형식")
  map.set(model,rates.map(Number))
 }
 return map
}
function putMessage(b,m,room,prices,created){
 if(m.is_user||!m.id)return
 const x=m.extra||{},active=m.swipe_id||0
 const uses=Array.isArray(x.usageBySwipe)?x.usageBySwipe.slice():[]
 if(!uses[active]&&x.usage)uses[active]=x.usage
 if(!uses[active]&&x.generationMetrics?.model)uses[active]={}
 x.generationMetricsBySwipe?.forEach?.((v,i)=>{if(v?.model&&!uses[i])uses[i]={}})
 uses.forEach((u,i)=>{
  if(!u)return
  const g=x.generationMetricsBySwipe?.[i]||(i===active?x.generationMetrics:null)||{}
  const raw=u.provider_raw||{},model=g.model||raw.model||""
  let t=Number(m.swipe_dates?.[i]||m.send_date)
  if(t<1e11)t*=1000
  if(t<created||!Number.isFinite(t)||t<1||t>Date.now()+86400000)return
  const id=JSON.stringify([room,m.id,t,i]), prev=b.rows[id]
  if(prev&&!prev.est&&valid(prev.cost))return
  let cost=raw.cost??u.cost,est=false
  if(typeof cost==='string'&&cost.trim())cost=Number(cost)
  if(!valid(cost)){
   est=true
   const rate=prices.get(model)||b.catalog["m:"+model]
   const input=u.prompt_tokens,output=u.completion_tokens
   cost=null
   if(rate&&valid(input)&&valid(output)){
    const [a,z,r=a,w=a,fee=0]=rate
    const cached=Math.min(input,raw.prompt_tokens_details?.cached_tokens||raw.cache_read_input_tokens||0)
    const write=Math.min(input-cached,raw.prompt_tokens_details?.cache_write_tokens||0)
    const tier=g.serviceTier??g.service_tier??raw.service_tier??[g.connectionName,g.presetName,model].join(" ")
    cost=((input-cached-write)*a+output*z+cached*r+write*w)/1e6+fee
    if(/\bflex\b/i.test(tier))cost/=2
   }
  }
  if(!prev||valid(cost)&&(prev.cost==null||!est||prices.has(model)))b.rows[id]={room,date:day(t),metered:prev?!!prev.metered:b.periods.some(p=>t>=p.start&&(!p.end||t<p.end)),cost:valid(cost)?cost:null,est}
 })
}
async function scan(uid,b,room,all){
 const info=await spindle.chats.get(room,uid)
 if(!info)return
 const created=info.metadata?.branched_from?Number(info.created_at)||0:0
 const prices=priceList(b.options.prices)
 for(let offset=0;;offset+=50){
  const list=await spindle.chat.getMessages(room,all?{offset,limit:50}:{tail:12})
  for(const m of list)putMessage(b,m,room,prices,created<1e11?created*1000:created)
  if(!all||list.length<50)break
 }
}
async function history(uid,b){
 for(let offset=0;;){
  const {data,total}=await spindle.chats.list({limit:30,offset,userId:uid})
  for(const c of data)await scan(uid,b,c.id,true)
  offset+=data.length
  if(!data.length||offset>=total)break
 }
 b.imported=Date.now()
}
async function catalog(b){
 if(b.priced===day(Date.now()))return
 const data=(await json(or+"models")).data
 for(const m of data){
  const p=m.pricing||{},a=Number(p.prompt)*1e6,z=Number(p.completion)*1e6
  if(valid(a)&&valid(z))b.catalog["m:"+m.id]=[a,z,Number(p.input_cache_read??p.prompt)*1e6,Number(p.input_cache_write??p.prompt)*1e6,Number(p.request||0)]
 }
 b.priced=day(Date.now())
}
async function rates(b){
 const today=day(Date.now()),dates=[...new Set([today,...Object.values(b.rows).map(x=>x.date),...Object.keys(b.totals)])].sort()
 const needed=dates.filter(d=>!b.rates[d])
 if(!needed.length)return
 if(b.options.rate){for(const d of needed)b.rates[d]=b.options.rate;return}
 const start=day(Date.parse(needed[0])-8*86400000)
 const list=await json("https://api.frankfurter.dev/v2/rates?base=USD&quotes=KRW&from="+start+"&to="+today)
 const sorted=list.filter(x=>x.quote==="KRW"&&x.rate>0).sort((a,z)=>z.date.localeCompare(a.date))
 for(const d of needed){
  const r=sorted.find(x=>x.date<=d)
  if(r)b.rates[d]=r.rate
 }
}
// Merge old account and category slots once. Keep secret values inside the
// enclave and preserve previously charged days, including shared estimates.
async function migrate(uid,b){
 if(b.accounts)return
 b.accounts=[]
 b.periods=[]
 b.nextKey=1
 b.totals={}
 for(const [d,x] of Object.entries(b.extra))b.totals[d]=(x.memory||0)+(x.embedding||0)
 for(const [d,v] of Object.entries(b.shared?.daily||{}))b.totals[d]=(b.totals[d]||0)+v
 const seen=new Map()
 for(const slot of ["balance","memory","embedding"]){
  if(!b.keys[slot])continue
  const key=await spindle.enclave.get(slot,uid)
  let account=key&&seen.get(key)
  if(account)account.slots.push(slot)
  else{
   account={id:b.nextKey++,slots:[slot],name:""}
   b.accounts.push(account)
   if(key)seen.set(key,account)
  }
  if(valid(b.base[slot]))account.last=b.base[slot]
  if(slot==="memory"&&b.shared){
   // A delayed response already in the old chat ledger must not be counted again.
   const represented=Object.values(b.rows).reduce((sum,r)=>sum+(r.after===b.shared.start?r.cost||0:0),0)
   account.last=Math.max(account.last||0,b.shared.initial+represented+b.shared.recorded)
  }
 }
 if(b.accounts.length)b.periods.push({start:Math.floor(Date.now()/1000)*1000})
 delete b.keys;delete b.base;delete b.extra;delete b.shared
 b.errors={};b.checked=0
}
async function usage(key){
 const data=(await json(or+"key",key)).data
 if(!valid(data?.usage))throw Error()
 return data.usage
}
async function poll(uid,b,force=false){
 if(!b.accounts.length||(!force&&Date.now()-b.checked<5000))return
 const keys=[]
 for(const a of b.accounts){
  try{
   const key=await spindle.enclave.get(a.slots[0],uid)
   if(!key)throw Error()
   keys.push(key)
   const current=await usage(key)
   if(valid(a.last)&&current>a.last){
    const d=day(Date.now())
    b.totals[d]=(b.totals[d]||0)+current-a.last
   }
   a.last=current
   a.error=false
  }catch{a.error=true}
 }
 b.errors.balance=true
 for(const key of keys){
  try{
   const data=(await json(or+"credits",key)).data
   if(!valid(data.total_credits)||!valid(data.total_usage))continue
   b.credit=data.total_credits-data.total_usage
   b.at=Date.now();delete b.errors.balance
   break
  }catch{}
 }
 b.checked=Date.now()
}
async function configure(uid,b,p){
 if(p.add){
  const key=p.key?.trim()
  if(!/^sk-or-[\w-]{10,400}$/.test(key))throw Error()
  for(const a of b.accounts){
   if(key===await spindle.enclave.get(a.slots[0],uid))throw Error("duplicate")
  }
  const last=await usage(key)
  const id=b.nextKey++,slot="key-"+id
  const name=typeof p.name==="string"?p.name.trim().slice(0,28):""
  if(name.includes("sk-or-"))throw Error()
  await spindle.enclave.put(slot,key,uid)
  if(!b.accounts.length)b.periods.push({start:Math.floor(Date.now()/1000)*1000})
  b.accounts.push({id,name,slots:[slot],last})
  await poll(uid,b,true)
 }else if(p.remove){
  const i=b.accounts.findIndex(a=>a.id===p.remove)
  if(i<0)throw Error()
  await poll(uid,b,true)
  const [a]=b.accounts.splice(i,1)
  for(const slot of a.slots)await spindle.enclave.delete(slot,uid)
  if(!b.accounts.length){
   b.periods.at(-1).end=Math.ceil(Date.now()/1000)*1000
   delete b.credit;delete b.at;b.errors={}
  }
 }else{
  const {daily,low,rate,sidebar,composer,prices}=p.options
  if(![daily,low,rate].every(valid)||typeof prices!=="string"||prices.length>5000)throw Error()
  priceList(prices)
  b.options={daily,low,rate,sidebar:!!sidebar,composer:!!composer,prices}
 }
}
function view(b,room){
 const days={},today=day(Date.now()),rate=b.options.rate||b.rates[today]
 let sum=0,sumWon=0,missing=0
 const entry=d=>days[d]??={amount:0,missing:0,estimated:0,rate:b.rates[d]}
 for(const x of Object.values(b.rows)){
  if(x.room===room){
   if(!valid(x.cost))missing++
   else{sum+=x.cost;if(b.rates[x.date]&&sumWon!==null)sumWon+=x.cost*b.rates[x.date];else sumWon=null}
  }
  if(x.metered)continue
  const e=entry(x.date)
  if(!valid(x.cost)){e.missing++;continue}
  e.amount+=x.cost
  if(x.est)e.estimated++
 }
 for(const [d,v] of Object.entries(b.totals))entry(d).amount+=v
 const {credit,at,options,errors,imported}=b
 const keys=b.accounts.map(({id,name,error})=>({id,name:name||"API 키 "+id,error:!!error}))
 return {keys,credit,at,options,errors,days,room,sum,sumWon,missing,today,rate,imported}
}
async function refresh(uid,b,room,mode){
 if(mode==="import"||mode==="load"&&(!b.imported||Date.now()-b.imported>86400000)){
  await catalog(b).catch(()=>{})
  await history(uid,b)
 }else if(room)await scan(uid,b,room,false)
 await poll(uid,b,mode==="open");await rates(b).catch(()=>{})
}
spindle.onFrontendMessage(async(p,uid,sid)=>{
 if(!uid||!sid||!p?.id||!["load","import","open","save","sync","read"].includes(p.action))return
 const reply=data=>spindle.sendToFrontend({id:p.id,...data},uid,{frontendSessionId:sid})
 try{
  const room=typeof p.room==="string"&&p.room.length<120?p.room:""
  const b=await queue(uid,async b=>{
   if(p.action==="save"){await configure(uid,b,p);await rates(b).catch(()=>{});return}
   if(p.action==="read")return false
   
   await refresh(uid,b,room,p.action)
  })
  reply({data:view(b,room)})
  if(p.action==="save"||p.action==="import")spindle.sendToFrontend({changed:true},uid)
 }catch(e){reply({failed:true,duplicate:e?.message==="duplicate"})}
})
const onPaid=({chatId},uid)=>{
 if(!uid||!chatId)return
 queue(uid,async b=>{
  
  await scan(uid,b,chatId,false)
  }).then(()=>spindle.sendToFrontend({paid:true},uid)).catch(()=>{})
}
spindle.on("GENERATION_ENDED",onPaid)
spindle.on("GENERATION_STOPPED",onPaid)

