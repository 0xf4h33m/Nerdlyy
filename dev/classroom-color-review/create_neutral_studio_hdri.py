import bpy, math, os
from mathutils import Vector

OUT='/home/kali/Nerdlyy/web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr'
W,H=1024,512

# A linear-light, equirectangular Radiance HDR environment. Broad elliptical
# sources model a large overhead softbox, neutral camera-side key, cool side fill
# and a subtle warm/coral bounce. The low-frequency ambient field keeps shadows
# open; no point lights or visible artificial sun are introduced.
img=bpy.data.images.new('Nerdlyy Neutral Studio 1K',width=W,height=H,alpha=False,float_buffer=True)
pixels=[0.0]*(W*H*4)

sources=[
    # lon, latitude, sigma_lon, sigma_lat, linear RGB radiance
    (0.00,  0.78, 0.40, 0.22, (3.05, 3.12, 3.20)),  # broad overhead key
    (1.02,  0.36, 0.30, 0.35, (2.08, 2.38, 2.82)), # cool right fill
    (-1.08, 0.34, 0.28, 0.34, (2.30, 2.20, 2.03)),# gentle warm left fill
    (2.65,  0.23, 0.22, 0.30, (1.40, 1.82, 2.55)),  # cool rim bounce
    (-2.72, 0.20, 0.20, 0.28, (2.08, 1.66, 1.46)), # restrained warm rim
    (0.03,  0.18, 0.48, 0.17, (1.43, 1.50, 1.60)), # camera-side fill strip
]

def wrap_angle(a):
    return (a+math.pi)%(2*math.pi)-math.pi

for y in range(H):
    lat=(y+0.5)/H*math.pi-math.pi/2
    cos_lat=max(0.01,math.cos(lat))
    # Low-frequency neutral ambience: gently brighter at the upper hemisphere.
    ambient=0.19 + 0.085*max(0.0,math.sin(lat)) + 0.025*max(0.0,-math.sin(lat))
    for x in range(W):
        lon=(x+0.5)/W*2*math.pi-math.pi
        # Mild neutral base with a subtle cool upper bounce and warm floor bounce.
        r=ambient*1.00
        g=ambient*1.015
        b=ambient*1.045
        for slon,slat,sx,sy,col in sources:
            dx=wrap_angle(lon-slon)*cos_lat
            dy=lat-slat
            # Broad Gaussian softboxes with a smooth falloff.
            q=(dx/sx)**2+(dy/sy)**2
            if q<15:
                strength=math.exp(-0.5*q)
                r+=col[0]*strength; g+=col[1]*strength; b+=col[2]*strength
        # Small neutral floor-bounce field at the lower hemisphere.
        if lat < -0.10:
            bounce=math.exp(-((lat+0.55)/0.52)**2)*0.075
            r+=bounce*1.04; g+=bounce*0.99; b+=bounce*0.91
        i=(y*W+x)*4
        pixels[i]=r; pixels[i+1]=g; pixels[i+2]=b; pixels[i+3]=1.0
img.pixels.foreach_set(pixels)
img.file_format='HDR'
img.filepath_raw=OUT
img.save()
print('HDR_SAVED',OUT,os.path.getsize(OUT),img.size[:],flush=True)
# Read the output back to ensure Blender can decode the Radiance file.
check=bpy.data.images.load(OUT,check_existing=False)
print('HDR_REOPENED',check.name,check.size[:],check.file_format,flush=True)
