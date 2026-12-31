// Capabilities belong to the harness. A registry can describe models from any provider.
export function capability(spec,registry={}){
  const id=spec?.model||'';
  if(/^(claude-sonnet|gpt-(?:[0-9.]+-)?terra)(?:-|$)/i.test(id))return {size:'medium'};
  if(registry[id])return registry[id];
  if(/^claude-opus(?:-|$)/i.test(id))return {size:'large',family:'claude'};
  if(/^gpt-(?:[0-9.]+-)?(?:astra|sol)(?:-|$)/i.test(id))return {size:'large',family:'gpt'};
  return {};
}
export function requireLarge(spec,role,registry){
  if(!['large','extra-large'].includes(capability(spec,registry).size))throw Error(role+' requires a registered large or extra-large model');
}
// A medium model shows whether a prompt adds value over the bare request. Telling two versions apart needs a larger one.
export function requireExecutor(spec,against,registry){
  const {size}=capability(spec,registry);
  if(against==='bare'?!['medium','large','extra-large'].includes(size):!['large','extra-large'].includes(size))
    throw Error(against==='bare'?'A comparison with the bare request needs a registered medium, large or extra-large executor':
      'A comparison between prompt versions needs a registered large or extra-large executor. Add it to the plan as large');
}
export function requireExecutors({target,large},registry){
  requireExecutor(target,'bare',registry);
  requireExecutor(large??target,'version',registry);
}
export function matchExecutor(expected,actual){
  if(['host','model','effort'].some(k=>!expected[k]||expected[k]!==actual[k]))throw Error('Execution host, model and effort must match');
}
