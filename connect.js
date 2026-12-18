const $=id=>document.getElementById(id)
let cfg, rev=0
function reset(){
 rev++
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
 $('status').textContent='Development rates only · '+result.reference
 }catch{if(seq===rev)$('status').textContent='Pricing unavailable. Check the engine connection and service agreement.'}
 finally{if(seq===rev)$('submit').disabled=false}
}
try{
 const r=await fetch('./config.json',{cache:'no-store'})
 cfg=await r.json()
 $('brand').textContent=cfg.businessName
 document.title=cfg.businessName+' · Socket estimate'
 $('town').textContent=cfg.location.toUpperCase()
 $('contact').textContent=[cfg.telephone,cfg.email].filter(Boolean).join(' · ')
 if(cfg.logo){$('logo').src=cfg.logo;$('logo').hidden=false}
 if(/^#[a-f0-9]{6}$/i.test(cfg.primaryColour))document.body.style.setProperty('--accent',cfg.primaryColour)
 reset()
}catch{$('status').textContent='Configuration unavailable.'}
