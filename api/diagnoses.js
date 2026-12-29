const crypto=require('node:crypto');
const consultations=require('../private/consultation-service.cjs');
const marketReport=require('../private/market-report-service.cjs');
const departmentCheck=require('../private/department-check-service.cjs');
const service=require('../private/diagnosis-service.cjs');
const analytics=require('../private/analytics-service.cjs');
const privacy=require('../private/privacy-service.cjs');
const catalog=require('../private/catalog-service.cjs');
const niches=require('../private/niche-service.cjs');
const commerce=require('../private/commerce-service.cjs');
const leads=require('../private/lead-service.cjs');
const homepage=require('../private/home-hub-service.cjs');
const departments=require('../private/department-service.cjs');
const navigation=require('../private/navigation-totals-service.cjs');
const companyInformation=require('../private/company-information-service.cjs');
const analysisHistory=require('../private/analysis-history-service.cjs');
const businessTools=require('../private/business-tools-service.cjs');
const send=(res,status,data)=>{res.setHeader('Cache-Control','private, no-store');return res.status(status).json(data);};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

module.exports=async function(req,res){
  if(req.query?.blocked_source==='1')return res.status(404).end();
  if(!['GET','POST'].includes(req.method))return send(res,405,{error:'Método não permitido.'});
  if(req.method==='GET'&&req.query?.action==='public-config'){
    res.setHeader('Cache-Control','no-store');
    return res.status(200).json({supabaseUrl:process.env.SUPABASE_URL||'',supabasePublishableKey:process.env.SUPABASE_PUBLISHABLE_KEY||''});
  }
  try{
    const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY,pub=process.env.SUPABASE_PUBLISHABLE_KEY;
    if(!url||!key||!pub)return send(res,503,{error:'Conexão das análises indisponível.'});
    if(req.method==='GET'&&req.query?.action==='department-check-schema')return send(res,200,await departmentCheck.schema(url,key));
    if(req.method==='GET'&&req.query?.action==='consultation-schema')return send(res,200,await consultations.publishedSchema(url,key,String(req.query.item_id||''),req.query.catalog_source));
    if(req.method==='GET'&&req.query?.action==='departments-config')return send(res,200,await departments.config(url,key));
    if(req.method==='GET'&&req.query?.action==='home-config')return send(res,200,await homepage.load(url,key));
    if(req.method==='GET'&&req.query?.action==='commerce-catalog')return send(res,200,await commerce.listing(url,key));
    if(req.method==='GET'&&req.query?.action==='rules')return send(res,200,{rules:await service.rules(url,key)});
    if(req.method==='GET'&&req.query?.action==='catalog'){
      const document=await catalog.load(url,key);return send(res,200,{revision:document.revision,sections:catalog.publicSections(document.sections)});
    }
    if(req.method==='GET'&&req.query?.action==='niches')return send(res,200,{niches:await niches.approved(url,key)});
    if(req.method==='POST'&&req.body?.action==='navigation-totals')return send(res,200,await navigation.ingest(req,url,key));
    if(req.method==='POST'&&req.body?.action==='analytics-events')return send(res,200,{accepted:await analytics.ingest(req,url,key,pub)});
    if(req.method==='POST'&&req.body?.action==='lead-opt-in')return send(res,200,await leads.capture(req,url,key));
    if(req.method==='POST'&&req.body?.action==='first-access-contact')return send(res,200,await leads.captureFirstAccess(req,url,key));
    if(req.method==='GET'&&req.query?.action==='tool-public-page')return send(res,200,await businessTools.publicPage(url,key,req.query.page_token));
    const token=String(req.headers.authorization||'').match(/^Bearer (.+)$/)?.[1];
    if(!token)return send(res,401,{error:'Entre na sua conta para salvar análises e liberar soluções.'});
    const auth=await fetch(`${url}/auth/v1/user`,{signal:AbortSignal.timeout(10000),headers:{apikey:pub,Authorization:`Bearer ${token}`}});
    if(!auth.ok)return send(res,401,{error:'Sua sessão expirou. Entre novamente.'});
    const user=await auth.json();if(!uuid.test(user.id))return send(res,401,{error:'Sessão inválida.'});
    const input=req.method==='GET'?req.query||{}:req.body||{};
    if(/^tool-/.test(input.action||'')){if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});return send(res,200,await businessTools.handle(req,url,key,user,input));}
    if(/^company-information-/.test(input.action||'')){if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});return send(res,200,await companyInformation.handle(req,url,key,user,input));}
    if(/^analysis-run-/.test(input.action||'')){if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});return send(res,200,await analysisHistory.handle(req,url,key,user,input));}
    if(/^department-check-/.test(input.action||'')){if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});return send(res,200,await departmentCheck.handle(req,url,key,user,input));}
    if(/^market-report-/.test(input.action||'')){if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});return send(res,200,await marketReport.handle(req,url,key,user,input));}
    if(/^consultation-/.test(input.action||'')){if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});return send(res,200,await consultations.handle(req,url,key,user,input));}
    if(input.action==='navigation-totals-report'){if(req.method!=='GET')return send(res,405,{error:'Método não permitido.'});return send(res,200,await navigation.report(url,key,user,token,input));}
    if(/^(journey-|departments-admin-)/.test(input.action||''))return send(res,200,await departments.handle(req,url,key,user,token,input));
    if(input.action==='leads-admin-list'||input.action==='leads-admin-update'){
      if((input.action==='leads-admin-list')!==(req.method==='GET'))return send(res,405,{error:'Método não permitido.'});
      if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});
      return send(res,200,await leads.admin(url,key,user,token,input));
    }
    if(/^commerce-admin-/.test(input.action||'')){
      if((input.action==='commerce-admin-list')!==(req.method==='GET'))return send(res,405,{error:'Método não permitido.'});
      if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});
      return send(res,200,await commerce.admin(url,key,user,token,input));
    }
    if(['weekly-card-status','weekly-card-claim'].includes(input.action)){if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});return send(res,200,await require('../private/weekly-card-service.cjs').handle(req,url,key,user,input));}
    if(req.method==='GET'&&input.action==='commerce-owned')return send(res,200,await commerce.owned(url,key,user));
    if(req.method==='GET'&&input.action==='commerce-delivery')return send(res,200,await commerce.deliver(url,key,user,input.item_id));
    if(['home-admin-get','home-admin-save'].includes(input.action)){
      if((input.action==='home-admin-get')!==(req.method==='GET'))return send(res,405,{error:'Método não permitido.'});
      if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});
      return send(res,200,await homepage.admin(url,key,user,token,input));
    }
    if(input.action==='catalog-admin-get'){
      if(req.method!=='GET')return send(res,405,{error:'Método não permitido.'});
      await privacy.requireAdmin(url,key,user,token);return send(res,200,await catalog.load(url,key));
    }
    if(input.action==='catalog-admin-save'){
      if(req.method!=='POST')return send(res,405,{error:'Método não permitido.'});
      if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});
      return send(res,200,await catalog.publish(url,key,user,token,input));
    }
    if(input.action==='niche-get'&&req.method==='GET')return send(res,200,await niches.profile(url,key,user));
    if(input.action==='niche-set'&&req.method==='POST'){
      if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});
      return send(res,200,await niches.save(url,key,user,input));
    }
    if(input.action==='niche-admin-list'||input.action==='niche-admin-update'){
      if((input.action==='niche-admin-list')!==(req.method==='GET'))return send(res,405,{error:'Método não permitido.'});
      if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});
      return send(res,200,await niches.admin(url,key,user,token,input));
    }
    if(/^(privacy-|legal-)/.test(input.action||'')){
      const readActions=new Set(['legal-status','privacy-list','privacy-admin-list']);
      if(readActions.has(input.action)!==(req.method==='GET'))return send(res,405,{error:'Método não permitido.'});
      if(!analytics.sameOrigin(req))return send(res,403,{error:'Origem não permitida.'});
      return send(res,200,await privacy.handle(url,key,user,input,token));
    }
    if(req.method==='GET'&&input.action==='analytics-report')return send(res,200,await analytics.report(url,key,user,input,token));
    if(req.method==='GET'&&input.action==='list'){
      const workspaces=await service.db(url,key,`diagnosis_workspaces?user_id=eq.${user.id}&select=workspace_key,company_id,niche,data,updated_at&order=updated_at.desc&limit=100`);
      const memberships=await service.db(url,key,`company_users?user_id=eq.${user.id}&select=company_id`);
      const owned=new Set(memberships.map(row=>row.company_id));
      return send(res,200,{workspaces:workspaces.filter(row=>!row.company_id||owned.has(row.company_id))});
    }
    const niche=String(input.niche||'').trim(),companyId=input.company_id||null;
    if(!niche||niche.length>160||companyId&&!uuid.test(companyId))return send(res,400,{error:'Informe um nicho e uma empresa válidos.'});
    if(companyId){
      const membership=await service.db(url,key,`company_users?company_id=eq.${companyId}&user_id=eq.${user.id}&select=company_id&limit=1`);
      if(!membership.length)return send(res,403,{error:'Esta empresa não pertence à sua conta.'});
    }
    const workspaceKey=`${companyId||'personal'}:${niche.toLowerCase()}`;
    const workspace=async()=> (await service.db(url,key,`diagnosis_workspaces?user_id=eq.${user.id}&workspace_key=eq.${encodeURIComponent(workspaceKey)}&select=data,updated_at&limit=1`))[0]||{data:{},updated_at:null};
    if(req.method==='GET'){
      const [grant,policy,saved,document]=await Promise.all([service.access(url,key,user.id),service.rules(url,key),workspace(),catalog.load(url,key)]);
      const solutions=Object.fromEntries([...catalog.pointMap(document.sections)].filter(([id])=>Object.hasOwn(service.grantedSolutions(grant),id)));
      return send(res,200,{...grant,rules:policy,workspace:saved,solutions,catalog_revision:document.revision});
    }
    if(input.action==='unlock'){
      if(!service.points.has(input.point_id))return send(res,400,{error:'Solução não encontrada.'});
      const grant=await service.access(url,key,user.id,input.point_id,input.consume_free===true);
      const document=grant.allowed?await catalog.load(url,key):null;
      return send(res,grant.allowed?200:402,{...grant,solution:grant.allowed?catalog.pointMap(document.sections).get(input.point_id):null});
    }
    if(input.action==='save'){
      const data={...service.validatePointData(input.point_id,input.data),updated_at:new Date().toISOString()};
      const saved=await service.db(url,key,'rpc/diagnosis_save_point',{method:'POST',body:JSON.stringify({p_user_id:user.id,p_company_id:companyId,p_niche:niche,p_point_id:input.point_id,p_data:data})});
      return send(res,200,{saved:true,workspace:saved});
    }
    if(input.action==='report'){
      const [grant,saved,document]=await Promise.all([service.access(url,key,user.id),workspace(),catalog.load(url,key)]);
      const solutions=Object.fromEntries([...catalog.pointMap(document.sections)].filter(([id])=>Object.hasOwn(service.grantedSolutions(grant),id)));
      const clientId=input.report_id||crypto.randomUUID();if(!uuid.test(clientId))return send(res,400,{error:'Identificador de relatório inválido.'});
      const row={user_id:user.id,company_id:companyId,client_id:clientId,name:'Relatório de Evolução · '+niche,status:'Salvo',
        meta:{type:'evolution',owner_id:user.id,workspace_key:workspaceKey,niche,generated_at:new Date().toISOString(),data:saved.data,solutions,catalog:catalog.publicSections(document.sections),catalog_revision:document.revision},created_at:new Date().toISOString()};
      const reports=await service.db(url,key,'user_reports?on_conflict=user_id,client_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify(row)});
      if(reports?.length!==1)throw new Error('Falha ao confirmar relatório.');
      return send(res,200,{report:reports[0]});
    }
    return send(res,400,{error:'Ação não reconhecida.'});
  }catch(error){
    console.error('[MIV diagnoses]',JSON.stringify({action:String((req.method==='GET'?req.query:req.body)?.action||'').slice(0,60),status:error.status||503,name:error.name,code:error.code||null,stage:error.stage||null}));
    const market=/^(market-report-|consultation-|tool-)/.test((req.method==='GET'?req.query:req.body)?.action||'');
    const message=String((req.method==='GET'?req.query:req.body)?.action||'').startsWith('tool-')?error.publicMessage||([400,402,403,404,409,422,429].includes(error.status)?error.message:'Não foi possível concluir esta operação. Confira a conexão e tente novamente.'):market&&error.publicMessage?error.publicMessage:[400,402,404,409,422,429].includes(error.status)?error.message:market?((req.method==='GET'?req.query:req.body)?.action?.startsWith('consultation-')?'Não foi possível concluir ou salvar esta orientação agora. Suas respostas foram preservadas. Tente novamente em instantes.':'Não foi possível carregar ou salvar o relatório de mercado agora. Tente novamente em alguns minutos.'):'Não foi possível acessar suas análises agora. Suas respostas locais foram preservadas. Tente novamente.';
    return send(res,error.status||503,{error:message,...(market?{stage:error.stage||null,refunded:error.refunded===true}:{} )});
  }
};
