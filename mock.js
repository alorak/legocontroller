/* Önizleme amaçlı sahte Web Bluetooth — yalnızca preview.html yükler. */
(function(){
  const LWP3 = '00001623-1212-efde-1623-785feabcd123';
  const PORTS = {
    spike_prime:[[0,48],[1,49],[2,0x3D],[3,0x3E],[4,0x3F]],
    spike_essential:[[0,65],[1,0x3D]],
    technic_hub:[[0,46],[1,47],[2,75]],
    city_hub:[[0,1],[1,2]],
    boost_move_hub:[[0,39],[1,39],[2,37],[3,38]],
    remote_controller:[[0,55],[1,55]],
  };
  let seq = 0;
  class Char extends EventTarget{
    constructor(dev){ super(); this.dev = dev; this.value = null; }
    async writeValueWithoutResponse(){ }
    async writeValue(){ }
    emit(arr){ this.value = new DataView(new Uint8Array(arr).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); }
    async startNotifications(){
      const k = this.dev._key;
      if(!this.dev._lwp3) return this;
      setTimeout(()=>{
        this.emit([0x06,0x00,0x01,0x06,0x06,72]);            // battery 72%
        for(const [p,t] of (PORTS[k]||[])) this.emit([0x0F,0x00,0x04,p,0x01,t&255,t>>8,0,0,0,0,0,0,0,0]);
      }, 150);
      return this;
    }
  }
  function makeDevice(type){
    const dev = new EventTarget();
    dev.id = 'mock' + (++seq); dev._key = type.key; dev._lwp3 = !!type.lwp3;
    dev.name = type.lwp3 ? (type.label) : '';
    const ch = new Char(dev);
    const svc = { uuid: dev._lwp3 ? LWP3 : '0000fd02-0000-1000-8000-00805f9b34fb', getCharacteristic: async()=>ch };
    dev.gatt = {
      connected:false,
      connect: async()=>{ dev.gatt.connected = true; return server; },
      disconnect: ()=>{ dev.gatt.connected = false; dev.dispatchEvent(new Event('gattserverdisconnected')); }
    };
    const server = { getPrimaryServices: async()=>[svc], getPrimaryService: async()=>svc };
    return dev;
  }
  let nextType = null;
  window.__mockNext = t => { nextType = t; };
  Object.defineProperty(navigator, 'bluetooth', { value: {
    requestDevice: async()=> makeDevice(nextType)
  }});
  window.addEventListener('load', async ()=>{
    const want = (new URLSearchParams(location.search).get('dev') || 'controller,spike_prime,double_motor,color_sensor,remote_controller').split(',').filter(Boolean);
    await new Promise(r=>setTimeout(r,300));
    for(const k of want){
      const t = DEVICE_TYPES.find(x=>x.key===k); if(!t) continue;
      window.__mockNext(t); await connect(t); await new Promise(r=>setTimeout(r,250));
    }
    const sel = new URLSearchParams(location.search).get('sel');
    if(sel) selectTarget(sel);
    const view = new URLSearchParams(location.search).get('view');
    if(view){ const b = document.querySelector(`[data-view="${view}"]`); if(b) b.click(); }
  });
})();
