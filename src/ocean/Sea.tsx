import { useTexture } from '@react-three/drei'
import * as T from 'three'
import { useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Ride } from '../game/session'
const wave = `
uniform float t,p;
float lip(float z){return .55*sin(z*.085+t*.48)+.28*sin(z*.19-t*.7);}
float sizeAt(float z){return p*(3.35+1.35*sin(.056*z-.6*t+.42*sin(.029*z+.36*t))+.57*cos(.107*z+.21*t));}
float breaking(float z){
 float a=clamp((sizeAt(z)-2.8)/1.4,0.,1.)*clamp(.78+.55*sin(.096*z-.86*t),0.,1.);
 return a*a*(3.-2.*a);
}
float water(float x,float z){
 float d=x-lip(z);
 return sizeAt(z)*exp(-(d*d+2.4*max(0.,d))/(d<0.?32.:12.4))+.09*sin(x*1.1+z*.7+t*2.+.58*sin(z*.41))+.035*sin(z*1.7-x*2.+t*3.)+.23*sin(x*.47+z*.15+t*.84)+.08*sin(x*.8-z*.42+t*1.52)+(.39*sin(x*.34+.1*z+.31*t)+.17*sin(x*.81-.42*z+t*1.4)+.11*cos(x*1.22+z*.71+t*.64))*clamp((abs(d)-6.)/7.,0.,1.);
}
varying vec3 wp,N;
varying float foam;
`
const vertex =
  wave +
  `
uniform float tube;
uniform vec3 rider;
vec3 surface(vec2 a){
 float z=a.y+rider.z;
 float x=a.x;
 vec3 result=vec3(0.); if(tube>.5){
 float k=breaking(z);
 float v=lip(z),h=water(v,z),height=sizeAt(z);
 // A pitching, gravity-driven lip. Its back wraps over the crest and
 // blends into the offshore slope rather than ending in an open ribbon.
 float u=clamp(min(x,2.-x),0.,1.);
 float wind=sin(z*1.73+t*2.2)+.48*sin(z*5.3-t*3.6)+.23*sin(z*13.+t*7.);
 float stage=(.025+.975*k)*u;
 float top=h+stage*(3.6-2.8*stage);
 float thickness=(.46+.54*k)*(.94+.2*sin(z*.46-t*.92)+.1*wind);
 float overshoot=pow(max(0.,(stage-.52)/.48),2.);
 float px=v+stage*stage*(10.-5.08*stage);
 float py=top-overshoot*(height+1.03);
 // Match the slope of the sloping face before the lip pitches forward.
 if(x<=1.){
  float join=1.-smoothstep(.0,.47,u);
  float toe=.82*pow(1.-u,5.);
  px+=toe;
  py=mix(py,water(v+toe,z)-.019+u*u*2.,join);
 }
 float rough=pow(u,4.)*(.086+.23*k);
 px+=rough*wind;
 py+=rough*(sin(z*3.7+t*3.)+.61*sin(z*10.6-t*4.));
 if(x>1.){
  float back=1.-u;
  float spread=sqrt(max(.0,1.-u*u))*thickness;
  px+=spread*stage*.93-4.9*back*back;
  py+=spread*(.51+.31*k+.27*stage);
  py=mix(py,water(px,z),smoothstep(.38,1.,back));
 }
 result=vec3(px,py,z); }else{
 float y=water(x,z)-.32*(1.-smoothstep(.0,.68,abs(x-lip(z))));
 vec2 d=vec2(x,z)-rider.xz;
 y+=.07*sin(14.*length(d))*exp(-length(d))*clamp(1.-abs(y-rider.y),0.,1.);
 result=vec3(x,y,z);}return result;
}
void main(){
 vec2 a=position.xy;
 wp=surface(a);
 N=normalize(cross(surface(a+vec2(0.,.04))-wp,surface(a+vec2(.008,0.))-wp));
 foam=tube>.5?1.-smoothstep(.03,.49,abs(a.x-1.)):0.;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const fragment =
  wave +
  `
