const {db,userPlan}=require('./diagnosis-service.cjs');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
async function allowance(url,key,user,now=new Date()){
 const plan=await userPlan(url,key,user.id),period=now.toISOString().slice(0,7)+'-01';
 const rows=plan==='free'?[]:await db(url,key,`subscription_plans?plan_key=eq.${plan}&select=mark_monthly_limit&limit=1`);
 const configured=rows[0]?.mark_monthly_limit;
 const limit=Number.isSafeInteger(configured)&&configured>=0?configured:plan==='premium'?300:plan==='pro'?80:5;
 return {plan,period,limit};
}
async function reserve(url,key,user){
 const policy=await allowance(url,key,user);
 const base=`mark_ai_usage?user_id=eq.${user.id}&period_month=eq.${policy.period}`;
 for(let attempt=0;attempt<5;attempt++){
  const rows=await db(url,key,base+'&select=interactions&limit=1'),used=Number(rows[0]?.interactions||0);
  if(!Number.isSafeInteger(used)||used<0)fail(503,'Não foi possível conferir sua franquia.');
  if(used>=policy.limit)fail(429,'Sua franquia mensal MARK.IA foi utilizada. Consulte seu plano para continuar.');
  const data={user_id:user.id,period_month:policy.period,interactions:used+1,updated_at:new Date().toISOString()};
  const saved=rows.length?await db(url,key,base+'&interactions=eq.'+used,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(data)}):await db(url,key,'mark_ai_usage?on_conflict=user_id,period_month',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=representation'},body:JSON.stringify(data)});
  if(saved?.length)return {...policy,used:used+1,remaining:Math.max(0,policy.limit-used-1)};
 }
 fail(429,'Outra pesquisa está começando. Aguarde e tente novamente.');
}
async function refund(url,key,user,ticket){
 const base=`mark_ai_usage?user_id=eq.${user.id}&period_month=eq.${ticket.period}`;
 for(let attempt=0;attempt<5;attempt++){
  const rows=await db(url,key,base+'&select=interactions&limit=1'),used=Number(rows[0]?.interactions||0);
  if(!Number.isSafeInteger(used)||used<=0)return;
  const saved=await db(url,key,base+'&interactions=eq.'+used,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({interactions:used-1,updated_at:new Date().toISOString()})});
  if(saved?.length)return;
 }
 throw Error('Não foi possível devolver a interação da pesquisa interrompida.');
}
module.exports={allowance,reserve,refund};
