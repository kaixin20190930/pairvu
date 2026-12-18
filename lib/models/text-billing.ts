import { gpt6Specs } from "./openai-gpt6";
const sol = gpt6Specs["gpt-6-2-sol"];
export const billingChecked='2026-12-12';
export const tokenFields=['uncachedInput','cacheRead','cacheWrite30m','cacheWrite12h','output'] as const;
export type TokenField=typeof tokenFields[number];
export type TextUsage=Record<TokenField,number>;
export type TextMode='Standard'|'Fast'|'Batch';
export const textBilling={
 astra:{name:'GPT-6.3 Astra',url:'https://developers.openai.com/api/docs/models/gpt-6.3-astra',short:[8,.4,10,20,40],long:[16,.8,20,40,60]},
 sol:{name:sol.name,url:`https://developers.openai.com/api/docs/models/${sol.id}`,
   short:[sol.input,sol.cached,sol.write30,sol.write12,sol.output],
   long:[sol.input*2,sol.cached*2,sol.write30*2,sol.write12*2,sol.output*1.5]},
} as const;
export function calculateTextCost(usage:TextUsage,mode:TextMode){
 if(!['Standard','Fast','Batch'].includes(mode))throw Error('Choose Standard, Fast or Batch.');
 for(const field of tokenFields)if(!Number.isSafeInteger(usage[field])||usage[field]<0)throw Error('Enter finite nonnegative whole token counts in every field.');
 const input=usage.uncachedInput+usage.cacheRead+usage.cacheWrite30m+usage.cacheWrite12h;
 if(input>922000)throw Error('Total input must not exceed 922,000 tokens.');
 if(usage.output>128000)throw Error('Billed output must not exceed 128,000 tokens.');
 const long=input>272000,multiplier=mode==='Fast'?2:mode==='Batch'?.5:1;
 return {input,long,mode,models:Object.values(textBilling).map(model=>{const rates=long?model.long:model.short;const lines=tokenFields.map((field,i)=>({field,tokens:usage[field],rate:rates[i]*multiplier,subtotal:usage[field]*rates[i]*multiplier/1e6}));return {name:model.name,url:model.url,lines,total:lines.reduce((sum,line)=>sum+line.subtotal,0)};})};
}
export function money(value:number){return value.toFixed(12).replace(/0+$/,'').replace(/\.$/,'')||'0';}
