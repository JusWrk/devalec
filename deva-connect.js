const $=id=>document.getElementById(id)
let cfg, rev=0
function reset(){
 rev++;$('addJob').hidden=true
 const replacement=$('work').value==='replace'
 $('distance').disabled=$('route').disabled=$('run').hidden=replacement
 $('total').textContent='—'
 $('submit').disabled=!cfg?.engine
 $('status').textContent=cfg?.engine?'Ready to calculate.':'Pricing is offline. This preview is awaiting its JusWrk connection.'
}
$('job').oninput=reset
$('job').onsubmit=async e=>{
 e.preventDefault()
 if(!cfg?.engine)return
 const seq=++rev, work=$('work').value
 $('submit').disabled=true
 $('status').textContent='Checking your estimate…'
 $('total').textContent='—'
 try{
 const job={clientId:cfg.clientId,work,qty:+$('qty').value,metres:work==='new'?+$('distance').value:0,route:work==='new'?$('route').value:'existing'}
 const res=await fetch(new URL('/v1/estimate',new URL(cfg.engine,location.href)),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(job),signal:AbortSignal.timeout(10000)})
 if(seq!==rev)return
 if(!res.ok)throw Error()
 const result=await res.json()
 if(seq!==rev)return
 if(!Number.isSafeInteger(result.pence)||result.pence<=0)throw Error()
 $('total').textContent=new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(result.pence/100)
 $('addJob').hidden=false;$('addJob').onclick=()=>window.addLine({job})
 $('status').textContent='Development rates only · '+result.reference
 }catch{if(seq===rev)$('status').textContent='Pricing unavailable. Check the engine connection and service agreement.'}
 finally{if(seq===rev)$('submit').disabled=false}
}
try{
 const r=await fetch('https://devalec-quotes.4siteonline.workers.dev/v1/settings',{cache:'no-store'})
 if(!r.ok)throw Error()
 cfg=await r.json()
 $('shop').parentElement.hidden=!cfg.store
 try{
 const saved=JSON.parse(sessionStorage.getItem('deva.job')||'{}')
 for(const key of ['work','qty','distance','route'])if(saved[key]!=null)$(key).value=saved[key]
 const cat=sessionStorage.getItem('deva.cat')
 if(['tv','fans','heating'].includes(cat))$('shop').hash=cat
 }catch{}
 window.addEventListener('pagehide',()=>sessionStorage.setItem('deva.job',JSON.stringify(Object.fromEntries(['work','qty','distance','route'].map(k=>[k,$(k).value])))))
 for(const [slug,name] of Object.entries(cfg.categories)){
 const a=document.createElement('a');a.href='./offers.html?v=8#'+slug;a.textContent=name;$('services').append(a)
 }
 $('brand').textContent=cfg.businessName
 document.title=cfg.businessName+' · Socket estimate'
 $('town').textContent=cfg.location.toUpperCase()
 $('contact').textContent=[cfg.telephone,cfg.email].filter(Boolean).join(' · ')
 if(cfg.logo){$('logo').src=cfg.logo;$('logo').hidden=false}
 if(/^#[a-f0-9]{6}$/i.test(cfg.primaryColour))document.body.style.setProperty('--accent',cfg.primaryColour)
 reset()
}catch{$('status').textContent='Configuration unavailable.'}
