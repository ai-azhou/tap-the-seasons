// 把一张张小图拼成几张大图（在显卡里拼，不重新压缩），然后开演。
const pics=Object.fromEntries(await Promise.all(decoding));
{
 const K=gl.capabilities.maxTextureSize<6144?.5:QUALITY.atlas;
 const sheet=(n,m,size,list,frag,clear=[0,0,0,0],mip=true,tall=1)=>{
  const px=round(size*K),rt=new T.WebGLRenderTarget(px*n,round(px*m*tall),{depthBuffer:false,generateMipmaps:mip,minFilter:mip?T.LinearMipmapLinearFilter:T.LinearFilter,magFilter:T.LinearFilter}),s=new T.Scene(),cam=new T.OrthographicCamera(0,n,m,0,0,1),junk=[];
  list.forEach((name,i)=>{
   if(!name||!pics[[].concat(name)[0]])return;
   // 用户的图把颜色和透明度分两张存，边缘才不会发白发黑
   let code=frag;if(typeof name==='string'&&pics[name+'_a']){name=[name,name+'_a'];code='gl_FragColor=vec4(texture2D(t0,at).rgb,texture2D(t1,at).r);'}
   const u={};[].concat(name).forEach((k,j)=>{const t=new T.Texture(pics[k]);t.flipY=false;const same=pics[k].naturalWidth===px&&pics[k].naturalHeight===px;t.generateMipmaps=!same;t.minFilter=same?T.NearestFilter:T.LinearMipmapLinearFilter;t.magFilter=same?T.NearestFilter:T.LinearFilter;t.needsUpdate=true;u['t'+j]={value:t};junk.push(t)});
   const q=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D t0,t1;varying vec2 at;void main(){'+code+'}',depthTest:false,depthWrite:false,side:T.DoubleSide}));
   q.position.set(i%n+.5,floor(i/n)+.5,0);s.add(q);junk.push(q.material,q.geometry)
  });
  gl.setRenderTarget(rt);gl.setClearColor(new T.Color().setRGB(clear[0],clear[1],clear[2],T.LinearSRGBColorSpace),clear[3]);gl.clear();gl.render(s,cam);gl.setRenderTarget(null);gl.setClearColor(0,0);for(const j of junk)j.dispose();return rt.texture
 };
 const copy='gl_FragColor=texture2D(t0,at);';
 U.woodMap.value=sheet(3,3,1664,['bark','deck','roof','ground','hull','snow','wall_front','wall_gable','wall_back'],copy,[0,0,0,1]);
 U.normalMap.value=sheet(3,3,1024,['bark_n','','roof_n','ground_n','','','wall_front_n','wall_gable_n','wall_back_n'],copy,[.50196,.50196,1,1]);
 U.silkMap.value=sheet(4,4,1280,['blossom','twig_spring','twig_summer','twig_autumn','twig_winter','fallen','lily','plants','stones','railing','fur','teaset','lantern','blossom_n'],copy);
 const plates=KIT.plates?.list||[];
 U.repaintMap.value=sheet(3,2,plates.length?2048:4,plates.map(n=>n&&[n,n+'_z']),'gl_FragColor=vec4(texture2D(t0,at).rgb,texture2D(t1,at).r);');
 U.confidenceMap.value=sheet(3,2,plates.length?1024:4,plates.map(n=>n&&n+'_z'),'gl_FragColor=vec4(texture2D(t0,at).g);');
 const plain=k=>{const t=new T.Texture(pics[k]);t.flipY=false;t.needsUpdate=true;return t};
 U.wakeMap.value=plain('flow');U.moonMap.value=plain('moon');
 readyFigures(k=>pics[k+'_a']?sheet(1,1,pics[k].naturalWidth/K,[k],copy,[0,0,0,0],true,pics[k].naturalHeight/pics[k].naturalWidth):(t=>{t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t})(plain(k)));readyModels(pics);
 const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;U.skinMap.value=white;for(const o of order)if(!o.skin)o.skin=null
}
addEventListener('resize',sizing);sizing();draw(0);window.renderReady=performance.now();
requestAnimationFrame(()=>document.getElementById('opening')?.remove());
