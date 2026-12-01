(function(){
'use strict';
var $=function(i){return document.getElementById(i)};
var DPI=300, KEY='aula_print_products_v1';
var products=[], selId=null, design=null, trimCache=null, designName='design', qrImg=null;
var qr={x:0.8,y:0.2,placed:false}; // center, fractions of canvas
function load(){try{products=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){products=null}
 if(!products){products=[{id:'p1',name:'علبة ريد بول (مثال، عدّل المقاس)',w:17,h:12}];save()}
 selId=products[0]?products[0].id:null}
function save(){try{localStorage.setItem(KEY,JSON.stringify(products))}catch(e){}}
function sel(){return products.find(function(p){return p.id===selId})}
function renderList(){var l=$('plist');l.innerHTML='';products.forEach(function(p){
 var d=document.createElement('div');d.className='prod'+(p.id===selId?' sel':'');
 var n=document.createElement('b');n.textContent=p.name;
 var s=document.createElement('span');s.className='d';s.textContent=p.w+' × '+p.h+' سم';
 var b=document.createElement('button');b.className='del';b.textContent='حذف';
 b.onclick=function(e){e.stopPropagation();if(confirm('حذف '+p.name+'؟')){products=products.filter(function(x){return x.id!==p.id});if(selId===p.id)selId=products[0]?products[0].id:null;save();renderList();fill();draw()}};
 d.onclick=function(){selId=p.id;renderList();fill();draw()};
 d.appendChild(n);d.appendChild(s);d.appendChild(b);l.appendChild(d)})}
function fill(){var p=sel();$('pn').value=p?p.name:'';$('pw').value=p?p.w:'';$('ph').value=p?p.h:''}
function readForm(){var n=$('pn').value.trim(),w=parseFloat($('pw').value),h=parseFloat($('ph').value);
 if(!n||!(w>0)||!(h>0)||w>200||h>200){alert('اكتب الاسم والعرض والطول بشكل صحيح (بالسنتيمتر)');return null}return{name:n,w:w,h:h}}
$('padd').onclick=function(){var f=readForm();if(!f)return;f.id='p'+Date.now();products.push(f);selId=f.id;save();renderList();draw()};
$('pupd').onclick=function(){var p=sel();if(!p){alert('اختار منتج الأول');return}var f=readForm();if(!f)return;p.name=f.name;p.w=f.w;p.h=f.h;save();renderList();draw()};
$('pexp').onclick=function(){dl(new Blob([JSON.stringify(products,null,1)],{type:'application/json'}),'aula-products.json')};
$('pimp').onclick=function(){$('pimpf').click()};
$('pimpf').onchange=function(e){var f=e.target.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var a=JSON.parse(r.result);if(!Array.isArray(a))throw 0;
 a.forEach(function(x){if(x&&x.name&&x.w>0&&x.h>0)products.push({id:'p'+Math.random().toString(36).slice(2),name:String(x.name),w:+x.w,h:+x.h})});save();renderList();draw()}catch(er){alert('ملف غير صالح')}};r.readAsText(f);e.target.value=''};
