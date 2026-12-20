/* Establish the phone layout viewport before widgets and third-party scripts.
   Use the physical screen CSS-pixel width rather than relying only on
   device-width, while leaving user pinch zoom unrestricted. */
(() => {
 const touch=navigator.maxTouchPoints>0;
 const phone=/iPhone|iPod/i.test(navigator.userAgent)||(touch&&Math.min(screen.width,screen.height)<=600);
 if(!phone)return;
 const meta=document.querySelector('meta[name="viewport"]');if(!meta)return;
 function update(){
  const w=Number(screen.width),h=Number(screen.height);if(!w||!h)return;
  const angle=typeof window.orientation==='number'?window.orientation:null;
  const type=screen.orientation?.type;
  const landscape=angle!==null?Math.abs(angle)===90:type?type.startsWith('landscape'):w>h;
  const width=landscape?Math.max(w,h):Math.min(w,h);
  const content=`width=${width}, initial-scale=1, viewport-fit=cover, shrink-to-fit=no`;
  if(meta.content!==content)meta.content=content;
 }
 update();
 // A keyboard resize or a user pinch must not reset the chosen zoom level.
 window.addEventListener('orientationchange',()=>requestAnimationFrame(()=>requestAnimationFrame(update)));
 screen.orientation?.addEventListener('change',update);
})();
