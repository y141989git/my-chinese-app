"""Import a Google Docs get_document_text snapshot. Usage: python scripts/import-guangzhou.py INPUT_JSON.
Requires pypinyin 0.55.0. Original teacher notes remain separate from prior AI explanations.
"""
import json, re, sys, hashlib
from pathlib import Path
from pypinyin import lazy_pinyin, Style, load_phrases_dict

load_phrases_dict({'地道':[['dì'],['dao']], '顺利地':[['shùn'],['lì'],['de']], '轻松地':[['qīng'],['sōng'],['de']], '认真地':[['rèn'],['zhēn'],['de']], '慢慢地':[['màn'],['màn'],['de']], '自然地':[['zì'],['rán'],['de']], '一点点地':[['yì'],['diǎn'],['diǎn'],['de']]})
ROOT = Path(__file__).resolve().parents[1]
doc = json.loads(Path(sys.argv[1]).read_text())
p = doc['paragraphs']
URL = doc['document_url']
def py(text):
    text = re.sub(r'\[[^\]]+\]', '', text)
    return ' '.join(lazy_pinyin(text, style=Style.TONE)).replace('  ', ' ')
def norm(text): return re.sub(r'[\W_]+', '', text).lower()
def date_at(i):
    found = [x for x in dates if x[0] <= i]
    return found[-1][1] if found else ''
