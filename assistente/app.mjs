import {GAMES} from './engine.mjs';
const $=id=>document.getElementById(id);
const config={
 'fatal-frame':{labels:['content/archive00.lnk original EUR','code/lens5_cafe.rpx original EUR'],guide:'FatalFrame-MOBW-PTBR',space:'4 GB'},
 nfs:{labels:['content/UI/LANGUAGE/0001.BNDL','content/UI/LANGUAGE/1690132/0001.BNDL (manual)'],guide:'NFS-MWU-PTBR',space:'10 MB'},
 'deus-ex':{labels:['content/bigfile-wiiu.000','content/bigfile-wiiu.024'],guide:'DXHR-PTBR',space:'700 MB'}
};
let parent=null,worker=null,busy=false;
const supported=Boolean(window.isSecureContext&&window.showDirectoryPicker&&window.Worker&&window.CompressionStream&&window.DecompressionStream&&crypto.randomUUID);
$('unsupported').hidden=supported;
const slug=new URL(location.href).searchParams.get('jogo');if(GAMES[slug])$('game').value=slug;
function ready(){$('start').disabled=busy||!supported||!parent||![...$('inputs').querySelectorAll('input')].every(x=>x.files?.length===1);}
function changeGame(){const slug=$('game').value,g=GAMES[slug],c=config[slug];$('compatibility').textContent=`${g.region} · Title ID ${g.id} · dados da tradução v1.2`;$('requirements').textContent=`Reserve pelo menos ${c.space} livres, além do espaço do seu dump. Não use arquivos de outra região.`;$('fatal-note').hidden=slug!=='fatal-frame';$('specific-guide').href=`../guias/${c.guide}.html`;$('inputs').replaceChildren();c.labels.forEach((name,i)=>{const label=document.createElement('label'),input=document.createElement('input');label.htmlFor=`source-${i}`;label.textContent=name;input.id=label.htmlFor;input.type='file';input.required=true;input.addEventListener('change',ready);$('inputs').append(label,input);});$('success').hidden=true;ready();}
$('game').addEventListener('change',changeGame);changeGame();
$('choose').addEventListener('click',async()=>{try{parent=await window.showDirectoryPicker({id:'huguera-ptbr',mode:'readwrite',startIn:'downloads'});$('destination').textContent='Pasta selecionada: '+parent.name;ready();}catch(e){if(e.name!=='AbortError'){$('status').textContent='Não foi possível selecionar a pasta. Escolha uma pasta nova no computador e autorize a gravação apenas nela.';}}});
function finish(){busy=false;$('fields').disabled=false;$('cancel').hidden=true;$('cancel').disabled=false;ready();}
$('form').addEventListener('submit',event=>{
 event.preventDefault();if(busy||$('start').disabled)return;
 const slug=$('game').value,files=[...$('inputs').querySelectorAll('input')].map(x=>x.files[0]);busy=true;$('fields').disabled=true;$('cancel').hidden=false;$('progress').hidden=false;$('progress').value=0;$('success').hidden=true;$('status-panel').className='';$('status').textContent='Baixando apenas os dados do patch. Os arquivos do jogo ficam neste computador…';
 worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});
 worker.onmessage=event=>{const d=event.data;if(d.type==='progress'){$('status').textContent=d.message+(d.total?' '+Math.floor(100*d.done/d.total)+'%':'');if(d.total){$('progress').value=d.done/d.total;$('progress').setAttribute('aria-label',d.message);}else $('progress').removeAttribute('value');}
  else if(d.type==='done'){$('status-panel').className='done';$('status').textContent='Geração concluída e arquivos conferidos.';$('progress').value=1;$('success').hidden=false;$('result-folder').textContent='Pasta criada: '+parent.name+'/'+d.folder;finish();worker.terminate();worker=null;}
  else if(d.type==='error'){$('status-panel').className='error';$('status').textContent=d.message;$('progress').hidden=true;finish();worker.terminate();worker=null;}};
 worker.onerror=()=>{$('status-panel').className='error';$('status').textContent='O navegador interrompeu o assistente. Não instale uma pasta sem PRONTO_PARA_INSTALAR.txt. Recarregue e tente novamente.';$('progress').hidden=true;finish();worker?.terminate();worker=null;};
 worker.postMessage({type:'start',slug,files,parent,guide:config[slug].guide});
});
$('cancel').addEventListener('click',()=>{worker?.postMessage({type:'cancel'});$('status').textContent='Cancelando e removendo somente a pasta parcial criada nesta geração…';$('cancel').disabled=true;});
window.addEventListener('beforeunload',e=>{if(busy){e.preventDefault();e.returnValue='';}});
