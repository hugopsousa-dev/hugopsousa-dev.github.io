import {Sha256,Crc32,sha256,crc32} from './hash.mjs';
export const CHUNK=4*1024*1024;
export const GAMES={
  'fatal-frame':{title:'Fatal Frame: Maiden of Black Water / Project Zero',id:'00050000101D3F00',region:'EUR',folder:'FatalFrame'},
  nfs:{title:'Need for Speed: Most Wanted U',id:'0005000010128800',region:'USA',folder:'NFS'},
  'deus-ex':{title:'Deus Ex: Human Revolution — Director’s Cut',id:'000500001012BA00',region:'USA',folder:'DeusEx'}
};
const text=new TextDecoder('utf-8',{fatal:true});
export function parseBps(bytes){
  if(!(bytes instanceof Uint8Array))bytes=new Uint8Array(bytes);
  const footer=bytes.length-12,v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(bytes.length<16||String.fromCharCode(...bytes.subarray(0,4))!=='BPS1'||crc32(bytes.subarray(0,-4))!==v.getUint32(bytes.length-4,true))throw Error('Patch BPS incompleto ou corrompido. Recarregue a página.');
  let pos=4;
  const number=()=>{let value=0,shift=1;for(let n=0;n<10;n++){if(pos>=footer)throw Error('BPS truncado.');const b=bytes[pos++];value+=(b&127)*shift;if(!Number.isSafeInteger(value))throw Error('Número BPS fora do limite.');if(b&128)return value;shift*=128;value+=shift;}throw Error('Número BPS inválido.');};
  const sourceSize=number(),targetSize=number(),metaSize=number();
  if(pos+metaSize>footer)throw Error('Metadados BPS truncados.');
  const meta=JSON.parse(text.decode(bytes.subarray(pos,pos+metaSize)));pos+=metaSize;
  if(meta.format!=='BPS1-LINEAR-SHA256'||meta.source_size!==sourceSize||meta.target_size!==targetSize||targetSize>8*1024**3)throw Error('Formato BPS incompatível com o assistente.');
  const actions=[];let cursor=0;
  while(pos<footer){const command=number(),action=command%4,length=Math.floor(command/4)+1;if(cursor+length>targetSize)throw Error('BPS excede o destino.');
    if(action===0){if(cursor+length>sourceSize)throw Error('BPS lê além da origem.');actions.push({kind:'copy',offset:cursor,length});}
    else if(action===1){if(pos+length>footer)throw Error('Literal BPS truncado.');actions.push({kind:'write',offset:cursor,length,bytes:bytes.subarray(pos,pos+length)});pos+=length;}
    else throw Error('Perfil BPS não suportado.');cursor+=length;
  }
  if(pos!==footer||cursor!==targetSize)throw Error('Tamanho BPS divergente.');
  for(const [start,size] of meta.mask||[]){if(!Number.isSafeInteger(start)||!Number.isSafeInteger(size)||start<0||size<=0||!actions.some(a=>a.kind==='write'&&a.offset<=start&&a.offset+a.length>=start+size))throw Error('Normalização BPS inválida.');}
  return {meta,actions,sourceCrc:v.getUint32(footer,true),targetCrc:v.getUint32(footer+4,true)};
}
export async function digestBlob(blob,{mask=[],progress=()=>{},cancel=()=>{}}={}){
  const h=new Sha256(),c=new Crc32();
  for(let offset=0;offset<blob.size;offset+=CHUNK){cancel();const b=new Uint8Array(await blob.slice(offset,offset+CHUNK).arrayBuffer());for(const [start,size] of mask){const a=Math.max(offset,start),end=Math.min(offset+b.length,start+size);if(a<end)b.fill(0,a-offset,end-offset);}h.update(b);c.update(b);progress(Math.min(offset+b.length,blob.size),blob.size);}
  return {sha256:h.hex(),crc32:c.digest()};
}
export function applyBpsBytes(source,patch){
  const {meta,actions}=patch;
  if(source.length!==meta.source_size||sha256(source)!==meta.source_sha256||crc32(source)!==patch.sourceCrc)throw Error('Texto original incompatível com a tradução.');
  const out=new Uint8Array(meta.target_size);
  for(const a of actions)out.set(a.kind==='copy'?source.subarray(a.offset,a.offset+a.length):a.bytes,a.offset);
  if(sha256(out)!==meta.target_sha256||crc32(out)!==patch.targetCrc)throw Error('Conferência do texto gerado falhou.');
  return out;
}
export async function checkBpsSource(file,patch,options={}){
  if(file.size!==patch.meta.source_size)throw Error(`${file.name}: tamanho incompatível. Escolha o arquivo original da região indicada, sem tradução anterior.`);
  const d=await digestBlob(file,{...options,mask:patch.meta.mask||[]});
  if(d.sha256!==patch.meta.source_sha256||d.crc32!==patch.sourceCrc)throw Error(`${file.name}: versão ou região incompatível. Os originais foram preservados.`);
}
export async function writeBps(file,handle,patch,options={}){
  const stream=await handle.createWritable();
  try{
    for(const a of patch.actions){for(let p=0;p<a.length;p+=CHUNK){options.cancel?.();const n=Math.min(CHUNK,a.length-p);const data=a.kind==='copy'?new Uint8Array(await file.slice(a.offset+p,a.offset+p+n).arrayBuffer()):a.bytes.subarray(p,p+n);await stream.write(data);options.progress?.(a.offset+p+n,patch.meta.target_size);}}
    await stream.truncate(patch.meta.target_size);await stream.close();
  }catch(e){await stream.abort().catch(()=>{});throw e;}
  const actual=await handle.getFile();const d=await digestBlob(actual,options);
  if(actual.size!==patch.meta.target_size||d.sha256!==patch.meta.target_sha256||d.crc32!==patch.targetCrc)throw Error('O arquivo salvo não passou na conferência. Não instale essa saída.');
  return {size:actual.size,...d};
}
const u64=(v,p)=>{const n=Number(v.getBigUint64(p,false));if(!Number.isSafeInteger(n))throw Error('LNS5 fora do limite.');return n;};
export function lnsRecord(header,index){const p=32+index*32,v=new DataView(header.buffer,header.byteOffset,header.byteLength);return [u64(v,p),u64(v,p+8),u64(v,p+16),u64(v,p+24)];}
async function transform(data,mode){const stream=new Blob([data]).stream().pipeThrough(mode==='compress'?new CompressionStream('deflate'):new DecompressionStream('deflate'));return new Uint8Array(await new Response(stream).arrayBuffer());}
export async function readLns(file,record){
  const [offset,size,packed,flag]=record;
  if(size>8*1024**2||offset<0||offset+(flag?packed:size)>file.size)throw Error('Recurso LNS5 incompatível.');
  if(!flag){const b=new Uint8Array(await file.slice(offset,offset+size).arrayBuffer());if(b.length!==size)throw Error('LNS5 truncado.');return b;}
  const src=new Uint8Array(await file.slice(offset,offset+packed).arrayBuffer()),view=new DataView(src.buffer);const result=new Uint8Array(size);let pos=0,written=0;
  while(written<size){if(pos+4>src.length)throw Error('Bloco LNS5 truncado.');const h=view.getUint32(pos,false);pos+=4;const n=h&0x7fff;if(!n||pos+n>src.length)throw Error('Tamanho LNS5 inválido.');const b=(h&0x8000)?await transform(src.subarray(pos,pos+n),'decompress'):src.subarray(pos,pos+n);if(!b.length||b.length>0x4000||written+b.length>size)throw Error('Descompressão LNS5 divergente.');result.set(b,written);written+=b.length;pos+=n;pos+=(16-(offset+pos)%16)%16;}
  return result;
}
export async function encodeLns(bytes){
  const parts=[];let total=0;
  for(let p=0;p<bytes.length;p+=0x4000){const chunk=bytes.subarray(p,p+0x4000),compressed=await transform(chunk,'compress');if(compressed.length>0x7fff)throw Error('Bloco comprimido excedeu o limite.');const recovered=await transform(compressed,'decompress');if(sha256(recovered)!==sha256(chunk))throw Error('Autoteste de compressão falhou.');const part=new Uint8Array(Math.ceil((4+compressed.length)/16)*16);new DataView(part.buffer).setUint32(0,0x8000|compressed.length,false);part.set(compressed,4);parts.push(part);total+=part.length;}
  const result=new Uint8Array(total);let p=0;for(const part of parts){result.set(part,p);p+=part.length;}return result;
}
export function safeParts(path){const parts=path.split('/');if(!parts.length||parts.some(x=>!x||x==='.'||x==='..'||/[\\:\x00-\x1f]/.test(x)))throw Error('Caminho inválido no pacote.');return parts;}
async function outputFile(dir,path){const parts=safeParts(path);for(const p of parts.slice(0,-1))dir=await dir.getDirectoryHandle(p,{create:true});return dir.getFileHandle(parts.at(-1),{create:true});}
async function writeText(dir,name,content){const handle=await outputFile(dir,name),out=await handle.createWritable();try{await out.write(content);await out.close();}catch(e){await out.abort().catch(()=>{});throw e;}}
export async function loadPackage(slug,base=new URL('./dados/',import.meta.url),options={}){
  if(!GAMES[slug])throw Error('Jogo não reconhecido.');
  const get=async path=>{safeParts(path);const r=await fetch(new URL(slug+'/'+path,base),{credentials:'omit',cache:'no-cache',signal:options.signal});if(!r.ok)throw Error('Não foi possível baixar os dados do patch. Verifique sua conexão e recarregue.');return new Uint8Array(await r.arrayBuffer());};
  const manifest=JSON.parse(text.decode(await get('manifesto.json')));
  if(manifest.title_id!==GAMES[slug].id||manifest.inputs.length!==2||!['files','fatal-frame'].includes(manifest.mode))throw Error('O pacote não corresponde ao jogo selecionado.');
  const patches=new Map();
  const names=new Set(manifest.inputs.flatMap(x=>x.delta?[x.delta]:[]));for(const item of manifest.archive?.texts||[])names.add(item.delta);
  let completed=0,next=0;const list=[...names];
  await Promise.all(Array.from({length:Math.min(6,list.length)},async()=>{while(next<list.length){const name=list[next++],bytes=await get(name);if(sha256(bytes)!==manifest.patch_sha256?.[name])throw Error('Patch baixado divergente; recarregue a página.');patches.set(name,parseBps(bytes));completed++;options.onProgress?.({message:'Baixando somente os dados do patch…',done:completed,total:list.length});}}));
  return {manifest,patches};
}
export async function generate({slug,files,parent,pkg,guideHtml,guideMd,onProgress=()=>{},cancel=()=>{}}){
  const {manifest:m,patches}=pkg;
  if(!GAMES[slug]||m.title_id!==GAMES[slug].id||files.length!==m.inputs.length||files.some(x=>!x))throw Error('Escolha os dois arquivos originais indicados.');
  const progress=(message,done=0,total=0)=>{cancel();onProgress({message,done,total});};
  for(let i=0;i<m.inputs.length;i++){const spec=m.inputs[i];if(spec.delta){progress('Conferindo '+spec.label);await checkBpsSource(files[i],patches.get(spec.delta),{cancel,progress:(d,t)=>progress('Conferindo '+spec.label,d,t)});}}
  let header=null,translated=[];
  if(m.mode==='fatal-frame'){
    const spec=m.archive;progress('Conferindo o archive EUR e os 120 textos…');header=new Uint8Array(await files[0].slice(0,32+spec.entries*32).arrayBuffer());
    if(files[0].size!==spec.source_size||sha256(header)!==spec.table_sha256)throw Error('archive00.lnk incompatível. Selecione a cópia EUR original, sem tradução anterior.');
    for(const item of spec.texts){cancel();const patch=patches.get(item.delta),original=await readLns(files[0],lnsRecord(header,item.index));const data=applyBpsBytes(original,patch),packed=await encodeLns(data);translated.push({item,patch,data,packed});progress('Textos de Fatal Frame conferidos',translated.length,spec.texts.length);}
  }
  cancel();
  const unique=new Date().toISOString().replace(/[^0-9]/g,'').slice(0,14)+'_'+crypto.randomUUID().slice(0,6);
  const folder='SAIDA_'+GAMES[slug].folder+'_PTBR_'+unique;
  // Apenas esta pasta nova poderá ser removida se houver falha. Nunca alteramos as entradas.
  try{await parent.getDirectoryHandle(folder);throw Error('A pasta de saída já existe. Escolha outra pasta.');}catch(e){if(e.name!=='NotFoundError')throw e;}
  const dir=await parent.getDirectoryHandle(folder,{create:true});
  let complete=false;
  try{
    await writeText(dir,'NAO_INSTALAR_EM_GERACAO.txt','A geração ainda não terminou. Só instale quando houver PRONTO_PARA_INSTALAR.txt e a página mostrar a conclusão.');
    const report={game:m.game,release:m.release,method:'Navegador: arquivos locais; nenhum original enviado ao servidor.',console_test:'Não realizado nesta sessão.',inputs:files.map(f=>({name:f.name,size:f.size})),outputs:[]};
    for(let i=0;i<m.inputs.length;i++){const spec=m.inputs[i];if(spec.delta){progress('Gerando e conferindo '+spec.label);const out=await outputFile(dir,spec.destination);const result=await writeBps(files[i],out,patches.get(spec.delta),{cancel,progress:(d,t)=>progress('Gerando e conferindo '+spec.label,d,t)});report.outputs.push({path:spec.destination,...result});}}
    if(header){
      const spec=m.archive,updated=header.slice(),view=new DataView(updated.buffer);let cursor=spec.source_size;
      for(const t of translated){cursor+=(-cursor%0x800+0x800)%0x800;t.offset=cursor;const p=32+t.item.index*32;view.setBigUint64(p,BigInt(cursor),false);view.setBigUint64(p+8,BigInt(t.data.length),false);view.setBigUint64(p+16,BigInt(t.packed.length),false);view.setBigUint64(p+24,1n,false);cursor+=t.packed.length;}
      const finalSize=Math.ceil(cursor/0x800)*0x800;view.setBigUint64(16,BigInt(finalSize),false);
      const handle=await outputFile(dir,spec.destination),stream=await handle.createWritable();const originalBody=new Sha256();
      try{
        await stream.write(updated);
        for(let p=header.length;p<spec.source_size;p+=CHUNK){cancel();const b=new Uint8Array(await files[0].slice(p,Math.min(p+CHUNK,spec.source_size)).arrayBuffer());originalBody.update(b);await stream.write(b);progress('Criando archive00.lnk. Mantenha esta aba aberta.',p+b.length,spec.source_size);}
        let position=spec.source_size;
        for(const t of translated){if(t.offset>position)await stream.write(new Uint8Array(t.offset-position));await stream.write(t.packed);position=t.offset+t.packed.length;}
        if(position<finalSize)await stream.write(new Uint8Array(finalSize-position));await stream.truncate(finalSize);await stream.close();
      }catch(e){await stream.abort().catch(()=>{});throw e;}
      const actual=await handle.getFile();if(actual.size!==finalSize)throw Error('Tamanho do archive salvo divergiu.');
      const savedHeader=new Uint8Array(await actual.slice(0,updated.length).arrayBuffer());if(sha256(savedHeader)!==sha256(updated))throw Error('Tabela do archive salvo divergiu.');
      const body=await digestBlob(actual.slice(header.length,spec.source_size),{cancel,progress:(d,t)=>progress('Conferindo o conteúdo preservado do archive…',d,t)});
      if(body.sha256!==originalBody.hex())throw Error('O conteúdo preservado do archive divergiu da origem.');
      for(const t of translated){cancel();const data=await readLns(actual,lnsRecord(savedHeader,t.item.index));if(sha256(data)!==t.patch.meta.target_sha256||crc32(data)!==t.patch.targetCrc)throw Error('Texto salvo divergente: '+t.item.name);}
      report.outputs.push({path:spec.destination,size:finalSize,original_body_sha256:body.sha256,table_sha256:sha256(savedHeader),translated_texts_rechecked:translated.length,compression:'deflate em blocos; os bytes comprimidos podem diferir do Python, com MSBTs idênticos.'});
    }
    cancel();
    await writeText(dir,'COMO_INSTALAR.html',guideHtml);await writeText(dir,'COMO_INSTALAR.md',guideMd);
    report.status='Geração concluída e arquivos conferidos. Siga COMO_INSTALAR.html para instalar no SD e, no Fatal Frame, também o RPX no Wii U.';
    await writeText(dir,'RELATORIO.json',JSON.stringify(report,null,2)+'\n');
    await dir.removeEntry('NAO_INSTALAR_EM_GERACAO.txt');
    await writeText(dir,'PRONTO_PARA_INSTALAR.txt',report.status+'\n');complete=true;
    onProgress({message:'Concluído! Abra '+folder+'/COMO_INSTALAR.html para continuar.',done:1,total:1});return {folder,report};
  }catch(e){try{await parent.removeEntry(folder,{recursive:true});}catch{e.message+=' A pasta parcial '+folder+' não pôde ser removida. Não a instale.';}throw e;}
}
