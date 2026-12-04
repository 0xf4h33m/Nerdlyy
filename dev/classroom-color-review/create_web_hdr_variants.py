import bpy,os,statistics,math
src='/home/kali/Nerdlyy/web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr'
folder='/home/kali/Nerdlyy/web/frontend/public/nerdlyy/studio'
base=bpy.data.images.load(src,check_existing=False)
source=list(base.pixels)
for factor in [0.40]:
 img=bpy.data.images.new('Nerdlyy Web IBL '+str(factor),width=base.size[0],height=base.size[1],alpha=False,float_buffer=True)
 img.pixels.foreach_set([max(0.0,min(float(v)*factor,65504.0)) if i%4!=3 else 1.0 for i,v in enumerate(source)])
 img.file_format='HDR';img.filepath_raw=os.path.join(folder,f'nerdlyy-web-ibl-{int(factor*100):02d}.hdr');img.save()
 print('SAVED',factor,img.filepath_raw,os.path.getsize(img.filepath_raw),flush=True)