function loadImg(file,cb){var u=URL.createObjectURL(file),i=new Image();i.onload=function(){cb(i)};i.onerror=function(){alert('مقدرتش أفتح الصورة دي')};i.src=u}
$('df').onchange=function(e){var f=e.target.files[0];if(!f)return;trimCache=null;designName=f.name.replace(/\.[^.]+$/,'');loadImg(f,function(i){design=i;draw()})};
$('qf').onchange=function(e){var f=e.target.files[0];if(!f)return;loadImg(f,function(i){qrImg=i;$('qt').value='';draw()})};
$('qt').oninput=function(){if($('qt').value.trim())qrImg=null;draw()};
$('trim').onchange=draw;$('qs').oninput=draw;$('qw').onchange=draw;$('fit').onchange=draw;
$('qclr').onclick=function(){qrImg=null;$('qt').value='';$('qf').value='';draw()};
function trimBox(img){
 if(trimCache&&trimCache.img===img)return trimCache.box;
 var w=img.naturalWidth,h=img.naturalHeight,c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d');g.drawImage(img,0,0);
 var d=g.getImageData(0,0,w,h).data;
 function blank(i){return d[i+3]<12||(d[i]>=244&&d[i+1]>=244&&d[i+2]>=244)}
 function rowBlank(y){var bad=0,lim=Math.max(1,Math.floor(w*0.004));for(var x=0;x<w;x++){if(!blank((y*w+x)*4)){bad++;if(bad>lim)return false}}return true}
 function colBlank(x,y0,y1){var bad=0,lim=Math.max(1,Math.floor((y1-y0)*0.004));for(var y=y0;y<y1;y++){if(!blank((y*w+x)*4)){bad++;if(bad>lim)return false}}return true}
 var t=0,b=h;while(t<h-1&&rowBlank(t))t++;while(b>t+1&&rowBlank(b-1))b--;
 var l=0,r=w;while(l<w-1&&colBlank(l,t,b))l++;while(r>l+1&&colBlank(r-1,t,b))r--;
 var box={x:l,y:t,w:r-l,h:b-t,top:t,bottom:h-b,left:l,right:w-r};
 trimCache={img:img,box:box};return box}
function srcRect(){if(!design)return null;if($('trim').checked){var b=trimBox(design);return[b.x,b.y,b.w,b.h]}return[0,0,design.naturalWidth,design.naturalHeight]}
function hasQR(){return !!qrImg||!!$('qt').value.trim()}
function qrModules(){var t=$('qt').value.trim();if(!t)return null;var q=qrcode(0,'M');q.addData(t,'Byte');q.make();return q}
// render at given dpi into a new canvas, forPreview adds no overlay
function render(dpi){var p=sel();if(!p)return null;
 var W=Math.max(1,Math.round(p.w/2.54*dpi)),H=Math.max(1,Math.round(p.h/2.54*dpi));
 var c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,W,H);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(design){var m=$('fit').value,sr=srcRect(),sx0=sr[0],sy0=sr[1],iw=sr[2],ih=sr[3];
  if(m==='stretch')drawStep(g,design,sx0,sy0,iw,ih,0,0,W,H);
  else{var s=m==='cover'?Math.max(W/iw,H/ih):Math.min(W/iw,H/ih);var dw=iw*s,dh=ih*s;drawStep(g,design,sx0,sy0,iw,ih,(W-dw)/2,(H-dh)/2,dw,dh)}}
 if(hasQR()){var side=Math.min(parseFloat($('qs').value)/2.54*dpi,W,H);side=Math.round(side);
  var x=Math.round(qr.x*W-side/2),y=Math.round(qr.y*H-side/2);x=Math.max(0,Math.min(W-side,x));y=Math.max(0,Math.min(H-side,y));
  if(qrImg){if($('qw').checked){g.fillStyle='#fff';g.fillRect(x,y,side,side)}
   g.imageSmoothingEnabled=side<Math.max(qrImg.naturalWidth,qrImg.naturalHeight);g.drawImage(qrImg,x,y,side,side);g.imageSmoothingEnabled=true}
  else{var q=qrModules(),n=q.getModuleCount(),quiet=$('qw').checked?4:0,tot=n+2*quiet;
   var cell=Math.max(1,Math.floor(side/tot)),real=cell*tot,ox=x+Math.floor((side-real)/2),oy=y+Math.floor((side-real)/2);
   if(quiet){g.fillStyle='#fff';g.fillRect(ox,oy,real,real)}
   g.fillStyle='#000';for(var r=0;r<n;r++)for(var k=0;k<n;k++)if(q.isDark(r,k))g.fillRect(ox+(k+quiet)*cell,oy+(r+quiet)*cell,cell,cell)}
  c._qr={x:x,y:y,side:side}}
 return c}
