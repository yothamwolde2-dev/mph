(function(){
const U={id:'u1',email:'y@x.com'};
const LS='mock:db';
const db=()=>{try{return JSON.parse(localStorage.getItem(LS))||{state:null,docs:{}}}catch(e){return{state:null,docs:{}}}};
const put=d=>localStorage.setItem(LS,JSON.stringify(d));
window.__db=db;
function q(table){
  const f={eq:{},like:null,ins:null,ups:null,del:false,single:false};
  const api={
    select(){return api},eq(k,v){f.eq[k]=v;return api},in(){return api},like(k,v){f.like=v;return api},order(){return api},limit(){return api},
    maybeSingle(){f.single=true;return api},single(){f.single=true;return api},
    insert(r){f.ins=r;return api},upsert(r){f.ups=r;return api},update(r){f.upd=r;return api},delete(){f.del=true;return api},
    then(res,rej){return Promise.resolve(run()).then(res,rej)}
  };
  function run(){
    const d=db();
    if(table==='mph_keys')return{data:{content_key:window.__KEY},error:null};
    if(table==='mph_state'){
      if(f.ins){d.state={data:f.ins.data,rev:f.ins.rev};put(d);return{data:{rev:1},error:null}}
      if(f.upd){d.state={data:f.upd.data,rev:f.upd.rev};put(d);return{data:[{rev:f.upd.rev}],error:null}}
      return{data:d.state,error:null};
    }
    if(table==='mph_doc_state'){
      if(f.ups){d.docs[f.ups.doc_id]=f.ups.data;put(d);return{data:null,error:null}}
      if(f.del)return{data:null,error:null};
      if(f.like)return{data:[],error:null};
      const id=f.eq.doc_id;return{data:id&&d.docs[id]!==undefined?{data:d.docs[id]}:null,error:null};
    }
    return{data:f.single?null:[],error:null};
  }
  return api;
}
const client={
  auth:{getSession:async()=>({data:{session:{user:U,access_token:'t'}}}),onAuthStateChange:(cb)=>{setTimeout(()=>cb('SIGNED_IN',{user:U}),0);return{data:{subscription:{unsubscribe(){}}}}},signOut:async()=>({})},
  from:q,storage:{from:()=>({upload:async()=>({}),download:async()=>({data:null,error:'x'})})},
  channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},functions:{invoke:async()=>({})},rpc:async()=>({data:null})
};
window.supabase={createClient:()=>client};
})();
