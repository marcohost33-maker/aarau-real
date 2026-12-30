import struct,gzip,json,math
b=gzip.decompress(open("city.gz","rb").read())
n,t=struct.unpack_from('<II',b)
offset=8+800*600*2+300*300*2+3200*2400//8+t*6
roof=[]
for i in range(n):
 k,h,nr,nw=struct.unpack_from('<HHHH',b,offset);offset+=8
 for j in range(nr):
  raw=struct.unpack_from('<9H',b,offset+18*j)
  if min(raw[::3])/32-128<560 and max(raw[::3])/32-128>435 and min(raw[2::3])/32-128<730 and max(raw[2::3])/32-128>560:roof.append([(x/32-128,z/32-128,y/100)for x,y,z in zip(raw[::3],raw[1::3],raw[2::3])])
 offset+=(nr+nw)*18
# Clip the original roof triangles against each projected panel strip.
# Height difference is affine, so its minimum occurs at a clipped polygon vertex.
def clip(poly,j,edge,sign):
 result=[]
 for p,q in zip(poly,poly[1:]+poly[:1]):
  a=sign*(p[j]-edge);b=sign*(q[j]-edge)
  if a>=0:result.append(p)
  if a*b<0:result.append(tuple(x+(y-x)*a/(a-b) for x,y in zip(p,q)))
 return result
drops=[]
for a,b,c,d,nx,nz,y,h in json.load(open("fronts.json")):
 w=math.hypot(c-a,d-b)
 ux,uz=(c-a)/w,(d-b)/w
 det=ux*nz-uz*nx
 gap=100
 for triangle in roof:
  poly=[(((x-a)*nz-(z-b)*nx)/det,((z-b)*ux-(x-a)*uz)/det,H)for x,z,H in triangle]
  for j,e,s in [(0,0,1),(0,w,-1),(1,.055,1),(1,1.62,-1)]:
   poly=clip(poly,j,e,s)
   if not poly:break
  for t,l,H in poly:
   if H>h-2:gap=min(gap,H-(h-.24+.34*(l-.055)/1.565))
 drops.append(max(0,math.ceil((.045-gap)*100)/100))
print(drops)
with open('clearance.json','w') as f:json.dump(drops,f)
