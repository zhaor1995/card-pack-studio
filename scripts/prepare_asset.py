#!/usr/bin/env python3
"""Non-destructive asset export. Run with: uv run --with pillow python prepare_asset.py ..."""
import argparse, hashlib, json
from pathlib import Path

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source', type=Path)
    p.add_argument('output', type=Path)
    p.add_argument('--width',type=int)
    p.add_argument('--height',type=int)
    p.add_argument('--quality',type=int,default=92)
    p.add_argument('--require-alpha',action='store_true')
    p.add_argument('--report',type=Path)
    a=p.parse_args()
    if a.output.exists(): p.error('Output exists; choose a new versioned path.')
    if a.report and a.report.exists(): p.error('Report exists; choose a new report path.')
    if a.report and a.report.resolve()==a.output.resolve(): p.error('Report and image must have different paths.')
    if a.output.suffix.lower()!='.webp': p.error('Output must be .webp')
    if not 1<=a.quality<=100: p.error('quality must be 1..100')
    if any(v is not None and v<=0 for v in (a.width,a.height)): p.error('dimensions must be positive')
    try: from PIL import Image
    except ImportError: p.error('Pillow is required: uv run --with pillow python '+str(Path(__file__))+' ...')
    im=Image.open(a.source).convert('RGBA'); original=im.size
    alpha=im.getchannel('A'); transparent=alpha.getextrema()[0]<255
    if a.require_alpha and not transparent: p.error('Source has no actual transparency; regenerate genuine alpha.')
    if a.width and a.height:
        if abs((a.width/a.height)/(im.width/im.height)-1)>.015:
            p.error('Target aspect ratio differs; refusing to crop/stretch the art.')
        target=(a.width,a.height)
    elif a.width: target=(a.width,round(im.height*a.width/im.width))
    elif a.height: target=(round(im.width*a.height/im.height),a.height)
    else: target=im.size
    if target[0]>im.width or target[1]>im.height: p.error('Refusing to upscale; retain original or generate adequate source.')
    if target!=im.size: im=im.resize(target,Image.Resampling.LANCZOS)
    if not transparent: im=im.convert('RGB')
    a.output.parent.mkdir(parents=True,exist_ok=True)
    im.save(a.output,'WEBP',quality=a.quality,method=6)
    decoded=Image.open(a.output).convert('RGBA')
    expected=im.convert('RGBA').getchannel('A').tobytes()
    alpha_exact=decoded.getchannel('A').tobytes()==expected
    if not alpha_exact: a.output.unlink();p.error('Alpha changed during encoding; output removed.')
    alpha_decoded=decoded.getchannel('A')
    visible_bounds=alpha_decoded.point(lambda v:255 if v>24 else 0).getbbox()
    report={'source':str(a.source),'output':str(a.output),'originalSize':original,'size':target,'quality':a.quality,'transparent':transparent,'alphaExact':alpha_exact,'alphaBounds':alpha_decoded.getbbox(),'visibleAlphaBounds':visible_bounds,'visibleAlphaThreshold':24,'bytes':a.output.stat().st_size,'sha256':hashlib.sha256(a.output.read_bytes()).hexdigest()}
    if a.report:
        a.report.parent.mkdir(parents=True,exist_ok=True)
        a.report.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(report,ensure_ascii=False))

if __name__=='__main__': main()
