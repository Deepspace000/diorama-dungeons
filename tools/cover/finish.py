"""python tools/cover/finish.py <rawdir> <outdir>: sizes the raw pictures to 1260x1000 / 1920x1080 and writes small JPG copies"""
import sys
from PIL import Image
raw,out=sys.argv[1:3]
for v,size,name in [('A',(1260,1000),'cover-A'),('B',(1260,1000),'cover-B'),('C',(1260,1000),'cover-C'),('D',(1260,1000),'cover-D'),('W',(1920,1080),'wide-A')]:
    im=Image.open('%s/%s.png'%(raw,v)).convert('RGB').resize(size,Image.LANCZOS); im.save('%s/%s.png'%(out,name))
    im.resize((size[0]//2,size[1]//2) if v!='W' else (960,540),Image.LANCZOS).save('%s/%s.jpg'%(out,name),quality=85)