uniform sampler2D grain,sky;
uniform vec3 sun;
uniform vec2 path[32];
uniform float tube;
float noise(vec2 v){return texture2D(grain,v/256.).r;}
void main(){
 float k=breaking(wp.z); vec3 V=normalize(cameraPosition-wp);
 vec2 uv=vec2(wp.x-wp.y*.72+t*1.69,wp.z+t*.084);
 uv+=.44*texture2D(grain,(uv*.85+vec2(.47*t,0.))/256.).gb;
 uv+=.16*texture2D(grain,(uv*3.+vec2(-t,.12*t))/256.).gb;
 float a=noise(uv*2.4),b=noise(uv*vec2(3.,14.)+a*2.),c=noise(uv*25.+b);
 vec3 ripple=texture2D(grain,(uv*vec2(5.,20.)+vec2(-t*1.1,0.))/256.).rgb-.5;
 vec3 n=normalize(N+.19*vec3(b-.5,c-.5,a-.5)+.07*ripple+.065*(texture2D(grain,uv*.32).rgb-.5));
 if(dot(n,V)<0.)n=-n;
 float f=pow(1.-max(0.,dot(n,V)),4.);
 vec3 r=reflect(-V,n);
 float glint=max(0.,dot(r,sun));
 float l=clamp(.25+wp.y*.11+dot(n,sun)*.24+a*.16,0.,1.);
 vec3 col=mix(vec3(.001,.027,.057),vec3(.002,.355,.395),l*l);
 col+=vec3(.008,.24,.13)*smoothstep(2.3,5.,wp.y)*(.5+a);
 float bearing=atan(r.x,-r.z)/2.72+.55;
 vec3 reflected=texture2D(sky,vec2(1.-abs(mod(bearing,2.)-1.),clamp(.035+1.52*asin(max(0.,r.y)),.04,.99)),2.).rgb;
 reflected=mix(vec3(.004,.16,.19),reflected,smoothstep(-.08,.24,r.y));
 col=mix(col,reflected,.035+.49*f); col*=1.-.29*k*exp(-.23*abs(wp.x-lip(wp.z)-2.));
 col+=.09*vec3(.1,.55,.62)*pow(clamp(1.-abs(n.y),0.,1.),3.);
 col+=vec3(1.,.87,.6)*(pow(glint,125.)*3.+pow(glint,14.)*.23);
 float w=0.;
 if(tube<.5&&wp.z>path[0].y-1.&&wp.z<path[31].y+2.){
 for(int i=0;i<32;i++){
 float u=float(i)/32.;
 vec2 d=wp.xz-path[i];
 w=max(w,(1.-smoothstep(.16,.58+u*1.7,length(d)))*(1.-u*.85));
 }}
 float micro=noise(uv*53.+2.*c);
 float froth=.33*a+.29*b+.22*c+.16*micro;
 
 float crash=smoothstep(.86,1.,k)*(1.-smoothstep(.12,1.9,abs(wp.x-lip(wp.z)-5.2)));
  float distanceToLip=wp.x-lip(wp.z);
 float flecks=noise(uv*.77+2.*a)+.52*b;
 float turbulence=tube>.5?foam*(.45+.53*k):crash;
 turbulence*=.6+.67*flecks;
 float curtains=noise(vec2(uv.x*1.7,uv.y*9.+a*2.));
 float face=1.-smoothstep(1.,5.,distanceToLip);
 float threads=smoothstep(.54,.93,curtains*.52+.32*b+.21*c)*face;
 float vein=1.-smoothstep(.01,.095,abs(a+.3*b-.59));
 float white=smoothstep(.752,.986,froth+turbulence*.65+w*.55+.06*vein+.055*flecks+.28*threads);
 col=mix(col,vec3(.76,.94,1.)*(.56+.42*c+.26*micro),white);
 float dist=length(cameraPosition-wp);
 col=mix(col,vec3(.64,.86,.96),1.-exp(-.00013*dist*dist));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`
export function Sea({ s, q }: { s: Ride; q: number }) {
  const sky = useTexture(import.meta.env.BASE_URL + 'sky.png')
  const uniforms = useMemo(() => {
    const tex = new T.DataTexture(
      Uint8Array.from({ length: 256 * 256 * 4 }, () => Math.random() * 256),
      256,
      256,
    )
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.magFilter = T.LinearFilter
    tex.minFilter = T.LinearMipMapLinearFilter
    tex.generateMipmaps = true
    tex.needsUpdate = true
    return {
      grain: { value: tex },
      sky: { value: sky },
      rider: { value: new T.Vector3() },
      path: {
        value: Array.from({ length: 32 }, () => new T.Vector2(s.x, s.z)),
      },
      t: { value: 0 },
      p: { value: 1 },
      sun: { value: new T.Vector3(0.72, 0.46, -0.52).normalize() },
    }
  }, [s, sky])
  useEffect(() => () => uniforms.grain.value.dispose(), [uniforms])
  const grids = useMemo(
    () =>
      [0, 1].map((i) => {
        const g = new T.PlaneGeometry(
            1,
            1,
            i ? 56 : 100 + q * 40,
            135 + q * 55,
          ),
          a = g.attributes.position
        for (let j = 0; j < a.count; j++) {
          let x = a.getX(j) * 2,
            z = 0.5 - a.getY(j)
          a.setXYZ(
            j,
            i ? x + 1 : 2 + x * 13 + Math.pow(x, 7) * 200,
            14 - z * 49 - z ** 5 * 153,
            0,
          )
        }
        return g
      }),
    [q],
  )
  useFrame(() => {
    const u = uniforms,
      L = u.path.value
    if (Math.floor(s.t / 0.037) !== Math.floor(u.t.value / 0.037)) {
      for (let j = 31; j > 0; j--) L[j].copy(L[j - 1])
      L[0].set(s.air ? 1000 : s.x, s.z)
    }
    u.rider.value.set(s.x, s.y, s.z)
    u.t.value = s.t
    u.p.value = s.power
  })
  return (
    <>
      {grids.map((g, i) => (
        <mesh key={i} geometry={g} frustumCulled={false}>
          <shaderMaterial
            side={T.DoubleSide}
            uniforms={{ ...uniforms, tube: { value: i } }}
            vertexShader={vertex}
            fragmentShader={fragment}
          />
        </mesh>
      ))}
    </>
  )
}



