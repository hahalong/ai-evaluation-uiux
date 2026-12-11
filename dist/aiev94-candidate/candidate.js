(function(){
  var tabs=[].slice.call(document.querySelectorAll('.tabs button'));
  var views=[].slice.call(document.querySelectorAll('.view'));
  function show(id,focus){
    views.forEach(function(v){v.classList.toggle('on',v.id===id);});
    tabs.forEach(function(t){t.setAttribute('aria-selected',t.dataset.target===id?'true':'false');});
    if(focus){var v=document.getElementById(id);if(v){var h=v.querySelector('h2');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}}}
  }
  tabs.forEach(function(t){t.addEventListener('click',function(){show(t.dataset.target,true);});});
  if(tabs.length){show(tabs[0].dataset.target,false);}
})();
