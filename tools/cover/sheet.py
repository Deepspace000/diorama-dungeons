import sys
from PIL import Image
o=sys.argv[1]; vs=sys.argv[2:]
ims=[Image.open('%s/%s.png'%(o,v)).convert('RGB').resize((630,500),Image.LANCZOS) for v in vs]
m=Image.new('RGB',(1260,1000))
for i,im in enumerate(ims): m.paste(im,((i%2)*630,(i//2)*500))
m.save(o+'/sheet.png')
