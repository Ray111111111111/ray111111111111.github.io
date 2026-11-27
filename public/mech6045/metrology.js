'use strict';

globalThis.NanoMetrology = (() => {
  const el = id => document.getElementById(id);
  const source = globalThis.NanoStaircase;
  const clip = (v, min, max) => Math.min(max, Math.max(min, v));
  const nm = v => v.toFixed(3) + ' nm';
  const colours = { ink: '#262037', grid: '#dfd8e3', a: '#7047a0', b: '#23746b', raw: '#645e70', paper: '#fcfaf8' };
  const plotBox = { left: 67, right: 14, top: 16, bottom: 42 };
  let grid, mapImage, xs, zs, fileName, imported = false, view, measured, nearby, pointerCursor;
  let importTicket = 0;

  function loadGrid() {
    if (grid) return;
    const bytes = atob(source.encoded);
    grid = new Float64Array(source.size ** 2);
    for (let i = 0; i < grid.length; i++) {
      grid[i] = source.offset + source.quantum * (bytes.charCodeAt(2*i) + 256*bytes.charCodeAt(2*i+1));
    }
    mapImage = document.createElement('canvas');
    mapImage.width = mapImage.height = source.size;
    const ctx = mapImage.getContext('2d'), img = ctx.createImageData(source.size,source.size);
    for (let y=0; y<source.size; y++) for (let x=0; x<source.size; x++) {
      const i=y*source.size+x, xl=Math.max(0,x-1), xr=Math.min(source.size-1,x+1);
      const gradient=grid[y*source.size+xr]-grid[y*source.size+xl];
      const t=clip((gradient+.15)/1.05,0,1);
      img.data.set([40+183*t,29+148*t,62+91*t,255],4*i);
    }
    ctx.putImageData(img,0,0);
  }

  function readRow() {
    const row=Number(el('metRow').value)-1;
    zs=grid.subarray(row*source.size,(row+1)*source.size);
    const first=Math.max(0,row-4),last=Math.min(source.size-1,row+4);
    if(el('metAverage').checked) {
      zs=new Float64Array(source.size);
      for(let r=first;r<=last;r++) for(let i=0;i<source.size;i++) zs[i]+=grid[r*source.size+i]/(last-first+1);
    }
    el('metRowValue').textContent=el('metAverage').checked?(first+1)+'–'+(last+1):(row+1)+' / '+source.size;
  }

  function setupCursors(a,b) {
    for (const [id,val] of [['metA',a],['metB',b]]) {
      const c=el(id);
      c.min=0; c.max=xs.length-1; c.step=1; c.value=val;
    }
    el('metWindow').value=2; el('metCount').value=1; el('metLevel').checked=true;
  }

  function reset() {
    importTicket++;
    loadGrid(); imported=false; fileName='SiC_A_0005_Trace.txt';
    xs=Float64Array.from({length:source.size},(_,i)=>i*source.dx);
    el('metRow').value=129; el('metAverage').checked=false; readRow(); setupCursors(9,25);
    el('metRef').value=source.reference; el('metSourceName').textContent='NIST silicon carbide scan';
    el('metOrigin').textContent='Example A, 3 µm × 3 µm. Every second original pixel is retained. Reference single step: 0.75576 nm.';
    el('metImport').value=''; el('metImportMsg').textContent='';
    draw();
  }

  // Least squares with a separate intercept on each terrace and a shared slope.
  function analyse(x,z,a,b,h,n) {
    if (!Number.isInteger(n)||n<1||n>1000) throw Error('Enter the number of step intervals crossed (1 to 1000).');
    if (!Number.isInteger(h)||h<1||h>40) throw Error('Choose a window half-width between 1 and 40 data points.');
    if (Math.min(a,b)<h || Math.max(a,b)+h>=x.length) throw Error('Move both windows fully inside the profile or reduce their half-width.');
    if (Math.abs(a-b)<=2*h) throw Error('Separate the two windows so that they do not overlap.');
    function stats(p) {
      const k=2*h+1; let mx=0,mz=0,sxx=0,sxz=0;
      for(let j=p-h;j<=p+h;j++){ mx+=x[j]/k; mz+=z[j]/k; }
      for(let j=p-h;j<=p+h;j++){ sxx+=(x[j]-mx)**2; sxz+=(x[j]-mx)*(z[j]-mz); }
      return {mx,mz,sxx,sxz};
    }
    const u=stats(a),v=stats(b), dx=v.mx-u.mx, dz=v.mz-u.mz, slope=(u.sxz+v.sxz)/(u.sxx+v.sxx);
    return {u,v,slope,raw:Math.abs(dz)/n,height:Math.abs(dz-slope*dx)/n,pitch:Math.abs(dx)/n};
  }

  // Read the table generated here, a two-column specimen profile, or an AFM lab export.
  function parseCsv(content) {
    const lines=content.replace(/^\uFEFF/,'').split(/\r\n|\r|\n/).filter(l=>l.trim()&&!l.trimStart().startsWith('#'));
    if(lines.length<8) throw Error('Include a header and at least seven data points.');
    const separator=lines[0].includes('\t')?'\t':lines[0].includes(',')?',':';';
    function cells(line) {
      const fields=[]; let field='',quoted=false;
      for(let i=0;i<line.length;i++) {
        const ch=line[i];
        if(ch==='"'){if(quoted&&line[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}
        else if(ch===separator&&!quoted){fields.push(field.trim());field='';}
        else field+=ch;
      }
      if(quoted) throw Error('Unclosed quote in the CSV.');
      fields.push(field.trim()); return fields;
    }
    const head=cells(lines[0]).map(s=>s.toLowerCase().replace(/[µμ]/g,'u'));
    const xcol=head.findIndex(s=>['distance_nm','x_nm','distance_um','x_um'].includes(s));
    const zcol=head.includes('height_nm')?head.indexOf('height_nm'):head.indexOf('afm_z_nm');
    if(xcol<0||zcol<0) throw Error('Expected distance_nm or distance_um, and height_nm. AFM lab exports can use x_nm and afm_z_nm.');
    const scale=head[xcol].endsWith('_um')?1000:1;
    const x=new Float64Array(lines.length-1),z=new Float64Array(x.length);
    for(let i=0;i<x.length;i++) {
      const row=cells(lines[i+1]); x[i]=Number(row[xcol])*scale; z[i]=Number(row[zcol]);
      if(!row[xcol]||!row[zcol]||!Number.isFinite(x[i])||!Number.isFinite(z[i])||(i>0&&x[i]<=x[i-1])) {
        throw Error('Check data row '+(i+1)+'. Both values must be finite and distance must increase.');
      }
    }
    return {x,z};
  }

  function line(ctx,points,colour,width=2,dash=[]) {
    ctx.beginPath(); ctx.setLineDash(dash); ctx.lineWidth=width; ctx.strokeStyle=colour;
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke(); ctx.setLineDash([]);
  }
  function label(ctx,text,x,y,align='left'){
    ctx.fillStyle=colours.ink; ctx.font='13px Arial, sans-serif'; ctx.textAlign=align; ctx.fillText(text,x,y);
  }
  function drawMap(row,a,b){
    const canvas=el('metMap'),ctx=canvas.getContext('2d'),w=canvas.width,n=source.size;
    ctx.drawImage(mapImage,0,0,w,w);
    const y=(row+.5)*w/n;
    if(el('metAverage').checked){
      const top=Math.max(0,row-4)*w/n,bottom=Math.min(n,row+5)*w/n;
      ctx.fillStyle='#fff6d752';ctx.fillRect(0,top,w,bottom-top);
    }
    line(ctx,[[0,y],[w,y]],'#fff6d7',1.6);
    for(const [index,name] of [[a,'A'],[b,'B']]){
      const x=(index+.5)*w/n;
      ctx.fillStyle='#fbe6a8';ctx.fillRect(x-2,y-6,4,12);
      ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 13px Arial';ctx.fillText(name,x,Math.max(14,y-10));
    }
  }
  function drawProfile(a,b,h) {
    const c=el('metProfile'),ctx=c.getContext('2d'), W=c.width,H=c.height;
    const {left,top,right,bottom}=plotBox,w=W-left-right,base=H-bottom;
    const pad=Math.max(6,Math.ceil(Math.abs(a-b)*.45),Number.isInteger(h)?h:2);
    const i0=Math.max(0,Math.min(a,b)-pad),i1=Math.min(xs.length-1,Math.max(a,b)+pad);
    const x0=xs[i0],x1=xs[i1]; view={x0,x1};
    const level=measured&&el('metLevel').checked?measured.slope:0;
    const at=i=>zs[i]-zs[a]-level*(xs[i]-xs[a]);
    let ymin=Infinity,ymax=-Infinity;
    for(let i=i0;i<=i1;i++){const z=at(i);ymin=Math.min(ymin,z);ymax=Math.max(ymax,z);}
    const extra=Math.max(.02,(ymax-ymin)*.12);ymin-=extra;ymax+=extra;
    const px=x=>left+(x-x0)*w/(x1-x0),py=z=>base-(z-ymin)*(base-top)/(ymax-ymin);
    ctx.fillStyle=colours.paper;ctx.fillRect(0,0,W,H);
    for(let k=0;k<3;k++){
      const z=ymin+(ymax-ymin)*k/2,y=py(z);
      line(ctx,[[left,y],[W-right,y]],colours.grid,1);label(ctx,z.toFixed(2),left-6,y+4,'right');
    }
    for(const [p,tone] of [[a,'#b495c94d'],[b,'#77b8a34d']]) {
      if(!Number.isInteger(h)||h<1||h>40)continue;
      const l=px(xs[Math.max(0,p-h)]),r=px(xs[Math.min(xs.length-1,p+h)]);
      ctx.fillStyle=tone;ctx.fillRect(l,top,r-l,base-top);
    }
    ctx.beginPath();ctx.strokeStyle=colours.raw;ctx.lineWidth=1.7;
    for(let i=i0;i<=i1;i++){const x=px(xs[i]),y=py(at(i));if(i===i0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();
    for(const [p,name,tone] of [[a,'A',colours.a],[b,'B',colours.b]]) {
      const x=px(xs[p]);line(ctx,[[x,top],[x,base]],tone,1,[3,3]);
      ctx.fillStyle=tone;ctx.textAlign='center';ctx.fillText(name,x,top+13);
    }
    label(ctx,'Δz (nm)',left+4,13);
    label(ctx,x0.toFixed(0),left,base+17);label(ctx,x1.toFixed(0),W-right,base+17,'right');
    label(ctx,'Distance along scan (nm)',left+w/2,H-6,'center');
  }

  function draw(){
    const a=Number(el('metA').value),b=Number(el('metB').value),h=Number(el('metWindow').value),n=Number(el('metCount').value);
    el('metMapPanel').hidden=imported;el('metRowLabel').hidden=imported;el('metAverageLabel').hidden=imported;el('metSourceLink').hidden=imported;
    el('metAValue').textContent=xs[a].toFixed(1)+' nm';el('metBValue').textContent=xs[b].toFixed(1)+' nm';
    measured=null;nearby=null;let message='';
    try{
      const rawRef=el('metRef').value,ref=Number(rawRef);
      if(rawRef!==''&&(!Number.isFinite(ref)||ref<=0))throw Error('Enter a positive reference height or leave it blank.');
      measured=analyse(xs,zs,a,b,h,n);
      message=rawRef===''?'Readings use the two selected windows. Add a known height to calculate the reference difference.':
        'Corrected height is '+(100*(measured.height/ref-1)).toFixed(2)+'% relative to the '+ref+' nm reference ('+(measured.height-ref).toFixed(4)+' nm difference).';
    } catch(e){message=e.message;}
    for(const [id,k] of [['metRaw','raw'],['metHeight','height'],['metPitch','pitch']])el(id).textContent=measured?nm(measured[k]):'—';
    el('metExport').disabled=el('metPng').disabled=!measured;
    el('metResult').textContent=message;
    if(measured&&!imported){
      const row=Number(el('metRow').value)-1,first=Math.max(0,row-4),last=Math.min(source.size-1,row+4);
      const heights=[];
      for(let y=first;y<=last;y++){
        const z=grid.subarray(y*source.size,(y+1)*source.size);
        heights.push(analyse(xs,z,a,b,h,n).height);
      }
      nearby={first:first+1,last:last+1,min:Math.min(...heights),max:Math.max(...heights)};
    }
    el('metRepeatability').hidden=!nearby;
    el('metRepeatability').textContent=nearby?'Same cursor positions on rows '+nearby.first+'–'+nearby.last+' give '+nearby.min.toFixed(3)+'–'+nm(nearby.max)+'. This range shows sensitivity to scan-row choice.':'';
    if(!imported)drawMap(Number(el('metRow').value)-1,a,b);drawProfile(a,b,h);
    el('metPlotCaption').textContent=(measured&&el('metLevel').checked?'Tilt-corrected':'Raw')+' profile, relative to cursor A. Drag the nearest cursor or use its slider.';
  }
  function nearest(value) {
    let lo=0,hi=xs.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(xs[mid]<value)lo=mid+1;else hi=mid;}
    return lo>0&&Math.abs(xs[lo-1]-value)<Math.abs(xs[lo]-value)?lo-1:lo;
  }
  function pickCursor(e,first){
    const c=el('metProfile'),box=c.getBoundingClientRect();
    const t=clip(((e.clientX-box.left)*c.width/box.width-plotBox.left)/(c.width-plotBox.left-plotBox.right),0,1);
    // Keep the drag scale fixed until release while the profile zoom adapts.
    if(first) {
      const x=view.x0+t*(view.x1-view.x0);
      pointerCursor={id:Math.abs(xs[+el('metA').value]-x)<=Math.abs(xs[+el('metB').value]-x)?'metA':'metB',...view};
      c.setPointerCapture(e.pointerId);
    }
    if(!pointerCursor)return;
    el(pointerCursor.id).value=nearest(pointerCursor.x0+t*(pointerCursor.x1-pointerCursor.x0));draw();
  }
  function download(blob,name) {
    const url=URL.createObjectURL(blob), link=document.createElement('a');link.href=url;link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function metadata(){
    return [
      ['source',String(fileName).replace(/[\r\n]/g,' ')],['dataset',imported?el('metOrigin').textContent:'NIST AFM-Staircase Example A (forward trace)'],
      ['row',imported?'profile':el('metRow').value],['row_average',!imported&&el('metAverage').checked?'on':'off'],['cursor_A_nm',xs[+el('metA').value]],['cursor_B_nm',xs[+el('metB').value]],
      ['window_half_width_points',el('metWindow').value],['interval_count',el('metCount').value],['common_slope_nm_per_nm',measured.slope],
      ['raw_height_per_step_nm',measured.raw],['corrected_height_per_step_nm',measured.height],['spacing_per_interval_nm',measured.pitch],['reference_nm',el('metRef').value],
      ...(nearby?[['comparison_rows',nearby.first+'-'+nearby.last],['comparison_min_nm',nearby.min],['comparison_max_nm',nearby.max]]:[])
    ];
  }
  el('metExport').addEventListener('click',()=>{
    if(!measured)return;
    const rows=metadata().map(([k,v])=>'# '+k+'='+v); rows.push('distance_nm,height_nm,levelled_height_relative_to_A_nm');
    for(let i=0;i<xs.length;i++)rows.push([xs[i],zs[i],zs[i]-measured.u.mz-measured.slope*(xs[i]-measured.u.mx)].join(','));
    download(new Blob([rows.join('\r\n')],{type:'text/csv;charset=utf-8'}),'NanoFab-measurement.csv');
  });
  el('metPng').addEventListener('click',()=>{
    if(!measured)return;
    const c=document.createElement('canvas');c.width=1050;c.height=562;
    const ctx=c.getContext('2d');ctx.fillStyle=colours.paper;ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle=colours.ink;ctx.font='bold 25px Arial';ctx.fillText('NanoFab Studio  /  AFM measurement',26,41);
    label(ctx,String(fileName).slice(0,95)+(imported?'':'   •   NIST SiC, '+(el('metAverage').checked?'mean of rows '+el('metRowValue').textContent:'row '+el('metRow').value)+'   •   3 µm field'),26,71);
    if(!imported)ctx.drawImage(el('metMap'),26,93,265,265);
    ctx.drawImage(el('metProfile'),imported?28:310,93,650,285);
    label(ctx,el('metPlotCaption').textContent.split('. ')[0]+'. Windows A and B mark the selected terraces.',27,393);
    label(ctx,'Raw rise '+nm(measured.raw)+'   /   corrected rise '+nm(measured.height)+'   /   spacing '+nm(measured.pitch)+' per interval',27,423);
    label(ctx,'A '+el('metAValue').textContent+'   B '+el('metBValue').textContent+'   /   window ±'+el('metWindow').value+' points   /   intervals '+el('metCount').value,27,451);
    label(ctx,el('metResult').textContent,27,480);
    if(nearby)label(ctx,el('metRepeatability').textContent,27,508);
    if(!imported)label(ctx,'Source: github.com/usnistgov/AFM-Staircase  •  Example A, trace channel  •  local two-window fit',27,538);
    c.toBlob(blob=>{if(blob)download(blob,'NanoFab-measurement.png');});
  });
  function setProfile(x,z,name,origin,reference='') {
    xs=x;zs=z;fileName=name;imported=true;
    setupCursors(Math.floor((xs.length-1)*.25),Math.ceil((xs.length-1)*.75));
    if(xs.length<12)el('metWindow').value=1;
    el('metRef').value=reference;el('metSourceName').textContent=name;
    el('metOrigin').textContent=origin;el('metImportMsg').textContent='Loaded '+xs.length+' points.';draw();
  }
  el('metImport').addEventListener('change',async()=>{
    const f=el('metImport').files[0];if(!f)return;
    const ticket=++importTicket;
    try{
      if(f.size>8*1024*1024) throw Error('Use a profile CSV of 8 MB or less.');
      const table=parseCsv(await f.text());if(ticket!==importTicket)return;
      setProfile(table.x,table.z,f.name,'Imported CSV line profile. Distances and heights are in nm.');
    } catch(e){if(ticket===importTicket)el('metImportMsg').textContent=e.message;}
    if(ticket===importTicket)el('metImport').value='';
  });
  for(const id of ['metA','metB','metWindow','metCount','metRef','metLevel'])el(id).addEventListener('input',draw);
  el('metRow').addEventListener('input',()=>{if(!imported){readRow();draw();}});
  el('metAverage').addEventListener('input',()=>{if(!imported){readRow();draw();}});
  el('metMap').addEventListener('pointerdown',e=>{
    const box=el('metMap').getBoundingClientRect();
    el('metRow').value=1+clip(Math.floor((e.clientY-box.top)*source.size/box.height),0,source.size-1);
    readRow();draw();
  });
  el('metProfile').addEventListener('pointerdown',e=>pickCursor(e,true));
  el('metProfile').addEventListener('pointermove',e=>{if(pointerCursor)pickCursor(e,false);});
  el('metProfile').addEventListener('lostpointercapture',()=>{pointerCursor=null;});
  el('metReset').addEventListener('click',reset);
  return {
    show(){if(!xs)reset();else draw();},
    acceptScan(x,z,name,origin,reference){
      importTicket++;setProfile(x,z,name,origin,reference);
      const flat=level=>{
        for(let i=2;i<z.length-2;i++) {
          if(z.slice(i-2,i+3).every(v=>Math.abs(v-level)<1e-8))return i;
        }
        return -1;
      };
      const a=flat(0),b=flat(reference);
      if(a>=0&&b>=0){el('metA').value=a;el('metB').value=b;draw();}
    },
    analyse,parseCsv
  };
})();