dates = [(i,re.match(r'^\s*(\d{1,2}\.\d{1,2})\s*课后小结',x['text'])[1]) for i,x in enumerate(p) if re.match(r'^\s*\d{1,2}\.\d{1,2}\s*课后小结', x['text'])]
lessons = {}
feedback = {}
translations = {
 '3.2':'Юра заранее повторил новые слова и подготовился к тексту, поэтому сегодня урок продвигался хорошо. Мы также играли в угадывание идиом. Хотя некоторые были сложными, отношение к учёбе и терпение у Юры очень хорошие.',
 '3.5':'Юра самостоятельно повторил новые слова и заранее подготовился к тексту. Мы прочитали короткое стихотворение о том, как замечать красоту в жизни, что помогло лучше понять длинные предложения. Юра также поделился своими способами находить красоту в повседневной жизни.',
 '3.6':'Сегодня Юра на одном дыхании назвал много слов для выражения настроения. Кроме того, его произношение и интонация заметно улучшились: речь стала более естественной по сравнению с началом пребывания в Гуанчжоу.',
 '3.9':'Из-за недостатка сна Юре хотелось спать, но он всё равно сосредоточенно занимался на протяжении двух уроков и очень быстро понимал текст. Видно, что после занятий он тоже продолжает усердно учиться.',
 '3.10':'На уроках Юра умеет применять новые слова к недавним событиям своей жизни и расширять словарный запас. Хотя длинные китайские предложения иногда трудно понять, он старается и пробует. Когда что-то непонятно, нужно проявлять терпение: в китайском много сокращений, к ним приходится постепенно привыкать.',
 '3.11':'Сегодня Юра снова довольно быстро уставал. Мы учили: сначала нужно выяснить причины проблемы, а затем искать решение. После урока стоит разобраться, в чём причина: мало отдыха, недостаточно движения или слишком большой объём материала? Только найдя причину, можно подобрать решение и повысить эффективность учёбы.',
 '3.12':'Хотя Юра чувствовал себя не очень хорошо и немного кружилась голова, он внимательно занимался и вовремя делал записи. Мы разобрали антонимы из текста. Поскольку Юра активно размышляет и задаёт вопросы, мы добавили новые слова, например «смелый — малодушный».',
 '4.3':'Сегодня мы попробовали игру на разделение текста на смысловые отрезки. Хотя это непросто, Юра взялся за задание и нашёл некоторые закономерности. Кроме того, несмотря на две недели без занятий, он продолжал самостоятельно готовиться и повторять материал. Это очень хорошо.',
 '4.4':'Сегодня, когда мы выучили 将来, Юра сразу вспомнил 未来, 以后, 后来 и другие близкие слова. Его способность находить связи и расширять изучаемую тему действительно отличная.',
 '4.7':'Сегодня мы учили слова об экономике и счастье. Юра успешно выразил свои мысли многими длинными предложениями. Он довольно быстро переключается между близкими по смыслу словами, хорошо понимает и использует их. Видно, что он внимательно повторяет материал вне уроков.',
 '4.11':'Обсуждая счастье, Юра непринуждённо поделился воспоминаниями о счастливом детстве и приятными жизненными картинами. В упражнениях он прочитал много длинных предложений. Хотя некоторые давались трудно, он продолжал учиться и пытался разобраться.',
 '4.13':'Сегодня материал был непростым, особенно произношение слов об актёрах, выступлениях и ролях. Юре не нужно волноваться: говори медленно. С произношением всё в порядке, нужно больше практики, чтобы расслабить мышцы языка. Особенно хорошо сегодня получилось естественно рассказать по-китайски о любви к футболу и своими словами высказать мнение о пекинской опере.',
 '4.14':'Сегодня последние два урока Юры в Гуанчжоу. Мы продолжили тему выступлений из 13-го урока HSK 4. Сочетание цветов текста и картинок в новых слайдах было непривычным и мешало читать, но Юра справился. Мы также вместе придумали много диалогов для разных ситуаций.'
}
feedback_titles = ['Подготовка и терпение','Умение делиться своим опытом','Произношение стало естественнее','Сосредоточенность при усталости','Применять новые слова к своей жизни','Найти причину усталости','Активно думать и задавать вопросы','Самостоятельность между занятиями','Ассоциации и связи между словами','Длинные предложения и близкие слова','Свободный рассказ о детстве','Не волноваться и говорить медленно','Последние занятия в Гуанчжоу']
for i,date in dates:
    rows=[]
    for x in p[i+1:i+35]:
        t=x['text'].strip()
        if not t: continue
        if re.search('[А-Яа-яЁё]',t): break
        rows.append(t)
        if len(rows)>4 and ('回到俄罗斯' in t or re.match(r'2、书面',t) or '记得选用' in t): break
    lesson=lessons.setdefault(date,{'date':date,'original':[],'sourceParagraph':i+1})
    for t in rows:
        if t not in lesson['original']:lesson['original'].append(t)
    marker=next((j for j in range(i+1,min(i+35,len(p))) if p[j]['text'].strip()=='🌟🌟课堂表现'),None)
    if marker is not None:
        zh=p[marker+1]['text'].strip()
        feedback[date]={'date':date,'zh':zh,'py':py(zh),'ru':translations[date],'sourceParagraph':marker+2}
for i,record in enumerate(feedback.values()):record['title']=feedback_titles[i]

