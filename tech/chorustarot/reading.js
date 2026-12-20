import {Stage as S} from "./settings.js";
import {BeginLoadout} from "./deck.js";
import {prepare,spread,clear,reveal,outro,loadoutAnim} from "./film.js";

// A refresh restores only a committed tableau, never an in-flight animation.
export class Reading {
  constructor(key) {
    this.storageKey="chorus.reading.v2."+key;
    this.stage=S.LOADING;
  }
  cancel() {
    this.job?.abort();
    this.job=new AbortController();
    return this.job.signal;
  }
  commit(stage) {
    if(stage>=S.OUTRO) {
      this.names=[];
      this.images=[];
      this.cards=[];
      clear();
    }
    localStorage.setItem(this.storageKey,JSON.stringify({stage,names:this.names,dealt:stage===S.DEALT}));
    this.stage=stage;
  }
  async load(restore=false,opening) {
    const signal=this.cancel();
    clear();
    this.stage=S.LOADING;
    try {
      const saved=restore && JSON.parse(localStorage.getItem(this.storageKey));
      // Older versions also saved an automatic deal before New Reading.
      if(!opening && (!saved || (saved.stage===S.DEALT && !saved.dealt))) {
        this.commit(S.HIDDEN);
        return;
      }
      if(saved && [S.OUTRO,S.ENDED,S.HIDDEN].includes(saved.stage)) {
        this.commit(saved.stage);
        return;
      }
      if(!restore) localStorage.removeItem(this.storageKey);
      const count=saved ? saved.stage : S.DEALT;
      if(![0,1,2,3].includes(count)) throw Error();
      const [deck]=await Promise.all([BeginLoadout(saved?.names,signal),prepare(signal)]);
      signal.throwIfAborted();
      this.names=deck.names;
      this.images=deck.images;
      this.cards=spread(this.images,count);
      if(opening) {
        this.stage=S.RUNNING;
        await loadoutAnim(this.cards,opening,signal);
        signal.throwIfAborted();
      }
      this.commit(count);
    } catch(e) {
      if(!signal.aborted) {
        clear();
        this.stage=e.message==="deck" ? S.INVALID : S.ERROR;
      }
    }
  }
  async run(action,timings) {
    if(action==="deal") return this.load(false,timings);
    if(action==="reset") return this.load();
    const from=this.stage;
    if(action==="go" && from>S.OUTRO) return;
    const signal=this.cancel();
    try {
      if(action==="hide") return this.commit(S.HIDDEN);
      if(from===S.OUTRO) return this.commit(S.ENDED);
      this.stage=S.RUNNING;
      if(from===S.THREE) await outro(this.cards,timings,signal);
      else await reveal(this.cards,this.images,from,timings,signal);
      signal.throwIfAborted();
      this.commit(from+1);
    } catch {
      if(!signal.aborted) { clear(); this.stage=S.ERROR; }
    }
  }
}
