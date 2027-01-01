"""Himmelsfarben aus Streuung gerechnet: Rayleigh, Mie, Ozon, Mehrfachstreuung nach Hillaire 2020. Prüft die Tabelle HIMMEL in licht.js."""
import re
from pathlib import Path

import numpy as np
L=np.arange(380,721,20.);n=len(L)
oz=np.array([2.82e-28,1.53e-27,5.52e-27,1.58e-26,3.67e-26,7.75e-26,1.48e-25,2.14e-25,3.09e-25,4.27e-25,4.40e-25,5.02e-25,3.74e-25,2.66e-25,1.85e-25,1.21e-25,7.46e-26,5.1e-26])
so=np.array([1.0125,1.7277,1.6887,1.9120,2.0204,1.9338,1.9169,1.8685,1.8515,1.8341,1.8147,1.7533,1.6819,1.6048,1.5562,1.4740,1.4102,1.3419])
R0,RA=6371.,6451.;um=L/1000;G=.76;SSA=.92;ALB=.15
def lage(T=1.,ozon=1.):
    bR=.008735*um**-4.08/8;bM=.05*T*um**-1.3/1.2;dO=ozon*8.9e22*oz/15      # Ozon als Zelt von 10 bis 40 km, Mitte 25 km, Säule 330 DU, je km
    return bR,bM,dO
def dichte(h,b):
    h=np.maximum(h,0)[...,None];return b[0]*np.exp(-h/8),b[1]*np.exp(-h/1.2),b[2]*np.maximum(0,1-np.abs(h-25)/15)
def weg(r,mu):                                                     # bis zum Rand der Lufthülle, unendlich wenn der Boden davor steht
    d=-r*mu+np.sqrt(np.maximum(0,r*r*(mu*mu-1)+RA*RA));bo=(r*r*(mu*mu-1)+R0*R0>=0)&(mu<0)
    return np.where(bo,-r*mu-np.sqrt(np.maximum(0,r*r*(mu*mu-1)+R0*R0)),d),bo
def netz_t(b,nh=96,nm=256):                                        # Durchlässigkeit von Höhe und Winkel bis nach draussen
    h=80*np.linspace(0,1,nh)**2;mu=np.sinh(np.linspace(-3.6,3.6,nm))/np.sinh(3.6)
    H,M=np.meshgrid(h,mu,indexing='ij');r=R0+H;d,bo=weg(r,M);s=((np.arange(160)+.5)/160)**2;ds=np.diff(np.linspace(0,1,161)**2);t=0
    for x,w in zip(s,ds):
        q=np.sqrt(r*r+(d*x)**2+2*r*M*d*x)-R0;a,m,o=dichte(q,b);t=t+(a+m+o)*(d*w)[...,None]
    return h,mu,np.where(bo[...,None],0,np.exp(-t))
def lies(T,h,mu):
    a=np.clip(np.sqrt(np.clip(h,0,80)/80)*(len(T[0])-1),0,len(T[0])-1.001);c=np.clip((np.arcsinh(np.clip(mu,-1,1)*np.sinh(3.6))/7.2+.5)*(len(T[1])-1),0,len(T[1])-1.001)
    i,j=a.astype(int),c.astype(int);f,g=(a-i)[...,None],(c-j)[...,None];t=T[2]
    return (t[i,j]*(1-f)+t[i+1,j]*f)*(1-g)+(t[i,j+1]*(1-f)+t[i+1,j+1]*f)*g
def rechne(b,T,psi,r0,v,s,N=48,mehr=False):                         # v (..,3), s (..,3), Ort (0,r0,0)
    mu=v[...,1];d,bo=weg(r0,mu);e=(np.linspace(0,1,N+1))**1.7;c=(v*s).sum(-1)
    pR=3/(16*np.pi)*(1+c*c);pM=3/(8*np.pi)*(1-G*G)*(1+c*c)/((2+G*G)*(1+G*G-2*G*c)**1.5)
    if mehr:pR=pM=np.full_like(c,1/(4*np.pi))
    t=np.ones(c.shape+(n,));I=np.zeros_like(t);F=np.zeros_like(t)
    for k in range(N):
        x=(e[k]+e[k+1])/2*d;w=(e[k+1]-e[k])*d;p=v*x[...,None];py=p[...,1]+r0;r=np.sqrt(p[...,0]**2+py**2+p[...,2]**2)
        ms=(p[...,0]*s[...,0]+py*s[...,1]+p[...,2]*s[...,2])/r;a,m,o=dichte(r-R0,b);ext=a+m+o;st=lies(T,r-R0,ms);sm=m*SSA
        q=st*(a*pR[...,None]+sm*pM[...,None]);z=np.exp(-ext*w[...,None]);g=(1-z)/np.maximum(ext,1e-12)
        if psi is not None:q=q+lies(psi,r-R0,ms)*(a+sm)
        I+=t*q*g;F+=t*(a+sm)*g;t=t*z
    if bo.any():
        p=v*d[...,None];py=p[...,1]+r0;ms=(p[...,0]*s[...,0]+py*s[...,1]+p[...,2]*s[...,2])/R0
        I+=np.where(bo[...,None],t*lies(T,0*ms+.001,ms)*np.maximum(0,ms)[...,None]*ALB/np.pi,0)
    return I,F