curated = set('三五成群 多此一举 画蛇添足 胆小如鼠 才高八斗 笑里藏刀 知足常乐 或多或少 一无所有 一举两得 全力以赴 循序渐进 回南天 地道 一口气 相处之道 经受 提案 关照 公关 合资企业 可再生能源 附加值 配套设施 转型 长远 设备老化 原油 精炼 缩略词 断句 规律 联想到 拓展 掌握 轻松 随便 往往 难道 通过 经过 因此 由于 在…看来 彩虹屁 躺平 内卷 说不定 打包带走 发型屋 深厚'.split())
idioms=set('三五成群 多此一举 画蛇添足 胆小如鼠 才高八斗 笑里藏刀 知足常乐 或多或少 一无所有 一举两得 全力以赴 循序渐进 说一不二 一见钟情 无可奈何 半途而废 马马虎虎'.split())
grammar_words=set('只要 只有 难道 往往 通过 经过 因此 由于 可不是 可是 不过 大概 比如 在…看来 越…越… 既然 至少 暂时'.split())
corrections={
 '彩虹屁':('cǎihóngpì','Преувеличенная похвала, восторженные комплименты, лесть; интернет-сленг, часто с шутливым оттенком.'),
 '多此一举':('duō cǐ yī jǔ','Сделать лишнее, ненужное действие; это излишне.'),
 '随便':('suíbiàn','Как угодно, без особых ограничений; небрежно, без должного внимания — значение зависит от контекста.'),
 '通过':('tōngguò','Пройти через; пройти проверку или сдать экзамен; с помощью чего-либо.'),
 '画蛇添足':('huà shé tiān zú','Добавить лишнее и тем самым испортить хорошее дело; буквально «пририсовать змее ноги».'),
 '回南天':('huí nán tiān','Возврат тёплого влажного воздуха после похолодания в Южном Китае: на холодных стенах и полу появляется конденсат.'),
 '附加值':('fùjiāzhí','Добавленная стоимость; дополнительная ценность продукта.'),
 '公关':('gōngguān','Связи с общественностью, PR; работа с внешними контактами.'),
 '知足常乐':('zhī zú cháng lè','Кто умеет быть довольным тем, что имеет, чаще чувствует себя счастливым.'),
 '躺平':('tǎng píng','«Лечь ровно»: отказаться от изнурительной гонки за навязанными показателями успеха; разговорное выражение.'),
 '电厂':('diànchǎng','Электростанция — предприятие, производящее электроэнергию.'),
 '变电站':('biàndiànzhàn','Электрическая подстанция: преобразует напряжение и распределяет электроэнергию.'),
 '原油':('yuányóu','Сырая нефть.'),
}
def theme(heading,zh,ru):
    if zh in grammar_words:return 'Грамматика и связки'
    if zh in idioms:return 'Идиомы'
    text=heading+' '+ru
    for label,pattern in [
        ('Работа, бизнес и энергетика',r'эконом|производств|инвестиц|бизнес|переговор|PR |документ|проект|энерг|нефт|переработ|модул|оборудован|эколог|электр|торгов|производ|стоимост|совместн.*предприят'),
        ('Учёба и развитие',r'уч[её]б|успех|наград|обуч|словар|чтени|произнош|интонац|повтор|закономерност|запомин|граммат'),
        ('Культура и живая речь',r'культур|опер|сленг|социальн|лицо|пекин|традиц|юмор|хобби|досуг'),
        ('Эмоции и отношения',r'дружб|отношен|эмоц|настроен|общен|психолог|ценност|баланс|счаст|философ|вежлив'),
        ('Жизнь в Китае',r'погод|город|жиль|влажн|ощущен|цвет|сезон|дорог|путешеств|географ|места|ед[аы]|продукт|ресторан|здоров|сон|животн|лицо')]:
        if re.search(pattern,text,re.I):return label
    return 'Повседневные слова'

entry_re=re.compile(r'^([\u3400-\u9fff][\u3400-\u9fff\s·…，。！？、：；/—–“”「」A-Za-z]*)\s*[（(]([^()（）]*[A-Za-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ][^()（）]*)[)）]\s*$')
entries={};heading=''
for i,x in enumerate(p):
    t=x['text'].strip()
    if x.get('namedStyleType','').startswith('HEADING'):heading=t;continue
    m=entry_re.match(t)
    if not m:continue
    zh,m_py=m[1].strip(),m[2].strip()
    if len(zh)>65 or not re.search(r'[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]',m_py):continue
    tail=[]
    for y in p[i+1:i+10]:
        tt=y['text'].strip()
        if y.get('namedStyleType','').startswith('HEADING') or entry_re.match(tt):break
        tail.append(tt)
    ru=next((v.removeprefix('Перевод:').strip() for v in tail[:4] if v.startswith('Перевод:') and len(v)>9),None)
    if not ru:continue
    if zh in corrections:m_py,ru=corrections[zh]
    examples=[]
    for v in tail:
        mm=re.match(r'^Пример:\s*(.+?)\s*\(([^()]+)\)\s*[—–-]\s*(.+)$',v)
        if mm and re.search(r'[\u4e00-\u9fff]',mm[1]):examples.append({'zh':mm[1].strip(),'py':mm[2].strip(),'ru':mm[3].strip(),'origin':'Пример из учебного разбора · Уроки 广州'})
    key=norm(zh);date=date_at(i)
    if key in entries:
        entry=entries[key]
        if date and date not in entry['dates']:entry['dates'].append(date)
        for e in examples:
            if not any(old['zh']==e['zh'] for old in entry['examples']):entry['examples'].append(e)
        continue
    entries[key]={'zh':zh,'py':m_py,'ru':ru,'topic':theme(heading,zh,ru),'dates':[date] if date else [],'sourceParagraph':i+1,'examples':examples[:2],'featured':zh in curated,'kind':'idiom' if zh in idioms else 'word'}

