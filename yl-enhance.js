/* Yusuf Live enhancement: sleep timer, share, keyboard, search clear. */
(function(){
'use strict';
var ar=function(){return document.documentElement.lang!=='en';};
function toast(m){var t=document.getElementById('toast');if(!t)return;t.textContent=m;t.hidden=false;clearTimeout(t._yl);t._yl=setTimeout(function(){t.hidden=true;},2600);}
var player=document.getElementById('player'),audio=document.getElementById('audio');
if(player&&audio){
 var vol=player.querySelector('.p-vol');
 var sleep=document.createElement('button');sleep.type='button';sleep.className='pbtn yl-tool';sleep.id='ylSleep';
 var share=document.createElement('button');share.type='button';share.className='pbtn yl-tool';share.textContent='↗';share.title=ar()?'مشاركة المحطة':'Share station';share.setAttribute('aria-label',share.title);
 if(vol){vol.insertBefore(sleep,vol.firstChild);vol.insertBefore(share,vol.firstChild);}
 var steps=[0,15,30,60],idx=0,timer=null,end=0,tick=null;
 function label(){sleep.textContent=idx?('⏲ '+Math.max(1,Math.ceil((end-Date.now())/60000))+'د'):'⏲';sleep.classList.toggle('on',!!idx);sleep.title=ar()?'مؤقّت إيقاف الاستماع':'Sleep timer';sleep.setAttribute('aria-label',sleep.title);}
 function clearSleep(){clearTimeout(timer);clearInterval(tick);timer=tick=null;idx=0;label();}
 sleep.onclick=function(){idx=(idx+1)%steps.length;clearTimeout(timer);clearInterval(tick);
   if(!steps[idx]){clearSleep();toast(ar()?'أُلغي مؤقّت الإيقاف':'Sleep timer off');return;}
   end=Date.now()+steps[idx]*60000;label();tick=setInterval(label,30000);
   timer=setTimeout(function(){clearSleep();var p=document.getElementById('pPlay');if(p&&!audio.paused)p.click();toast(ar()?'توقف الاستماع بالمؤقّت':'Stopped by sleep timer');},steps[idx]*60000);
   toast((ar()?'سيتوقف الاستماع بعد ':'Sleep in ')+steps[idx]+(ar()?' دقيقة':' min'));};
 label();
 share.onclick=function(){var n=(document.getElementById('pName')||{}).textContent||'Yusuf Live';var u=location.href;
   if(navigator.share){navigator.share({title:n,text:(ar()?'استمع إلى ':'Listen to ')+n+' — Yusuf Live',url:u}).catch(function(){});}
   else if(navigator.clipboard){navigator.clipboard.writeText(n+'\n'+u).then(function(){toast(ar()?'نُسخ رابط المحطة':'Station link copied');});}};
 document.addEventListener('keydown',function(e){
   var t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable))return;
   if(e.key===' '&&!player.hidden){e.preventDefault();document.getElementById('pPlay').click();}
   else if(e.key==='m'||e.key==='M'){document.getElementById('pMute').click();}
   else if(e.key==='f'||e.key==='F'){var f=document.getElementById('pFav');if(f)f.click();}
   else if(e.key==='/'){var q=document.getElementById('q');if(q){e.preventDefault();q.focus();}}
 });
}
var q=document.getElementById('q');
if(q&&q.parentNode){var c=document.createElement('button');c.type='button';c.className='yl-clear';c.textContent='×';c.hidden=true;c.setAttribute('aria-label',ar()?'مسح البحث':'Clear search');
 q.parentNode.appendChild(c);
 q.addEventListener('input',function(){c.hidden=!q.value;});
 c.onclick=function(){q.value='';c.hidden=true;q.dispatchEvent(new Event('input',{bubbles:true}));q.focus();};}

var cs=document.getElementById('ylCountrySelect');
if(cs){
 /* Countries with podcast chart data in data/shows.json (checked 2027-01-02).
    Others have no podcast data yet: show a clear disabled state, never invent shows. */
 var POD_CC={EG:1,SA:1,AE:1,KW:1,QA:1,BH:1,OM:1,JO:1,LB:1,IQ:1,MA:1,DZ:1,TN:1,YE:1};
 var box=cs.closest('.yl-countries');
 var links=document.createElement('nav');links.className='yl-country-links';links.setAttribute('aria-label',ar()?'محتوى الدولة المختارة':'Selected country content');
 links.innerHTML='<a id="ylCRadio" href="#/arab">📻 '+(ar()?'إذاعات الدولة':'Country radio')+'</a>'
  +'<a id="ylCTv" href="#/tv">📺 '+(ar()?'تلفزيون الدولة':'Country TV')+'</a>'
  +'<a id="ylCPod" href="#/podcasts">🎙 '+(ar()?'بودكاست الدولة':'Country podcasts')+'</a>'
  +'<a id="ylCYt" href="arab-youtube/">▶️ '+(ar()?'يوتيوب الدولة':'Country YouTube')+'</a>'
  +'<span id="ylCPodNote" class="yl-pod-note" hidden></span>';
 if(box)box.appendChild(links);
 var nameOf=function(cc){var o=cs.querySelector('option[value="'+cc+'"]');return o?o.textContent:cc;};
 var update=function(cc){
  var r=document.getElementById('ylCRadio'),tv=document.getElementById('ylCTv'),pod=document.getElementById('ylCPod'),yt=document.getElementById('ylCYt'),note=document.getElementById('ylCPodNote');
  if(!cc){r.href='#/arab';tv.href='#/tv';pod.href='#/podcasts';yt.href='arab-youtube/';pod.classList.remove('yl-off');pod.removeAttribute('aria-disabled');note.hidden=true;return;}
  r.href='#/country/'+cc;tv.href='#/tv?c='+cc;yt.href='arab-youtube/#/c/'+cc;
  if(POD_CC[cc]){pod.href='#/podcasts?c='+cc;pod.classList.remove('yl-off');pod.removeAttribute('aria-disabled');note.hidden=true;}
  else{pod.removeAttribute('href');pod.classList.add('yl-off');pod.setAttribute('aria-disabled','true');note.hidden=false;
   note.textContent=ar()?('لا توجد بيانات بودكاست لـ'+nameOf(cc)+' حالياً'):('No podcast data for '+nameOf(cc)+' yet');}
 };
 var fromHash=function(){
  var h=location.hash||'',m=h.match(/#\/country\/([A-Z]{2})/);
  if(m)return m[1];
  m=h.match(/#\/(?:tv|podcasts)\?[^#]*\bc=([A-Z]{2})\b/);
  return m?m[1]:'';
 };
 var sync=function(){var cc=fromHash();if(cc){cs.value=cc;try{localStorage.setItem('yl_country',cc);}catch(e){}}
  else{try{cs.value=localStorage.getItem('yl_country')||'';}catch(e){cs.value='';}}
  update(cs.value);};
 sync();addEventListener('hashchange',sync);
 cs.addEventListener('change',function(){if(cs.value){try{localStorage.setItem('yl_country',cs.value);}catch(e){}update(cs.value);location.hash='#/country/'+cs.value;}});
}
})();
