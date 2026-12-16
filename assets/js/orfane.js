/* V5 — legature tipografiche italiane, idempotenti. Non alterare markup o maschere animate. */
(function(){
 var sel='p:not(.kicker),figcaption,.mn-piatto__ingr,.menu__ingr, h1,h2,h3,h4';
 function lega(el){
  if(el.closest('[aria-hidden="true"],.r-p,.cs-intro__testo')||el.querySelector('.r-p'))return;
  var walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),n,nodes=[];
  while(n=walker.nextNode())if(n.nodeValue.trim()&&!n.parentElement.closest('[aria-hidden="true"]'))nodes.push(n);
  nodes.forEach(function(n,i){var old=n.nodeValue,t=old.replace(/(^|[ \t])((?:a|ad|al|alla|alle|ai|agli|da|dal|dalla|di|del|della|dei|degli|delle|in|nel|nella|per|con|su|sul|tra|fra|e|o|il|lo|la|i|gli|le|un|una|uno))([ \t]+)(?=\S)/gi,'$1$2\u00a0');
   if(i===nodes.length-1){t=t.replace(/(\S)[ \t]+(\S+)([ \t]*)$/,'$1\u00a0$2$3');}if(t!==old)n.nodeValue=t;});
 }
 function run(el){if(el&&el.nodeType===1){lega(el);return;}document.querySelectorAll(sel).forEach(lega);}
 window.Eduardo=window.Eduardo||{};window.Eduardo.legaTesti=run;
 var timer;function start(){run();new MutationObserver(function(){clearTimeout(timer);timer=setTimeout(run,80);}).observe(document.body,{childList:true,subtree:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