def netz_psi(b,T):
    hh=80*np.linspace(0,1,14)**2;mm=np.sinh(np.linspace(-3.6,3.6,48))/np.sinh(3.6);k=np.arange(128)+.5;y=1-2*k/128;f=np.pi*(1+5**.5)*k
    V=np.stack([np.sqrt(1-y*y)*np.cos(f),y,np.sqrt(1-y*y)*np.sin(f)],-1);out=np.zeros((14,48,n))
    for i,h in enumerate(hh):
        v=np.broadcast_to(V[None],(48,128,3));s=np.stack([np.sqrt(1-mm**2),mm,0*mm],-1)[:,None].repeat(128,1)
        I,F=rechne(b,T,None,R0+h+.001,v,s,N=20,mehr=True);out[i]=I.mean(1)/(1-F.mean(1))
    return hh,mm,out
def cie():
    g=lambda x,m,a,c:np.exp(-.5*((x-m)*np.where(x<m,a,c))**2)
    return np.stack([.362*g(L,442,.0624,.0374)+1.056*g(L,599.8,.0264,.0323)-.065*g(L,501.1,.049,.0382),.821*g(L,568.8,.0213,.0247)+.286*g(L,530.9,.0613,.0322),1.217*g(L,437,.0845,.0278)+.681*g(L,459,.0385,.0725)])
RGB=np.array([[3.2406,-1.5372,-.4986],[-.9689,1.8758,.0415],[.0557,-.2040,1.0570]])@cie()*20/100
class Luft:
    def __init__(s,T=1.,ozon=1.):s.b=lage(T,ozon);s.T=netz_t(s.b);s.p=netz_psi(s.b,s.T)
    def farbe(s,hoch,az,el,ort=.4):                                # az gegen die Sonne
        e=np.radians(hoch);a,w=np.radians(np.atleast_1d(az)*1.),np.radians(np.atleast_1d(el)*1.)
        v=np.stack([np.cos(a)*np.cos(w),np.sin(w),np.sin(a)*np.cos(w)],-1);so_=np.broadcast_to([np.cos(e),np.sin(e),0],v.shape)
        I,_=rechne(s.b,s.T,s.p,R0+ort,v,so_,N=96);return I*so@RGB.T


# Nach demselben Muster wie die Rechnung hier, aber aus dem veröffentlichten Modell von Hosek und Wilkie 2012, Albedo 0,15, aus Mitsuba 3.10 gelesen:
# Sonnenhöhe, Richtung, R/B und G/B bei Trübung 2,5 und bei 3,5. Z45: 45 Grad hoch gegenüber der Sonne, G: 3 Grad hoch gegenüber. Ozon fehlt in jenem Modell.
HOSEK = [(6, 'Z45', .46, .73, .49, .75), (6, 'G', 1.81, 1.73, 1.74, 1.66), (15, 'Z45', .32, .60, .36, .63), (15, 'G', .94, 1.16, .95, 1.14),
         (30, 'Z45', .27, .52, .30, .55), (30, 'G', .66, .92, .70, .93), (40, 'Z45', .24, .49, .27, .51), (40, 'G', .60, .84, .63, .85)]
ORT = {'Z': (135, 50), 'G': (180, 3), 'S': (12, 3)}                 # Richtung gegen die Sonne und Höhe für Zenit, Horizont gegenüber und zur Sonne
SPALTE = {'G': 2, 'S': 3, 'Z': 4}


def tabelle():
    s = (Path(__file__).parent / 'src/licht.js').read_text(encoding='utf-8')
    s = s[s.index('const HIMMEL=['):]
    return eval(re.sub(r'(?<![\d\w])\.', '0.', s[s.index('['):s.index('];') + 1].replace('BASIS.a', '[.73,.79,.88]')))


if __name__ == '__main__':
    ohne, mit = Luft(ozon=0), Luft()
    print('Gegen Hosek und Wilkie: R/B und G/B')
    for h, was, *w in HOSEK:
        a, b = (x.farbe(h, 180, 45 if was == 'Z45' else 3)[0] for x in (ohne, mit))
        print('%3d %-4s Modell %.2f/%.2f bis %.2f/%.2f   hier ohne Ozon %.2f/%.2f, mit %.2f/%.2f' % (h, was, *w, a[0] / a[2], a[1] / a[2], b[0] / b[2], b[1] / b[2]))
    lin = lambda c: np.where(np.array(c) <= .04045, np.array(c) / 12.92, ((np.array(c) + .055) / 1.055) ** 2.4)
    enc = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
    Y, H = np.array([.2126, .7152, .0722]), tabelle()
    bei = lambda h: {k: mit.farbe(h, *ORT[k])[0] for k in ORT}
    ref = bei(40)
    print('Tabelle HIMMEL gegen die Rechnung: Farbe bei Sonne 40 Grad mal gerechnete Änderung, Helligkeit aus der Tabelle')
    for z in H[-2::-1]:
        if z[0] < -7:
            break
        f, aus = bei(z[0]), []
        for k in 'ZGS':
            ist = np.array(z[SPALTE[k]])
            b = lin(H[-1][SPALTE[k]]) * f[k] / ref[k]
            aus.append('%s ist %s rechnet %s' % (k, ist.round(2), enc(b * (lin(ist) @ Y) / (b @ Y)).round(2)))
        print('%4d' % z[0], ' | '.join(aus))
