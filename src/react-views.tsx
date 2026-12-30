import { createElement, Fragment, type ReactNode, type CSSProperties } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";

// React owns the dynamic form/list subtrees during the incremental conversion
// of the retained view templates. No executable HTML or eval is used.
const roots = new Map<Element, Root>();
let actions: Record<string, (...args: any[]) => any> = {};
let version = 0;
export function configureViews(next: typeof actions) { actions = next; }
function invoke(source: string, element: Element) {
  const clear = /^\$\('([\w-]+)'\)\.innerHTML=''$/.exec(source);
  if (clear) { const el=document.getElementById(clear[1]); if(el) renderView(el, ""); return; }
  const close = /^document\.getElementById\('([\w-]+)'\)\.remove\(\)$/.exec(source);
  if (close) { document.getElementById(close[1])?.remove(); return; }
  const call = /^(\w+)\((.*)\)$/.exec(source);
  if (!call || !Object.prototype.hasOwnProperty.call(actions,call[1])) throw Error("Unknown UI action");
  const args: unknown[]=[];
  const tokens=call[2].match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|[^,\s]+/g)||[];
  for (const token of tokens) {
    if(token==="this") args.push(element);
    else if(/^[-\d.]+$/.test(token)) args.push(Number(token));
    else if(token==="true"||token==="false") args.push(token==="true");
    else if(token.startsWith("'")) args.push(token.slice(1,-1).replace(/\\(['\\])/g,"$1"));
    else if(token.startsWith('"')) args.push(JSON.parse(token));
    else throw Error("Invalid UI argument");
  }
  return actions[call[1]](...args);
}
const aliases: Record<string,string> = {class:"className",for:"htmlFor",readonly:"readOnly",tabindex:"tabIndex",inputmode:"inputMode",colspan:"colSpan",rowspan:"rowSpan",maxlength:"maxLength",autocomplete:"autoComplete",autofocus:"autoFocus"};
const voidTags=new Set(["input","img","br","hr","source","wbr","meta","link"]);
function convert(node: Node, key: number): ReactNode {
  if(node.nodeType===Node.TEXT_NODE) return node.textContent;
  if(!(node instanceof Element)) return null;
  const tag=node.tagName.toLowerCase();
  if(["script","iframe","object","embed"].includes(tag)) return null;
  const props:Record<string,any>={key};
  for(const attr of node.attributes) {
    if(attr.name.startsWith("on")) {
      const eventName=({onclick:"onClick",onchange:"onChange",oninput:"onInput"} as Record<string,string>)[attr.name];
      if(eventName) props[eventName]=(event: React.SyntheticEvent<Element>)=>invoke(attr.value,event.currentTarget);
      if(attr.name==="onclick") props["data-action"]=attr.value;
      continue;
    }
    if(attr.name==="style") {
      const style:CSSProperties={};
      const declaration=(node as HTMLElement).style;
      for(let i=0;i<declaration.length;i++) {
        const name=declaration.item(i), key=name.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
        (style as Record<string,string>)[key]=declaration.getPropertyValue(name);
      }
      props.style=style;continue;
    }
    if(attr.name==="selected") continue;
    if(["readonly","disabled","multiple","required","checked","autofocus"].includes(attr.name)) { props[aliases[attr.name]||attr.name]=true;continue; }
    if(attr.name==="value" && tag==="input") props.defaultValue=attr.value;
    else props[aliases[attr.name]||attr.name]=attr.value;
  }
  if(tag==="select") {
    const selected=node.querySelector("option[selected]");
    if(selected) props.defaultValue=selected.getAttribute("value")||selected.textContent;
  }
  if(voidTags.has(tag)) return createElement(tag,props);
  return createElement(tag,props,...Array.from(node.childNodes,convert));
}
export function renderView(element: Element, html: string) {
  const template=document.createElement("template");
  template.innerHTML=html;
  let root=roots.get(element);
  if(!root) {root=createRoot(element);roots.set(element,root);}
  const content=Array.from(template.content.childNodes,convert);
  flushSync(()=>root!.render(createElement(Fragment,{key:++version},...content)));
  // Disposed editors must not retain detached React roots.
  queueMicrotask(()=>{
    for(const [host,instance] of roots) if(!host.isConnected) {instance.unmount();roots.delete(host);}
  });
}
export function disposeViews() { for(const root of roots.values()) root.unmount(); roots.clear(); }
