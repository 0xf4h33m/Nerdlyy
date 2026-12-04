import bpy,statistics
p='/home/kali/Nerdlyy/web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr'
i=bpy.data.images.load(p,check_existing=False); a=list(i.pixels); rgb=[a[x:x+3] for x in range(0,len(a),4)]
l=[0.2126*x[0]+0.7152*x[1]+0.0722*x[2] for x in rgb]
print('SIZE',tuple(i.size),'PIXELS',len(rgb),'LUMINANCE_MIN',min(l),'MEAN',statistics.mean(l),'P50',statistics.median(l),'P90',sorted(l)[int(len(l)*.9)],'P99',sorted(l)[int(len(l)*.99)],'MAX',max(l))
for f in [.12,.17,.22,.28,.35,.45,1]:print('SCALE',f,'MEAN',round(statistics.mean(l)*f,4),'P99',round(sorted(l)[int(len(l)*.99)]*f,4),'MAX',round(max(l)*f,4))
