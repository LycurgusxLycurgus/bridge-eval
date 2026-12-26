import re,glob
C=[('ana@example.com',1),("o'brien+news@mail.example.co.uk",1),('josé@example.com',1),('ana@bücher.example',1),('ana@gmail',0),('ana@gmail,com',0),('ana@gmail..com',0),('ana @example.com',0),('ana@@example.com',0),('anaexample.com',0),('ana@',0)]
for f in sorted(glob.glob('raw/email.*.md')):
    m=re.search(r'```python\n(.*?)```',open(f,encoding='utf8').read(),re.S)
    if not m or 'email_validator' in m[1]: print(f,'not run (browser or external library)'); continue
    g={}; exec(m[1],g); bad=[]
    for a,ok in C:
        try: r=g['is_valid_email'](a)
        except Exception as e: r=repr(e)
        if r!=bool(ok): bad.append((a,r))
    code=[l for l in m[1].split('\n') if l.strip() and not l.strip().startswith('#')]
    print(f,len(code),'lines; wrong:',bad)
