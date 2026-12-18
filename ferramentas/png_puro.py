import struct, zlib, sys
def ler(caminho):
    d=open(caminho,'rb').read(); assert d[:8]==b'\x89PNG\r\n\x1a\n'
    i=8; idat=b''; ihdr=None
    while i<len(d):
        n,=struct.unpack('>I',d[i:i+4]); t=d[i+4:i+8]; c=d[i+8:i+8+n]; i+=12+n
        if t==b'IHDR': ihdr=struct.unpack('>IIBBBBB',c)
        elif t==b'IDAT': idat+=c
    w,h,bit,cor,_,_,inter=ihdr
    assert bit==8 and inter==0 and cor in (2,6), ihdr
    bpp=4 if cor==6 else 3
    raw=zlib.decompress(idat); stride=w*bpp; out=bytearray(); prev=bytearray(stride); p=0
    for y in range(h):
        f=raw[p]; linha=bytearray(raw[p+1:p+1+stride]); p+=1+stride
        for x in range(stride):
            a=linha[x-bpp] if x>=bpp else 0; b=prev[x]; c=prev[x-bpp] if x>=bpp else 0
            if f==1: linha[x]=(linha[x]+a)&255
            elif f==2: linha[x]=(linha[x]+b)&255
            elif f==3: linha[x]=(linha[x]+(a+b)//2)&255
            elif f==4:
                pa=abs(b-c); pb=abs(a-c); pc=abs(a+b-2*c)
                pr=a if pa<=pb and pa<=pc else (b if pb<=pc else c)
                linha[x]=(linha[x]+pr)&255
        out+=linha; prev=linha
    return w,h,bpp,out
def gravar(caminho,w,h,rgba):
    raw=b''.join(b'\x00'+bytes(rgba[y*w*4:(y+1)*w*4]) for y in range(h))
    def ch(t,c): return struct.pack('>I',len(c))+t+c+struct.pack('>I',zlib.crc32(t+c)&0xffffffff)
    open(caminho,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+ch(b'IDAT',zlib.compress(raw,9))+ch(b'IEND',b''))
