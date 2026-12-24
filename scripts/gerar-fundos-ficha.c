/*
 * Texturas abstratas originais do VTTETAS.
 * Compilar: cc -O3 scripts/gerar-fundos-ficha.c -lm -o /tmp/vtt-fundos
 * Renderizar: /tmp/vtt-fundos 0 1920 1080 240 | ffmpeg -f rawvideo -pix_fmt rgb24
 *   -s 1920x1080 -r 24 -i - -an -c:v libx264 -preset fast -crf 22
 *   -pix_fmt yuv420p -movflags +faststart dourado.mp4
 * A fase circular garante continuidade entre o último e o primeiro quadro.
 */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define N 1024
#define TAU 6.28318530718f
static float a[N*N], b[N*N], c[N*N];
static uint32_t rng = 0xa81fc495;
static float rnd(void) {
  rng ^= rng << 13; rng ^= rng >> 17; rng ^= rng << 5;
  return (rng >> 8) * (1.0f/16777216.0f);
}
static float mix(float x, float y, float k) { return x + (y-x)*k; }
static float sat(float x) { return fminf(1,fmaxf(0,x)); }
static float smooth(float x) { x=sat(x); return x*x*(3-2*x); }
static float step(float low,float hi,float x) { return smooth((x-low)/(hi-low)); }
static float base[N*N];
static void field(float *out) {
  // A textura pré-calculada combina escalas grandes e finas, evitando ruído cintilante.
  float weights[]={.52f,.25f,.13f,.065f,.035f};
  memset(out,0,N*N*sizeof(float));
  for(int k=0;k<5;k++) {
    int s=4<<k;
    for(int i=0;i<s*s;i++) base[i]=rnd();
    for(int y=0;y<N;y++) for(int x=0;x<N;x++) {
      float px=x*(float)s/N,py=y*(float)s/N;
      int ix=(int)px,iy=(int)py; float fx=smooth(px-ix),fy=smooth(py-iy);
      float v=mix(mix(base[iy*s+ix],base[iy*s+((ix+1)%s)],fx),
          mix(base[((iy+1)%s)*s+ix],base[((iy+1)%s)*s+((ix+1)%s)],fx),fy);
      out[y*N+x]+=v*weights[k];
    }
  }
}
static inline float sample(const float *f,float x,float y) {
  // Coordenadas periódicas; o mesmo campo pode mover-se sem cortes.
  x=x*N; y=y*N;
  int xi=(int)floorf(x),yi=(int)floorf(y);
  float fx=x-xi,fy=y-yi;
  int xx=xi&(N-1),yy=yi&(N-1), xx2=(xi+1)&(N-1),yy2=(yi+1)&(N-1);
  return mix(mix(f[yy*N+xx],f[yy*N+xx2],fx),mix(f[yy2*N+xx],f[yy2*N+xx2],fx),fy);
}
typedef struct {
  const char *name;
  unsigned char rgb[5][3];
  float size, twist, bands, ink, veins, flow, stretch;
} Palette;
static const Palette pal[]={
  {"dourado", {{16,10,5},{55,28,9},{123,75,21},{188,134,55},{237,196,105}}, .76, .57, 5.0,.58,.45,.9,1.00},
  {"oceano", {{4,8,15},{9,28,48},{15,66,108},{32,130,173},{150,230,241}}, .90,.68,6.7,.75,.74,1.2,.85},
  {"ametista", {{10,5,17},{31,13,49},{72,30,109},{127,61,166},{202,145,229}}, .72,.62,4.2,.50,.40,.8,1.20},
  {"esmeralda", {{5,15,12},{9,37,30},{19,91,65},{47,152,103},{152,212,147}}, 1.0,.65,4.8,.65,.50,.85,.88},
  {"carmesim", {{15,5,8},{51,9,17},{112,20,35},{182,44,59},{240,121,106}}, .84,.75,6.0,.76,.61,1.0,1.12},
  {"yacidia-brasa", {{17,7,4},{70,22,7},{137,46,12},{207,98,25},{250,193,83}}, .93,.73,5.7,.77,.72,1.15,.75},
  {"amazonia", {{7,15,11},{26,43,18},{51,89,40},{93,139,64},{181,196,111}}, .77,.56,3.8,.54,.29,.65,1.27},
  {"yacidia", {{11,12,15},{32,35,40},{61,66,73},{104,113,122},{182,191,193}}, .87,.64,4.7,.43,.38,.70,1.1},
  {"brasa", {{5,19,29},{11,51,70},{17,102,123},{53,161,167},{181,222,210}}, .97,.68,6.2,.45,.73,1.05,.68},
};
static void color(const Palette *p,float l,float grain,unsigned char *out) {
  l=sat(l);
  float pos=l*4; int i=(int)pos;
  if(i>3)i=3;
  for(int k=0;k<3;k++) {
    float v=mix(p->rgb[i][k],p->rgb[i+1][k],pos-i);
    out[k]=(unsigned char)fminf(255,fmaxf(0,v+grain));
  }
}
static void render(const Palette *p,int id,int w,int h,int frame,int total,unsigned char *out) {
  const float t=TAU*(float)frame/total;
  const float ox=cosf(t)*.065f*p->flow,oy=sinf(t)*.065f*p->flow;
  const float px0=cosf(t+.6f)*.07f*p->flow,py0=sinf(t+.6f)*.07f*p->flow;
  const float axy=(float)w/h;
  for(int y=0;y<h;y++) for(int x=0;x<w;x++) {
    float u=(x+.5f)/w-.5f,v=(y+.5f)/h-.5f;
    float X=u*p->size*axy*.66f, Y=v*p->size*p->stretch;
    // Dois deslocamentos aninhados: redemoinhos de tinta mudam de forma,
    // sem transladar uma textura inteira ou modular seu brilho no tempo.
    float w1=sample(a,X*.72f+ox+.19f,Y*.72f+oy+.42f)-.5f;
    float w2=sample(b,X*.72f-oy+.53f,Y*.72f+ox+.12f)-.5f;
    float xx=X+w1*p->twist, yy=Y+w2*p->twist;
    float w3=sample(c,xx+px0+.42f,yy+py0+.76f)-.5f;
    float w4=sample(a,xx-py0+.63f,yy+px0+.17f)-.5f;
    xx+=w3*.58f; yy+=w4*.58f;
    float broad=sample(b,xx*.84f+.1f+ox*.55f,yy*.84f+.3f+oy*.55f);
    float detail=sample(c,xx*1.8f-.32f+oy*.5f,yy*1.8f+.29f+ox*.5f);
    float fil=sample(a,xx*2.15f+.35f,yy*2.15f-.26f);
    float f=broad*.68f+detail*.23f+fil*.09f;
    float wave=f*p->bands + w3*.72f + w4*.37f;
    // Veios curvos de mármore, com espessura irregular e variação tonal.
    float line=1.0f-fabsf(sinf(wave*3.14159265f));
    float ridge=step(.49f,.93f,line);
    float mask=step(.31f,.69f,detail*.65f+broad*.35f);
    float body=step(.24f,.76f,broad*.81f+detail*.19f);
    float ink=step(.34f,.57f, f+w3*.13f);
    float smoke=step(.32f,.67f,broad*.57f+fil*.43f);
    float lum=.075f + body*.53f + (ink-.5f)*p->ink*.36f;
    lum+=ridge*p->veins*(.11f+.39f*mask);
    lum+=smoke*.095f;
    // Na praia, espuma líquida e fios turquesa; na Brasa, fissuras incandescentes.
    if(id==8)lum+=step(.78f,.99f,line)*step(.48f,.72f,broad)*.23f;
    if(id==5||id==1||id==4)lum+=step(.82f,.99f,line)*mask*.12f;
    float vignette=step(.04f,.72f,u*u+v*v*.75f);
    lum*=1.0f-.19f*vignette;
    uint32_t hash=(uint32_t)(x*1973u+y*9277u+12345u);
    hash^=hash>>13;hash*=1274126177u;hash^=hash>>16;
    float grain=((hash&255)/255.0f-.5f)*2.0f;
    color(p,lum,grain,out+(y*w+x)*3);
  }
}
int main(int argc,char**argv) {
  if(argc!=5)return 1;
  int id=atoi(argv[1]),w=atoi(argv[2]),h=atoi(argv[3]),frames=atoi(argv[4]);
  if(id<0||id>=9||w<1||h<1||frames<1)return 2;
  rng+=id*0x0a71b431u;field(a);field(b);field(c);
  unsigned char *buf=malloc((size_t)w*h*3);
  if(!buf)return 3;
  for(int f=0;f<frames;f++) {
    render(&pal[id],id,w,h,f,frames,buf);
    if(fwrite(buf,1,(size_t)w*h*3,stdout)!=(size_t)w*h*3) { free(buf);return 4; }
  }
  free(buf);return 0;
}
