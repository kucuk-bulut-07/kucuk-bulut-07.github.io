/* Gerçek zamanlı mavi gökyüzü: kümülüsler ve altta bulut denizi. */
function programYap(g, vs, fs) {
  const p = g.createProgram();
  for (const [tur, kod] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) {
    const s = g.createShader(tur); g.shaderSource(s, kod); g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(s));
    g.attachShader(p, s);
  }
  g.linkProgram(p); g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const a = g.getAttribLocation(p, "a"); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
  return p;
}
const gk = $("gok").getContext("webgl");
let gokCiz = () => {};
if (gk) {
  const p = programYap(gk, `attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}`, `
  precision highp float;
  uniform vec2 coz; uniform float yol, zaman, koyu, egim;
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float s=0., g=.5; for(int i=0;i<4;i++){ s+=g*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; g*=.5; } return s; }
  float fbm3(vec2 p){ float s=0., g=.5; for(int i=0;i<3;i++){ s+=g*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; g*=.5; } return s; }
  float kume(vec2 q){ return fbm(q+fbm3(q*2.1)*.75); }
  void main(){
    vec2 u=(gl_FragCoord.xy-.5*coz)/coz.y;
    float c=cos(egim), s=sin(egim); u=mat2(c,-s,s,c)*u;
    float ufuk=-.13, y=u.y-ufuk;
    vec3 ufukR=vec3(.76,.88,.98);
    vec3 renk=mix(ufukR, vec3(.37,.66,.95), smoothstep(0.,.24,y));
    renk=mix(renk, vec3(.07,.28,.66), smoothstep(.18,.68,y));
    float gd=length(u-vec2(.19,.40));
    renk+=(vec3(1.,.97,.88)*smoothstep(.03,.022,gd)+vec3(1.,.93,.75)*(.006/(gd+.02)))*(1.-smoothstep(.12,.42,koyu)); // gök kararınca güneş tamamen söner (ay lekesi kalmasın)
    // uzak ince bulutlar
    vec2 yp=vec2(u.x*1.6/(y+.24), 1.3/(y+.24)+yol*.04);
    float ince=smoothstep(.5,.8,fbm(yp*vec2(1.,1.7)));
    renk=mix(renk, vec3(.93,.96,1.), ince*smoothstep(.02,.12,y)*.6);
    // yakın kümülüsler
    for(int k=0;k<2;k++){
      float f=float(k);
      vec2 q=u*vec2(2.1+f*.9,3.3+f*1.1)+vec2(yol*(.09+f*.05)+f*7.3, f*3.1);
      float m=kume(q), ust=kume(q+vec2(.07,.17));
      float ort=smoothstep(.57,.7,m)*smoothstep(.01,.1,y)*(1.-smoothstep(.36+f*.08,.6,y+f*.05));
      float isik=clamp((m-ust)*4.5+.55,0.,1.);
      vec3 b=mix(vec3(.58,.68,.84), vec3(1.,.99,.97), isik);
      renk=mix(renk, b, ort*(.95-f*.15));
    }
    if(y<0.){
      float d=.16/(-y+.012);
      vec2 b=vec2(u.x*d*3.2, d*2.4+yol);
      vec2 w=vec2(fbm3(b*.5)*1.3);
      float m=fbm(b+w);
      float isik=clamp((m-fbm3(b+vec2(-.06,.22)+w))*3.4+.4,0.,1.);
      vec3 bulut=mix(vec3(.30,.48,.74), vec3(.72,.82,.95), smoothstep(.3,.6,m));
      bulut=mix(bulut, vec3(1.,.99,.98), isik*smoothstep(.4,.72,m));
      renk=mix(ufukR, bulut, smoothstep(0.,.15,-y));
    }
    renk=mix(renk, renk*vec3(.2,.34,.66), koyu);
    renk*=1.-.2*dot(u*vec2(1.1,.8),u*vec2(1.1,.8));
    gl_FragColor=vec4(renk+(h(gl_FragCoord.xy+zaman)-.5)/220.,1.);
  }`);
  const U = (a) => gk.getUniformLocation(p, a);
  const uc = U("coz"), uy = U("yol"), uz = U("zaman"), uk = U("koyu"), ue = U("egim");
  gokCiz = (yol, zaman, koyu, egim) => {
    gk.viewport(0, 0, gk.canvas.width, gk.canvas.height);
    gk.uniform2f(uc, gk.canvas.width, gk.canvas.height); gk.uniform1f(uy, yol); gk.uniform1f(uz, zaman); gk.uniform1f(uk, koyu); gk.uniform1f(ue, egim);
    gk.drawArrays(gk.TRIANGLES, 0, 3);
  };
}