function drawStep(g,img,sx,sy,sw,sh,dx,dy,dw,dh){ // gentle stepped downscale for quality
 var src=img,w=sw,h=sh;
 while(w>2*dw||h>2*dh){var nw=w>2*dw?Math.ceil(w/2):w,nh=h>2*dh?Math.ceil(h/2):h;
  var t=document.createElement('canvas');t.width=nw;t.height=nh;var tg=t.getContext('2d');tg.imageSmoothingQuality='high';
  tg.drawImage(src,sx,sy,w,h,0,0,nw,nh);src=t;sx=0;sy=0;w=nw;h=nh}
 g.drawImage(src,sx,sy,w,h,dx,dy,dw,dh)}
var cv=$('cv');
function draw(){$('qsv').textContent=$('qs').value;var p=sel();var g=cv.getContext('2d');
 if(!p){cv.width=10;cv.height=10;$('mi').textContent='';return}
 var maxPx=900,s=Math.min(1,maxPx/Math.max(p.w/2.54*DPI,p.h/2.54*DPI)),dpi=DPI*s;
 var c=render(dpi);cv.width=c.width;cv.height=c.height;g.drawImage(c,0,0);
 $('mi').textContent='| '+p.name+' | '+p.w+' × '+p.h+' سم';
 info(p)}
function info(p){var W=Math.round(p.w/2.54*DPI),H=Math.round(p.h/2.54*DPI);
 var e='المقاس النهائي: '+W+' × '+H+' بكسل عند 300 دي بي آي ('+p.w+' × '+p.h+' سم).';
 $('einfo').textContent=e;var wn=$('dwarn'),di=$('dinfo');wn.style.display='none';
 if(!design){di.textContent='لسه مرفعتش تصميم.';return}
 var sr=srcRect(),iw=sr[2],ih=sr[3],m=$('fit').value;var ti=$('tinfo'),tp=$('tp');
 di.textContent='التصميم: '+design.naturalWidth+' × '+design.naturalHeight+' بكسل'+(iw!==design.naturalWidth||ih!==design.naturalHeight?' (بعد القص: '+iw+' × '+ih+')':'')+'.';
 if($('trim').checked){var bx=trimBox(design),k=design.naturalWidth/(p.w/2.54*DPI),cm=function(px){return (px/design.naturalWidth*p.w).toFixed(2)};
  ti.textContent=(bx.top+bx.bottom+bx.left+bx.right===0)?'مفيش حواف بيضاء اتلقت، التصميم زي ما هو.':'اتقص (بكسل): فوق '+bx.top+'، تحت '+bx.bottom+'، شمال '+bx.left+'، يمين '+bx.right+'. المناطق الحمرا في المعاينة هي المقصوصة.';
  var sc=Math.min(1,400/design.naturalWidth);tp.width=Math.round(design.naturalWidth*sc);tp.height=Math.round(design.naturalHeight*sc);var tg=tp.getContext('2d');tg.drawImage(design,0,0,tp.width,tp.height);
  tg.fillStyle='rgba(220,30,30,.45)';tg.fillRect(0,0,tp.width,bx.top*sc);tg.fillRect(0,(bx.y+bx.h)*sc,tp.width,bx.bottom*sc);tg.fillRect(0,0,bx.left*sc,tp.height);tg.fillRect((bx.x+bx.w)*sc,0,bx.right*sc,tp.height);
  tg.strokeStyle='#c00';tg.lineWidth=1;tg.strokeRect(bx.x*sc,bx.y*sc,bx.w*sc,bx.h*sc);tp.style.display='block'}
 else{ti.textContent='';tp.style.display='none'}var msg=[];
 var sx=W/iw,sy=H/ih;
 if(m==='stretch'){var d=Math.abs(sx/sy-1)*100;if(d>=2)msg.push('الشد هيغير نسبة الصورة بحوالي '+d.toFixed(0)+'%. ده المطلوب لو المطبعة بتمطها كده، بس الوشوش هتتأثر لو النسبة مختلفة كتير.');}
 var up=Math.max(sx,sy);if(m==='contain')up=Math.min(sx,sy);if(m==='stretch')up=Math.max(sx,sy);
 var eff=DPI/up;if(up>1.5)msg.push('التصميم أصغر من دقة المطبعة (بيتكبر '+up.toFixed(1)+' مرة، دقته الفعلية حوالي '+Math.round(eff)+' دي بي آي). هتحس بنعومة في الصورة، والكيو آر مش بيتأثر.');
 if(msg.length){wn.textContent=msg.join(' ');wn.style.display='block'}}
