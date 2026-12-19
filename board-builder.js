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
 if(!$('domestic').hidden){window.refreshFeed?.();return}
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

const groups={"Fuseboards":[{"key":"D0","name":"4-way RCBO fuseboard","supply":true,"customer":false},{"key":"D1","name":"5-way RCBO fuseboard","supply":true,"customer":false},{"key":"D2","name":"6-way RCBO fuseboard","supply":true,"customer":false},{"key":"D3","name":"7-way RCBO fuseboard","supply":true,"customer":false},{"key":"D4","name":"8-way RCBO fuseboard","supply":true,"customer":false},{"key":"D5","name":"9-way RCBO fuseboard","supply":true,"customer":false},{"key":"D6","name":"10-way RCBO fuseboard","supply":true,"customer":false},{"key":"D7","name":"11-way RCBO fuseboard","supply":true,"customer":false},{"key":"D8","name":"12-way RCBO fuseboard","supply":true,"customer":false},{"key":"D9","name":"13-way RCBO fuseboard","supply":true,"customer":false},{"key":"D10","name":"14-way RCBO fuseboard","supply":true,"customer":false},{"key":"D11","name":"15-way RCBO fuseboard","supply":true,"customer":false},{"key":"D12","name":"16-way RCBO fuseboard","supply":true,"customer":false},{"key":"D13","name":"17-way RCBO fuseboard","supply":true,"customer":false},{"key":"D14","name":"18-way RCBO fuseboard","supply":true,"customer":false},{"key":"D15","name":"19-way RCBO fuseboard","supply":true,"customer":false},{"key":"D16","name":"20-way RCBO fuseboard","supply":true,"customer":false},{"key":"D17","name":"21-way RCBO fuseboard","supply":true,"customer":false}],"Heating circuits":[],"Fans":[{"key":"D18","name":"Ceiling fan installation","supply":false,"customer":false},{"key":"D33","name":"Bathroom Fan Replacement standard","supply":true,"customer":true},{"key":"D34","name":"Bathroom Fan Replacement timer","supply":true,"customer":true},{"key":"D35","name":"Bathroom Fan Replacement timer & humidity","supply":true,"customer":true},{"key":"D36","name":"Kitchen Extractor Fan","supply":true,"customer":true},{"key":"D37","name":"Kitchen Extractor hood","supply":true,"customer":true},{"key":"D38","name":"Kitchen Ceiling Fan swap with timer","supply":true,"customer":true},{"key":"D39","name":"Inline fan","supply":true,"customer":true}],"TV & media":[{"key":"D19","name":"Large TV wall mounting","supply":false,"customer":false},{"key":"D20","name":"Media centre setup","supply":false,"customer":false},{"key":"D21","name":"Media wall installation","supply":false,"customer":false}],"Socket finishes":[{"key":"D22","name":"Metal-finish double socket","supply":true,"customer":true},{"key":"D54","name":"White single socket","supply":true,"customer":true},{"key":"D55","name":"Metal-finish single socket","supply":true,"customer":true}],"Lighting":[{"key":"D23","name":"Light Fitting pendant","supply":true,"customer":true},{"key":"D42","name":"Floodlight replacement 10W","supply":true,"customer":true},{"key":"D43","name":"Floodlight replacement 20W","supply":true,"customer":true},{"key":"D44","name":"Floodlight replacement 30W","supply":true,"customer":true},{"key":"D45","name":"Floodlight replacement 50W","supply":true,"customer":true},{"key":"D46","name":"Floodlight replacement 100W","supply":true,"customer":true},{"key":"D47","name":"Security light replacement 10W with PIR","supply":true,"customer":true},{"key":"D48","name":"Security light replacement 20W with PIR","supply":true,"customer":true},{"key":"D49","name":"Security light replacement 30W with PIR","supply":true,"customer":true},{"key":"D50","name":"Security light replacement 50W with PIR","supply":true,"customer":true},{"key":"D51","name":"Security light replacement 100W with PIR","supply":true,"customer":true},{"key":"D53","name":"Decorative wall light installation","supply":false,"customer":true},{"key":"D56","name":"Ceiling spotlight","supply":true,"customer":true}],"Showers":[{"key":"D24","name":"Shower 7.5 kw","supply":true,"customer":true},{"key":"D25","name":"Shower 8.5 kw","supply":true,"customer":true},{"key":"D26","name":"Shower 8.7 kw","supply":true,"customer":true},{"key":"D27","name":"Shower 9 kw","supply":true,"customer":true},{"key":"D28","name":"Shower 9.5 kw","supply":true,"customer":true},{"key":"D29","name":"Shower 9.8 kw","supply":true,"customer":true},{"key":"D30","name":"Shower Pullcord 40amp","supply":true,"customer":true},{"key":"D31","name":"Shower Pullcord 45amp","supply":true,"customer":true},{"key":"D32","name":"Shower Pullcord 50amp","supply":true,"customer":true}],"Cookers":[{"key":"D40","name":"cooker disconnect","supply":true,"customer":true},{"key":"D41","name":"cooker reconnect","supply":true,"customer":true}],"Automation":[{"key":"D52","name":"Lighting automation add-on","supply":true,"customer":true}],"Alarms":[{"key":"D57","name":"Alarm Kit 1","supply":true,"customer":false},{"key":"D58","name":"Alarm Kit 2","supply":true,"customer":false},{"key":"D59","name":"Alarm Kit 3","supply":true,"customer":false},{"key":"D60","name":"Heat Alarm","supply":true,"customer":false},{"key":"D61","name":"Optical Smoke Alarm","supply":true,"customer":false},{"key":"D62","name":"Combined optical smoke & heat detector","supply":true,"customer":false},{"key":"D63","name":"Combined optical smoke, heat & CO detector","supply":true,"customer":false},{"key":"D64","name":"Dedicated home smoke-alarm circuit","supply":true,"customer":false},{"key":"D65","name":"CO detector","supply":true,"customer":false}],"CCTV":[{"key":"D66","name":"CCTV camera","supply":true,"customer":false},{"key":"D67","name":"CCTV recording storage including NVR","supply":true,"customer":false}],"Outdoor power":[{"key":"D68","name":"Double weatherproof socket","supply":true,"customer":true},{"key":"D69","name":"Single weatherproof socket","supply":true,"customer":true},{"key":"D70","name":"Double weatherproof socket · Type A RCD","supply":true,"customer":true},{"key":"D71","name":"Double weatherproof socket · RCD","supply":true,"customer":true},{"key":"D72","name":"Single weatherproof socket · alternative enclosure","supply":true,"customer":true},{"key":"D73","name":"Double weatherproof switched socket","supply":true,"customer":true},{"key":"D74","name":"Lockable double weatherproof socket","supply":true,"customer":true},{"key":"D75","name":"Weatherproof fused connection unit · indicator","supply":true,"customer":true},{"key":"D76","name":"Weatherproof fused spur · flex outlet","supply":true,"customer":true},{"key":"D77","name":"Lockable double socket · white inserts","supply":true,"customer":true},{"key":"D78","name":"Outdoor power enclosure · four sockets","supply":true,"customer":true},{"key":"D79","name":"Weatherproof socket · mechanical timer","supply":true,"customer":true},{"key":"D80","name":"Waterproof fused RCD connection unit","supply":true,"customer":true},{"key":"D81","name":"Weatherproof socket · key operated","supply":true,"customer":true},{"key":"D82","name":"Weatherproof socket · electronic timer","supply":true,"customer":true},{"key":"D83","name":"RCD safety plug · accessory","supply":true,"customer":true}],"Fused spurs":[{"key":"D84","name":"Connection Unit Double Pole Switched Fused Spur 13A White Front Flex Outlet","supply":true,"customer":true},{"key":"D85","name":"13A Double Pole Switched Fused Spur With Flex Outlet White","supply":true,"customer":true},{"key":"D86","name":"Connection Unit Double Pole Switched Fused Spur Neon 13A White Front Flex","supply":true,"customer":true},{"key":"D87","name":"Unswitched Fused Spur Connection Unit Flex Outlet Base White","supply":true,"customer":true},{"key":"D88","name":"Connection Unit Double Pole Switched Fused Spur Flex Outlet 13A White","supply":true,"customer":true},{"key":"D89","name":"Connection Unit Switched Spur Flex Outlet 13A Metal Clad","supply":true,"customer":true},{"key":"D90","name":"13A Double Pole Switched Fused Spur With Neon And Flex Outlet White","supply":true,"customer":true},{"key":"D91","name":"Connection Unit Switched Fused Spur 13A Polished Chrome - raised edge","supply":true,"customer":true},{"key":"D92","name":"13A Double Pole Switched Fused Spur White","supply":true,"customer":true},{"key":"D93","name":"Connection Unit Double Pole Switched Fused Spur Base Flex Outlet 13A Graphite","supply":true,"customer":true},{"key":"D94","name":"Connection Unit Switched Fused Spur 13A Stainless Steel Brushed","supply":true,"customer":true},{"key":"D95","name":"Victorian Satin Brass Black Insert 13A Double Pole Switched Fused Spur Connection Unit","supply":true,"customer":true},{"key":"D96","name":"Fused Spur Connection Unit Switched 13A","supply":true,"customer":true},{"key":"D97","name":"Connection Unit Switched Fused Spur 13A Stainless Steel Black Insert Victorian","supply":true,"customer":true},{"key":"D98","name":"Connection Unit Double Pole Switched Fused Spur Neon 13A Brushed Stainless Steel Black Inserts","supply":true,"customer":true},{"key":"D99","name":"Connection Unit Fused Spur Switched 13A White","supply":true,"customer":true},{"key":"D100","name":"Connection Unit Switched Fused Spur + Neon 13A + Flex Outlet","supply":true,"customer":true},{"key":"D101","name":"Connection Unit Switched & Fused Spur + Neon 13A","supply":true,"customer":true},{"key":"D102","name":"Connection Unit Switched Fused Spur 13A Polished Chrome - flat plate","supply":true,"customer":true},{"key":"D103","name":"Connection Unit Ingot DP Switched Fused Spur 13A Satin Chrome Black Insert","supply":true,"customer":true},{"key":"D104","name":"Victorian Satin Chrome White Insert 13A Ingot Fused Spur Connection Unit With Optional Flex Outlet","supply":true,"customer":true},{"key":"D105","name":"Connection Unit Unswitched Fused Spur 13A","supply":true,"customer":true},{"key":"D106","name":"Screwless Flat Plate Unswitched Fused Spur Connection Unit White Metal","supply":true,"customer":true},{"key":"D107","name":"Connection Unit Unswitched Fused Spur 13A & Flex Outlet","supply":true,"customer":true},{"key":"D108","name":"Connection Unit Switched Fused Spur 13A Black Nickel Black Insert Victorian","supply":true,"customer":true},{"key":"D109","name":"Connection Unit Unswitched Fused Spur + Neon 13A","supply":true,"customer":true},{"key":"D110","name":"Connection Unit Unswitched Fused Spur + Neon 13A & Flex Outlet","supply":true,"customer":true},{"key":"D111","name":"Victorian Stainless Steel Black Insert 13A Ingot Double Pole Switched Fused Spur Connection Unit With Optional Flex Outlet","supply":true,"customer":true},{"key":"D112","name":"Connection Unit Switched Fused Spur 13A Polished Chrome White Insert","supply":true,"customer":true},{"key":"D113","name":"13A Double Pole Brushed Stainless Steel With Black Inserts Switched Neon & Flex Outlet Connection Unit","supply":true,"customer":true},{"key":"D114","name":"Connection Unit Switched Flex Outlet 13A Stainless Steel White Insert Victorian","supply":true,"customer":true}],"House rewire":[{"key":"D115","name":"Whole-house rewire · survey required","supply":false,"customer":false}]}
const heating='Heating circuits',board='Fuseboards',socket='Sockets'
const menu=['Sockets',board,heating,'Lighting','Showers','Cookers','Fused spurs','Fans','Outdoor power','Socket finishes','Automation','Alarms','CCTV','TV & media','House rewire']
let category=socket,version=0
const home=$('run').parentElement,original=document.querySelector('main h1'),intro=original.nextElementSibling,art=document.querySelector('aside>div'),originalArt=art.innerHTML
function options(id,items){
 $(id).replaceChildren()
 for(const [value,label] of items)$(id).add(new Option(label,value))
}
const form=$('domestic')
const routesByJob={}
const saveRoute=()=>{routesByJob[category===heating?$('kind').dataset.last||'gas':'socket']={legs:structuredClone(legs),distance:$('distance').value}}
function restoreRoute(k){
 const state=routesByJob[k]||{distance:5,legs:[{type:'surface',m:5}]}
 legs=structuredClone(state.legs);$('distance').value=state.distance;resize()
}
window.addEventListener('pagehide',()=>{
 saveRoute()
 sessionStorage.setItem('deva.job',JSON.stringify({...routesByJob.socket,work:$('work').value,qty:$('qty').value}))
})
for(let n=4;n<=21;n++){
 const btn=document.createElement('button');btn.type='button';btn.textContent=n;btn.setAttribute('aria-label',n+' ways')
 btn.onclick=()=>{$('domItem').selectedIndex=n-4;$('domItem').dispatchEvent(new Event('input',{bubbles:true}))}
 $('ways').append(btn)
}
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,second=false
function showPic(value){
 second=value;$('winter').style.opacity=value?'1':'0'
 $('winter').ariaHidden=String(!value);$('winter').previousElementSibling.ariaHidden=String(value)
 $('dateTag').textContent='Recent install · '+(value?'Dec':'Nov')+' 26'
}
function pausePics(v){paused=v;$('freeze').textContent=v?'Play':'Pause'}
pausePics(paused);showPic(false)
$('freeze').onclick=()=>pausePics(!paused)
$('flipPhoto').onclick=()=>{pausePics(true);showPic(!second)}
$('scene').onmouseenter=()=>{if(!paused&&!second)setTimeout(()=>{if(!paused&&scene.matches(':hover')&&!flipPhoto.matches(':hover'))showPic(true)},350)}
setInterval(()=>{if(!paused&&!document.hidden&&!$('kit').hidden&&!$('scene').matches(':hover,:focus-within'))showPic(!second)},6000)
function switchService(name){
 if(category===heating||category===socket)saveRoute()
 if(name===socket||name===heating)restoreRoute(name===socket?'socket':$('kind').value)
 $('kind').dataset.last=$('kind').value
 rev++;version++

 $('kit').hidden=name!==board
 $('domItem').parentElement.hidden=name===board
 category=name
 const heat=name===heating,isBoard=name===board,isSocket=name===socket
 for(const a of $('services').children)if(a.textContent===name)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 home.hidden=!isSocket;form.hidden=isSocket
 if(heat)$('heatRun').append($('run'));else home.insertBefore($('run'),$('submit'))
 original.textContent=isSocket?'Double sockets':name
 intro.textContent=isSocket?'White switched sockets, supplied and fitted.':heat?'Choose the electrical feed and cable route. Appliance supply and plumbing are separate.':isBoard?'Replacement RCBO board with surge protection, testing, commissioning and certification.':'Select the work to include in your estimate.'
 $('fixed').hidden=heat;$('heatingControls').hidden=!heat
 $('countLabel').hidden=isBoard||heat;$('units').value=1
 if(!heat&&!isSocket){$('run').hidden=true;$('distance').disabled=true}
 if(isSocket){art.innerHTML=originalArt;reset();return}
 if(!heat){
 options('domItem',groups[name].map(x=>[x.key,x.name]))
 if(isBoard)$('domItem').selectedIndex=8
 }
 refresh(true)
}
function refresh(rebuild=false){
 const heat=category===heating,isBoard=category===board
 if(heat){
 $('run').hidden=false;$('distance').disabled=false
 const type=$('kind').value
 $('cylinder').hidden=type!=='cylinder';$('sliderWrap').hidden=type==='cylinder'
 const range=$('rating')
 if(rebuild){
 const [min,max,step,v]=type==='gas'?[3,5,2,3]:type==='storage'?[100,10000,100,2000]:[0,5,1,0]
 Object.assign(range,{min,max,step,value:v})
 }
 const value=reading()
 $('reading').textContent=value+(type==='storage'?' W':' A')
 $('rating').setAttribute('aria-valuetext',$('reading').textContent)
 $('heatNote').textContent=type==='underfloor'?'10 · 16 · 20 · 32 · 40 · 50 A. Each band has its own contactor allowance.':type==='storage'?'Select the wattage shown on the heater.':type==='gas'?'Select 3 A or 5 A from the boiler specification.':'Measure the cable run from the supply to the cylinder.'
 $('helpHeat').textContent='Feed and controls subject to installer review. No heating price has been assumed.'
 }else if(rebuild){
 const x=groups[category][$('domItem').selectedIndex],items=[]
 if(x.supply)items.push(['supply',isBoard?'Supply & installation':'Supply & fitting'])
 if(x.customer)items.push(['customer','Customer supplied'])
 if(!items.length)items.push(['review','Site assessment'])
 options('basis',items)
 $('basisLabel').hidden=isBoard
 }
 version++;$('total').textContent='—';$('status').textContent='Choose your options and add to your estimate.'
 $('addDomestic').disabled=false
 art.replaceChildren()
 const caption=document.createElement('small');caption.textContent='YOUR PROJECT / '+category.toUpperCase()
 const text=document.createElement('h2')
 text.textContent=heat?$('kind').selectedOptions[0].text+' · '+($('kind').value==='cylinder'?$('tank').selectedOptions[0].text:$('reading').textContent):$('domItem').selectedOptions[0].text
 art.append(caption,text)
 if(isBoard){
 const count=$('domItem').selectedIndex+4
 const face=document.createElement('div');face.className='enclosure'
 face.style.width=Math.min(100,52+count*3)+'%'
 face.setAttribute('role','img');face.setAttribute('aria-label',count+' RCBOs with yellow test buttons, one orange surge device with green indicator and a red main switch')
 face.innerHTML='<img alt="" src="install2.webp"><div class="rail">'+Array.from({length:count},(_,i)=>'<i><b></b><span>'+(i+1)+'</span></i>').join('')+'<i class="spd"></i><i class="mainSwitch"></i></div>'
 art.append(face)
 for(const btn of $('ways').children)btn.setAttribute('aria-pressed',String(+btn.textContent===count))
 }
 const info=document.createElement('p')
 info.textContent=isBoard?'Includes board tails, suitable earthing and required containment, jointing or splitting of the supply.':heat?$('distance').value+' m cable run · Feed only':$('basis').selectedOptions[0].text+' · '+$('units').value+' selected'
 art.append(info)
 if(form.checkValidity())previewDomestic()
}
function reading(){return $('kind').value==='underfloor'?[10,16,20,32,40,50][+$('rating').value]:+$('rating').value}
function currentLine(){
 const type=$('kind').value
 return {domestic:category===heating?{key:'heat',type,rating:type==='cylinder'?$('tank').value:reading(),metres:distance(),route:structuredClone(legs)}:{key:$('domItem').value,basis:$('basis').value,qty:+$('units').value}}
}
async function previewDomestic(){
 const ticket=version
 if(category===heating){$('total').textContent='Review';$('status').textContent='Add the feed for pricing before acceptance.';return}
 try{
 const res=await fetch(new URL('/v1/quote',cfg.engine),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lines:[currentLine()]})})
 if(!res.ok)throw Error()
 const q=await res.json()
 if(ticket!==version||category===socket)return
 $('total').textContent=q.total?new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(q.total/100):'Review'
 $('status').textContent=q.total?'Development estimate · subject to confirmation.':'Site assessment required before pricing.'
 }catch{if(ticket===version&&category!==socket)$('status').textContent='Price unavailable.'}
}
window.refreshFeed=()=>refresh();form.oninput=e=>{
 if(e.target.id==='kind'){saveRoute();$('kind').dataset.last=$('kind').value;restoreRoute($('kind').value)}
 refresh(['kind','domItem'].includes(e.target.id))
}
form.onsubmit=e=>{e.preventDefault();window.addLine(currentLine())}
$('services').replaceChildren()
for(const name of menu){
 const a=document.createElement('a');a.href='#'+name.toLowerCase().replaceAll(' ','-').replace('&','and');a.textContent=name
 a.onclick=e=>{e.preventDefault();history.replaceState(null,'',a.hash);switchService(name)}
 $('services').append(a)
}
switchService([...$('services').children].find(a=>a.hash===location.hash)?.textContent||socket)
 $('brand').textContent=cfg.businessName
 document.title=cfg.businessName+' · Domestic estimates'
 $('town').textContent=cfg.location.toUpperCase()
 $('contact').textContent=[cfg.telephone,cfg.email].filter(Boolean).join(' · ')
 if(cfg.logo){$('logo').src=cfg.logo;$('logo').hidden=false}
 if(/^#[a-f0-9]{6}$/i.test(cfg.primaryColour))document.body.style.setProperty('--accent',cfg.primaryColour)
 if(form.hidden)reset()
}catch{$('status').textContent='Configuration unavailable.'}

