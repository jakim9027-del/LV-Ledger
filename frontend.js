const css=".wl{--ink:#21242a;--sub:#777b83;--line:#e6e7eb;--ac:var(--lumiverse-primary,#6555ae);font:14px/1.5 system-ui,sans-serif;color:var(--ink);font-variant-numeric:tabular-nums;background:white;text-align:left}\n.wl *{box-sizing:border-box}\n.wl button,.wl a,.wl input,.wl textarea{font:inherit;color:inherit;background:transparent;border:0;padding:0;margin:0}\n.wl button,.wl a{cursor:pointer;text-decoration:none}\n.wl button:disabled{opacity:.38;cursor:default}\n.wl.dialog{border:0;border-radius:19px;padding:0;width:min(536px,95vw);max-width:none;max-height:91dvh;overflow:auto;margin:auto;box-shadow:0 14px 60px #0002}\n.wl.dialog::backdrop{background:#15161c65}\n.wl .pad{padding:22px}\n.wl .row{display:flex;align-items:center;justify-content:space-between;gap:8px}\n.wl .band{border-bottom:1px solid var(--line);padding-bottom:16px;margin-bottom:16px}\n.wl .head{font-size:18px;font-weight:700}\n.wl .soft{color:var(--sub);font-size:12px}\n.wl .action{padding:7px 12px;border-radius:8px;background:#f3f4f6;font-size:13px;white-space:nowrap}\n.wl .ac{color:var(--ac);font-weight:650}\n.wl .big{font-size:24px;letter-spacing:-.6px;line-height:1.45;font-weight:700}\n\n.wl .cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));text-align:center;gap:3px 0;margin-top:12px}\n.wl .day{display:flex;align-items:center;justify-content:flex-start;flex-direction:column;gap:3px;border-radius:10px;padding:7px 0;height:58px;font-weight:500;min-width:0}\n.wl .day:hover{background:#f5f5f6}\n.wl .day[aria-pressed=true]{background:color-mix(in srgb,var(--ac) 10%,white);color:var(--ac);font-weight:700}\n.wl .day[aria-current=date] span:first-child{border-bottom:2px solid var(--ac)}\n.wl .num{color:#53565d;font-size:11px;letter-spacing:-.45px}\n.wl .hot,.wl-hot{color:#cf3944!important}\n\n.wl .gap{margin-top:16px}\n.wl .item{padding:9px 0}\n.wl .icon{display:grid;place-items:center;width:32px;height:32px;font-size:21px}\n.wl .icon svg{width:18px;height:18px}\n.wl.settings{padding:14px;border-radius:12px;max-width:520px;margin:auto}\n.wl.settings input:not([type=checkbox]),.wl textarea{border:1px solid var(--line);border-radius:8px;padding:8px;width:100%;min-width:0}\n.wl.settings input[type=number]{width:105px}\n.wl.settings input[type=checkbox]{accent-color:var(--ac);width:17px;height:17px}\n.wl.settings textarea{resize:vertical;min-height:64px;font-size:12px}\n.wl .save{background:var(--ac);color:white}\n.wa-brand-row .wl-side,.wa-tools .wl-money{font:500 12px/1.2 system-ui,sans-serif!important;color:#65686f;white-space:nowrap;display:flex;align-items:center;cursor:pointer;border:0;background:none;min-height:28px;padding:0;font-variant-numeric:tabular-nums!important;touch-action:manipulation}\n.wa-tools .wl-money{margin-left:auto;min-width:0;justify-content:center;gap:7px;transition:opacity .13s ease .1s,visibility 0s .1s}\n.wa-tools .wl-money span+span{border-left:1px solid #cccdd0;padding-left:7px}\n[data-wave-chat] .wa-tools .wl-money+button:last-child{margin-left:3px}\n.wa-extra .wa-tools .wl-money{visibility:hidden;opacity:0;pointer-events:none;transition-delay:0s}\n@media(max-width:650px){.wl .pad{padding:14px}.wl .big{font-size:20px}.wl .day{height:48px;padding:4px 0;font-size:13px}.wl .num{font-size:10px}.wl .item{padding:6px 0}.wl .gap{margin-top:10px}.wl .band{margin-bottom:12px;padding-bottom:12px}}\n@media(max-width:390px){.wa-tools .wl-money{font-size:10px!important;gap:4px}.wa-tools .wl-money span+span{padding-left:4px}.wl .action{padding:7px 8px}}"
const icon='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2"/></svg>'
const el=(tag,cls="",text)=>{const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e}
function box(cls,...items){const e=el("div",cls);e.append(...items);return e}
function btn(text,fn,cls="action"){const e=el("button",cls,text);e.type="button";e.onclick=fn;return e}
const small=s=>el("div","soft",s),won=n=>n==null?"—":Math.round(n).toLocaleString("ko-KR")+"원",usd=n=>n==null?"—":"$"+n.toFixed(n&&Math.abs(n)<.01?4:2)
const pad=n=>String(n).padStart(2,"0")
const amount=d=>d?.amount||0
function total(days,prefix){
 let dollar=0,krw=0,missing=0,estimated=0
 for(const [key,d] of Object.entries(days)){
  if(!key.startsWith(prefix))continue
  const v=amount(d)
  dollar+=v;missing+=d.missing;estimated+=d.estimated
  if(v&&!d.rate)krw=null
  else if(krw!==null)krw+=v*(d.rate||0)
 }
 return {dollar,krw,missing,estimated}
}
export function setup(ctx){
 const remove=ctx.dom.addStyle(css+`
 @media (pointer:coarse),(hover:none){
  .wa-tools .wl-money{color:var(--lumiverse-text-muted,#929292)}
  .wa-tools .wl-money span:not(.wl-hot){opacity:.78}
 }
 html[data-tauri-mobile] .wa-tools .wl-money{color:var(--lumiverse-text-muted,#929292)}
 html[data-tauri-mobile] .wa-tools .wl-money span:not(.wl-hot){opacity:.78}
 .wl .charge-url{display:block;width:100%;font-size:12px;padding:8px 0;user-select:text}
 `)
 const tab=ctx.ui.registerDrawerTab({id:"ledger",title:"가계부",shortName:"가계부",headerTitle:"가계부 설정",iconSvg:icon})
 const settings=box("wl settings",small("사용 내역을 확인하고 있어요…"))
 tab.root.replaceChildren(settings)
 const modal=el("dialog","wl dialog")
 modal.setAttribute("aria-label","가계부")
 document.body.append(modal)
 modal.onclick=e=>{if(e.target===modal)modal.close()}
 const pending=new Map(),room=()=>ctx.state.get("chat.active")?.chatId||""
 let data,date,dollars=false,timer,late,delay,disposed=false,seq=0,applied=0,frame
 const status=el("div","soft gap")
 function request(action,opts={}){
  const id=ctx.uuid.v4(),order=++seq
  return new Promise((resolve,reject)=>{
   const fail=()=>{pending.delete(id);reject(Error("조회 실패"))}
   const timeout=setTimeout(fail,90000)
   pending.set(id,p=>{
    clearTimeout(timeout);pending.delete(id)
    if(p.duplicate)return reject(Error("duplicate"))
    if(!p.data)return fail()
    if(order>applied&&p.data.room===room()){
     const keysChanged=JSON.stringify(data?.keys)!==JSON.stringify(p.data.keys)
     applied=order;data=p.data;date??=data.today
     attach()
     if(modal.open)draw()
     if(!settings.querySelector("input")||(keysChanged&&!settings.contains(document.activeElement)&&!settings.querySelector("input[type=password]")?.value))configure()
    }
    resolve()
   })
   ctx.sendToBackend({action,id,room:room(),...opts})
  })
 }
 function sync(action="sync"){
  request(action).catch(()=>{
   if(!data)settings.replaceChildren(small("가계부를 열지 못했어요. 확장 권한을 확인해 주세요."),btn("다시 시도",()=>sync("load")))
   else status.textContent="갱신 실패 · 마지막 조회값입니다."
  })
 }
 function paid(){
  clearTimeout(delay);clearTimeout(late)
  delay=setTimeout(()=>sync(),5500)
  late=setTimeout(()=>sync(),28000)
 }
 const off=ctx.onBackendMessage(p=>{
  if(disposed||!p)return
  if(p.paid)paid()
  else if(p.changed)sync("read")
  else pending.get(p.id)?.(p)
 })
 function open(){
  if(!data)return
  date=data.today;draw()
  if(!modal.open)modal.showModal();modal.scrollTop=0
  sync("open")
 }
 const offChat=ctx.state.subscribe("chat.active",()=>{dollars=false;attach();sync()})
 function convert(n){return dollars?usd(n):won(n==null||!data.rate?null:n*data.rate)}
 function hot(){return data.options.low>0&&data.credit!=null&&data.credit<data.options.low}
 function attach(){
  if(!data||disposed)return
  for(const [sel,cls,on] of [[".wa-brand-row","wl-side",data.options.sidebar],[".wa-tools","wl-money",data.options.composer]]){
   const tool=cls==="wl-money"
   for(const host of document.querySelectorAll(sel)){
    let node=host.querySelector("."+cls)
    if(!on){node?.remove();continue}
    if(!node){
     node=el(tool?"span":"button",cls)
     if(tool){
      node.tabIndex=0;node.setAttribute("role","button")
      node.onkeydown=e=>{if(["Enter"," "].includes(e.key)){e.preventDefault();node.click()}}
      node.append(el("span"),el("span"))
      host.insertBefore(node,host.lastElementChild)
     }else{node.type="button";host.append(node)}
     node.onclick=e=>{
      e.stopPropagation()
      if(!tool)return open()
      dollars=!dollars;clearTimeout(timer);attach()
      if(dollars)timer=setTimeout(()=>{dollars=false;attach()},5000)
     }
    }
    const balance=tool?node.lastChild:node
    const label=(data.errors.balance?"~":"")+(tool?convert(data.credit):won(data.credit==null||!data.rate?null:data.credit*data.rate))
    if(balance.textContent!==label)balance.textContent=label
    balance.classList.toggle("wl-hot",hot())
    node.title=tool?"이 채팅방 누적액 | OpenRouter 잔액 · 통화 전환":"OpenRouter 잔액 · 가계부 열기"
    if(tool){
     const value=room()&&room()===data.room?(data.missing?"~":"")+(dollars?usd(data.sum):won(data.sumWon)):"—"
     if(node.firstChild.textContent!==value)node.firstChild.textContent=value
     if(host.clientWidth)node.style.setProperty('font-size',Math.max(9,Math.min(12,Math.floor((host.clientWidth-144)/Math.max(1,(value.length+label.length)*0.62))))+'px','important')
    }
   }
  }
 }
 const observer=new MutationObserver(records=>{
  if(frame||!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches(".wa-brand-row,.wa-tools")||n.querySelector(".wa-brand-row,.wa-tools")))))return
  frame=requestAnimationFrame(()=>{frame=0;attach()})
 })
 observer.observe(document.body,{childList:true,subtree:true})
 function draw(){
  const {days,today,credit,rate,options}=data
  const [y,m,d]=date.split("-").map(Number),prefix=date.slice(0,7)
  const month=i=>new Date(Date.UTC(y,m-1+i,1)).toISOString().slice(0,7)
  const shift=i=>{date=month(i)+"-01";draw()}
  const cur=total(days,prefix),prev=total(days,month(-1)),sel=total(days,date)
  const diff=prev.dollar?"전월 대비 "+((cur.dollar/prev.dollar-1)*100).toFixed(1)+"%":"전월 비교 없음"
  function iconButton(title,path,action){
   const button=btn("",action,"icon")
   button.title=title;button.setAttribute("aria-label",title)
   const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),stroke=document.createElementNS(ns,"path")
   svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none")
   svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.8")
   svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round")
   stroke.setAttribute("d",path);svg.append(stroke);button.append(svg)
   return button
  }
  const close=iconButton("닫기","M4 4L20 20M20 4L4 20",()=>modal.close())
  const config=iconButton("설정","M3 7H7M11 7H21M3 17H13M17 17H21M7 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M13 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",()=>{
   modal.close()
   const drawer=document.querySelector("dialog.wave-dialog.wa-drawer[open]")
   if(!drawer)return tab.activate()
   drawer.dispatchEvent(new Event("cancel",{cancelable:true}))
   if(drawer.open&&drawer.isConnected)drawer.close()
   requestAnimationFrame(()=>{if(!disposed)tab.activate()})
  })
  const link=el("a","action ac","충전 ↗")
  link.href="https://openrouter.ai/settings/credits";link.target="_blank";link.rel="noopener noreferrer"
  const top=box("row band",el("b","head","가계부"),box("row",config,close))
  const bal=box("row band",box("",small("OpenRouter 잔액"+(data.errors.balance?" · 갱신 실패":"")),el("b",hot()?"hot":"",credit==null?"설정에서 연결해 주세요":won(rate?credit*rate:null)+"  ·  "+usd(credit))),box("row",btn("새로고침",()=>sync("open")),link))
  const native=window.__LUMIVERSE_MOBILE__===true||document.documentElement.hasAttribute("data-tauri-mobile")||/Android.*; wv\)/i.test(navigator.userAgent)
  if(native)link.onclick=async event=>{
   event.preventDefault()
   const url=link.href
   if(typeof navigator.share==="function"){
    try{await navigator.share({url});return}
    catch(e){if(e.name==="AbortError")return}
   }
   const address=el("input","charge-url")
   address.readOnly=true;address.value=url;address.setAttribute("aria-label","충전 주소")
   const message=small("주소를 복사해 휴대폰 브라우저에서 열어주세요.")
   const copy=btn("주소 복사",async()=>{
    try{await navigator.clipboard.writeText(url);message.textContent="복사했어요. 휴대폰 브라우저 주소창에 붙여넣으세요."}
    catch{address.focus();address.select();message.textContent="선택된 주소를 길게 눌러 복사해 주세요."}
   })
   const inside=link.cloneNode(true);inside.textContent="앱에서 열기 ↗"
   const panel=box("band",message,address,box("row",copy,inside))
   const prior=modal.querySelector(".charge-url")
   if(prior)prior.parentElement.remove()
   else bal.after(panel)
  }
  const card=(label,v,note)=>box("",small(label),el("div","big",won(v.krw)),small(usd(v.dollar)+(note?" · "+note:"")))
  const right=btn("›",()=>shift(1),"icon");right.disabled=prefix>=today.slice(0,7);right.title="다음 달"
  const left=btn("‹",()=>shift(-1),"icon");left.title="지난달"
  const nav=box("row",box("row",left,el("b","",y+"년 "+m+"월"),right),btn("오늘",()=>{date=today;draw()}))
  const cal=box("cal")
  for(const c of "일월화수목금토")cal.append(small(c))
  for(let i=0;i<new Date(Date.UTC(y,m-1,1)).getUTCDay();i++)cal.append(box(""))
  for(let i=1;i<=new Date(Date.UTC(y,m,0)).getUTCDate();i++){
   const k=prefix+"-"+pad(i),row=days[k],val=amount(row),w=row?.rate?val*row.rate:null
   const b=btn("",()=>{date=k;draw()},"day")
   b.setAttribute("aria-pressed",String(k===date))
   if(k===today)b.setAttribute("aria-current","date")
   const text=!row?"":w==null||(!val&&row.missing)?"—":w>=100000?Math.round(w/1000)/10+"만":Math.round(w).toLocaleString("ko-KR")
   b.append(el("span","",i),el("span","num"+(options.daily&&w>options.daily?" hot":""),text))
   cal.append(b)
  }
  const selectedCard=card(m+"월 "+d+"일 사용액",sel)
  selectedCard.style.textAlign="right"
  const notes=[]
  if(cur.estimated)notes.push("이번 달 추정 "+cur.estimated+"건 포함")
  if(cur.missing)notes.push( "사용량·단가 미확인 "+cur.missing+"건 제외")
  if(!rate)notes.push("환율 조회 실패 · 설정에서 환율 입력")
  if(data.keys.some(k=>k.error))notes.push("일부 키 조회 실패 · 설정 확인")
  const summary=box("row band",card(m+"월 누적",cur,diff),selectedCard)
  const body=box("",nav,cal)
  if(notes.length)body.append(el("div","soft gap",notes.join(" · ")))
  const foot=small("한국 시간 · 확인된 사용액 기준"+(data.at?"  /  잔액 조회 "+new Date(data.at).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"}):""))
  modal.replaceChildren(box("pad",top,bal,summary,body,box("gap",foot)))
 }

 async function submit(action,opts={}){
  status.textContent="확인 중…"
  try{
   await request(action,opts)
   configure()
   status.textContent=action==="save"?"저장했어요.":"사용 기록을 확인했어요."
  }catch(e){
   status.textContent=e.message==="duplicate"?"이미 등록한 키예요.":opts.add||opts.remove?"키와 조회 권한을 확인해 주세요.":"설정값과 확장 권한을 확인해 주세요."
  }
 }
 function configure(){
  const o=data.options,fields={}
  settings.replaceChildren(box("row band",el("b","head","가계부"),btn("가계부 열기",open,"action save")),status)
  for(const [k,title] of [["sidebar","사이드바 잔액"],["composer","입력란 금액"],["daily","하루 사용액 초과 (원)"],["low","잔액 미만 (달러)"],["rate","환율 (원 / 달러)"]]){
   const input=fields[k]=el("input"),label=el("label","row item",title)
   if(typeof o[k]==="boolean"){input.type="checkbox";input.checked=o[k]}
   else{input.type="number";input.min="0";input.step="any";input.value=o[k]}
   label.append(input);settings.append(label)
  }
  const prices=el("textarea");prices.value=o.prices;prices.placeholder="모델ID 입력단가 출력단가"
  const custom=el("details","gap")
  custom.append(el("summary","","추정 단가 설정"),small("100만 토큰당 표준 달러 단가를 한 줄씩 입력하세요. 입력·출력 뒤에 캐시 읽기·쓰기 단가를 추가할 수 있어요. Flex는 자동으로 반값을 적용해요."),prices)
  settings.append(small("0은 경고 끄기 · 환율 0은 자동입니다. 저장된 과거 환산액은 유지돼요."),custom,box("row gap band",btn("과거 기록 다시 확인",()=>submit("import")),btn("저장",()=>{
   const options={prices:prices.value}
   for(const [k,v] of Object.entries(fields))options[k]=v.type==="checkbox"?v.checked:Number(v.value)
   submit("save",{options})
  },"action save")))
  settings.append(el("b","","OpenRouter API 키"),small("같은 계정의 키를 한 번씩만 추가하세요. 사용액은 키별로 합산하고 잔액은 계정 전체에서 한 번만 조회해요."))
  for(const item of data.keys){
   const label=el("span","",item.name+(item.error?" · 조회 실패":""))
   label.style.overflowWrap="anywhere"
   const row=box("row item",label)
   row.append(btn("해제",()=>{
    row.replaceChildren(el("span","",item.name+" 연결 해제?"),btn("취소",()=>configure()),btn("해제",()=>submit("save",{remove:item.id})))
   }))
   settings.append(row)
  }
  const key=el("input"),name=el("input")
  name.placeholder="키 이름 (선택)";name.maxLength=28;name.setAttribute("aria-label","키 이름")
  key.type="password";key.autocomplete="off";key.placeholder="API 키 입력";key.setAttribute("aria-label","API 키 입력")
  const add=btn("추가",()=>{
   if(!key.value.trim())return key.focus()
   const value=key.value;key.value=""
   submit("save",{add:true,key:value,name:name.value})
  },"action save")
  settings.append(box("gap",name),box("row gap",key,add),el("div","soft gap","키는 서버에 암호화해 보관해요. 추가 후 확인된 증가분을 조회한 날에 합산해요. 키가 없으면 채팅 기록으로 계산해요. 해제해도 기존 금액은 남아요."))
 }
 function resume(){if(!document.hidden)sync()}
 window.addEventListener("resize",attach)
 document.addEventListener("visibilitychange",resume)
 const tick=setInterval(()=>{if(!document.hidden&&data&&data.keys.length)sync()},180000)
 sync("load")
 return ()=>{
  disposed=true;observer.disconnect();cancelAnimationFrame(frame)
  window.removeEventListener("resize",attach)
  document.removeEventListener("visibilitychange",resume)
  clearInterval(tick);[timer,late,delay].forEach(id=>clearTimeout(id))
  off?.();offChat?.();tab.destroy?.();modal.remove();remove?.()
  document.querySelectorAll(".wl-money,.wl-side").forEach(e=>e.remove())
 }
}

