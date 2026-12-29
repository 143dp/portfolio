import fs from 'fs'; import {createRequire} from 'module';
const require=createRequire('/tmp/conv/');
const occt=await require('occt-import-js')();
const {Document,NodeIO}=await import('/tmp/conv/node_modules/@gltf-transform/core/dist/index.modern.js').catch(()=>require('@gltf-transform/core'));
const fn=require('@gltf-transform/functions'); const ext=require('@gltf-transform/extensions');
const {MeshoptEncoder,MeshoptSimplifier}=require('meshoptimizer');
const [,, inF, outF, theme, defl='0.002', ratio='0.6', err='0.0008']=process.argv;
const T={ // per model palettes [primary, secondary, accent]
 ugv:['#e8892b','#2b2d31','#b9bec5'], lara:['#c9ced6','#2b2d31','#e8892b'], arm6:['#e6e8eb','#3a3d42','#e8892b'],
 cyclo:['#1fa3b6','#26282c','#d8dde3'], wheel:['#1f2023','#f1f1ef','#c8352c'], susp:['#e8892b','#2b2d31','#b9bec5'],
 mount:['#e8892b','#2b2d31','#b9bec5'], sysmic:null }[theme];
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));const lin=c=>c.map(v=>Math.pow(v,2.2));
const steel='#9aa1a9', black='#1c1d20', alu='#c9ced6';
function pick(m,i,vol,maxVol){
  const n=(m.name||'').toLowerCase();
  let fc=m.color; if(!fc&&m.brep_faces?.length){const cnt={};for(const f of m.brep_faces)if(f.color){const k=f.color.join(',');cnt[k]=(cnt[k]||0)+(f.last-f.first+1)}const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];if(top)fc=top[0].split(',').map(Number)}
  if(!T) return {c:fc?lin(fc):[0.6,0.6,0.6],metal:0.2,rough:0.55};
  if(/screw|bolt|nut|washer|bearing|shcs|pin|shaft|coupler|bush/.test(n)) return {c:hex(steel),metal:0.9,rough:0.3};
  if(/motor|enclosure/.test(n)) return {c:hex(black),metal:0.3,rough:0.5};
  if(/tyre|tire|climb|tread|wheel/.test(n)) return {c:hex(theme==='wheel'?T[0]:black),metal:0,rough:0.85};
  if(theme==='cyclo'&&/gear|disc/.test(n)) return {c:hex(T[1]),metal:0.1,rough:0.5};
  if(theme==='wheel'&&/ring|hub/.test(n)) return {c:hex(T[1]),metal:0,rough:0.6};
  const rr=vol/maxVol; if(rr>0.08) return {c:hex(T[0]),metal:T[0]===alu||T[0]==='#e6e8eb'?0.5:0.05,rough:theme==='wheel'?0.85:0.5};
  if(fc){const s=fc[0]+fc[1]+fc[2]; if(s<0.2) return {c:hex(black),metal:0.2,rough:0.6}; if(s>2.6) return theme==='wheel'?{c:hex(T[0]),metal:0,rough:0.85}:theme==='cyclo'?{c:hex(T[1]),metal:0,rough:0.6}:{c:hex(alu),metal:0.8,rough:0.35}; if(s<1.2) return {c:hex('#4a4e55'),metal:0.6,rough:0.4};}
  const r=vol/maxVol; // big structural parts get the primary colour
  if(r>0.08) return {c:hex(T[0]),metal:T[0]===alu||T[0]==='#e6e8eb'?0.5:0.1,rough:0.5};
  if(r>0.005) return {c:hex(i%3===0?T[2]:T[1]),metal:0.4,rough:0.45};
  return {c:hex(T[1]),metal:0.5,rough:0.4};
}
const r=occt.ReadStepFile(new Uint8Array(fs.readFileSync(inF)),{linearUnit:'millimeter',linearDeflectionType:'bounding_box_ratio',linearDeflection:+defl,angularDeflection:0.5});
const doc=new Document(); const buf=doc.createBuffer(); const scene=doc.createScene();
const root=doc.createNode('root').setRotation([-Math.SQRT1_2,0,0,Math.SQRT1_2]).setScale([0.001,0.001,0.001]); scene.addChild(root);
const vols=r.meshes.map(m=>{const p=m.attributes.position.array;let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++){a[k]=Math.min(a[k],p[i+k]);b[k]=Math.max(b[k],p[i+k])}return (b[0]-a[0])*(b[1]-a[1])*(b[2]-a[2])});
const maxVol=Math.max(...vols); const mats={};
r.meshes.forEach((m,i)=>{
  const s=pick(m,i,vols[i],maxVol); const key=s.c.map(x=>x.toFixed(2)).join()+s.metal;
  const mat=mats[key]||(mats[key]=doc.createMaterial().setBaseColorFactor([...s.c,1]).setMetallicFactor(s.metal).setRoughnessFactor(s.rough).setDoubleSided(true));
  const pos=doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.attributes.position.array)).setBuffer(buf);
  const prim=doc.createPrimitive().setAttribute('POSITION',pos).setMaterial(mat);
  if(m.attributes.normal) prim.setAttribute('NORMAL',doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.attributes.normal.array)).setBuffer(buf));
  prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(m.index.array)).setBuffer(buf));
  const name=(m.name||'part').replace(/[<>]/g,'').slice(0,60)||'part';
  root.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
});
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
await doc.transform(fn.dedup(), fn.weld(), fn.simplify({simplifier:MeshoptSimplifier,ratio:+ratio,error:+err}), fn.prune(), fn.quantize());
doc.createExtension(ext.EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:ext.EXTMeshoptCompression.EncoderMethod.FILTER});
let tris=0; for(const me of doc.getRoot().listMeshes())for(const p of me.listPrimitives())tris+=p.getIndices().getCount()/3;
const io=new NodeIO().registerExtensions(ext.ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
await io.write(outF,doc); console.log(outF,'parts',r.meshes.length,'tris',tris,'bytes',fs.statSync(outF).size,'mats',Object.keys(mats).length);
