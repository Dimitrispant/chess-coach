importScripts('core.js');
const C=Core();
onmessage=e=>postMessage({i:e.data.i,r:C.search(e.data.f,e.data.o)});
