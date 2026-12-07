// Chave pública do Supabase: pode ficar no site. Quem protege os dados são as regras do banco.sql.
const SB_URL="https://ahnrmtxomyiljeyedrux.supabase.co",SB_KEY="sb_publishable_WNM6kjfA-duKyOS0wgFgPw_OBw3_hqs";
const sb=supabase.createClient(SB_URL,SB_KEY);
const aplica=(D,{c,op,d})=>{const n={...D};if(op==="delete")delete n[c];else n[c]=op==="set"?d:{...n[c],...d,...(d.marcados?{marcados:{...n[c]?.marcados,...d.marcados}}:{})};return n};
console.assert(JSON.stringify(aplica({a:{x:1,marcados:{0:true}}},{c:"a",op:"update",d:{marcados:{1:true}}}))==='{"a":{"x":1,"marcados":{"0":true,"1":true}}}',"aplica");

// shortcut: baixa todos os registros a cada mudança; bom até 1000 registros (uns 40 anos de meses)
function abrirBanco(){
  let servidor=null,pend=[],ver=0,fila=Promise.resolve(),falhou=false;const L=new Set();
  const avisa=()=>{if(!servidor)return;const D=pend.reduce(aplica,servidor);[...L].forEach(l=>l.f(D))};
  async function carrega(){const v=++ver,{data,error}=await sb.from("dados").select("caminho,valor");if(v!==ver)return;
    // sem o orçamento, a conta não é do casal ou a sessão caiu: melhor avisar do que mostrar tudo vazio
    if(error||!data.some(r=>r.caminho==="config/orcamento")){falhou=true;[...L].forEach(l=>l.erro?.());return}
    servidor=Object.fromEntries(data.map(r=>[r.caminho,r.valor]));if(falhou){falhou=false;dispatchEvent(new Event("banco-voltou"))}avisa()}
  const envia=({c,op,d})=>op==="delete"?sb.from("dados").delete().eq("caminho",c):op==="set"?sb.from("dados").upsert({caminho:c,valor:d,alterado:new Date().toISOString()}):sb.rpc("juntar",{c,p:d});
  // aparece na hora; se o servidor recusar, sai da lista e a tela volta ao que está salvo
  function grava(c,op,d){const o={c,op,d};pend.push(o);avisa();
    const r=fila.then(async()=>{const{error}=await envia(o);pend=pend.filter(x=>x!==o);if(!error){ver++;servidor=aplica(servidor,o)}avisa();if(!pend.length)carrega();if(error)throw error});
    fila=r.catch(()=>{});return r}
  const ouve=(f,erro)=>{const l={f,erro};L.add(l);queueMicrotask(()=>{if(servidor&&L.has(l))f(pend.reduce(aplica,servidor))});return()=>L.delete(l)};
  const metadata={fromCache:false},doc=c=>({id:c.split("/").pop(),set:d=>grava(c,"set",d),update:d=>grava(c,"update",d),delete:()=>grava(c,"delete"),
    onSnapshot:(f,e)=>ouve(D=>f({exists:!!D[c],data:()=>D[c],metadata}),e)});
  const collection=p=>({add:async d=>{const r=doc(p+"/"+crypto.randomUUID());await r.set(d);return r},
    onSnapshot:(f,e)=>ouve(D=>f({docs:Object.keys(D).filter(k=>k.slice(0,k.lastIndexOf("/"))===p).map(k=>({id:k.split("/").pop(),data:()=>D[k]})),metadata}),e)});
  sb.channel("dados").on("postgres_changes",{event:"*",schema:"public",table:"dados"},carrega).subscribe(s=>{if(s==="SUBSCRIBED")carrega()});
  addEventListener("online",carrega);document.addEventListener("visibilitychange",()=>{if(!document.hidden)carrega()});
  carrega();return{doc,collection}}
