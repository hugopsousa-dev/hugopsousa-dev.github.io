import {loadPackage,generate,GAMES} from './engine.mjs';
let cancelled=false,running=false,last=0;const fetchAbort=new AbortController();
const cancel=()=>{if(cancelled)throw new DOMException('Geração cancelada. Os arquivos originais foram preservados.','AbortError');};
const progress=data=>{const now=Date.now();if(now-last>120||!data.total||data.done===data.total){self.postMessage({type:'progress',...data});last=now;}};
self.onmessage=async event=>{
 const job=event.data;
 if(job.type==='cancel'){cancelled=true;fetchAbort.abort();return;}
 if(job.type!=='start'||running)return;running=true;
 try{
  if(!GAMES[job.slug]||!['FatalFrame-MOBW-PTBR','NFS-MWU-PTBR','DXHR-PTBR'].includes(job.guide))throw Error('Jogo inválido.');
  const pkg=await loadPackage(job.slug,undefined,{signal:fetchAbort.signal,onProgress:progress});cancel();
  const read=async suffix=>{const r=await fetch(new URL('../guias/'+job.guide+suffix,import.meta.url),{credentials:'omit',signal:fetchAbort.signal});if(!r.ok)throw Error('Não foi possível carregar o guia de instalação.');return r.text();};
  const [guideHtml,guideMd]=await Promise.all([read('.html'),read('.md')]);
  const result=await generate({...job,pkg,guideHtml,guideMd,onProgress:progress,cancel});self.postMessage({type:'done',folder:result.folder});
 }catch(e){self.postMessage({type:'error',message:(cancelled?'Geração cancelada. Os originais foram preservados.':e.name==='QuotaExceededError'?'Faltou espaço para salvar. Libere espaço na unidade e tente novamente. ':e.name==='NotAllowedError'?'A gravação não foi autorizada. Selecione uma pasta nova e permita acesso somente a ela. ':e.message||'Não foi possível concluir.')});}
 finally{running=false;}
};
