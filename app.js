let TOPIC='kasa-artur-739281';
let mode=localStorage.mode||'kasa';
let products=JSON.parse(localStorage.products||'null')||[
{name:'Chleb',price:5.99},{name:'Mleko',price:4.49},
{name:'Cola',price:6.99,kaucja:true},{name:'Piwo',price:4.99,age:true,kaucja:true}];
let pins=JSON.parse(localStorage.pins||'["1234"]');
let cart=[],pin='',payAmount=0,help=false,paid=false,myId=Math.random()+'';
const $=id=>document.getElementById(id);
const money=n=>n.toFixed(2)+' PLN';
function send(data){data.from=myId;fetch('https://ntfy.sh/'+TOPIC,{method:'POST',body:JSON.stringify(data)}).catch(()=>{})}
let es=new EventSource('https://ntfy.sh/'+TOPIC+'/sse');
es.onmessage=e=>{try{let m=JSON.parse(e.data);if(!m.message)return;let d=JSON.parse(m.message);
if(d.from==myId)return;
if(d.type=='pay'){payAmount=d.amount;cart=d.cart;paid=false;$('nfcIcon').textContent='📶';$('termSub').textContent='Przyłóż kartę';beep(660);say('Proszę przyłożyć kartę');draw()}
if(d.type=='help'){help=d.on;if(help)beep(440);draw()}
if(d.type=='done'){$('kasaStatus').textContent='✓ Zapłacono';beep(1320);say('Zapłacono');cart=[];draw()}
if(d.type=='cancel'){$('kasaStatus').textContent='❌ Anulowano na terminalu';beep(330)}
}catch(err){}};
function save(){localStorage.products=JSON.stringify(products);localStorage.pins=JSON.stringify(pins)}
function beep(f=880){try{let a=new AudioContext(),o=a.createOscillator(),g=a.createGain();o.frequency.value=f;o.connect(g);g.connect(a.destination);g.gain.value=.15;o.start();o.stop(a.currentTime+.15)}catch(e){}}
function say(t){try{let u=new SpeechSynthesisUtterance(t);u.lang='pl-PL';speechSynthesis.speak(u)}catch(e){}}
function hideAll(){['startView','helpView','kasaView','termView','pinView','gateView','settingsView'].forEach(id=>$(id).classList.add('hidden'))}
function showMain(){hideAll();$('mKasa').className=mode=='kasa'?'on':'';$('mTerm').className=mode=='terminal'?'on':'';
if(mode=='kasa')$('startView').classList.remove('hidden');else $('termView').classList.remove('hidden');draw()}
function setMode(m){mode=m;localStorage.mode=m;beep();showMain()}
function startShopping(){hideAll();$('kasaView').classList.remove('hidden');say('Dzień dobry');draw()}
function total(){return cart.reduce((s,p)=>s+p.price+(p.kaucja?.5:0),0)}
function draw(){
$('grid').innerHTML=products.map((p,i)=>`<button onclick="add(${i})"><b>${p.name}</b><span>${money(p.price)}</span>${p.age?'<span class="age"> 18+</span>':''}${p.kaucja?'<br>+kaucja 0.50':''}</button>`).join('');
$('cart').innerHTML=cart.length?cart.map(p=>`<div><span>${p.name}${p.kaucja?' +kaucja':''}</span><span>${money(p.price+(p.kaucja?.5:0))}</span></div>`).join('')+`<div class="total"><span>RAZEM</span><span>${money(total())}</span></div>`:'Koszyk pusty';
$('termAmount').textContent=money(payAmount);
$('termCart').innerHTML=payAmount?cart.map(p=>`<div><span>${p.name}</span><span>${money(p.price+(p.kaucja?.5:0))}</span></div>`).join(''):'Brak płatności';
$('demoBtn').classList.toggle('hidden',!payAmount||paid);
$('cancelBtn').classList.toggle('hidden',!payAmount||paid);
$('helpAlert').classList.toggle('hidden',!help);
$('productList').innerHTML=products.map((p,i)=>`<div class="row"><span>${p.name} ${money(p.price)}</span><button onclick="delProduct(${i})">Usuń</button></div>`).join('');
$('pinList').innerHTML=pins.map((p,i)=>`<div class="row"><span>PIN ${p}</span><button onclick="delPin(${i})">Usuń</button></div>`).join('');
}
function add(i){cart.push(products[i]);beep(1200);draw()}
function clearCart(){cart=[];payAmount=0;paid=false;$('kasaStatus').textContent='';draw()}
function sendPay(){if(!cart.length){$('kasaStatus').textContent='Koszyk jest pusty';return}
payAmount=total();paid=false;beep(660);
$('kasaStatus').textContent='⏳ Czekam na terminal: '+money(payAmount);
send({type:'pay',amount:payAmount,cart:cart});draw()}
function cardTap(){if(payAmount>100){pin='';hideAll();$('pinView').classList.remove('hidden');$('pinAmount').textContent=money(payAmount);drawPin()}
else finishPay()}
function drawPin(){$('pinDots').textContent='●'.repeat(pin.length)+'○'.repeat(4-pin.length)}
function pressPin(n){if(n=='C')pin='';else if(pin.length<4)pin+=n;beep(1000);drawPin();
if(pin.length==4)setTimeout(()=>{if(pins.includes(pin))finishPay();else{$('pinStatus').textContent='Błędny PIN';pin='';drawPin()}},250)}
$('pinPad').innerHTML=[1,2,3,4,5,6,7,8,9,'C',0,''].map(n=>n===''?'<span></span>':`<button onclick="pressPin('${n}')">${n}</button>`).join('');
function finishPay(){paid=true;hideAll();$('termView').classList.remove('hidden');
$('termStatus').textContent='✓ Płatność zaakceptowana';$('nfcIcon').textContent='✅';beep(1320);say('Płatność zaakceptowana');
send({type:'done'});draw();
setTimeout(()=>{cart=[];payAmount=0;paid=false;$('termStatus').textContent='';$('nfcIcon').textContent='💤';$('termSub').textContent='Czekam na kasę...';showMain()},3500)}
function setStatus(s){if(s=='cancelled'){payAmount=0;$('termStatus').textContent='Anulowano';send({type:'cancel'});draw()}}
function callHelp(){help=true;send({type:'help',on:true});hideAll();$('helpView').classList.remove('hidden');beep(440);say('Pracownik już idzie')}
function cancelHelp(){help=false;send({type:'help',on:false});showMain()}
function helpDone(){help=false;send({type:'help',on:false});draw()}
let taps=0,timer;
$('secret').onclick=()=>{taps++;clearTimeout(timer);timer=setTimeout(()=>taps=0,1500);
if(taps>=5){taps=0;hideAll();$('gateView').classList.remove('hidden')}};
function checkBrelok(code){let main=localStorage.brelok;
if(!main){localStorage.brelok=code;$('gateStatus').textContent='Zapisano główny brelok';return}
if(code==main){hideAll();$('settingsView').classList.remove('hidden');draw()}
else $('gateStatus').textContent='❌ To nie jest główny brelok'}
async function scanBrelok(){if(!('NDEFReader'in window)){$('gateStatus').textContent='NFC działa tylko w Chrome na Androidzie';return}
try{let r=new NDEFReader();await r.scan();$('gateStatus').textContent='Przyłóż brelok...';
r.onreading=e=>checkBrelok(e.serialNumber||'BRELOK')}catch(e){$('gateStatus').textContent='Błąd NFC'}}
function resetBrelok(){localStorage.removeItem('brelok');hideAll();$('gateView').classList.remove('hidden');$('gateText').textContent='Przyłóż NOWY główny brelok'}
function addProduct(){let n=$('prodName').value.trim(),p=parseFloat($('prodPrice').value.replace(',','.'));
if(!n||!p)return;products.push({name:n,price:p,age:$('prodAge').checked,kaucja:$('prodKaucja').checked});save();draw()}
function delProduct(i){products.splice(i,1);save();draw()}
function addPin(){let p=$('newPin').value.trim();if(p.length==4){pins.push(p);save();draw()}}
function delPin(i){pins.splice(i,1);save();draw()}
showMain();