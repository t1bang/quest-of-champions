# up.py space-host file... : put a picture on a demo's own temporary upload area and print its web address
import sys,requests,json,os
def up(host,f):
    r=requests.post(f'https://{host}.hf.space/gradio_api/upload',files={'files':(os.path.basename(f),open(f,'rb'))},timeout=90); r.raise_for_status(); return f'https://{host}.hf.space/gradio_api/file='+r.json()[0]
if __name__=='__main__':
    for f in sys.argv[2:]: print(os.path.basename(f),up(sys.argv[1],f))
