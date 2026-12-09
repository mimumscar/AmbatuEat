from pathlib import Path
import html,re,textwrap
from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,Table,TableStyle,Preformatted
from reportlab.lib.styles import getSampleStyleSheet,ParagraphStyle
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
root=Path(__file__).resolve().parents[1]
for n,f in [('Arial','arial.ttf'),('Arial-Bold','arialbd.ttf')]:pdfmetrics.registerFont(TTFont(n,'C:/Windows/Fonts/'+f))
pdfmetrics.registerFontFamily('Arial',normal='Arial',bold='Arial-Bold')
st=getSampleStyleSheet()
st.add(ParagraphStyle(name='B',fontName='Arial',fontSize=10,leading=14,spaceAfter=8))
st.add(ParagraphStyle(name='H',fontName='Arial-Bold',fontSize=15,leading=20,spaceBefore=12,spaceAfter=10,keepWithNext=True))
st.add(ParagraphStyle(name='T',fontName='Arial-Bold',fontSize=23,leading=28,spaceAfter=17))
st.add(ParagraphStyle(name='C',fontName='Courier',fontSize=7.4,leading=10,spaceAfter=10))
st.add(ParagraphStyle(name='Cell',fontName='Arial',fontSize=8.5,leading=11))
def p(t,style='B'):
    t=html.escape(t);t=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',t)
    return Paragraph(t,st[style])
def footer(c,d):
    c.setFont('Arial',8);c.drawString(48,28,'AmbatuEat | Tugas 2');c.drawRightString(547,28,str(d.page))
def render(src,dest):
    lines=src.read_text(encoding='utf-8').splitlines();items=[];i=0
    while i<len(lines):
        s=lines[i].strip()
        if not s:i+=1;continue
        if s.startswith('```'):
            code=[];i+=1
            while i<len(lines) and not lines[i].startswith('```'):
                code.extend(textwrap.wrap(lines[i],width=105,replace_whitespace=False,drop_whitespace=False) or ['']);i+=1
            items.append(Preformatted('\n'.join(code),st['C']));i+=1;continue
        if s.startswith('|'):
            rows=[]
            while i<len(lines) and lines[i].startswith('|'):
                row=[x.strip() for x in lines[i].strip('|').split('|')]
                if not all(re.fullmatch('[- :]+',x) for x in row):rows.append([p(x,'Cell') for x in row])
                i+=1
            t=Table(rows,colWidths=[55,300,144],repeatRows=1,hAlign='LEFT')
            t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#DEE8EC')),('GRID',(0,0),(-1,-1),.4,colors.HexColor('#D9D9D9')),('VALIGN',(0,0),(-1,-1),'TOP'),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6)]));items.extend([t,Spacer(1,10)]);continue
        if s.startswith('# '):items.append(p(s[2:],'T'))
        elif s.startswith('## '):items.append(p(s[3:],'H'))
        else:items.append(p(s))
        i+=1
    SimpleDocTemplate(str(dest),pagesize=(595,842),leftMargin=48,rightMargin=48,topMargin=45,bottomMargin=48,title=dest.stem).build(items,onFirstPage=footer,onLaterPages=footer)
(root/'docs').mkdir(exist_ok=True)
(root/'docs/README.template.md').write_text((root/'README.md').read_text(encoding='utf-8'),encoding='utf-8')
render(root/'README.md',root/'README.pdf')
render(root/'PANDUAN_WINDOWS_STB.md',root/'PANDUAN_WINDOWS_STB.pdf')
print('Dokumentasi PDF selesai')