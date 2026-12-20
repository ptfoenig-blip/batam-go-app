"use client";
import {useId,useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {createPortal} from "react-dom";

export const cabuciEmoji = [
  "😊","😍","🤩","😄","😉","🥳","👍","🙏",
  "🤝","❤️","🔥","⭐","✨","⚡","💯","✅",
  "📍","📦","🚚","💰","🏷️","🎁","🛒","📣",
  "📱","💻","🏠","🚗","🛵","🔧","👕","📷"
] as const;

type Field=HTMLInputElement|HTMLTextAreaElement;
export function EmojiField({children,label,locked=false,onOpen}:{
  children:ReactNode;label:string;locked?:boolean;onOpen?:()=>void
}){
  const root=useRef<HTMLSpanElement>(null);
  const panel=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const id=useId();
  const [open,show]=useState(false);
  const [warning,warn]=useState(false);
  const [disabled,disable]=useState(false);
  const field=()=>root.current?.querySelector<Field>("input,textarea");
  useLayoutEffect(()=>{
    const el=field();
    const blocked=locked||!el||el.readOnly||el.matches(":disabled");
    disable(blocked);
    if(blocked)show(false);
  });
  useLayoutEffect(()=>{
    if(!open)return;
    function position(){
      const node=panel.current, button=trigger.current;
      if(!node||!button)return;
      const box=button.getBoundingClientRect(),v=window.visualViewport;
      const x=v?.offsetLeft??0,y=v?.offsetTop??0;
      const bottom=y+(v?.height??innerHeight);
      const above=box.top-y-12,below=bottom-box.bottom-12;
      const up=above>below;
      node.style.maxHeight=Math.max(60,up?above:below)+"px";
      node.style.left=Math.max(x+6,Math.min(box.right-node.offsetWidth,x+(v?.width??innerWidth)-node.offsetWidth-6))+"px";
      node.style.top=Math.max(y+6,up?box.top-node.offsetHeight-5:box.bottom+5)+"px";
    }
    position();
    panel.current?.querySelector('button')?.focus({preventScroll:true});
    const outside=(e:Event)=>{
      if(!panel.current?.contains(e.target as Node)&&!trigger.current?.contains(e.target as Node))show(false);
    };
    const escape=(e:KeyboardEvent)=>{
      if(e.key==="Escape"){e.preventDefault();e.stopPropagation();show(false);trigger.current?.focus();}
    };
    document.addEventListener("pointerdown",outside,true);
    document.addEventListener("focusin",outside,true);
    window.addEventListener("keydown",escape,true);
    window.addEventListener("scroll",position,true);
    window.addEventListener("resize",position);
    window.visualViewport?.addEventListener("resize",position);
    window.visualViewport?.addEventListener("scroll",position);
    return ()=>{
      document.removeEventListener("pointerdown",outside,true);
      document.removeEventListener("focusin",outside,true);
      window.removeEventListener("keydown",escape,true);
      window.removeEventListener("scroll",position,true);
      window.removeEventListener("resize",position);
      window.visualViewport?.removeEventListener("resize",position);
      window.visualViewport?.removeEventListener("scroll",position);
    };
  },[open,warning]);
  function insert(icon:string){
    const el=field();
    if(!el||locked||el.readOnly||el.matches(":disabled"))return;
    const start=el.selectionStart??el.value.length,end=el.selectionEnd??start;
    if(el.maxLength>=0&&el.value.length-end+start+icon.length>el.maxLength){warn(true);return;}
    // Keep the original React change handler, including validation and typing state.
    el.setRangeText(icon,start,end,"end");
    el.dispatchEvent(new Event("input",{bubbles:true}));
    show(false);
    if(el.isConnected){
      el.focus({preventScroll:true});
      el.setSelectionRange(start+icon.length,start+icon.length);
    }
  }
  return <span className="[&>input]:min-w-0 [&>textarea]:min-w-0" ref={root} style={{display:"flex",flex:"1 1 auto",alignItems:"center",gap:3,minWidth:0,maxWidth:"100%"}}>
    {children}
    {!disabled&&<button type="button" ref={trigger} aria-label={"Emoji untuk "+label}
      aria-expanded={open} aria-controls={open?id:undefined}
      style={{display:"grid",placeItems:"center",flex:"0 0 36px",height:38,padding:0,borderRadius:12,color:"#03678a",background:"#edf9ff",border:"none"}}
      onClick={()=>{if(!open)onOpen?.();warn(false);show(!open);}}>
      <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="12" r="9.5"/><path d="M8.5 9.5h.1m6.8 0h.1M8 14q4 5 8 0"/>
      </svg>
    </button>}
    {open&&createPortal(<div id={id} ref={panel} role="group" aria-label={"Pilih emoji "+label}
      onClick={e=>{e.stopPropagation();e.preventDefault();}}
      style={{position:"fixed",zIndex:2147483646,boxSizing:"border-box",width:"min(336px, 96vw)",padding:6,background:"white",border:"1px solid #cbe5f3",borderRadius:16,boxShadow:"0 6px 26px #12365433",overflowY:"auto",overscrollBehavior:"contain"}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(38px,1fr))"}}>
        {cabuciEmoji.map(icon=><button key={icon} type="button" style={{fontSize:21,height:40,padding:0,borderRadius:10}} className="hover:bg-sky-50" onClick={()=>insert(icon)}>{icon}</button>)}
      </div>
      {warning&&<p role="alert" style={{fontSize:13,color:"#a31b23"}}>Persingkat teks untuk menambah emoji.</p>}
    </div>,root.current?.closest('dialog,[role="dialog"]')??document.body)}
  </span>;
}
