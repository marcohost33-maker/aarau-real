from pathlib import Path
Path('Aarau_Real_R7_Brueckenprofile.html').write_text(Path('src/profiles.html').read_text(encoding='utf-8').replace('DATA_ROWS',Path('profiles.json').read_text(encoding='utf-8')),encoding='utf-8',newline='\n')
