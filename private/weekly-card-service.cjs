const {db}=require('./diagnosis-service.cjs');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
async function state(url,key,user,item=null,consume=false){return db(url,key,'rpc/weekly_card_access',{method:'POST',body:JSON.stringify({p_user_id:user.id,p_item_id:item,p_consume:consume})});}
async function has(url,key,user,item){return (await state(url,key,user,item)).allowed===true;}
async function eligible(url,key,item){
 if(typeof item!=='string'||!/^[a-z0-9][a-z0-9:._-]{1,139}$/.test(item))return false;
 const product=(await db(url,key,`commerce_products?item_id=eq.${encodeURIComponent(item)}&select=active,fulfillment_kind&limit=1`))[0];
 if(product)return product.active===true&&['point','bundle','document','resource'].includes(product.fulfillment_kind);
 if(item.startsWith('diagnosis:'))return require('./diagnosis-service.cjs').cards.has(item.slice(10));
 if(item.startsWith('solution:'))return require('./diagnosis-service.cjs').points.has(item.slice(9));
 const row=(await db(url,key,`ecosystem_cards?item_id=eq.${encodeURIComponent(item)}&select=active,special&limit=1`))[0];
 return row?.active===true&&!['consult-sale','service-sale','notify'].includes(row.special);
}
async function claim(url,key,user,item){if(!await eligible(url,key,item))fail(400,'Escolha um card digital ativo. Serviços executados por especialistas não usam a cortesia.');const plan=await require('./diagnosis-service.cjs').userPlan(url,key,user.id);return state(url,key,user,item,plan==='free');}
async function handle(req,url,key,user,input){if(input.action==='weekly-card-status'&&req.method==='GET')return state(url,key,user);if(input.action==='weekly-card-claim'&&req.method==='POST')return claim(url,key,user,input.item_id);fail(405,'Método não permitido.');}
module.exports={state,has,eligible,claim,handle};
