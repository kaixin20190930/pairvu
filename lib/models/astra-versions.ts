// Enable only after the production GPT-6.3 Astra profile has returned HTTP 200.
export const astra63InboundEnabled = false;
export const astraVersions: Record<string,{family:string;version:number;label:string}> = {
 'gpt-6-3-astra':{family:'astra',version:6.3,label:'Latest'},
 'gpt-6-2-astra':{family:'astra',version:6.2,label:'Current'},
 'gpt-6-astra':{family:'astra',version:6,label:'Previous'},
};
