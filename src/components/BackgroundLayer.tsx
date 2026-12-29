import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Project, BackgroundBox } from '@/data/projects';
import styles from './BackgroundLayer.module.css';
import Image from 'next/image';

type Changes = Map<string, BackgroundBox | null>;
const clamp = (n: number, max: number) => Math.max(0, Math.min(n, max));

export function useBackground(projects: Project[], enabled: boolean, refresh: () => Promise<void>) {
  const [draft, setDraft] = useState<Changes | null>(null);
  const [selected, select] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const layer = useRef<HTMLDivElement>(null);
  const gesture = useRef<{id:string; pointer:number; x:number; y:number; box:BackgroundBox; resize:boolean} | null>(null);
  const editing = enabled && draft !== null;
  const candidates = projects.filter(p => p.background || (p.hasDetailLink === false && p.imageUrl && (!p.type || p.type === 'project')));
  const current = candidates.find(p => p.id === selected);
  const boxFor = (p: Project) => editing && draft?.has(p.id) ? draft.get(p.id) : p.background;
  const active = current && boxFor(current);

  useEffect(() => {
    const mobile = matchMedia('(max-width: 768px)');
    const close = () => { if (!enabled || mobile.matches) setDraft(null); };
    close();
    mobile.addEventListener('change', close);
    return () => mobile.removeEventListener('change', close);
  }, [enabled]);

  function change(id:string, value:BackgroundBox | null) {
    setDraft(prev => prev && new Map(prev).set(id, value));
  }

  async function save() {
    if (!draft || busy) return;
    setBusy(true);
    setMessage('');
    const remaining = new Map(draft);
    try {
      for (const [id, background] of draft) {
        const response = await fetch('/api/projects', {
          method:'PATCH', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({id, background})
        });
        if (!response.ok) throw Error();
        remaining.delete(id);
      }
      await refresh();
      setDraft(null);
    } catch {
      await refresh();
      setDraft(remaining);
      setMessage('일부 저장 실패 · 남은 변경을 다시 저장하세요.');
    } finally { setBusy(false); }
  }

  function place(p:Project) {
    const el = layer.current;
    if (!el) return;
    const w = Math.min(.9, (p.cardWidth || 180) / el.clientWidth);
    const h = Math.min(.95, (p.cardHeight || 180) / el.clientHeight);
    const y = (innerHeight / 2 - el.getBoundingClientRect().top) / el.clientHeight;
    change(p.id, {x:(1-w)/2, y:clamp(y-h/2,1-h), w,h});
  }

  function move(e:PointerEvent) {
    const g = gesture.current, el = layer.current;
    if (!g || !el || g.pointer !== e.pointerId || busy) return;
    const {x,y,w,h} = g.box;
    const dx = (e.clientX-g.x)/el.clientWidth, dy = (e.clientY-g.y)/el.clientHeight;
    if (g.resize) {
      const factor = Math.min((1-x)/w,(1-y)/h,Math.max(32/(w*el.clientWidth),
        1+(Math.abs(dx/w)>Math.abs(dy/h)?dx/w:dy/h)));
      change(g.id,{x,y,w:w*factor,h:h*factor});
    } else change(g.id,{x:clamp(x+dx,1-w), y:clamp(y+dy,1-h),w,h});
  }

  const artwork = <div ref={layer} className={styles.layer} aria-hidden={!editing}>
    {candidates.map(p => {
      const box = boxFor(p);
      if (!box || (!enabled && (p.isVisible === false || p.isVisible === 'private'))) return null;
      return <div key={p.id} data-art={p.id} className={styles.art}
        data-selected={editing && selected === p.id}
        style={{left:box.x*100+'%', top:box.y*100+'%', width:box.w*100+'%', height:box.h*100+'%',pointerEvents:editing && !busy?'auto':'none'}}
        onPointerDown={e=>{
          if (!editing || busy || e.button !== 0 || !e.isPrimary) return;
          e.preventDefault();
          select(p.id);
          e.currentTarget.setPointerCapture(e.pointerId);
          gesture.current={id:p.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,box,resize:(e.target as HTMLElement).hasAttribute('data-resize')};
        }} onPointerMove={move} onLostPointerCapture={()=>{gesture.current=null}}>
        <Image src={p.imageUrl} alt="" fill sizes={Math.ceil(box.w*100)+'vw'} draggable={false} style={{objectFit:'contain'}} />
        {editing && <span data-resize title="드래그하여 크기 조절" />}
      </div>;
    })}
  </div>;

  const toolbar = enabled && <aside className={styles.toolbar} aria-label="배경 레이어">
    {!editing ? <button onClick={()=>{
      setMessage(''); setDraft(new Map());
      select((candidates.find(p=>p.background) || candidates.find(p=>!p.showId && !p.showTitle) || candidates[0])?.id || '');
    }}>배경 편집</button> : <>
      <strong>배경 편집</strong>
      <select aria-label="그림 카드" disabled={busy} value={selected} onChange={e=>{
        const id=e.target.value;
        select(id);
        Array.from(layer.current?.children || []).find(el=>el.getAttribute('data-art')===id)?.scrollIntoView({block:'center'});
      }}>
        {!candidates.length && <option value="">상세 링크를 끈 그림 카드가 필요합니다</option>}
        {candidates.map(p=><option key={p.id} value={p.id}>{boxFor(p)?'배경':'그리드'} · {p.id}</option>)}
      </select>
      {current && <button disabled={busy} onClick={()=>active?change(current.id,null):place(current)}>{active?'그리드로 복귀':'배경으로 이동'}</button>}
      <button disabled={busy} onClick={()=>setDraft(null)}>취소</button>
      <button className={styles.save} disabled={busy || !draft?.size} onClick={save}>{busy?'저장 중…':'저장'}</button>
      {message && <span role="alert">{message}</span>}
    </>}
  </aside>;
  return {editing, artwork, toolbar, boxFor};
}
