const $=id=>document.getElementById(id);
let theme=localStorage.getItem('pref-theme') || (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
function applyTheme(){document.documentElement.classList.toggle('dark',theme==='dark');}
applyTheme();$('theme').onclick=()=>{theme=theme==='dark'?'light':'dark';localStorage.setItem('pref-theme',theme);applyTheme();};
const file=new URLSearchParams(location.search).get('file')||'';
const valid=/^\/presentations\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.pdf$/i.test(file);
let doc, page=1, zoom=1, task, generation=0;
function fallback(){generation++; $('presentation-controls').hidden=true; $('toolbar').hidden=true;$('canvas').hidden=true;$('native').src=file;$('native').hidden=false;$('status').textContent='Using your browser’s PDF viewer. If it does not display, open the original PDF.'; }
async function render(){const g=++generation;if(task){task.cancel();try{await task.promise;}catch{}}const p=await doc.getPage(page);if(g!==generation)return;const base=p.getViewport({scale:1});const stage=$('stage');const scale=isPresenting()?Math.min(stage.clientWidth/base.width,stage.clientHeight/base.height):Math.min((stage.clientWidth-8)/base.width,2)*zoom;const view=p.getViewport({scale:scale*Math.min(devicePixelRatio||1,2)});const c=$('canvas');c.width=Math.ceil(view.width);c.height=Math.ceil(view.height);c.style.width=`${base.width*scale}px`;c.style.height=`${base.height*scale}px`;task=p.render({canvasContext:c.getContext('2d'),viewport:view});try{await task.promise;}catch(e){if(e.name!=='RenderingCancelledException')throw e;}if(g!==generation)return;$('page').value=page;$('prev').disabled=page===1;$('next').disabled=page===doc.numPages;$('status').textContent=`Page ${page} of ${doc.numPages}`;$('slide-count').textContent=`${page} / ${doc.numPages}`;$('slide-prev').disabled=page===1;$('slide-next').disabled=page===doc.numPages;}
function update(){if(doc&&!$('canvas').hidden)render().catch(fallback);}
const stage=$('stage');
function isPresenting(){return document.fullscreenElement===stage||stage.classList.contains('presenting');}
function syncPresentation(){const active=isPresenting();$('presentation-controls').hidden=!active||$('canvas').hidden;document.body.classList.toggle('presentation-open',active);requestAnimationFrame(update);}
async function togglePresentation(){if(isPresenting()){if(document.fullscreenElement===stage)await document.exitFullscreen();stage.classList.remove('presenting');}else{try{if(!stage.requestFullscreen)throw new Error('Unsupported');await stage.requestFullscreen();}catch{stage.classList.add('presenting');}}syncPresentation();}
function step(delta){if(!doc||$('canvas').hidden)return;const next=Math.max(1,Math.min(doc.numPages,page+delta));if(next!==page){page=next;update();}}
$('slide-prev').onclick=()=>step(-1);$('slide-next').onclick=()=>step(1);$('slide-exit').onclick=()=>togglePresentation();
document.addEventListener('fullscreenchange',syncPresentation);
document.addEventListener('keydown',e=>{if(!doc||$('canvas').hidden||e.altKey||e.ctrlKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='Escape'&&stage.classList.contains('presenting')){togglePresentation();return;}if(e.key==='ArrowRight'||e.key==='PageDown'||(e.key===' '&&isPresenting()&&e.target.tagName!=='BUTTON')){e.preventDefault();step(1);}else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();step(-1);}});
let touch=null;stage.addEventListener('touchstart',e=>{touch=e.touches.length===1&&!e.target.closest('button')?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});stage.addEventListener('touchend',e=>{if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch[0],dy=t.clientY-touch[1];touch=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx<0?1:-1);},{passive:true});stage.addEventListener('touchcancel',()=>{touch=null;});
if(!valid){$('status').textContent='No valid presentation selected.';}else{
 $('title').textContent=(/suricon.?2026/i.test(file)?'The Power of Correlation: Hunting Unknown Threats with Generic Suricata Rules':new URLSearchParams(location.search).get('title'))||file.split('/').pop().replace(/\.pdf$/i,'').replace(/-/g,' ');$('direct').href=file;$('direct').hidden=false;
 try{
 const response=await fetch(file,{method:'HEAD'});if(!response.ok)throw new Error('PDF not found');
 let pdfjs,root;try{root='./pdfjs/';pdfjs=await import(root+'build/pdf.min.mjs');}catch{root='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';pdfjs=await import(root+'build/pdf.min.mjs');}
 pdfjs.GlobalWorkerOptions.workerSrc=new URL(root+'build/pdf.worker.min.mjs',location.href).href;
 doc=await pdfjs.getDocument({url:file,cMapUrl:new URL(root+'cmaps/',location.href).href,cMapPacked:true,standardFontDataUrl:new URL(root+'standard_fonts/',location.href).href,isEvalSupported:false}).promise;
 $('toolbar').hidden=false;$('canvas').hidden=false;$('total').textContent=`/ ${doc.numPages}`;$('page').max=doc.numPages;
 $('prev').onclick=()=>{if(page>1){page--;update();}};$('next').onclick=()=>{if(page<doc.numPages){page++;update();}};$('page').onchange=()=>{page=Math.max(1,Math.min(doc.numPages,Number($('page').value)||1));update();};$('plus').onclick=()=>{zoom=Math.min(3,zoom*1.25);update();};$('minus').onclick=()=>{zoom=Math.max(.5,zoom/1.25);update();};$('fit').onclick=()=>{zoom=1;update();};$('full').onclick=()=>togglePresentation();window.addEventListener('resize',update);await render();
 }catch(e){fallback();}
}
