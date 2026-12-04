from pathlib import Path
import struct,json,hashlib
src=Path('dev/classroom-color-review/room-v3-baked-test.glb')
b=src.read_bytes();magic,version,total=struct.unpack_from('<4sII',b,0);assert magic==b'glTF' and version==2
json_len,json_type=struct.unpack_from('<II',b,12);assert json_type==0x4E4F534A
raw=b[20:20+json_len];d=json.loads(raw.decode().rstrip(' \0'))
tail=b[20+json_len:]
for factor in (0.15,):
 x=json.loads(json.dumps(d))
 lights=x['extensions']['KHR_lights_punctual']['lights']
 for l in lights:l['intensity']=float(l['intensity'])*factor
 chunk=json.dumps(x,separators=(',',':'),ensure_ascii=False).encode();chunk+=b' '*((-len(chunk))%4)
 out=bytearray(struct.pack('<4sII',b'glTF',2,12+8+len(chunk)+len(tail)))
 out+=struct.pack('<II',len(chunk),0x4E4F534A)+chunk+tail
 name=f'room-v3-baked-light-{int(factor*100)}.glb';path=src.parent/name;path.write_bytes(out)
 h=hashlib.sha256(out).hexdigest()
 print('VARIANT',name,'factor',factor,'bytes',len(out),'sha256',h,'light_intensities',[round(l['intensity'],1) for l in lights])
