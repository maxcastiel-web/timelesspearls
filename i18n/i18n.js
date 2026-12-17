/* Timeless Pearls language switcher. English is the page source; other languages come from i18n/<code>.json */
(function(){
  var LANGS=[['en','English'],['fr','Français'],['he','עברית'],['es','Español'],['de','Deutsch'],['pt','Português'],['ar','العربية'],['zh','中文']];
  var RTL={he:1,ar:1};
  var base=(document.currentScript&&document.currentScript.src||'').replace(/i18n\.js.*$/,'');
  function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
  var q=(location.search.match(/[?&]lang=([a-z]{2})/)||[])[1];
  var ok=function(c){return LANGS.some(function(l){return l[0]===c;});};
  var lang=q&&ok(q)?q:(store('tp-lang')||'en');
  if(!ok(lang))lang='en';
  if(q)store('tp-lang',lang);
  var D=null,PAT=[];
  var norm=function(s){return s.replace(/\s+/g,' ').trim();};
  function t(s){
    if(!D)return s;var k=norm(s);if(!k)return s;
    if(D[k]!=null)return D[k];
    for(var i=0;i<PAT.length;i++){var m=k.match(PAT[i][0]);if(m)return PAT[i][1].replace('{n}',m[1]).replace('{c}',m[1]);}
    return s;
  }
  function tNode(n){
    var v=n.nodeValue;if(!/[A-Za-zÀ-ÿ]/.test(v))return;
    var k=norm(v);if(!k)return;var r=t(k);if(r===k)return;
    var lead=v.match(/^\s*/)[0],trail=v.match(/\s*$/)[0];
    n.nodeValue=lead+r+trail;
  }
  var ATTRS=['placeholder','aria-label','title','alt'];
  function tEl(e){ATTRS.forEach(function(a){var v=e.getAttribute&&e.getAttribute(a);if(v){var r=t(v);if(r!==norm(v))e.setAttribute(a,r);}});}
  function walk(root){
    if(root.nodeType===3){var p=root.parentNode;if(p&&!/SCRIPT|STYLE/.test(p.nodeName))tNode(root);return;}
    if(root.nodeType!==1||/SCRIPT|STYLE/.test(root.nodeName))return;
    tEl(root);
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT),n;
    while(n=w.nextNode()){if(n.nodeType===3){if(!/SCRIPT|STYLE/.test(n.parentNode.nodeName))tNode(n);}else tEl(n);}
  }
  function apply(){
    document.documentElement.lang=lang==='zh'?'zh-CN':lang;
    document.documentElement.dir=RTL[lang]?'rtl':'ltr';
    document.documentElement.classList.toggle('rtl',!!RTL[lang]);document.documentElement.classList.add('i18n');
    document.title=t(document.title);
    var md=document.querySelector('meta[name=description]');if(md)md.content=t(md.content);
    walk(document.body);
    // lookbook links: FR, HE and AR have their own lookbook editions
    if(lang==='fr'||lang==='he'||lang==='ar')document.querySelectorAll('a[href*="lookbook/"]').forEach(function(a){var h=a.getAttribute('href');if(!/lookbook\/(fr|he|ar)\//.test(h)&&!/\.pdf$/.test(h))a.setAttribute('href',h.replace(/lookbook\/?$/,'lookbook/'+lang+'/').replace(/lookbook\/index\.html$/,'lookbook/'+lang+'/'));});
    new MutationObserver(function(ms){ms.forEach(function(m){
      if(m.type==='characterData')tNode(m.target);
      else if(m.type==='attributes')tEl(m.target);
      else m.addedNodes.forEach(walk);
    });}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  }
  window.TPi18n={lang:lang,t:t};
  function picker(){
    var css=document.createElement('style');
    css.textContent='.tp-lang{position:relative;display:inline-flex;align-items:center;gap:4px;border:1px solid #e7e1d6;background:#fff;padding:5px 8px;border-radius:2px;font:600 11px/1 "Jost",system-ui,sans-serif;letter-spacing:.1em;color:#141311;cursor:pointer}.tp-lang svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.5}.tp-lang i{width:5px;height:5px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:translateY(-2px) rotate(45deg);margin-inline-start:2px}.tp-lang select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}.tp-lang.float{position:fixed;bottom:16px;left:16px;z-index:60;box-shadow:0 2px 10px rgba(0,0,0,.12)}html.i18n .menu{gap:14px;font-size:15.5px}html[dir=rtl] .hero2 .wrap{direction:ltr}html[dir=rtl] .hero2 .copy{direction:rtl;text-align:right}@media (max-width:1400px){html.i18n .menu{gap:10px;font-size:14px}html.i18n .menu a{white-space:normal;text-align:center}}';
    document.head.appendChild(css);
    var w=document.createElement('label');w.className='tp-lang';w.innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg><span>'+lang.toUpperCase()+'</span><i></i>';
    var s=document.createElement('select');s.setAttribute('aria-label',lang==='en'?'Language':t('Language'));
    LANGS.forEach(function(l){var o=document.createElement('option');o.value=l[0];o.textContent=l[1];if(l[0]===lang)o.selected=true;s.appendChild(o);});
    s.addEventListener('change',function(){store('tp-lang',s.value);var u=new URL(location.href);if(s.value==='en')u.searchParams.delete('lang');else u.searchParams.set('lang',s.value);location.href=u.toString();});
    w.appendChild(s);
    var slot=document.querySelector('[data-lang-slot]');
    if(slot)slot.insertBefore(w,slot.firstChild);else{w.classList.add('float');document.body.appendChild(w);}
  }
  function go(){
    picker();
    if(lang==='en')return;
    fetch(base+lang+'.json').then(function(r){return r.json();}).then(function(j){
      D={};Object.keys(j).forEach(function(k){
        if(k.indexOf('{n}')>-1||k.indexOf('{c}')>-1){var re=new RegExp('^'+k.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\{[nc]\}/,'(.+?)')+'$');PAT.push([re,j[k]]);}
        else D[k]=j[k];
      });
      apply();
    }).catch(function(){});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
