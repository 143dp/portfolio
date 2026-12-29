import fs from 'fs'; import {createRequire} from 'module'; const require=createRequire('/tmp/conv/');
const {NodeIO}=require('@gltf-transform/core'); const fn=require('@gltf-transform/functions'); const ext=require('@gltf-transform/extensions');
const {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier}=require('meshoptimizer');
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const [,,inF,outF,join,ratio,err]=process.argv;
const io=new NodeIO().registerExtensions(ext.ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const doc=await io.read(inF);
const minFrac=+(process.argv[7]||0);
await doc.transform(fn.dequantize());
if(minFrac>0){ const {getBounds}=fn; const sb=getBounds(doc.getRoot().listScenes()[0]); const D=Math.hypot(...sb.max.map((v,i)=>v-sb.min[i])); let n=0;
  for(const node of doc.getRoot().listNodes()){ if(!node.getMesh())continue; const b=getBounds(node); const d=Math.hypot(...b.max.map((v,i)=>v-b.min[i])); if(d<minFrac*D){node.dispose();n++} } console.log('removed small parts',n); }
const steps=[];
if(join==='1') steps.push(fn.flatten(), fn.join({keepNamed:false}));
steps.push(fn.weld(), fn.simplify({simplifier:MeshoptSimplifier,ratio:+ratio,error:+err,lockBorder:false}), fn.prune(), fn.quantize());
await doc.transform(...steps);
doc.createExtension(ext.EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:ext.EXTMeshoptCompression.EncoderMethod.FILTER});
let t=0,m=0; for(const me of doc.getRoot().listMeshes())for(const p of me.listPrimitives()){t+=p.getIndices().getCount()/3;m++}
await io.write(outF,doc); console.log(outF,'prims',m,'tris',t,'KB',(fs.statSync(outF).size/1024)|0);
