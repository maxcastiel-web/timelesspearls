/* Timeless Pearls lookbook - soft background music.
   An original, gentle orchestral piece played live by the browser (Web Audio):
   warm string pads, a slow celesta/harp arpeggio, and a soft harp note on each page turn.
   Browsers only allow sound after a tap, so it starts with the first page turn.
   The ♪ button in the toolbar turns it on or off (remembered on this device). */
(function(){
  var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
  var btn=document.getElementById("mus");
  var KEY="tp_lookbook_music", on=true;
  try{ if(localStorage.getItem(KEY)==="off") on=false; }catch(e){}
  var ctx=null, master=null, wet=null, dry=null, timer=null, nextChord=0, nextArp=0, ci=0, started=false;
  var VOL=0.85;

  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  // D major: Dmaj9 - Bm7 - Gmaj7 - Asus4/A, voiced for strings (MIDI notes)
  var CHORDS=[
    {bass:38, pad:[57,62,66,69,73], arp:[74,78,81,85,88]},
    {bass:35, pad:[54,59,62,66,69], arp:[71,74,78,81,86]},
    {bass:31, pad:[55,59,62,66,71], arp:[74,79,83,86,90]},
    {bass:33, pad:[57,61,64,69,74], arp:[76,81,85,88,93]}
  ];
  var BAR=8; // seconds per chord

  function impulse(sec){
    var len=ctx.sampleRate*sec, b=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=b.getChannelData(c);for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2);}
    return b;
  }
  function init(){
    ctx=new AC();
    master=ctx.createGain(); master.gain.value=0; master.connect(ctx.destination);
    var comp=ctx.createDynamicsCompressor(); comp.threshold.value=-20; comp.ratio.value=3; comp.connect(master);
    var rev=ctx.createConvolver(); rev.buffer=impulse(4.5);
    wet=ctx.createGain(); wet.gain.value=0.55; rev.connect(wet); wet.connect(comp);
    dry=ctx.createGain(); dry.gain.value=0.6; dry.connect(comp);
    dry.rev=rev;
  }
  function out(node,wetAmt){ node.connect(dry); var s=ctx.createGain(); s.gain.value=wetAmt; node.connect(s); s.connect(dry.rev); }

  // warm string voice: detuned saws through a soft low-pass, slow swell, light vibrato
  function strings(midi,t,dur,vel){
    var g=ctx.createGain(), f=ctx.createBiquadFilter();
    f.type="lowpass"; f.frequency.value=700+midi*6; f.Q.value=0.4;
    var lfo=ctx.createOscillator(), lg=ctx.createGain(); lfo.frequency.value=4.6+Math.random()*.6; lg.gain.value=mtof(midi)*0.0025; lfo.connect(lg);
    [-7,0,6].forEach(function(cents){
      var o=ctx.createOscillator(); o.type="sawtooth"; o.frequency.value=mtof(midi); o.detune.value=cents;
      lg.connect(o.frequency); o.connect(f); o.start(t); o.stop(t+dur+3.5);
    });
    lfo.start(t); lfo.stop(t+dur+3.5);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vel,t+2.6);
    g.gain.setValueAtTime(vel,t+dur-0.2); g.gain.linearRampToValueAtTime(0,t+dur+3.2);
    f.connect(g); out(g,0.9);
  }
  // celesta / harp: sine + soft octave partial, quick pluck, long ring
  function bell(midi,t,vel,ring){
    ring=ring||2.8;
    var g=ctx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vel,t+0.012); g.gain.exponentialRampToValueAtTime(0.0001,t+ring);
    var o=ctx.createOscillator(); o.type="sine"; o.frequency.value=mtof(midi);
    var o2=ctx.createOscillator(); o2.type="triangle"; o2.frequency.value=mtof(midi)*2; var g2=ctx.createGain(); g2.gain.value=0.18;
    o.connect(g); o2.connect(g2); g2.connect(g);
    o.start(t); o2.start(t); o.stop(t+ring+0.1); o2.stop(t+ring+0.1);
    out(g,0.8);
  }
  function scheduleChord(t){
    var c=CHORDS[ci%CHORDS.length];
    strings(c.bass,t,BAR,0.05);
    c.pad.forEach(function(m,k){ strings(m,t+k*0.08,BAR,0.022); });
    ci++;
  }
  function scheduleArp(t){
    var c=CHORDS[(ci-1+CHORDS.length)%CHORDS.length];
    if(Math.random()<0.72){ var m=c.arp[Math.floor(Math.random()*c.arp.length)]; bell(m,t,0.05+Math.random()*0.03); }
  }
  function tick(){
    var now=ctx.currentTime, ahead=now+1.5;
    while(nextChord<ahead){ scheduleChord(nextChord); nextChord+=BAR; }
    while(nextArp<ahead){ scheduleArp(nextArp); nextArp+=0.8+(Math.random()<0.25?0.4:0); }
  }
  function fade(to,sec){ var t=ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value,t); master.gain.linearRampToValueAtTime(to,t+sec); }
  function start(){
    if(!on) return;
    if(!ctx) init();
    if(ctx.state!=="running") ctx.resume();
    if(!started){ started=true; nextChord=ctx.currentTime+0.1; nextArp=nextChord+1.2; timer=setInterval(tick,250); tick(); }
    fade(VOL,3);
  }
  function stop(){ if(!ctx) return; fade(0,1.2); }
  function pageTurn(){
    if(!on||!ctx||ctx.state!=="running") return;
    var c=CHORDS[(ci-1+CHORDS.length)%CHORDS.length], t=ctx.currentTime+0.02;
    bell(c.arp[0],t,0.07,3.2); bell(c.arp[2],t+0.09,0.05,3.2);
  }
  function paint(){ if(!btn) return; btn.classList.toggle("off",!on); btn.setAttribute("aria-pressed",on?"true":"false"); }

  function onFlip(){ var first=!started||(ctx&&master.gain.value<0.01); start(); if(!first) pageTurn(); }
  ["next","prev"].forEach(function(id){ var b=document.getElementById(id); if(b) b.addEventListener("click",onFlip); });
  var vp=document.getElementById("vp");
  if(vp) vp.addEventListener("click",function(e){ if(e.target.closest("a,button")) return; onFlip(); });
  vp&&vp.addEventListener("touchend",function(e){ if(e.target.closest("a,button")) return; if(on&&!started) start(); },{passive:true});
  document.addEventListener("keydown",function(e){ if(e.key==="ArrowRight"||e.key==="ArrowLeft") onFlip(); });
  if(btn) btn.addEventListener("click",function(e){
    e.stopPropagation(); on=!on;
    try{ localStorage.setItem(KEY,on?"on":"off"); }catch(err){}
    if(on) start(); else stop(); paint();
  });
  document.addEventListener("visibilitychange",function(){
    if(!ctx) return;
    if(document.hidden) ctx.suspend(); else if(on&&started) ctx.resume();
  });
  paint();
})();
