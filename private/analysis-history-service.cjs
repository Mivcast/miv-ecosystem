const {db}=require('./diagnosis-service.cjs');
const {membership}=require('./company-information-service.cjs');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
async function save(url,key,user,{company_id=null,niche,item_id,kind,report,context={},progress_type,progress_item,data,run_id=null}){
 const saved=await db(url,key,'rpc/record_analysis_run',{method:'POST',body:JSON.stringify({p_user_id:user.id,p_company_id:company_id,p_niche:niche,p_item_id:item_id,p_kind:kind,p_report:report,p_context:context,p_progress_type:progress_type,p_progress_item:progress_item,p_progress_data:data,p_run_id:run_id})});
 if(!saved?.id||!saved.report)fail(503,'Não foi possível confirmar a gravação do relatório. Tente novamente.');return saved;
}
async function list(url,key,user,company=null,item=null){await membership(url,key,user,company);return db(url,key,`analysis_runs?user_id=eq.${user.id}&company_id=${company?'eq.'+company:'is.null'}${item?'&item_id=eq.'+encodeURIComponent(item):''}&select=id,item_id,kind,niche,title,created_at&order=created_at.desc&limit=100`);}
async function load(url,key,user,id){if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id||''))fail(400,'Relatório inválido.');const row=(await db(url,key,`analysis_runs?id=eq.${id}&user_id=eq.${user.id}&select=*&limit=1`))[0];if(!row)fail(404,'Relatório não encontrado.');await membership(url,key,user,row.company_id);await require('./consultation-service.cjs').authorize(url,key,user,row.item_id);return row;}
async function handle(req,url,key,user,input){if(req.method!=='GET')fail(405,'Método não permitido.');return input.action==='analysis-run-load'?{run:await load(url,key,user,input.run_id)}:{runs:await list(url,key,user,input.company_id||null,input.item_id||null)};}
module.exports={save,list,load,handle};