# Extract the idiom embedded in a longer recorded phrase.
if '一无所有' not in entries:
    idx=next(i for i,x in enumerate(p) if '从一无所有 / 从零基础' in x['text'])
    entries['一无所有']={'zh':'一无所有','py':'yī wú suǒ yǒu','ru':'Ничего не иметь; быть без гроша. В обсуждении развития бизнеса: начинать с нуля.','topic':'Идиомы','dates':[date_at(idx)],'sourceParagraph':idx+1,'examples':[],'featured':True,'kind':'idiom'}

# Grammar examples are present in the original lessons; explanations and translations are edited for practice.
grammar=[
 ('只要…就…','Достаточное условие: достаточно, чтобы…','只要你给他打电话，他就一定会帮你想办法。','Стоит тебе ему позвонить — и он обязательно поможет найти решение.'),
 ('只有…才…','Необходимое условие: только если…','只有找到原因了，才能有更好的解决办法来提升学习效率哦！','Только найдя причину, можно подобрать лучшее решение и повысить эффективность учёбы.'),
 ('往往','Характерная повторяющаяся ситуация, закономерность.','忙的时候，人们往往会忘记休息。','Когда люди заняты, они часто забывают отдыхать.'),
 ('难道…吗？','Риторический вопрос: разве…? Неужели…?','难道你不想试一试吗？','Разве тебе не хочется попробовать?'),
 ('通过 / 经过','通过: способ достижения результата; 经过: прохождение или пережитый процесс.','经过讨论，我们通过投票作出了决定。','После обсуждения мы приняли решение голосованием.'),
 ('因此 / 由于','因此 — поэтому (следствие); 由于 — из-за, вследствие (причина).','由于下雨，比赛取消了。','Из-за дождя соревнование отменили.'),
 ('在…看来','Выразить точку зрения: по мнению кого-либо.','在我看来，沟通很重要。','По-моему, общение очень важно.'),
 ('越…越…','Чем больше…, тем больше…','我学的越多，我认识的人越多','Чем больше я учусь, тем с большим количеством людей знаком.'),
 ('可不是','Живое согласие: ещё бы! И не говори!','今天太热了。——可不是！','Сегодня ужасно жарко. — И не говори!'),
 ('大概','Приблизительность или предположение.','关于去北京，我还没想好，只有一个大概的想法。','Насчёт поездки в Пекин я ещё не решил — есть лишь общее представление.'),
 ('比如','Привести конкретные примеры.','我喜欢运动，比如游泳和网球。','Мне нравится заниматься спортом, например плаванием и теннисом.'),
 ('可是 / 不过','Но; однако. 不过 также может вводить оговорку.','这件衣服很好看，不过有点儿贵。','Эта одежда красивая, правда, немного дорогая.')]
grammar=[{'zh':a,'py':py(a),'explanation':b,'example':{'zh':c,'py':py(c),'ru':d}} for a,b,c,d in grammar]

