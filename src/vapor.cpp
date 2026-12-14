#include <cmath>
#include <algorithm>
#include <random>
#include <cstdio>
using namespace std;
const int N=448;
float lut[128*128*128];
float sat(float x){return clamp(x,0.f,1.f);}
float fade(float k){return k*k*(3-2*k);}
float mix(float a,float b,float f){return a+f*(b-a);}
float field(float x,float y,float z){
 int i=floor(x),j=floor(y),k=floor(z);
 float a=fade(x-i),b=fade(y-j),c=fade(z-k);
 auto s=[](int x,int y,int z){return lut[(x&127)+128*(y&127)+16384*(z&127)];};
 auto sl=[&](int l){return mix(mix(s(i,j,l),s(i+1,j,l),a),mix(s(i,j+1,l),s(i+1,j+1,l),a),b);};
 return mix(sl(k),sl(k+1),c);
}
float density(float x,float y,float z,int detail){
 float d=.736f-sqrtf(x*x+y*y+z*z);
 if(d<-.28f)return 0;
 float w=.232;
 for(int i=0;i<detail;i++){d+=field(x*3.3,y*3.3,z*3.3)*w;w*=.56;x=x*2.09+11;y=y*2.09;z=z*2.09;}
 return sat(d*8+.28);
}
unsigned char buffer[N*2][N*2][4];
int main(){
 mt19937 g(765);
 for(int l=0;l<4;l++){
 for(auto &v:lut)v=g()*2./4294967296.-1;
 #pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 float x=i*2.2f/N-1.1f,y=1.1f-j*2.2f/N;
 float alpha=0,col[3]={};
 float start=1.1f+((i*57+j*93)%71)*.0002f;
 for(float z=start;z>=-1.1f && alpha<.997;z-=.015f){
 float d=density(x,y,z,7);
 if(d<.001)continue;
 float shade=0;
 for(float h=.034;h<1.45;h*=1.52)shade+=density(x-h*.725,y+h*.65,z-h*.21,4)*h*.47;
 float sun=expf(-4.6f*shade);
 float ambient=sat(.52+.56*y-.16*x+.17*z);
 float a=(1-alpha)*(1-expf(-d*.26));alpha+=a;
 col[0]+=a*(.51+.31*ambient+.43*sun);
 col[1]+=a*(.64+.22*ambient+.255*sun);
 col[2]+=a*(.92+.08*ambient+.036*sun);
 }
 auto out=buffer[j+l/2*N][i+l%2*N];
 for(int k=0;k<3;k++)out[k]=sat(col[k]/max(alpha,.0001f))*255;
 out[3]=sat(alpha*1.005)*255;
 }
 }
 fwrite(buffer,1,sizeof(buffer),stdout);
}
