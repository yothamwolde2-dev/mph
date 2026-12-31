window.HanziWriter={create(el,ch,o){
  const w={el,ch,o,quizO:null};
  o.charDataLoader(ch,g=>{w.g=g;const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 1024 1024');s.setAttribute('width',o.width);s.setAttribute('height',o.height);s.innerHTML='<g transform="scale(1,-1) translate(0,-900)">'+g.strokes.map(p=>'<path d="'+p+'" fill="'+(o.showCharacter?o.strokeColor:'rgba(127,127,127,.25)')+'"/>').join('')+'</g>';el.appendChild(s);w.svg=s},e=>{el.textContent='NO DATA '+ch;window.__hwErr=(window.__hwErr||0)+1});
  w.loopCharacterAnimation=()=>{};w.showCharacter=()=>{};w.animateCharacter=()=>{};w.hideCharacter=()=>{};
  w.quiz=q=>{w.quizO=q;(window.__quizzes=window.__quizzes||[]).push(w)};
  w.finish=m=>{w.quizO.onComplete({totalMistakes:m||0,character:ch})};
  return w;}};
