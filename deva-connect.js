const $=id=>document.getElementById(id)
let cfg, rev=0
const types={surface:'Surface clipped',trunking:'Trunking',chase:'Chased into wall',floor:'Under floorboards',loft:'Through loft',conduit:'Conduit'}
let legs=[{type:'surface',m:5}]
const distance=()=>Number($('distance').value)
function adjust(i,m){
 const delta=m-legs[i].m
 if(!delta)return
 let left=delta
 for(let k=1;k<legs.length;k++){
 const other=legs[(i+k)%legs.length],take=Math.min(left,other.m-.5)
 other.m-=take;left-=take;if(!left)break
 }
 legs[i].m+=delta-left
}
function update(){
 const total=distance(),valid=$('distance').validity.valid&&total>=legs.length*.5
 $('distance').setCustomValidity('')
 if(total<legs.length*.5)$('distance').setCustomValidity('Allow at least 0.5 m per route or remove a route.')
 $('plus').disabled=!$('distance').validity.valid||legs.length===6||total<=legs.length*.5
 $('split').textContent=valid?total+' m · 100%':'Check distance'
 $('help').textContent=!$('distance').validity.valid?'Use 0.5 to 100 m, with at least 0.5 m per route.':legs.length===1?'Add a route to divide the run between different surfaces.':'Slide to redistribute the distance. Your total stays fixed.'
 let start=0
 for(const [i,row] of [...$('runs').children].entries()){
 const x=legs[i],slider=row.querySelector('input')
 slider.max=Math.max(.5,total-(legs.length-1)*.5);slider.value=x.m;slider.disabled=!valid
 row.querySelector('b').textContent=x.m+' m'
 row.querySelector('span').textContent=valid?((Math.round(1000*(start+x.m)/total)-Math.round(1000*start/total))/10)+'%':'—'
 start+=x.m
 }
}
function draw(){
 $('runs').replaceChildren()
 legs.forEach((x,i)=>{
 const row=document.createElement('div');row.className='leg'
 row.innerHTML='<div><select aria-label="Route '+(i+1)+'"></select><button type="button" aria-label="Remove route '+(i+1)+'">×</button></div><input type="range" min="0.5" step="0.5" aria-label="Route '+(i+1)+' metres"><div><b></b><span></span></div>'
 const pick=row.querySelector('select'),remove=row.querySelector('button'),slider=row.querySelector('input')
 for(const [type,label] of Object.entries(types))if(type===x.type||!legs.some(a=>a.type===type))pick.add(new Option(label,type,false,type===x.type))
 pick.onchange=()=>{x.type=pick.value;draw();reset()}
 remove.hidden=slider.hidden=legs.length===1
 remove.onclick=()=>{legs.splice(i,1);legs[0].m+=x.m;resize();reset()}
 slider.oninput=()=>{adjust(i,+slider.value);update();reset()}
 $('runs').append(row)
 })
 update()
}
function resize(){
 $('distance').setCustomValidity('')
 if($('distance').validity.valid&&distance()>=legs.length*.5){
 let remaining=distance()
 legs.forEach((x,i)=>{x.m=i===legs.length-1?remaining:Math.min(x.m,remaining-(legs.length-i-1)*.5);remaining-=x.m})
 }
 draw()
}
$('distance').oninput=resize
$('plus').onclick=()=>{
 const longest=legs.reduce((a,b)=>a.m>b.m?a:b),m=Math.floor(longest.m)/2
 if(m<.5)return
 longest.m-=m;legs.push({type:Object.keys(types).find(t=>!legs.some(x=>x.type===t)),m})
 draw();reset();$('runs').lastElementChild.querySelector('select').focus()
}

function reset(){
 rev++;$('addJob').hidden=true
 const replacement=$('work').value==='replace'
 $('distance').disabled=$('run').hidden=replacement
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
 const job={clientId:cfg.clientId,work,qty:+$('qty').value,metres:work==='new'?+$('distance').value:0,route:work==='new'?structuredClone(legs):'existing'}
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
 for(const key of ['work','qty','distance'])if(saved[key]!=null)$(key).value=saved[key]
 if(Array.isArray(saved.legs)&&saved.legs.length&&saved.legs.length<=6&&saved.legs.every(x=>Object.hasOwn(types,x.type)&&x.m>=.5&&Number.isInteger(x.m*2)))legs=saved.legs
 const cat=sessionStorage.getItem('deva.cat')
 if(['tv','fans','heating'].includes(cat))$('shop').hash=cat
 }catch{}
 resize()
 window.addEventListener('pagehide',()=>sessionStorage.setItem('deva.job',JSON.stringify({legs,...Object.fromEntries(['work','qty','distance'].map(k=>[k,$(k).value]))})))
 for(const [slug,name] of Object.entries(cfg.categories)){
 const a=document.createElement('a');a.href='./offers.html?v=9#'+slug;a.textContent=name;$('services').append(a)
 }
 $('brand').textContent=cfg.businessName
 document.title=cfg.businessName+' · Socket estimate'
 $('town').textContent=cfg.location.toUpperCase()
 $('contact').textContent=[cfg.telephone,cfg.email].filter(Boolean).join(' · ')
 if(cfg.logo){$('logo').src=cfg.logo;$('logo').hidden=false}
 if(/^#[a-f0-9]{6}$/i.test(cfg.primaryColour))document.body.style.setProperty('--accent',cfg.primaryColour)
 reset()
}catch{$('status').textContent='Configuration unavailable.'}

