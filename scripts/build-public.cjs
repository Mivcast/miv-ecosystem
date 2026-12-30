const fs=require('node:fs');
const path=require('node:path');

const publicFiles=['department-catalog.js','strategy-pilot.js','strategy-pilot.css','appearance.js','appearance.css','site-pages.js','site-pages.css','business-tools-data.js','business-tools-math.js','business-tools.js','business-tools.css','business-calendar.js','tool-page.html','tool-page.js','card-analysis-flow.js','consultation-report.js','consultation-report.css','card-analysis-config.js','company-switcher.js','weekly-cards.js','analysis-history.js','company-information-config.js','company-information.js','company-information.css','department-check-data.js','department-check.js','department-check.css','card-context.js','market-report.js','market-report.css','card-consultation.js','card-consultation.css','navigation-totals.js','admin-navigation-totals.js','department-data.js','department-journey.js','department-journey.css','admin-departments.js','home-hub.js','home-hub.css','home-hub-config.js','admin-home.js','index.html','homepage-v15.css','admin-leads.js','homepage-v14.css','homepage-v14.js','asset-index.js','quick-diagnosis.js','acquisition.css','prototype-entry.css','commerce.css','commerce-client.js','admin-products.js','admin.html','styles.css','evolution.css','app.js','admin-commerce.js','commercial-rules.js','library-reform.js','evolution-data.js','diagnosis-official.js','diagnosis-guidance.js','diagnosis-access.js','evolution.js','analytics.js','admin-analytics.js','analytics.css','legal.html','legal-config.js','legal-documents.js','legal.css','privacy.js','admin-privacy.js','admin-security.js','niche-catalog.js','niche-profile.js','diagnosis-edition.js','catalog-client.js','question-finder.js','admin-catalog.js','catalog.css'];
const media=/\.(png|jpe?g|webp|gif|svg|ico|avif|mp4|webm|mp3|wav|woff2?|ttf|pdf)$/i;
function buildPublic(root=path.resolve(__dirname,'..')){
 root=path.resolve(root);
 const output=path.join(root,'public'),marker=path.join(output,'.miv-generated');
 if(fs.existsSync(output)){
  if(fs.lstatSync(output).isSymbolicLink()||!fs.existsSync(marker))throw new Error('Refusing to replace an unowned public directory');
  // Only replace this build's marked, fixed output directory, never the source tree.
  fs.rmSync(output,{recursive:true});
 }
 fs.mkdirSync(output,{recursive:true});
 fs.writeFileSync(marker,'MIV generated public assets\n');
 for(const file of publicFiles)fs.copyFileSync(path.join(root,file),path.join(output,file));
 const assets=path.join(root,'assets');
 if(fs.existsSync(assets))fs.cpSync(assets,path.join(output,'assets'),{recursive:true,filter(source){
  const stat=fs.lstatSync(source);
  if(stat.isSymbolicLink())throw new Error('Symlinks are not allowed in public assets');
  if(path.basename(source).startsWith('.'))return false;
  return stat.isDirectory()||media.test(source);
 }});
 return output;
}
if(require.main===module)console.log('Public frontend built at '+buildPublic());
module.exports={buildPublic,publicFiles};