quote_specs=[
 ('3.6','比刚刚来广州时更“地道”（local）了。','Речь стала естественнее, чем в начале пребывания в Гуанчжоу.','Произношение'),
 ('4.4','学习的拓展力确实棒棒的。','Способность расширять изучаемую тему действительно отличная.','Связи между словами'),
 ('4.7','Yura用了很多长句顺利地表达了出来。','Юра успешно выразил мысли многими длинными предложениями.','Длинные предложения'),
 ('4.13','Yura不用担心，慢慢地说，Yura的发音没有问题','Юра, не волнуйся, говори медленно. С произношением всё в порядке.','Поддержка'),
 ('4.3','自己也坚持去预习和复习，非常不错。','Он и сам продолжал готовиться и повторять — это очень хорошо.','Самостоятельность'),
 ('4.14','回到俄罗斯继续加油，坚持学习中文。','Вернувшись в Россию, продолжай стараться и изучать китайский.','Напутствие')]
quotes=[]
for date,zh,ru,label in quote_specs:
    assert zh.rstrip('。') in ''.join(lessons[date]['original']), (date,zh)
    quotes.append({'date':date,'zh':zh,'py':py(zh),'ru':ru,'label':label})

corpus=json.loads((ROOT/'public/source.json').read_text());by={norm(d['zh']):d for d in corpus['clean']}
new=linked=0
for entry in entries.values():
    existing=by.get(norm(entry['zh']));source={'sheet':'Уроки 广州','row':entry['sourceParagraph'],'url':URL}
    if existing:
        entry['id']=existing['id'];linked+=1
        existing['tags']=list(dict.fromkeys(existing.get('tags',[existing.get('topic','Общая лексика')])+['Уроки 广州']))
        if entry['zh'] in corrections and existing.get('quality')!='Проверено вручную':
            if existing.get('ru')!=entry['ru']:existing.setdefault('originalTranslation',existing.get('ru',''))
            existing.update(py=entry['py'],ru=entry['ru'],correctionNote='Формулировка уточнена при разборе уроков Гуанчжоу.')
        if not any(s.get('sheet')=='Уроки 广州' for s in existing.get('sources',[])):existing.setdefault('sources',[]).append(source)
    else:
        entry['id']='guangzhou-'+hashlib.sha1(entry['zh'].encode()).hexdigest()[:16];new+=1
        record={'id':entry['id'],'zh':entry['zh'],'py':entry['py'],'ru':entry['ru'],'topic':entry['topic'],'tags':['Уроки 广州',entry['topic']],'work':entry['topic']=='Работа, бизнес и энергетика','level':'Уровень не указан','source':'Уроки 广州 · абзац '+str(entry['sourceParagraph']),'sources':[source],'examples':entry['examples'],'quality':'Из учебного разбора · Гуанчжоу','pyOrigin':'Из конспекта','state':'Новое','complete':True}
        if entry['kind']=='idiom':record['tags'].append('Идиомы')
        corpus['clean'].append(record);by[norm(entry['zh'])]=record
    assert entry['zh'] and entry['py'] and entry['ru']
for lesson in lessons.values():lesson['originalPinyin']=[py(t) for t in lesson['original']]
new=sum(e['id'].startswith('guangzhou-') for e in entries.values());linked=len(entries)-new
output={'title':'Уроки 广州','sourceUrl':URL,'sourceTitle':doc['title'],'imported':'2026-11-12','lessons':list(lessons.values()),'feedback':list(feedback.values()),'quotes':quotes,'entries':list(entries.values()),'grammar':grammar,'audit':{'entries':len(entries),'new':new,'linked':linked,'feedback':len(feedback),'lessons':len(lessons)}}
assert len(feedback)==13 and len(lessons)==13
corpus['guangzhouImport']={'sourceUrl':URL,'imported':'2026-11-12',**output['audit']}
if not any(s['name']=='Уроки 广州' for s in corpus['sheets']):corpus['sheets'].append({'name':'Уроки 广州','rows':len(p),'chineseRows':len(entries),'records':new,'excluded':None,'empty':False})
(ROOT/'public/guangzhou.json').write_text(json.dumps(output,ensure_ascii=False,separators=(',',':')))
(ROOT/'public/source.json').write_text(json.dumps(corpus,ensure_ascii=False,separators=(',',':')))
print(json.dumps(output['audit'],ensure_ascii=False))