// drag QR
var drag=false;
function pos(e){var r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}}
cv.addEventListener('pointerdown',function(e){if(!hasQR())return;drag=true;cv.setPointerCapture(e.pointerId);var q=pos(e);qr.x=q.x;qr.y=q.y;draw()});
cv.addEventListener('pointermove',function(e){if(!drag)return;var q=pos(e);qr.x=q.x;qr.y=q.y;draw()});
cv.addEventListener('pointerup',function(){drag=false});
function dl(blob,name){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){a.remove();URL.revokeObjectURL(a.href)},1500)}
var crcT=null;function crc32(b){if(!crcT){crcT=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;crcT[n]=c>>>0}}
 var c=0xFFFFFFFF;for(var i=0;i<b.length;i++)c=crcT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function setDpi(buf){var u=new Uint8Array(buf),ppm=Math.round(DPI/0.0254);var chunk=new Uint8Array(21);var dv=new DataView(chunk.buffer);
 dv.setUint32(0,9);chunk.set([112,72,89,115],4);dv.setUint32(8,ppm);dv.setUint32(12,ppm);chunk[16]=1;dv.setUint32(17,crc32(chunk.subarray(4,17)));
 var out=new Uint8Array(u.length+21);out.set(u.subarray(0,33));out.set(chunk,33);out.set(u.subarray(33),54);return out}
function ready(){var p=sel();if(!p){alert('اختار منتج');return null}if(!design){alert('ارفع صورة التصميم الأول');return null}return p}
function fname(p,ext){return (designName+'_'+p.name.replace(/[^\w\u0600-\u06FF]+/g,'-')+'_'+p.w+'x'+p.h+'cm.'+ext)}
$('expng').onclick=function(){var p=ready();if(!p)return;var c=render(DPI);c.toBlob(function(b){b.arrayBuffer().then(function(ab){dl(new Blob([setDpi(ab)],{type:'image/png'}),fname(p,'png'))})},'image/png')};
$('expdf').onclick=function(){var p=ready();if(!p)return;var c=render(DPI);var W=c.width,H=c.height;
 var id=c.getContext('2d').getImageData(0,0,W,H).data,rgb=new Uint8Array(W*H*3);
 for(var i=0,j=0;i<id.length;i+=4){rgb[j++]=id[i];rgb[j++]=id[i+1];rgb[j++]=id[i+2]}
 var cs=new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'));
 new Response(cs).arrayBuffer().then(function(z){z=new Uint8Array(z);
  var pw=(p.w/2.54*72).toFixed(3),ph=(p.h/2.54*72).toFixed(3),enc=new TextEncoder(),parts=[],off=[],len=0;
  function add(x){var u=typeof x==='string'?enc.encode(x):x;parts.push(u);len+=u.length}
  function obj(n,body){off[n]=len;add(n+' 0 obj\n'+body+'\nendobj\n')}
  add('%PDF-1.4\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>');
  var cont='q '+pw+' 0 0 '+ph+' 0 0 cm /Im0 Do Q';
  obj(4,'<< /Length '+cont.length+' >>\nstream\n'+cont+'\nendstream');
  off[5]=len;add('5 0 obj\n<< /Type /XObject /Subtype /Image /Width '+W+' /Height '+H+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length '+z.length+' >>\nstream\n');add(z);add('\nendstream\nendobj\n');
  var xr=len;var x='xref\n0 6\n0000000000 65535 f \n';for(var k=1;k<=5;k++)x+=('0000000000'+off[k]).slice(-10)+' 00000 n \n';
  add(x+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF');
  dl(new Blob(parts,{type:'application/pdf'}),fname(p,'pdf'))})};
window.__aula={render:render,state:function(){return{products:products,qr:qr}},setQR:function(x,y){qr.x=x;qr.y=y;draw()},setDesign:function(i){design=i;draw()}};
load();renderList();fill();draw();
})();
