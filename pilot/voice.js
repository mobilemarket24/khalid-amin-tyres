(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const branches = ['sharjah', 'dubai'];
  let branch = new URLSearchParams(location.search).get('branch') === 'dubai' ? 'dubai' : 'sharjah';
  const endpoint = '/.netlify/functions/branch-voice';
  const headers = {'X-Kat': 'branch-voice', 'Content-Type':'application/json'};
  const fields = action => ({action, branch, language:$('lang').value, size:$('size').value});
  const reference = $('reference'), lines = $('lines');
  const help = 'Voice and greeting tests use one try each. The mic check stays on this device.';
  const copy = {
    access:'Sign in as the pilot owner and open this page in Safari.',
    live_access:'OpenAI did not grant Live access. Check the key and its expiry before retrying.',
    missing_api_key:'The Live key is missing. Contact the pilot owner.',
    catalogue:'The branch catalogue is unavailable. Refresh to try again.',
    refresh:'The selected size changed. Refresh the list and choose again.',
    exhausted:'The shared pilot has no tries left.',
    counter:'Unable to verify the test allowance. Try again later.',
    live_limit:'Live reached a spending or rate limit. Check usage before retrying.',
    live_rejected:'Live rejected the audio setup. Check the session configuration.',
    live_answer:'The Live service returned an incomplete audio connection.',
    live_timeout:'Timed out waiting for Live. Check your network.',
    live_network:'Unable to reach OpenAI Live.',
    invalid_sdp:'Unsupported microphone setup. Open this page directly in Safari.',
    startup_timeout:'Could not establish the audio connection. Check Wi-Fi or mobile data.',
    disconnected:'Audio connection lost. Open the link directly in Safari. Switch between Wi-Fi and mobile data before retrying.',
    missing_scope:'Live reported a missing permission. Stop here and check the key.',
    unsupported:'Open this private page directly in Safari to use voice.',
    NotAllowedError:'Microphone access is off. In Safari, open Website Settings, allow Microphone and try again.',
    NotFoundError:'No microphone was found. Check your headset or test the greeting only.',
    NotReadableError:'The microphone is busy. Close any other call and try again.'
  };
  // No token, identity, conversation or product data is stored here.
  const flag='kat.voice.permission.v2';
  let blocked=false;
  try{blocked=localStorage.getItem(flag)==='paused';}catch{}
  function pausePaid(value){
    blocked=value;
    try{if(value)localStorage.setItem(flag,'paused');else localStorage.removeItem(flag);}catch{}
    buttons();
  }
  window.addEventListener('storage',e=>{
    if(e.key===flag){blocked=e.newValue==='paused';buttons();}
  });
  let preview, busy=false, active=false, remaining=0, duration=90, ready=false;
  let deadline=0, ticker, cutoff, snapshot=[], connected=false, timed=false;
  for (const strip of document.querySelectorAll('.signal')) {
    for (let i=0;i<13;i++) strip.append(document.createElement('i'));
  }
  function status(mode,label) {
    $('console').dataset.mode=mode;
    $('state').textContent=label;
  }
  function issue(e) {
    if(['missing_scope','live_access'].includes(e.code))pausePaid(true);
    $('error').textContent=copy[e.name] || copy[e.code] || 'Unable to connect. Check your sign-in and network, then refresh this page.';
    if(e.code==='missing_scope'){
      const names=String(e.message||'').toLowerCase().match(/\b(?:[a-z][a-z_]{0,35}\.){1,5}(?:read|write|request|create|access|use|execute|invoke|run|manage|list|send|generate|inference)\b/g)||[];
      const scopes=[...new Set(names)].slice(0,6);
      if(scopes.length)$('error').textContent+=' Required permission: '+scopes.join(', ')+'.';
    }
    $('error').hidden=false;
  }
  function counter(count) {
    remaining=count;
    $('budget').textContent=count+' '+(count===1?'try':'tries')+' left';
  }
  function buttons() {
    $('permission').hidden=!blocked || active;
    $('unlock').disabled=busy || active;
    for(const id of ['start','listen']) {
      $(id).disabled=blocked || !ready || busy || active || remaining<1;
      $(id).hidden=active;
    }
    $('micTest').hidden=active&&!probe;
    $('micTest').disabled=busy;
    $('end').hidden=!active||!!probe;
    $('mute').hidden=!active || !connected;
    $('lang').disabled=active;
    $('size').disabled=active || busy || !$('size').options[1];
    for(const city of branches) {
      $(city).disabled=active;
      $(city).setAttribute('aria-pressed',String(city===branch));
    }
  }
  function clock(seconds) {
    const pad=n=>String(n).padStart(2,'0');
    $('time').textContent=pad(Math.floor(seconds/60))+':'+pad(seconds%60);
  }
  function stopOnTime(){
    if(!active || !deadline)return;
    const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    clock(left);
    if(!left){timed=true;client.stop();}
  }
  function sample() {
    const size=snapshot.find(p=>p.four)?.size || snapshot[0]?.size;
    const s='\u2066'+size+'\u2069';
    $('ask').textContent=(size?{
      ar:'عندكم أربع تواير مقاس '+s+'؟ بكم الطقم؟',
      fa:'چهار حلقه لاستیک سایز '+s+' دارید؟ قیمتش چنده؟',
      en:'Do you have four tyres in '+s+'? How much for all four?',
      ur:'کیا آپ کے پاس '+s+' کے چار ٹائر ہیں؟ چاروں کی قیمت کیا ہوگی؟'
    }:{
      ar:'وين موقع الفرع؟',fa:'شعبه کجاست؟',en:'Where is this branch?',ur:'یہ برانچ کہاں ہے؟'
    })[$('lang').value];
    $('ask').lang=$('lang').value;
    $('example').hidden=false;
  }
  function showStock({picks,asOf}) {
    snapshot=picks;
    const items=$('items');
    items.replaceChildren();
    const amount=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
    for(const p of picks){
      const li=document.createElement('li'), heading=document.createElement('b'), detail=document.createElement('p');
      heading.textContent=p.description;
      detail.textContent=[p.size,p.year,p.rating,'Website qty '+p.qty].filter(Boolean).join(' · ');
      li.append(heading,detail,document.createTextNode('AED '+amount(p.each)+' each'+(p.four?' · AED '+amount(p.four)+' for 4':'')));
      items.append(li);
    }
    $('stamp').textContent=(branch==='dubai'?'Dubai':'Sharjah')+' · '+new Date(asOf).toLocaleTimeString('en-GB',{timeZone:'Asia/Dubai'})+' UAE';
    $('count').textContent=String(picks.length);
    reference.hidden=!picks.length;
    sample();
  }
  async function refresh(keep=false) {
    preview?.abort();
    const ac=preview=new AbortController();
    const timeout=setTimeout(()=>ac.abort(),18000);
    busy=true;ready=false;
    $('retry').hidden=true;
    if(!keep) {
      status('loading','Loading listings…');
      $('error').hidden=reference.hidden=$('example').hidden=true;
      $('budget').textContent='Checking…';
      $('items').replaceChildren();
      clock(duration);
    }
    buttons();
    try{
      const body=fields('preview');
      const res=await fetch(endpoint,{method:'POST',mode:'same-origin',referrerPolicy:'same-origin',redirect:'error',credentials:'same-origin',cache:'no-store',headers,body:JSON.stringify(body),signal:ac.signal});
      const data=await res.json();
      if(ac!==preview)return;
      if(!res.ok || data.city!==branch) throw {code:data.code};
      $('size').replaceChildren(new Option('Popular sizes',''),...data.sizes.map(s=>new Option(s,s)));
      $('size').value=body.size;
      counter(data.remaining);
      duration=data.duration;
      if(!keep)showStock(data);
      if(!data.configured)throw {code:'missing_api_key'};
      if(!remaining)throw {code:'exhausted'};
      ready=true;
      if(blocked)status('error','Voice tests paused');
      else if(!keep)status('ready','Ready to test');
    }catch(e) {
      if(ac!==preview)return;
      if(!keep || $('error').hidden)issue(e);
      if(!keep)status('error','Test unavailable');
      if(e.code!=='exhausted')$('retry').hidden=false;
      if(e.code!=='exhausted'&&e.code!=='missing_api_key')$('budget').textContent='Unavailable';
    }finally{
      clearTimeout(timeout);
      if(ac===preview){busy=false;buttons();}
    }
  }
  function clearText() {
    discardGreeting();
    lines.replaceChildren();
    $('clear').hidden=true;
    $('empty').hidden=false;
  }
  function caption({id,text,role,final}) {
    if(final)return;
    let line=$(id);
    if(!line) {
      const article=document.createElement('article'), who=document.createElement('small');
      who.textContent=role==='user'?'YOU':'GPT-LIVE';
      who.className=role;
      line=document.createElement('p');
      line.id=id;line.dir='auto';
      article.append(who,line);
      lines.append(article);
    }
    line.textContent=text;
    $('clear').hidden=false;$('empty').hidden=true;
    lines.scrollTop=lines.scrollHeight;
  }
  function state(mode) {
    if(mode==='requesting')status(mode,'Allow microphone');
    if(mode==='connecting')status(mode,'Connecting…');
    if(mode==='disconnected')status(mode,'Reconnecting…');
    if(mode==='connected'){
      connected=true;
      status(mode,client.muted?'Microphone muted':'Live · '+(branch==='dubai'?'Dubai':'Sharjah'));
      $('end').textContent='End test';
      if(!deadline){
        const length=duration;
        deadline=Date.now()+length*1000;
        ticker=setInterval(stopOnTime,250);
        cutoff=setTimeout(stopOnTime,length*1000+20);
      }
    }
    if(mode==='error'||mode==='ended'){
      clearInterval(ticker);clearTimeout(cutoff);deadline=0;
      active=false;
      status(mode,mode==='error'?'Test stopped':!connected?'Cancelled':timed?'Time up · Test ended':'Test ended');
      $('sound').hidden=true;
      $('hint').textContent=help;
      $('start').textContent='Start voice test';
      clock(duration);
      connected=false;
      void refresh(true);
    }
    buttons();
  }
  const client=new window.KatVoiceClient({
    audio:$('audio'),endpoint,headers,onState:state,onTranscript:caption,onError:issue,
    onAudioBlocked:()=>{$('sound').hidden=false;},
    onSnapshot:data=>{counter(Math.max(0,remaining-1));showStock(data);status('connecting','Opening audio channel…');}
  });
  // Local level check. No recorder, playback, network requests or saved samples.
  let probe;
  function finishProbe(message) {
    const current=probe;
    if(!current)return;
    probe=null;
    cancelAnimationFrame(current.frame);
    clearTimeout(current.timeout);
    current.stream?.getTracks().forEach(t=>{t.onended=null;t.stop();});
    current.context?.close().catch(()=>{});
    $('level').hidden=true;
    $('level').value=0;
    $('hint').textContent=help;
    $('micTest').textContent='Check mic · Free';
    $('end').hidden=true;
    $('time').hidden=false;
    active=false;
    buttons();
    status('ended',message);
  }
  async function checkMic() {
    if(probe)return finishProbe('Mic check ended');
    if(active||busy)return;
    player.pause();
    const job=probe={};
    active=true;
    buttons();
    $('end').hidden=true;
    $('error').hidden=true;
    $('time').hidden=true;
    $('micTest').textContent='Stop mic check';
    $('hint').textContent='Speak for a few seconds. The level meter runs on your device only.';
    status('requesting','Allow microphone');
    job.timeout=setTimeout(()=>finishProbe('Mic check timed out'),25000);
    try{
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context||!navigator.mediaDevices?.getUserMedia)throw {code:'unsupported'};
      const context=job.context=new Context();
      const resume=context.resume();
      const mic=navigator.mediaDevices.getUserMedia({audio:true,video:false}).then(stream=>{
        if(probe!==job){stream.getTracks().forEach(t=>t.stop());return;}
        job.stream=stream;
        stream.getTracks()[0].onended=()=>{if(probe===job)finishProbe('Microphone stopped');};
      });
      await Promise.all([resume,mic]);
      if(probe!==job)return;
      if(context.state!=='running')throw {code:'unsupported'};
      const meter=context.createAnalyser();
      meter.fftSize=1024;
      job.source=context.createMediaStreamSource(job.stream);
      job.source.connect(meter);
      const bytes=new Uint8Array(meter.fftSize);
      let detected=false;
      function show(){
        if(probe!==job)return;
        meter.getByteTimeDomainData(bytes);
        let power=0;
        for(const b of bytes)power+=(b-128)**2;
        const level=Math.sqrt(power/bytes.length);
        $('level').value=Math.min(100,level*6);
        if(level>1.5&&!detected){detected=true;status('ready','Mic signal detected');}
        job.frame=requestAnimationFrame(show);
      }
      status('requesting','Speak now');
      $('level').hidden=false;
      show();
      clearTimeout(job.timeout);
      job.timeout=setTimeout(()=>finishProbe(detected?'Mic check passed':'No mic signal detected'),5000);
    }catch(e){
      if(probe!==job)return;
      finishProbe('Mic unavailable');issue(e);
    }
  }
  $('micTest').onclick=checkMic;
  window.addEventListener('pagehide',()=>finishProbe('Mic check ended'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finishProbe('Mic check ended');});

  // A test of the selected branch greeting, with no microphone or client prompt.
  const player=new Audio();
  player.setAttribute('playsinline','');
  let clip, greetingJob;
  function discardGreeting(){
    if(!clip)return;
    const old=clip;
    clip=null;player.pause();player.removeAttribute('src');
    URL.revokeObjectURL(old);
    $('replay').hidden=true;
  }
  function wavUrl(b64) {
    // Wrap the provider's 24 kHz mono PCM as a WAV so Safari can play it.
    if(typeof b64!=='string'||b64.length>768000)throw {code:'live_answer'};
    const pcm=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
    if(!pcm.length||pcm.length%2)throw {code:'live_answer'};
    const header=new ArrayBuffer(44),v=new DataView(header);
    const word=(offset,s)=>[...s].forEach((c,i)=>v.setUint8(offset+i,c.charCodeAt(0)));
    word(0,'RIFF');v.setUint32(4,36+pcm.length,true);word(8,'WAVE');word(12,'fmt ');
    v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
    v.setUint32(24,24000,true);v.setUint32(28,48000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
    word(36,'data');v.setUint32(40,pcm.length,true);
    return URL.createObjectURL(new Blob([header,pcm],{type:'audio/wav'}));
  }
  function playGreeting(){
    if(!clip)return;
    if(!player.paused){player.pause();return;}
    const url=clip;
    player.play().catch(()=>{if(url===clip)$('replay').textContent='Tap to play greeting · Free';});
  }
  player.onplaying=()=>{if(clip)$('replay').textContent='Pause greeting';};
  player.onpause=()=>{if(clip)$('replay').textContent='Play greeting · Free';};
  player.onended=()=>{if(clip)$('replay').textContent='Replay greeting · Free';};
  $('replay').onclick=playGreeting;
  function cancelGreeting(){greetingJob?.abort();player.pause();}
  window.addEventListener('pagehide',cancelGreeting);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelGreeting();});
  async function getGreeting(){
    if(active||busy||!ready||!remaining||blocked)return;
    clearText();active=true;
    const job=greetingJob=new AbortController();
    const timeout=setTimeout(()=>job.abort(),35000);
    $('end').textContent='Cancel';$('error').hidden=true;
    $('hint').textContent='Your microphone stays off. Replaying this greeting is free.';
    $('time').hidden=true;
    status('connecting','Getting greeting…');
    buttons();
    try{
      const res=await fetch(endpoint,{method:'POST',headers,credentials:'same-origin',mode:'same-origin',
        referrerPolicy:'same-origin',cache:'no-store',redirect:'error',body:JSON.stringify(fields('greeting')),signal:job.signal});
      const data=await res.json();
      if(job.signal.aborted)return;
      if(!res.ok)throw {code:data.code,message:Array.isArray(data.scopes)?data.scopes.join(' '):''};
      clip=wavUrl(data.audio);
      player.src=clip;
      $('replay').textContent='Play greeting · Free';$('replay').hidden=false;
      if(data.text)caption({id:'greeting-line',role:'assistant',text:data.text});
      counter(Math.max(0,remaining-1));
      status('ready','Greeting ready');
      playGreeting();
    }catch(e){
      status('error',job.signal.aborted?'Greeting stopped':'Test stopped');
      if(!job.signal.aborted)issue(e);
    }finally{
      clearTimeout(timeout);greetingJob=null;active=false;
      $('time').hidden=false;$('hint').textContent=help;
      clock(duration);void refresh(true);
    }
  }

  function start() {
    if(active||busy||!ready||!remaining||blocked)return;
    clearText();
    active=true;timed=false;
    $('end').textContent='Cancel';
    $('mute').textContent='Mute';
    $('error').hidden=true;
    $('hint').textContent='Stay on this page. Switching apps ends the test.';
    clock(duration);
    buttons();
    client.start(fields('start')).catch(()=>{});
  }
  function change(city) {
    if(active)return;
    branch=city;
    const params='?branch='+branch;
    $('back').href='/'+params;
    history.replaceState(null,'',location.pathname+params);
    $('size').value='';
    clearText();void refresh();
  }
  for(const city of branches)$(city).onclick=()=>change(city);
  $('lang').onchange=()=>{clearText();if(!busy&&ready)sample();};
  $('size').onchange=()=>{clearText();void refresh();};
  $('retry').onclick=()=>change(branch);
  $('clear').onclick=clearText;
  $('unlock').onclick=()=>{if(!active&&!busy){pausePaid(false);void refresh();}};
  $('start').onclick=start;
  $('listen').onclick=getGreeting;
  $('end').onclick=()=>greetingJob?cancelGreeting():client.stop();
  $('mute').onclick=()=>{
    const muted=client.mute(!client.muted);
    $('mute').textContent=muted?'Unmute':'Mute';
    state(client.state);
  };
  $('sound').onclick=async()=>{if(await client.play())$('sound').hidden=true;};
  window.addEventListener('pagehide',clearText);
  change(branch);
})();
